import React, { useMemo, useState } from 'react';
import { Row, Col, Button, Tag, Typography, Space, message, Select, Input } from 'antd';
import { useNavigate } from 'react-router-dom';
import { PrinterOutlined, ArrowRightOutlined, ScanOutlined, EditOutlined } from '@ant-design/icons';
import { useShippingStore } from '../../store/shippingStore';
import { useSegmentStore } from '../../store/segmentStore';
import { usePrintStore } from '../../store/printStore';
import { usePermission } from '../../store/authStore';
import { DNScanStatus, PlatformRole, PrintMethod, POItem } from '../../types';

const { Title, Text } = Typography;

export default function ShippingWorkspace() {
  const navigate = useNavigate();
  const { user } = usePermission();
  const { deliveryNotes } = useShippingStore();
  const { segmentBatches, purchaseOrders } = useSegmentStore();
  const { createPrintTask } = usePrintStore();

  // 手动补打
  const [reprintMaterial, setReprintMaterial] = useState('');
  const [reprintQty, setReprintQty] = useState<number>(0);

  const stats = useMemo(() => ({
    pending: deliveryNotes.filter((d) => d.scanStatus === DNScanStatus.PENDING || d.scanStatus === DNScanStatus.PICKING_DONE).length,
    completed: deliveryNotes.filter((d) => d.scanStatus === DNScanStatus.COMPLETED).length,
    scanning: deliveryNotes.filter((d) => d.scanStatus === DNScanStatus.SCANNING).length,
  }), [deliveryNotes]);

  const sorted = useMemo(() => [...deliveryNotes].sort((a, b) => b.shipDate.localeCompare(a.shipDate)), [deliveryNotes]);

  // 物料选项
  const materialOptions = useMemo(() => {
    const map = new Map<string, string>();
    segmentBatches.filter(b => b.totalCount > b.usedCount).forEach(b => {
      const po = purchaseOrders.find(p => p.purchaseOrderNo === b.purchaseOrderNo);
      const item = po?.items.find(i => i.materialCode === b.materialCode);
      if (item && !map.has(b.materialCode)) {
        map.set(b.materialCode, item.materialName);
      }
    });
    return Array.from(map.entries()).map(([code, name]) => ({ value: code, label: `${name} (${code})` }));
  }, [segmentBatches, purchaseOrders]);

  const handleManualPrint = () => {
    if (!reprintMaterial || reprintQty <= 0) {
      message.warning('请选择物料并输入数量');
      return;
    }
    const batch = segmentBatches
      .filter(b => b.materialCode === reprintMaterial && b.totalCount > b.usedCount)
      .sort((a, b) => (b.totalCount - b.usedCount) - (a.totalCount - a.usedCount))[0];
    if (!batch) {
      message.warning('该物料无可用的码段');
      return;
    }
    const used = batch.usedCount;
    const qty = Math.min(reprintQty, batch.totalCount - used);
    createPrintTask({
      printMethod: PrintMethod.MANUAL,
      purchaseOrderNo: batch.purchaseOrderNo,
      materialCode: reprintMaterial,
      materialName: materialOptions.find(m => m.value === reprintMaterial)?.label || reprintMaterial,
      quantity: qty,
      startCode: batch.startCode.replace(/\d{9}$/, String(used + 1).padStart(9, '0')),
      endCode: batch.startCode.replace(/\d{9}$/, String(used + qty).padStart(9, '0')),
      printNode: 'PRINT-DG-FAC01',
      operator: user?.userName || '发货员',
      operatorRole: PlatformRole.SHIPPING,
    });
    message.success(`✅ 补打完成：${qty} 张标签已发送至打印机`);
    setReprintMaterial('');
    setReprintQty(0);
  };

  const statusTag = (dn: typeof deliveryNotes[0], total: number) => {
    const m: Record<string, { c: string; t: string }> = {
      PENDING: { c: 'default', t: '⏳ 待拣货' },
      PICKING_DONE: { c: 'success', t: '✅ 拣货完成' },
      SCANNING: { c: 'processing', t: `🔄 扫码中 ${dn.scannedCount}/${total}` },
      COMPLETED: { c: 'success', t: '✅ 已完成' },
    };
    return <Tag color={m[dn.scanStatus]?.c}>{m[dn.scanStatus]?.t}</Tag>;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-header__title">🖨️ 标签打印工作台</h2>
          <p className="page-header__sub">交货单标签补打 · 出库前逐件扫码激活</p>
        </div>
      </div>

      {/* 统计 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {[
          { label: '待出库', value: stats.pending, color: '#D97706' },
          { label: '已完成', value: stats.completed, color: '#16A34A' },
          { label: '扫码中', value: stats.scanning, color: '#4F46E5' },
        ].map((s, i) => (
          <Col key={i} xs={24} sm={8}>
            <div className="stat-card">
              <div className="stat-card__accent" style={{ background: s.color }} />
              <div className="stat-card__body">
                <div className="stat-card__value" style={{ color: s.color }}>{s.value}</div>
                <div className="stat-card__label">{s.label}</div>
              </div>
            </div>
          </Col>
        ))}
      </Row>

      {/* 手动补打标签 */}
      <div style={{
        background: '#fff', borderRadius: 10, border: '1px solid #E8E8E8',
        padding: '20px 24px', marginBottom: 20,
      }}>
        <Text strong style={{ fontSize: 14, display: 'block', marginBottom: 16 }}>
          <PrinterOutlined style={{ color: '#ED6A0C', marginRight: 8 }} />
          手动补打标签
        </Text>
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 12 }}>
          适用于出库前标签脱落、损坏等情况的补打操作
        </Text>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 280px' }}>
            <Text style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>选择物料</Text>
            <Select
              size="middle" placeholder="搜索物料名称或编码..." showSearch style={{ width: '100%' }}
              value={reprintMaterial || undefined}
              onChange={(v) => setReprintMaterial(v || '')}
              options={materialOptions}
              filterOption={(input, option) => (option?.label as string || '').toLowerCase().includes(input.toLowerCase())}
              allowClear
            />
          </div>
          <div style={{ flex: '0 0 140px' }}>
            <Text style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>打印数量</Text>
            <Input
              size="middle" placeholder="输入数量" type="number" min={1}
              value={reprintQty || ''}
              onChange={(e) => setReprintQty(Number(e.target.value))}
            />
          </div>
          <Button type="primary" icon={<PrinterOutlined />} size="middle" onClick={handleManualPrint}>
            补打标签
          </Button>
        </div>
      </div>

      {/* 交货单列表 */}
      <Text type="secondary" style={{ display: 'block', marginBottom: 14, fontSize: 13 }}>📦 交货单列表 · {sorted.length} 条</Text>

      {sorted.map((dn) => {
        const total = dn.items.reduce((s, i) => s + i.quantity, 0);
        return (
          <div key={dn.deliveryNoteNo} className="po-card" style={{ cursor: 'pointer' }}>
            <div className="po-card__header" onClick={() => navigate(`/shipping/scan/${dn.deliveryNoteNo}`)}>
              <Space size={12}>
                <Text strong style={{ fontSize: 15 }}>{dn.deliveryNoteNo}</Text>
                <Text>{dn.dealerName}</Text>
                {statusTag(dn, total)}
              </Space>
              <div onClick={(e) => e.stopPropagation()}>
                {dn.scanStatus !== DNScanStatus.COMPLETED ? (
                  <Button type="primary" icon={<ScanOutlined />} onClick={() => navigate(`/shipping/scan/${dn.deliveryNoteNo}`)}>
                    {dn.scanStatus === DNScanStatus.SCANNING ? '继续扫码' : '进入扫码'}
                  </Button>
                ) : (
                  <Tag color="success">已完成 {dn.scannedCount}/{total}</Tag>
                )}
              </div>
            </div>
            <div className="po-card__body" onClick={() => navigate(`/shipping/scan/${dn.deliveryNoteNo}`)}>
              <Space wrap size={12}>
                <Text type="secondary" style={{ fontSize: 12 }}>排单: {dn.shipDate}</Text>
                <Text type="secondary" style={{ fontSize: 12 }}>目的地: {dn.destinationCity}</Text>
                <Text type="secondary" style={{ fontSize: 12 }}>共 {total} 件</Text>
                {dn.items.map((item, i) => (
                  <Tag key={i} style={{ fontSize: 12 }}>{item.materialName.replace('雅迪电动车', '')} ×{item.quantity}</Tag>
                ))}
              </Space>
            </div>
          </div>
        );
      })}

      <div style={{ marginTop: 16, padding: '10px 16px', background: '#FAFAFA', borderRadius: 8, border: '1px solid #F0F0F0' }}>
        <Text type="secondary" style={{ fontSize: 12 }}>📊 今日统计: 待出库 {stats.pending} 单 · 已完成 {stats.completed} 单 · 扫码中 {stats.scanning} 单</Text>
      </div>
    </div>
  );
}
