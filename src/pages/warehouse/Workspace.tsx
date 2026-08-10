import React, { useState, useMemo } from 'react';
import { Row, Col, Button, Tag, Typography, Space, message, Input, Select } from 'antd';
import { PrinterOutlined, SearchOutlined, ReloadOutlined, FileTextOutlined, EditOutlined } from '@ant-design/icons';
import { useWarehouseStore } from '../../store/warehouseStore';
import { useSegmentStore } from '../../store/segmentStore';
import { usePrintStore } from '../../store/printStore';
import { usePermission } from '../../store/authStore';
import SubsidyPrintModal from '../../components/SubsidyPrintModal';
import { LabelStatus, SubsidyReason, PlatformRole, PrintMethod, POItem } from '../../types';

const { Title, Text } = Typography;

type PrintMode = 'subsidy' | 'reprint';

export default function WarehouseWorkspace() {
  const { user } = usePermission();
  const { inboundBatches, updateLabelStatus, addSubsidyRecord, getSubsidyStats } = useWarehouseStore();
  const { segmentBatches, purchaseOrders } = useSegmentStore();
  const { createPrintTask } = usePrintStore();
  const [subsidy, setSubsidy] = useState<{ open: boolean; batchId: string; name: string; code: string; max: number }>({ open: false, batchId: '', name: '', code: '', max: 0 });

  // --- 手动补打 ---
  const [reprintMode, setReprintMode] = useState<PrintMode>('subsidy');
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [reprintQty, setReprintQty] = useState<number>(0);

  const stats = getSubsidyStats();
  const batches = useMemo(() => [...inboundBatches].sort((a, b) => b.arrivedAt.localeCompare(a.arrivedAt)), [inboundBatches]);

  // 物料选项（用于手动补打）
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

  const handleConfirm = (qty: number, reason: SubsidyReason) => {
    updateLabelStatus(subsidy.batchId, qty);
    addSubsidyRecord({ materialCode: subsidy.code, materialName: subsidy.name, quantity: qty, reason, inboundBatch: subsidy.batchId, deliveryNoteNo: null, printTaskId: `PT-${Date.now()}`, operator: user?.userName || '仓库管理员' });
    message.success(`补贴标打印完成：${qty}张`);
    setSubsidy({ open: false, batchId: '', name: '', code: '', max: 0 });
  };

  const handleManualReprint = () => {
    if (!selectedMaterial || reprintQty <= 0) {
      message.warning('请选择物料并输入数量');
      return;
    }
    const batch = segmentBatches
      .filter(b => b.materialCode === selectedMaterial && b.totalCount > b.usedCount)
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
      materialCode: selectedMaterial,
      materialName: materialOptions.find(m => m.value === selectedMaterial)?.label || selectedMaterial,
      quantity: qty,
      startCode: batch.startCode.replace(/\d{9}$/, String(used + 1).padStart(9, '0')),
      endCode: batch.startCode.replace(/\d{9}$/, String(used + qty).padStart(9, '0')),
      printNode: 'PRINT-SZ-FAC01',
      operator: user?.userName || '仓库管理员',
      operatorRole: PlatformRole.WAREHOUSE,
    });
    message.success(`✅ 补打完成：${qty} 张标签已发送至打印机`);
    setSelectedMaterial('');
    setReprintQty(0);
  };

  const border = (s: LabelStatus) =>
    s === LabelStatus.NOT_LABELED ? '#D97706' : s === LabelStatus.LABELED ? '#16A34A' : '#ED6A0C';
  const icon = (s: LabelStatus) =>
    s === LabelStatus.NOT_LABELED ? '⚠️' : s === LabelStatus.LABELED ? '✅' : '🔄';

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-header__title">🖨️ 标签打印工作台</h2>
          <p className="page-header__sub">到货批次补贴标 · 破损/脱落标签补打</p>
        </div>
      </div>

      {/* 统计卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {[
          { label: '到货批次', value: batches.length, color: '#ED6A0C' },
          { label: '已贴标批次', value: batches.filter(b => b.labelStatus === LabelStatus.LABELED).length, color: '#16A34A' },
          { label: '今日补贴标', value: `${stats.rate.toFixed(1)}%`, color: Number(stats.rate) > 10 ? '#E11D48' : '#16A34A', sub: `${stats.todayCount} 个` },
        ].map((s, i) => (
          <Col key={i} xs={24} sm={8}>
            <div className="stat-card">
              <div className="stat-card__accent" style={{ background: s.color }} />
              <div className="stat-card__body">
                <div className="stat-card__value" style={{ color: s.color }}>{s.value}</div>
                <div className="stat-card__label">{s.label}{s.sub && <span style={{ marginLeft: 6 }}>({s.sub})</span>}</div>
              </div>
            </div>
          </Col>
        ))}
      </Row>

      {/* 手动补打区域 */}
      <div style={{
        background: '#fff', borderRadius: 10, border: '1px solid #E8E8E8',
        padding: '20px 24px', marginBottom: 20,
      }}>
        <Text strong style={{ fontSize: 14, display: 'block', marginBottom: 16 }}>
          <PrinterOutlined style={{ color: '#ED6A0C', marginRight: 8 }} />
          手动补打标签
        </Text>
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 12 }}>
          适用于标签脱落、损坏、丢失等情况的补打操作
        </Text>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 280px' }}>
            <Text style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>选择物料</Text>
            <Select
              size="middle" placeholder="搜索物料名称或编码..." showSearch style={{ width: '100%' }}
              value={selectedMaterial || undefined}
              onChange={(v) => setSelectedMaterial(v || '')}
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
          <Button type="primary" icon={<PrinterOutlined />} size="middle" onClick={handleManualReprint}>
            补打标签
          </Button>
        </div>
      </div>

      {/* 到货批次列表 */}
      <Text type="secondary" style={{ display: 'block', marginBottom: 14, fontSize: 13 }}>📦 到货批次 · {batches.length} 批</Text>

      {batches.map((b) => (
        <div key={b.batchId} className="po-card">
          <div className="po-card__header">
            <Space size={14}>
              <span style={{ fontSize: 18 }}>{icon(b.labelStatus)}</span>
              <Text strong style={{ fontSize: 15 }}>{b.batchId}</Text>
              <Text>{b.materialName}</Text>
              <Tag>×{b.quantity}</Tag>
            </Space>
            <Space>
              {b.labelStatus !== LabelStatus.LABELED && (
                <Button type="primary" icon={<PrinterOutlined />} onClick={() => setSubsidy({ open: true, batchId: b.batchId, name: b.materialName, code: b.materialCode, max: b.quantity - b.labeledCount })}>
                  {b.labelStatus === LabelStatus.NOT_LABELED ? '打印补贴标' : `补打 ${b.quantity - b.labeledCount} 个`}
                </Button>
              )}
              {b.labeledCount > 0 && (
                <Button icon={<SearchOutlined />} onClick={() => message.success(`${b.batchId} 核验通过`)}>扫码核验</Button>
              )}
            </Space>
          </div>
          <div className="po-card__body">
            <Space wrap size={12}>
              <Text type="secondary" style={{ fontSize: 12 }}>供应商: {b.supplierName}</Text>
              <Text type="secondary" style={{ fontSize: 12 }}>到货: {b.arrivedAt.slice(11, 16)}</Text>
              <Text type="secondary" style={{ fontSize: 12 }}>贴标: {b.labeledCount}/{b.quantity}</Text>
              {b.labelStatus === LabelStatus.NOT_LABELED && <Tag color="error">❌ 未贴标</Tag>}
              {b.labelStatus === LabelStatus.LABELED && <Tag color="success">✅ 已贴标</Tag>}
              {b.labelStatus === LabelStatus.PARTIAL && <Tag color="warning">⚠️ 部分贴标</Tag>}
            </Space>
          </div>
        </div>
      ))}

      <div style={{ marginTop: 16, padding: '10px 16px', background: '#FAFAFA', borderRadius: 8, border: '1px solid #F0F0F0' }}>
        <Text type="secondary" style={{ fontSize: 12 }}>📊 今日汇总: 到货 {batches.length} 批 · 补贴标 {stats.todayCount} 个（{stats.rate.toFixed(1)}%）</Text>
      </div>

      <SubsidyPrintModal
        open={subsidy.open}
        onCancel={() => setSubsidy({ open: false, batchId: '', name: '', code: '', max: 0 })}
        onConfirm={handleConfirm}
        materialName={subsidy.name}
        materialCode={subsidy.code}
        maxQuantity={subsidy.max}
        defaultReason={SubsidyReason.NOT_LABELED}
      />
    </div>
  );
}
