import React from 'react';
import { Descriptions, Button, Tag, Space, Typography, Row, Col, message, Breadcrumb, Table, Divider, Modal } from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import { PrinterOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useSegmentStore } from '../../store/segmentStore';
import { usePrintStore } from '../../store/printStore';
import PrintConfirmModal from '../../components/PrintConfirmModal';
import { AllocationMethod, ALLOCATION_METHOD_LABELS, PlatformRole, PrintMethod, POItem } from '../../types';

const { Title, Text } = Typography;

export default function PODetail() {
  const { poNo } = useParams<{ poNo: string }>();
  const navigate = useNavigate();
  const { purchaseOrders, segmentBatches, updateAllocationMethod } = useSegmentStore();
  const { createPrintTask } = usePrintStore();
  const [printModal, setPrintModal] = React.useState<{ open: boolean; materialCode: string; materialName: string; maxQty: number }>({ open: false, materialCode: '', materialName: '', maxQty: 0 });
  const [supplierPrintOpen, setSupplierPrintOpen] = React.useState(false);

  const po = purchaseOrders.find((p) => p.purchaseOrderNo === poNo);
  if (!po) return (
    <div style={{ textAlign: 'center', padding: 80, background: '#fff', borderRadius: 10 }}>
      <Text type="secondary">采购单 {poNo} 不存在</Text><br />
      <Button type="link" onClick={() => navigate('/admin/workspace')}>返回工作台</Button>
    </div>
  );

  const handleAllocate = (method: AllocationMethod) => {
    if (method === AllocationMethod.SELF_PRINT_SHIP && po.allocationMethod === AllocationMethod.SYNC_WITH_PO) { message.warning('已同步给供应商的码段不可改为自行打印'); return; }
    if (method === AllocationMethod.SYNC_WITH_PO) {
      setSupplierPrintOpen(true);
      return;
    }
    updateAllocationMethod(po.purchaseOrderNo, method);
    message.success(`交付方式 → ${ALLOCATION_METHOD_LABELS[method]}`);
  };

  const confirmSupplierPrint = () => {
    updateAllocationMethod(po.purchaseOrderNo, AllocationMethod.SYNC_WITH_PO);
    message.success(`PO ${po.purchaseOrderNo} 码段已生成，已同步至供应商门户`);
    setSupplierPrintOpen(false);
  };

  const handlePrintConfirm = (qty: number) => {
    const batch = segmentBatches.find(sb => sb.purchaseOrderNo === po.purchaseOrderNo && sb.materialCode === printModal.materialCode);
    if (!batch) return;
    createPrintTask({ printMethod: PrintMethod.BY_PO, purchaseOrderNo: po.purchaseOrderNo, materialCode: printModal.materialCode, materialName: printModal.materialName, quantity: qty, startCode: batch.startCode.replace(/\d{9}$/, '000000001'), endCode: batch.startCode.replace(/\d{9}$/, String(qty).padStart(9, '0')), printNode: 'PRINT-SZ-FAC01', operator: '赵六', operatorRole: PlatformRole.ADMIN });
    message.success(`打印任务已创建：${qty}张`);
    setPrintModal({ open: false, materialCode: '', materialName: '', maxQty: 0 });
  };

  const itemCols: any[] = [
    { title: '物料编码', dataIndex: 'materialCode', width: 160, render: (v: string) => <span className="mono">{v}</span> },
    { title: '物料名称', dataIndex: 'materialName', render: (v: string, r: POItem) => <Space>{r.needsTraceCode && <span style={{ color: '#ED6A0C' }}>🏷️</span>}<Text strong>{v}</Text></Space> },
    { title: '采购数量', dataIndex: 'quantity', width: 100, align: 'right' as const },
    { title: '溯源码', dataIndex: 'needsTraceCode', width: 100, render: (v: boolean) => v ? <Tag color="orange">需要</Tag> : <Tag color="default">不需要</Tag> },
    { title: '关联号段', key: 'segment', width: 260, render: (_: any, item: POItem) => {
      if (!item.needsTraceCode) return <Text type="secondary">—</Text>;
      const batch = segmentBatches.find(sb => sb.purchaseOrderNo === po.purchaseOrderNo && sb.materialCode === item.materialCode);
      if (!batch) return <Tag>暂无关联数据</Tag>;
      return (
        <Space direction="vertical" size={0}>
          <span className="mono" style={{ fontSize: 11, color: '#595959' }}>{batch.startCode.slice(-12)} ~ {batch.endCode.slice(-12)}</span>
          <Text type="secondary" style={{ fontSize: 11 }}>共 {batch.totalCount.toLocaleString()} 个</Text>
        </Space>
      );
    }},
    { title: '操作', key: 'actions', width: 100, render: (_: any, item: POItem) => {
      if (!item.needsTraceCode) return null;
      const batch = segmentBatches.find(sb => sb.purchaseOrderNo === po.purchaseOrderNo && sb.materialCode === item.materialCode);
      return batch ? <Button size="small" type="primary" icon={<PrinterOutlined />} onClick={() => setPrintModal({ open: true, materialCode: item.materialCode, materialName: item.materialName, maxQty: batch.totalCount })}>打印</Button> : null;
    }},
  ];

  return (
    <div>
      <Breadcrumb style={{ marginBottom: 12 }} items={[{ title: <a onClick={() => navigate('/admin/workspace')}>工作台</a> }, { title: `${po.purchaseOrderNo} 处理` }]} />

      <div className="page-header">
        <div>
          <h2 className="page-header__title">{po.purchaseOrderNo} 处理</h2>
          <p className="page-header__sub">{po.supplierName} · {po.createdAt.slice(0, 10)} · 共 {po.totalQuantity} 件（{po.traceableItemCount} 类物料需溯源码）</p>
        </div>
      </div>

      <Row gutter={20}>
        {/* Left: PO Info + Items Table */}
        <Col xs={24} lg={17}>
          <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #F0F0F0', padding: '20px 24px', marginBottom: 20 }}>
            <Text strong style={{ fontSize: 14, display: 'block', marginBottom: 16 }}>📋 物料明细</Text>
            <Text type="secondary" style={{ display: 'block', marginBottom: 12, fontSize: 12 }}>以下为采购单关联的物料及对应码段，可在右侧选择交付方式后打印。</Text>
            <Table dataSource={po.items} columns={itemCols} rowKey="materialCode" pagination={false} size="middle" />
          </div>
        </Col>

        {/* Right: Delivery & Print */}
        <Col xs={24} lg={7}>
          <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #F0F0F0', padding: '20px 24px', marginBottom: 20 }}>
            <Text strong style={{ fontSize: 14, display: 'block', marginBottom: 12 }}>⚡ 交付方式</Text>
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 12 }}>码段由系统自动生成，您只需选择如何交付给供应商。</Text>

            <Space direction="vertical" style={{ width: '100%' }} size={10}>
              <Button block type={po.allocationMethod === AllocationMethod.SYNC_WITH_PO ? 'primary' : 'default'}
                onClick={() => handleAllocate(AllocationMethod.SYNC_WITH_PO)}>
                🔄 随PO同步至供应商门户
              </Button>
              <Button block type={po.allocationMethod === AllocationMethod.SELF_PRINT_SHIP ? 'primary' : 'default'}
                onClick={() => handleAllocate(AllocationMethod.SELF_PRINT_SHIP)}>
                🖨️ 自行打印后快递标签
              </Button>
              <Button block type={po.allocationMethod === AllocationMethod.WAREHOUSE_INSPECTION ? 'primary' : 'default'}
                onClick={() => handleAllocate(AllocationMethod.WAREHOUSE_INSPECTION)}>
                📦 库管到货查验贴标
              </Button>
            </Space>

            <Divider style={{ margin: '16px 0' }} />

            <Descriptions column={1} size="small">
              <Descriptions.Item label="供应商">{po.supplierName}</Descriptions.Item>
              <Descriptions.Item label="PO日期">{po.createdAt.slice(0, 10)}</Descriptions.Item>
              <Descriptions.Item label="总数量">{po.totalQuantity}</Descriptions.Item>
              <Descriptions.Item label="需溯源码">{po.traceableQuantity} 件</Descriptions.Item>
              <Descriptions.Item label="当前方式">
                {po.allocationMethod === AllocationMethod.UNALLOCATED ? <Tag color="warning">待选择</Tag> :
                 po.allocationMethod === AllocationMethod.SYNC_WITH_PO ? <Tag color="processing">随PO同步</Tag> :
                 po.allocationMethod === AllocationMethod.WAREHOUSE_INSPECTION ? <Tag color="success">库管到货查验贴标</Tag> :
                 <Tag>自行打印快递</Tag>}
              </Descriptions.Item>
            </Descriptions>
          </div>
        </Col>
      </Row>

      {printModal.open && (() => {
        const batch = segmentBatches.find(sb => sb.purchaseOrderNo === po.purchaseOrderNo && sb.materialCode === printModal.materialCode);
        if (!batch) return null;
        return <PrintConfirmModal open={printModal.open} onCancel={() => setPrintModal({ open: false, materialCode: '', materialName: '', maxQty: 0 })} onConfirm={handlePrintConfirm} materialName={printModal.materialName} materialCode={printModal.materialCode} maxQuantity={printModal.maxQty} startCode={batch.startCode.replace(/\d{9}$/, '000000001')} endCode={batch.endCode} />;
      })()}

      {/* ===== 供应商打印确认弹窗 ===== */}
      <Modal
        title="确认发送至供应商"
        open={supplierPrintOpen}
        onCancel={() => setSupplierPrintOpen(false)}
        onOk={confirmSupplierPrint}
        okText="确认生成码段并发送"
        cancelText="取消"
        width={520}
      >
        <Descriptions column={2} bordered size="small" style={{ marginBottom: 16 }}>
          <Descriptions.Item label="采购单号">
            <span className="mono" style={{ fontWeight: 600 }}>{po.purchaseOrderNo}</span>
          </Descriptions.Item>
          <Descriptions.Item label="供应商">{po.supplierName}</Descriptions.Item>
          <Descriptions.Item label="总数量">{po.totalQuantity} 件</Descriptions.Item>
          <Descriptions.Item label="需溯源码">{po.traceableQuantity} 件</Descriptions.Item>
        </Descriptions>

        <Text strong style={{ display: 'block', marginBottom: 8, fontSize: 13 }}>📋 物料清单</Text>
        <div style={{ background: '#FAFBFC', borderRadius: 6, padding: '8px 12px', marginBottom: 12 }}>
          {po.items.filter(i => i.needsTraceCode).map((item) => (
            <div key={item.materialCode} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #F0F0F0' }}>
              <Space size={4}>
                <span style={{ color: '#ED6A0C' }}>🏷️</span>
                <Text style={{ fontSize: 13 }}>{item.materialName.length > 16 ? item.materialName.slice(0, 16) + '...' : item.materialName}</Text>
              </Space>
              <Text strong>× {item.quantity}</Text>
            </div>
          ))}
        </div>

        <div style={{ background: '#FFF4EC', borderRadius: 8, border: '1px solid #FDD4B0', padding: '12px 16px' }}>
          <Space direction="vertical" size={4}>
            <Text style={{ fontSize: 13 }}>
              确认后将自动生成 <Text strong style={{ color: '#ED6A0C', fontSize: 16 }}>{po.traceableQuantity.toLocaleString()}</Text> 个码段
            </Text>
            <Text type="secondary" style={{ fontSize: 12 }}>码段将随采购单同步至供应商门户，供应商可在其工作台中打印标签。</Text>
          </Space>
        </div>
      </Modal>
    </div>
  );
}
