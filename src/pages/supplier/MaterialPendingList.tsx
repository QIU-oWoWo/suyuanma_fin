import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button, Space, Typography, Card, Table, Tag, Modal, Descriptions, Input, Select, message, Alert, Popconfirm,
} from 'antd';
import {
  PrinterOutlined, PlusOutlined,
} from '@ant-design/icons';
import { useSegmentStore } from '../../store/segmentStore';
import { usePrintStore } from '../../store/printStore';
import { usePermission } from '../../store/authStore';
import { AllocationMethod, SegmentApplyStatus, SegmentApplication, PlatformRole } from '../../types';

const { Title, Text } = Typography;
const SUPPLIER_REASONS = ['损耗补充', '补打需要', '标签损坏', '其他'];

interface POSubRow {
  purchaseOrderNo: string;
  supplierName: string;
  materialCode: string;
  totalCodes: number;
  usedCount: number;
  available: number;
  done: boolean;
  createdAt: string;
}

interface MaterialRow {
  materialCode: string;
  materialName: string;
  totalNeeded: number;
  totalPrinted: number;
  totalAvail: number;
  done: boolean;
  poDetails: POSubRow[];
  hasSupplement: boolean;
  supplementAvail: number;
  supplementUsed: number;
}

export default function MaterialPendingList() {
  const navigate = useNavigate();
  const { user } = usePermission();
  const { purchaseOrders, segmentBatches, applications, submitApplication, resubmitApplication, withdrawApplication } = useSegmentStore();
  const { printTasks } = usePrintStore();
  const supplierCode = user?.supplierCode || '000002';

  // ========== 物料维度数据 ==========
  const materialData = useMemo<MaterialRow[]>(() => {
    const materialMap = new Map<string, MaterialRow>();

    // 从PO的SYNC_WITH_PO批次聚合
    purchaseOrders
      .filter(p => p.supplierCode === supplierCode && p.allocationMethod === AllocationMethod.SYNC_WITH_PO)
      .forEach(po => {
        const batches = segmentBatches.filter(b => b.purchaseOrderNo === po.purchaseOrderNo);
        po.items.filter(i => i.needsTraceCode).forEach(item => {
          const batch = batches.find(b => b.materialCode === item.materialCode);
          const totalCodes = batch?.totalCount || 0;
          const usedCount = batch?.usedCount || 0;
          const available = totalCodes - usedCount;
          const done = totalCodes > 0 && usedCount >= totalCodes;

          if (!materialMap.has(item.materialCode)) {
            materialMap.set(item.materialCode, {
              materialCode: item.materialCode,
              materialName: item.materialName,
              totalNeeded: 0,
              totalPrinted: 0,
              totalAvail: 0,
              done: true,
              poDetails: [],
              hasSupplement: false,
              supplementAvail: 0,
              supplementUsed: 0,
            });
          }
          const m = materialMap.get(item.materialCode)!;
          m.poDetails.push({
            purchaseOrderNo: po.purchaseOrderNo,
            supplierName: po.supplierName,
            materialCode: item.materialCode,
            totalCodes,
            usedCount,
            available,
            done,
            createdAt: po.createdAt,
          });
        });
      });

    // 补号批次
    segmentBatches
      .filter(b => !b.purchaseOrderNo && b.supplierCode === supplierCode)
      .forEach(b => {
        if (!materialMap.has(b.materialCode)) {
          materialMap.set(b.materialCode, {
            materialCode: b.materialCode,
            materialName: purchaseOrders.flatMap(p => p.items).find(i => i.materialCode === b.materialCode)?.materialName || b.materialCode,
            totalNeeded: 0,
            totalPrinted: 0,
            totalAvail: 0,
            done: true,
            poDetails: [],
            hasSupplement: true,
            supplementAvail: 0,
            supplementUsed: 0,
          });
        }
        const m = materialMap.get(b.materialCode)!;
        m.hasSupplement = true;
        m.supplementAvail += b.totalCount - b.usedCount;
        m.supplementUsed += b.usedCount;
      });

    // 汇总
    materialMap.forEach(m => {
      m.totalNeeded = m.poDetails.reduce((s, d) => s + d.totalCodes, 0);
      m.totalPrinted = m.poDetails.reduce((s, d) => s + d.usedCount, 0) + m.supplementUsed;
      m.totalAvail = m.totalNeeded - m.totalPrinted + m.supplementAvail;
      m.done = m.poDetails.every(d => d.done) && (!m.hasSupplement || m.supplementAvail === 0);
    });

    // 按供需缺口排序
    return Array.from(materialMap.values())
      .filter(m => m.poDetails.length > 0 || m.hasSupplement)
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return b.totalNeeded - a.totalNeeded;
      });
  }, [purchaseOrders, segmentBatches, supplierCode]);

  // ========== 号段不足预警 ==========
  const materialShortages = useMemo(() => {
    return materialData
      .filter(m => m.totalAvail < m.totalNeeded)
      .map(m => ({
        materialCode: m.materialCode,
        materialName: m.materialName,
        needed: m.totalNeeded,
        available: m.totalAvail,
        shortfall: m.totalNeeded - m.totalAvail,
      }));
  }, [materialData]);

  // ========== 号段申请记录 ==========
  const myApplications = useMemo(() => {
    return applications
      .filter(a => a.supplierCode === supplierCode)
      .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  }, [applications, supplierCode]);

  // ========== 申请弹窗 ==========
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyMaterial, setApplyMaterial] = useState('');
  const [applyQty, setApplyQty] = useState(0);
  const [applyReason, setApplyReason] = useState('');

  const supplierMaterialOptions = useMemo(() => {
    return materialData.map(m => ({
      value: m.materialCode,
      label: `${m.materialName}（${m.materialCode}）`,
    }));
  }, [materialData]);

  const handleSubmitApply = () => {
    if (!applyMaterial) { message.warning('请选择物料'); return; }
    if (applyQty <= 0) { message.warning('请输入申请数量'); return; }
    if (!applyReason) { message.warning('请选择申请理由'); return; }
    const mat = materialData.find(m => m.materialCode === applyMaterial);
    submitApplication({
      purchaseOrderNo: '',
      materialCode: applyMaterial,
      materialName: mat?.materialName || applyMaterial,
      supplierCode,
      supplierName: user?.supplierName || '',
      quantity: applyQty,
      reason: applyReason,
      applicantId: user?.userId || supplierCode,
      appliedAt: new Date().toISOString(),
    });
    message.success('号段申请已提交，等待管理员审批');
    setApplyOpen(false);
    setApplyMaterial('');
  };

  // ========== 重提弹窗 ==========
  const [resubmitTarget, setResubmitTarget] = useState<SegmentApplication | null>(null);
  const [resubmitQty, setResubmitQty] = useState(0);
  const [resubmitReason, setResubmitReason] = useState('');

  const handleSubmitResubmit = () => {
    if (!resubmitTarget) return;
    if (resubmitQty <= 0) { message.warning('请输入申请数量'); return; }
    if (!resubmitReason) { message.warning('请选择申请理由'); return; }
    resubmitApplication(resubmitTarget.applicationId, resubmitQty, resubmitReason);
    message.success('申请已重新提交，等待管理员审批');
    setResubmitTarget(null);
  };

  // ========== PO子表列 ==========
  const poColumns = [
    {
      title: '采购单号', dataIndex: 'purchaseOrderNo', width: 150,
      render: (v: string) => <span className="mono" style={{ fontSize: 12, fontWeight: 600 }}>{v}</span>,
    },
    {
      title: '打印进度', key: 'progress', width: 200,
      render: (_: any, r: POSubRow) => {
        const pct = r.totalCodes > 0 ? Math.round((r.usedCount / r.totalCodes) * 100) : 0;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 80, height: 6, borderRadius: 3, background: '#F0F0F0', overflow: 'hidden', flexShrink: 0 }}>
              <div style={{
                height: '100%', borderRadius: 3,
                background: r.done ? '#16A34A' : r.available === 0 ? '#DC2626' : '#ED6A0C',
                width: `${pct}%`, transition: 'width 0.3s',
              }} />
            </div>
            <Text style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
              <Text strong style={{ color: r.done ? '#16A34A' : '#ED6A0C' }}>{r.usedCount}</Text>
              <Text type="secondary">/{r.totalCodes}</Text>
              <Text style={{ margin: '0 4px', color: '#D9D9D9' }}>·</Text>
              <Text style={{ color: r.available > 0 ? '#16A34A' : '#DC2626', fontSize: 11 }}>余{r.available}</Text>
            </Text>
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>物料待打印</Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            按物料聚合追踪码段打印进度，展开查看各采购单详情
          </Text>
        </div>
        <Button icon={<PlusOutlined />} onClick={() => { setApplyMaterial(''); setApplyQty(0); setApplyReason(''); setApplyOpen(true); }}>
          号段申请
        </Button>
      </div>

      {/* ===== 号段不足预警 ===== */}
      {materialShortages.length > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16, borderRadius: 8 }}
          message={
            <Space direction="vertical" size={2}>
              <Text strong style={{ fontSize: 13 }}>号段不足预警</Text>
              {materialShortages.map(s => (
                <Text key={s.materialCode} style={{ fontSize: 12 }}>
                  🏷️ {s.materialName}：需求 <Text strong>{s.needed}</Text> 个，可用仅 <Text strong style={{ color: '#DC2626' }}>{s.available}</Text> 个，缺口 <Text strong style={{ color: '#DC2626' }}>{s.shortfall}</Text> 个
                </Text>
              ))}
            </Space>
          }
        />
      )}

      {/* ===== 物料列表 ===== */}
      <Card
        title={<Text strong style={{ fontSize: 16 }}>物料待打印（{materialData.length} 种物料）</Text>}
        style={{ borderRadius: 10, marginBottom: 24 }}
      >
        <Table
          dataSource={materialData}
          rowKey="materialCode"
          size="middle"
          scroll={{ x: 800 }}
          pagination={false}
          expandable={{
            defaultExpandAllRows: false,
            expandedRowRender: (r) => (
              <div>
                <Table
                  dataSource={r.poDetails.filter(d => !d.done)}
                  rowKey="purchaseOrderNo"
                  size="small"
                  pagination={false}
                  columns={poColumns}
                  style={{ marginBottom: r.hasSupplement ? 8 : 0 }}
                />
                {r.hasSupplement && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 16px', background: '#FFF4EC', borderRadius: 6 }}>
                    <Space size={8}>
                      <Tag color="orange" style={{ fontSize: 11 }}>补号</Tag>
                      <Text style={{ fontSize: 12 }}>可用 {r.supplementAvail} 个 · 已用 {r.supplementUsed} 个</Text>
                    </Space>
                    <Button size="small" icon={<PlusOutlined />}
                      style={{ color: '#D97706', borderColor: '#FDE68A' }}
                      onClick={() => { setApplyMaterial(r.materialCode); setApplyQty(Math.max(1, r.totalNeeded - r.totalAvail)); setApplyReason(''); setApplyOpen(true); }}>
                      申请补号
                    </Button>
                  </div>
                )}
              </div>
            ),
          }}
          columns={[
            {
              title: '物料', key: 'info', width: 240,
              render: (_: any, r: MaterialRow) => (
                <Space direction="vertical" size={1}>
                  <Text strong style={{ fontSize: 14 }}>🏷️ {r.materialName}</Text>
                  <Text style={{ fontSize: 11, color: '#8C8C8C' }}>{r.poDetails.length} 个采购单{r.hasSupplement ? ' + 补号' : ''}</Text>
                </Space>
              ),
            },
            {
              title: '汇总进度', key: 'summary', width: 240,
              render: (_: any, r: MaterialRow) => {
                const pct = r.totalNeeded > 0 ? Math.round((r.totalPrinted / r.totalNeeded) * 100) : 0;
                return (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 100, height: 8, borderRadius: 4, background: '#F0F0F0', overflow: 'hidden' }}>
                      <div style={{
                        height: '100%', borderRadius: 4,
                        background: r.done ? '#16A34A' : '#ED6A0C',
                        width: `${Math.min(pct, 100)}%`, transition: 'width 0.3s',
                      }} />
                    </div>
                    <Space direction="vertical" size={0}>
                      <Text style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                        <Text strong style={{ color: '#ED6A0C' }}>{r.totalPrinted.toLocaleString()}</Text>
                        <Text type="secondary">/{r.totalNeeded.toLocaleString()}</Text>
                      </Text>
                      <Text style={{ fontSize: 11, color: r.totalAvail >= r.totalNeeded ? '#16A34A' : '#DC2626' }}>
                        可用 {r.totalAvail.toLocaleString()}
                      </Text>
                    </Space>
                  </div>
                );
              },
            },
            {
              title: '状态', key: 'status', width: 80, align: 'center' as const,
              render: (_: any, r: MaterialRow) =>
                r.totalAvail >= r.totalNeeded
                  ? <Tag color="success" style={{ fontSize: 12 }}>充足</Tag>
                  : <Tag color="error" style={{ fontSize: 12 }}>不充足</Tag>,
            },
            {
              title: '操作', key: 'action', width: 120,
              render: (_: any, r: MaterialRow) => (
                <Space size={4}>
                  {!r.done && (
                    <Button size="small" type="primary" icon={<PrinterOutlined />}
                      onClick={() => {
                        const first = r.poDetails.find(d => !d.done);
                        if (first) navigate(`/supplier/print-center?po=${first.purchaseOrderNo}`);
                      }}>
                      打印
                    </Button>
                  )}
                </Space>
              ),
            },
          ]}
        />
      </Card>

      {/* ===== 号段申请记录 ===== */}
      {myApplications.length > 0 && (
        <Card style={{ borderRadius: 10, marginTop: 24 }}>
          <Text strong style={{ fontSize: 16, display: 'block', marginBottom: 16 }}>📝 号段申请记录</Text>
          <Table
            dataSource={myApplications}
            rowKey="applicationId"
            size="small"
            pagination={{ defaultPageSize: 10, showTotal: (t: number) => `共 ${t} 条` }}
            scroll={{ x: 'max-content' }}
            expandable={{
              rowExpandable: (r) => r.history && r.history.length > 0,
              expandedRowRender: (r) => (
                <div style={{ padding: '4px 0' }}>
                  <Text type="secondary" style={{ fontSize: 11, marginBottom: 4, display: 'block' }}>提交历史</Text>
                  {r.history.map((h, i) => (
                    <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '2px 0', fontSize: 11 }}>
                      <Tag color="default" style={{ fontSize: 10 }}>第{i + 1}次</Tag>
                      <Text>数量 <Text strong>{h.quantity}</Text></Text>
                      <Text type="secondary">理由: {h.reason}</Text>
                      <Tag color={h.status === 'REJECTED' ? 'error' : 'success'} style={{ fontSize: 10 }}>
                        {h.status === 'REJECTED' ? '已驳回' : '已通过'}
                      </Tag>
                      {h.approverComment && <Text type="secondary">意见: {h.approverComment}</Text>}
                    </div>
                  ))}
                </div>
              ),
            }}
            columns={[
              { title: '申请单号', dataIndex: 'applicationId', width: 100, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
              { title: '物料', dataIndex: 'materialName', width: 180, ellipsis: true, render: (v: string) => <Text style={{ fontSize: 13 }}>{v}</Text> },
              { title: '数量', dataIndex: 'quantity', width: 70, align: 'right' as const, render: (v: number) => <Text strong style={{ fontSize: 13 }}>{v}</Text> },
              { title: '理由', dataIndex: 'reason', width: 130, ellipsis: true, render: (v: string) => <Text style={{ fontSize: 12, color: '#595959' }}>{v}</Text> },
              {
                title: '状态', dataIndex: 'status', width: 80, align: 'center',
                render: (s: SegmentApplyStatus) => {
                  const m: Record<string, { c: string; t: string }> = {
                    PENDING: { c: 'warning', t: '待审批' }, APPROVED: { c: 'success', t: '已通过' },
                    REJECTED: { c: 'error', t: '已驳回' }, WITHDRAWN: { c: 'default', t: '已撤回' },
                  };
                  return <Tag color={m[s]?.c} style={{ fontSize: 12, margin: 0 }}>{m[s]?.t}</Tag>;
                },
              },
              { title: '重提', dataIndex: 'resubmitCount', width: 60, align: 'center', render: (v: number) => v > 0 ? <Text style={{ fontSize: 12, color: '#D97706', fontWeight: 600 }}>{v} 次</Text> : <Text type="secondary" style={{ fontSize: 12 }}>—</Text> },
              {
                title: '驳回意见', dataIndex: 'approverComment', width: 140, ellipsis: true,
                render: (v: string, r: SegmentApplication) =>
                  r.status === SegmentApplyStatus.REJECTED && v ? <Text style={{ fontSize: 12, color: '#DC2626' }}>{v}</Text> : <Text type="secondary" style={{ fontSize: 12 }}>—</Text>,
              },
              { title: '时间', dataIndex: 'appliedAt', width: 85, align: 'center', render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t?.slice(5, 10)}</Text> },
              {
                title: '操作', key: 'actions', width: 160, fixed: 'right' as const,
                render: (_: any, r: SegmentApplication) => {
                  if (r.status === SegmentApplyStatus.PENDING) {
                    return (
                      <Popconfirm title="确认撤回此申请？" onConfirm={() => { withdrawApplication(r.applicationId); message.success('申请已撤回'); }}>
                        <Button size="small" danger>撤回</Button>
                      </Popconfirm>
                    );
                  }
                  if (r.status === SegmentApplyStatus.REJECTED && r.resubmitCount < 1) {
                    return <Button size="small" type="primary" onClick={() => { setResubmitTarget(r); setResubmitQty(r.quantity); setResubmitReason(r.reason); }}>修改并重新提交</Button>;
                  }
                  if (r.status === SegmentApplyStatus.REJECTED && r.resubmitCount >= 1) {
                    return <Text type="danger" style={{ fontSize: 12 }}>请联系管理员</Text>;
                  }
                  return <Text type="secondary" style={{ fontSize: 12 }}>—</Text>;
                },
              },
            ] as any}
          />
        </Card>
      )}

      {/* ===== 号段申请弹窗 ===== */}
      <Modal title="号段申请" open={applyOpen} onCancel={() => setApplyOpen(false)} onOk={handleSubmitApply}
        okText="提交申请" okButtonProps={{ disabled: !applyMaterial || applyQty <= 0 || !applyReason }} width={480}>
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <div>
            <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>物料编码</Text>
            <Select showSearch placeholder="搜索并选择物料..." style={{ width: '100%' }}
              value={applyMaterial || undefined} onChange={(v) => {
                setApplyMaterial(v);
                const m = materialData.find(x => x.materialCode === v);
                if (m) setApplyQty(Math.max(1, m.totalNeeded - m.totalAvail));
              }}
              options={supplierMaterialOptions}
              filterOption={(input, option) => (option?.label as string || '').toLowerCase().includes(input.toLowerCase())} />
            {applyMaterial && (() => {
              const m = materialData.find(x => x.materialCode === applyMaterial);
              return <Text type="secondary" style={{ fontSize: 11, display: 'block', marginTop: 4 }}>需求 {m?.totalNeeded || 0} 个 · 可用 {m?.totalAvail || 0} 个</Text>;
            })()}
          </div>
          <div>
            <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>申请数量</Text>
            <Input type="number" value={applyQty} min={1} onChange={(e) => setApplyQty(parseInt(e.target.value) || 0)} />
          </div>
          <div>
            <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>申请理由</Text>
            <Space wrap size={[8, 8]}>
              {SUPPLIER_REASONS.map(r => (
                <Tag key={r} style={{ cursor: 'pointer', padding: '4px 12px' }} color={applyReason === r ? 'orange' : 'default'} onClick={() => setApplyReason(r)}>{r}</Tag>
              ))}
            </Space>
          </div>
        </Space>
      </Modal>

      {/* ===== 重提弹窗 ===== */}
      <Modal title="修改并重新提交申请" open={!!resubmitTarget} onCancel={() => setResubmitTarget(null)}
        onOk={handleSubmitResubmit} okText="重新提交" okButtonProps={{ disabled: resubmitQty <= 0 || !resubmitReason }} width={480}>
        {resubmitTarget && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="申请单号"><span className="mono">{resubmitTarget.applicationId}</span></Descriptions.Item>
              <Descriptions.Item label="物料">{resubmitTarget.materialName}</Descriptions.Item>
            </Descriptions>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>申请数量</Text>
              <Input type="number" value={resubmitQty} min={1} onChange={(e) => setResubmitQty(parseInt(e.target.value) || 0)} />
            </div>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>申请理由</Text>
              <Space wrap size={[8, 8]}>
                {SUPPLIER_REASONS.map(r => (
                  <Tag key={r} style={{ cursor: 'pointer', padding: '4px 12px' }} color={resubmitReason === r ? 'orange' : 'default'} onClick={() => setResubmitReason(r)}>{r}</Tag>
                ))}
              </Space>
            </div>
          </Space>
        )}
      </Modal>
    </div>
  );
}
