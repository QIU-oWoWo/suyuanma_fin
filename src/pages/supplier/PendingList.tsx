import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button, Space, Typography, Card, Table, Tag, Modal, Descriptions, Input, Select, message, Tabs, Alert, Popconfirm,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PrinterOutlined, PlusOutlined,
} from '@ant-design/icons';
import { useSegmentStore } from '../../store/segmentStore';
import { usePrintStore } from '../../store/printStore';
import { usePermission } from '../../store/authStore';
import { AllocationMethod, PrintTaskStatus, POItem, PlatformRole, SegmentApplyStatus, SegmentApplication } from '../../types';

const { Title, Text } = Typography;

const SUPPLIER_REASONS = ['损耗补充', '补打需要', '标签损坏', '其他'];

interface MaterialProgress {
  materialCode: string;
  materialName: string;
  totalCodes: number;
  usedCount: number;
  available: number;
  done: boolean;
}

interface PORow {
  purchaseOrderNo: string;
  supplierName: string;
  materials: MaterialProgress[];
  traceableQuantity: number;
  createdAt: string;
  items: POItem[];
  status: string;
  totalQuantity: number;
}

export default function SupplierPendingList() {
  const navigate = useNavigate();
  const { user } = usePermission();
  const { purchaseOrders, segmentBatches, applications, submitApplication, resubmitApplication, withdrawApplication } = useSegmentStore();
  const { printTasks } = usePrintStore();

  const supplierCode = user?.supplierCode || '000002';

  // 号段申请弹窗（不关联采购单）
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyMaterial, setApplyMaterial] = useState('');
  const [applyQty, setApplyQty] = useState(0);
  const [applyReason, setApplyReason] = useState('');

  // 该供应商所有可申请的物料选项
  const supplierMaterialOptions = useMemo(() => {
    const seen = new Set<string>();
    const options: { value: string; label: string }[] = [];
    purchaseOrders
      .filter((p) => p.supplierCode === supplierCode && p.allocationMethod === AllocationMethod.SYNC_WITH_PO)
      .forEach((po) => {
        po.items.filter((i) => i.needsTraceCode).forEach((item) => {
          if (!seen.has(item.materialCode)) {
            seen.add(item.materialCode);
            options.push({
              value: item.materialCode,
              label: `${item.materialName}（${item.materialCode}）`,
            });
          }
        });
      });
    return options;
  }, [purchaseOrders, supplierCode]);

  // 重提弹窗
  const [resubmitTarget, setResubmitTarget] = useState<{
    applicationId: string; poNo: string; materialCode: string; materialName: string; quantity: number; reason: string;
  } | null>(null);
  const [resubmitQty, setResubmitQty] = useState(0);
  const [resubmitReason, setResubmitReason] = useState('');

  // ========== 待打印数据 ==========
  // 物料维度汇总：该供应商在所有PO下每个物料的总可用号段
  const materialAvailMap = useMemo(() => {
    const map: Record<string, number> = {};
    segmentBatches
      .filter((b) => {
        // PO关联的批次：检查PO归属 + SYNC_WITH_PO
        // 补号批次（purchaseOrderNo=''）：仅检查supplierCode匹配
        if (!b.purchaseOrderNo) {
          return b.supplierCode === supplierCode;
        }
        const po = purchaseOrders.find((p) => p.purchaseOrderNo === b.purchaseOrderNo);
        return po && po.supplierCode === supplierCode && b.allocationMethod === AllocationMethod.SYNC_WITH_PO;
      })
      .forEach((b) => {
        map[b.materialCode] = (map[b.materialCode] || 0) + b.totalCount - b.usedCount;
      });
    return map;
  }, [purchaseOrders, segmentBatches, supplierCode]);

  // 物料维度需求：该供应商下所有PO中各物料的总需求量（item.quantity 累计）
  const materialNeededMap = useMemo(() => {
    const map: Record<string, number> = {};
    purchaseOrders
      .filter((p) => p.supplierCode === supplierCode && p.allocationMethod === AllocationMethod.SYNC_WITH_PO)
      .forEach((po) => {
        po.items.filter((i) => i.needsTraceCode).forEach((item) => {
          map[item.materialCode] = (map[item.materialCode] || 0) + item.quantity;
        });
      });
    return map;
  }, [purchaseOrders, supplierCode]);

  // 号段不足预警：可用 < 需求
  const materialShortages = useMemo(() => {
    return Object.entries(materialNeededMap)
      .filter(([code, needed]) => (materialAvailMap[code] || 0) < needed)
      .map(([code, needed]) => ({
        materialCode: code,
        materialName: purchaseOrders
          .flatMap((p) => p.items)
          .find((i) => i.materialCode === code)?.materialName || code,
        needed,
        available: materialAvailMap[code] || 0,
        shortfall: needed - (materialAvailMap[code] || 0),
      }));
  }, [materialNeededMap, materialAvailMap, purchaseOrders]);

  const pendingData = useMemo<PORow[]>(() => {
    return purchaseOrders
      .filter((p) =>
        p.supplierCode === supplierCode &&
        p.allocationMethod === AllocationMethod.SYNC_WITH_PO &&
        segmentBatches.some((b) => b.purchaseOrderNo === p.purchaseOrderNo && b.totalCount > 0),
      )
      .map((po) => {
        const batches = segmentBatches.filter((b) => b.purchaseOrderNo === po.purchaseOrderNo && b.totalCount > 0);
        const traceItems = po.items.filter((i) => i.needsTraceCode);

        const materials: MaterialProgress[] = traceItems.map((item) => {
          const batch = batches.find((b) => b.materialCode === item.materialCode);
          const totalCodes = batch?.totalCount || 0;
          const usedCount = batch?.usedCount || 0;
          const available = totalCodes - usedCount;
          return {
            materialCode: item.materialCode,
            materialName: item.materialName,
            totalCodes,
            usedCount,
            available,
            done: totalCodes > 0 && usedCount >= totalCodes,
          };
        }).filter((m) => m.totalCodes > 0 && !m.done);

        return {
          purchaseOrderNo: po.purchaseOrderNo,
          supplierName: po.supplierName,
          materials,
          traceableQuantity: po.traceableQuantity,
          createdAt: po.createdAt,
          items: po.items,
          status: po.status,
          totalQuantity: po.totalQuantity,
        };
      })
      .filter((p) => p.materials.length > 0)
      .sort((a, b) => {
        const aUrgent = a.materials.some((m) => m.available === 0) ? 1 : 0;
        const bUrgent = b.materials.some((m) => m.available === 0) ? 1 : 0;
        if (aUrgent !== bUrgent) return bUrgent - aUrgent;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [purchaseOrders, segmentBatches, supplierCode]);

  // ========== 操作 ==========
  const handlePrint = (poNo: string, materialCode?: string) => {
    const params = new URLSearchParams();
    params.set('po', poNo);
    if (materialCode) params.set('material', materialCode);
    navigate(`/supplier/print-center?${params.toString()}`);
  };

  const handleOpenApply = (materialCode: string, shortQty: number) => {
    setApplyMaterial(materialCode);
    setApplyQty(Math.max(1, shortQty));
    setApplyReason('');
    setApplyOpen(true);
  };

  const handleSubmitApply = () => {
    if (!applyMaterial) { message.warning('请选择物料'); return; }
    if (applyQty <= 0) { message.warning('请输入申请数量'); return; }
    if (!applyReason) { message.warning('请选择申请理由'); return; }
    const mat = supplierMaterialOptions.find((o) => o.value === applyMaterial);
    submitApplication({
      purchaseOrderNo: '',
      materialCode: applyMaterial,
      materialName: mat?.label?.split('（')[0] || applyMaterial,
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

  // ========== 供应商号段申请记录 ==========
  const myApplications = useMemo(() => {
    return applications
      .filter((a) => a.supplierCode === supplierCode)
      .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  }, [applications, supplierCode]);

  const handleOpenResubmit = (app: typeof myApplications[number]) => {
    setResubmitTarget({
      applicationId: app.applicationId,
      poNo: app.purchaseOrderNo,
      materialCode: app.materialCode,
      materialName: app.materialName,
      quantity: app.quantity,
      reason: app.reason,
    });
    setResubmitQty(app.quantity);
    setResubmitReason(app.reason);
  };

  const handleSubmitResubmit = () => {
    if (!resubmitTarget) return;
    if (resubmitQty <= 0) { message.warning('请输入申请数量'); return; }
    if (!resubmitReason) { message.warning('请选择申请理由'); return; }
    resubmitApplication(resubmitTarget.applicationId, resubmitQty, resubmitReason);
    message.success('申请已重新提交，等待管理员审批');
    setResubmitTarget(null);
  };

  const hasPendingApply = (poNo: string, materialCode: string) =>
    applications.some(
      (a) => a.purchaseOrderNo === poNo && a.materialCode === materialCode &&
        a.supplierCode === supplierCode && a.status === SegmentApplyStatus.PENDING,
    );

  // ========== 左边框颜色 ==========
  const getRowClassName = (r: PORow) => {
    const hasZero = r.materials.some((m) => m.available === 0);
    const allFresh = r.materials.every((m) => m.usedCount === 0);
    if (allFresh) return 'supplier-row--fresh';
    if (hasZero) return 'supplier-row--urgent';
    return 'supplier-row--partial';
  };

  // ========== 表格列（对标 AdminWorkspace 采购单列表） ==========
  const columns: ColumnsType<PORow> = [
    {
      title: '采购单号', dataIndex: 'purchaseOrderNo', width: 150,
      render: (v: string) => <span className="mono" style={{ fontWeight: 600, fontSize: 13 }}>{v}</span>,
    },
    {
      title: '物料', key: 'material', width: 220,
      render: (_: any, r: PORow) => (
        <Space direction="vertical" size={0}>
          {r.materials.map((m) => (
            <Text key={m.materialCode} style={{ fontSize: 12 }}>
              🏷️ {m.materialName.length > 14 ? m.materialName.slice(0, 14) + '...' : m.materialName}
              <Text type="secondary"> ×{m.totalCodes.toLocaleString()}</Text>
            </Text>
          ))}
        </Space>
      ),
    },
    {
      title: '打印进度', key: 'progress', width: 200,
      render: (_: any, r: PORow) => (
        <Space direction="vertical" size={2}>
          {r.materials.map((m) => {
            const pct = m.totalCodes > 0 ? Math.round((m.usedCount / m.totalCodes) * 100) : 0;
            const pending = hasPendingApply(r.purchaseOrderNo, m.materialCode);
            const totalAvail = materialAvailMap[m.materialCode] || 0;
            return (
              <div key={m.materialCode} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 60, height: 6, borderRadius: 3, background: '#F0F0F0', overflow: 'hidden', flexShrink: 0 }}>
                  <div style={{
                    height: '100%', borderRadius: 3,
                    background: m.done ? '#16A34A' : m.available === 0 ? '#DC2626' : '#ED6A0C',
                    width: `${pct}%`, transition: 'width 0.3s',
                  }} />
                </div>
                <Text style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                  <Text strong style={{ color: m.available === 0 ? '#DC2626' : '#ED6A0C' }}>{m.usedCount}</Text>
                  <Text type="secondary">/{m.totalCodes}</Text>
                  <Text style={{ margin: '0 4px', color: '#D9D9D9' }}>·</Text>
                  <Text style={{ color: totalAvail > 0 && !materialShortages.some(s => s.materialCode === m.materialCode) ? '#16A34A' : '#DC2626', fontSize: 11 }}>可用{totalAvail}</Text>
                  {pending && <Tag color="warning" style={{ fontSize: 10, marginLeft: 4, lineHeight: '16px', padding: '0 4px' }}>审批中</Tag>}
                </Text>
              </div>
            );
          })}
        </Space>
      ),
    },
    {
      title: '创建日期', dataIndex: 'createdAt', width: 110,
      render: (v: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{v.slice(0, 10)}</Text>,
    },
    {
      title: '操作', key: 'action', width: 120, fixed: 'right' as const,
      render: (_: any, r: PORow) => {
        const hasPrint = r.materials.some((m) => m.available > 0);
        const needApply = r.materials.some((m) => m.available === 0);
        if (hasPrint) {
          return (
            <Button type="primary" size="small" icon={<PrinterOutlined />}
              onClick={() => handlePrint(r.purchaseOrderNo)}>
              打印标签
            </Button>
          );
        }
        if (needApply) {
          return (
            <Button size="small" icon={<PlusOutlined />}
              style={{ color: '#D97706', borderColor: '#FDE68A' }}
              onClick={() => {
                const first = r.materials.find((m) => m.available === 0);
                if (first) handleOpenApply(first.materialCode, first.totalCodes - first.usedCount);
              }}>
              申请号段
            </Button>
          );
        }
        return <Text type="secondary">—</Text>;
      },
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>待打印清单</Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            随PO同步的采购单，按采购单追踪码段打印进度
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
              {materialShortages.map((s) => (
                <Text key={s.materialCode} style={{ fontSize: 12 }}>
                  🏷️ {s.materialName}：需求 <Text strong>{s.needed}</Text> 个，可用仅 <Text strong style={{ color: '#DC2626' }}>{s.available}</Text> 个，缺口 <Text strong style={{ color: '#DC2626' }}>{s.shortfall}</Text> 个
                </Text>
              ))}
            </Space>
          }
        />
      )}

      {/* ===== 待打印清单 Table ===== */}
      <Card
        title={<Text strong style={{ fontSize: 16 }}>待打印清单（{pendingData.length}个采购单）</Text>}
        style={{ borderRadius: 10, marginBottom: 24 }}
      >
        <Table
          columns={columns}
          dataSource={pendingData}
          rowKey="purchaseOrderNo"
          rowClassName={getRowClassName}
          scroll={{ x: 900 }}
          size="middle"
          pagination={{
            defaultPageSize: 10,
            showSizeChanger: true,
            pageSizeOptions: ['10', '15', '20', '50'],
            showTotal: (t: number) => `共 ${t} 条`,
          }}
        />
      </Card>

      <style>{`
        .supplier-row--fresh td:first-child { border-left: 3px solid #16A34A !important; }
        .supplier-row--partial td:first-child { border-left: 3px solid #ED6A0C !important; }
        .supplier-row--urgent td:first-child { border-left: 3px solid #DC2626 !important; }
      `}</style>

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
                    PENDING: { c: 'warning', t: '待审批' },
                    APPROVED: { c: 'success', t: '已通过' },
                    REJECTED: { c: 'error', t: '已驳回' },
                    WITHDRAWN: { c: 'default', t: '已撤回' },
                  };
                  return <Tag color={m[s]?.c} style={{ fontSize: 12, margin: 0 }}>{m[s]?.t}</Tag>;
                },
              },
              {
                title: '重提', dataIndex: 'resubmitCount', width: 60, align: 'center',
                render: (v: number) => v > 0 ? <Text style={{ fontSize: 12, color: '#D97706', fontWeight: 600 }}>{v} 次</Text> : <Text type="secondary" style={{ fontSize: 12 }}>—</Text>,
              },
              {
                title: '驳回意见', dataIndex: 'approverComment', width: 140, ellipsis: true,
                render: (v: string, r: SegmentApplication) =>
                  r.status === SegmentApplyStatus.REJECTED && v
                    ? <Text style={{ fontSize: 12, color: '#DC2626' }}>{v}</Text>
                    : <Text type="secondary" style={{ fontSize: 12 }}>—</Text>,
              },
              { title: '时间', dataIndex: 'appliedAt', width: 85, align: 'center', render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t?.slice(5, 10)}</Text> },
              {
                title: '操作', key: 'actions', width: 160, fixed: 'right' as const,
                render: (_: any, r: SegmentApplication) => {
                  if (r.status === SegmentApplyStatus.PENDING) {
                    return (
                      <Popconfirm
                        title="确认撤回此申请？"
                        onConfirm={() => { withdrawApplication(r.applicationId); message.success('申请已撤回'); }}
                      >
                        <Button size="small" danger>撤回</Button>
                      </Popconfirm>
                    );
                  }
                  if (r.status === SegmentApplyStatus.REJECTED && r.resubmitCount < 1) {
                    return (
                      <Button size="small" type="primary"
                        onClick={() => handleOpenResubmit(r)}>
                        修改并重新提交
                      </Button>
                    );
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

      {/* ===== 号段申请弹窗（不关联采购单） ===== */}
      <Modal
        title="号段申请"
        open={applyOpen}
        onCancel={() => setApplyOpen(false)}
        onOk={handleSubmitApply}
        okText="提交申请"
        okButtonProps={{ disabled: !applyMaterial || applyQty <= 0 || !applyReason }}
        width={480}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <div>
            <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>物料编码</Text>
            <Select
              showSearch
              placeholder="搜索并选择物料..."
              style={{ width: '100%' }}
              value={applyMaterial || undefined}
              onChange={(v) => {
                setApplyMaterial(v);
                // 自动填入建议数量（该物料总需求 - 总可用）
                const needed = materialNeededMap[v] || 0;
                const avail = materialAvailMap[v] || 0;
                setApplyQty(Math.max(1, needed - avail));
              }}
              options={supplierMaterialOptions}
              filterOption={(input, option) => (option?.label as string || '').toLowerCase().includes(input.toLowerCase())}
            />
            {applyMaterial && (
              <Text type="secondary" style={{ fontSize: 11, display: 'block', marginTop: 4 }}>
                需求 {materialNeededMap[applyMaterial] || 0} 个 · 可用 {materialAvailMap[applyMaterial] || 0} 个
              </Text>
            )}
          </div>
          <div>
            <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>申请数量</Text>
            <Input type="number" value={applyQty} min={1}
              onChange={(e) => setApplyQty(parseInt(e.target.value) || 0)} />
          </div>
          <div>
            <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>申请理由</Text>
            <Space wrap size={[8, 8]}>
              {SUPPLIER_REASONS.map((r) => (
                <Tag key={r} style={{ cursor: 'pointer', padding: '4px 12px' }}
                  color={applyReason === r ? 'orange' : 'default'}
                  onClick={() => setApplyReason(r)}>{r}</Tag>
              ))}
            </Space>
          </div>
          <div style={{ background: '#FFFBEB', borderRadius: 6, border: '1px solid #FDE68A', padding: '10px 14px' }}>
            <Text style={{ fontSize: 12, color: '#92400E' }}>
              提交后需等待基地标签管理员审批，通过后码段将自动同步至待打印清单。
            </Text>
          </div>
        </Space>
      </Modal>

      {/* ===== 重提申请弹窗（不关联采购单） ===== */}
      <Modal
        title="修改并重新提交申请"
        open={!!resubmitTarget}
        onCancel={() => setResubmitTarget(null)}
        onOk={handleSubmitResubmit}
        okText="重新提交"
        okButtonProps={{ disabled: resubmitQty <= 0 || !resubmitReason }}
        width={480}
      >
        {resubmitTarget && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="申请单号">
                <span className="mono">{resubmitTarget.applicationId}</span>
              </Descriptions.Item>
              <Descriptions.Item label="物料">{resubmitTarget.materialName}</Descriptions.Item>
            </Descriptions>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>申请数量</Text>
              <Input type="number" value={resubmitQty} min={1}
                onChange={(e) => setResubmitQty(parseInt(e.target.value) || 0)} />
            </div>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>申请理由</Text>
              <Space wrap size={[8, 8]}>
                {SUPPLIER_REASONS.map((r) => (
                  <Tag key={r} style={{ cursor: 'pointer', padding: '4px 12px' }}
                    color={resubmitReason === r ? 'orange' : 'default'}
                    onClick={() => setResubmitReason(r)}>{r}</Tag>
                ))}
              </Space>
            </div>
            <div style={{ background: '#FFFBEB', borderRadius: 6, border: '1px solid #FDE68A', padding: '10px 14px' }}>
              <Text style={{ fontSize: 12, color: '#92400E' }}>
                ⚠️ 此为第 <Text strong>2</Text> 次提交（修改后重提），若再次被驳回将需联系管理员重新申请。
              </Text>
            </div>
          </Space>
        )}
      </Modal>
    </div>
  );
}
