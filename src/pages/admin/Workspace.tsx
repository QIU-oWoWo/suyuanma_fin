import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card, Table, Tag, Space, Button,
  Modal, Descriptions, message, Typography, Popconfirm, Input, Dropdown, Tabs, Badge,
} from 'antd';
const { TextArea } = Input;
import type { MenuProps } from 'antd';
import {
  CheckCircleOutlined, CloseCircleOutlined, SendOutlined,
  PrinterOutlined, InboxOutlined, EyeOutlined, SearchOutlined, ReloadOutlined,
  DownOutlined, ExclamationCircleOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useSegmentStore } from '../../store/segmentStore';
import { useConfigStore } from '../../store/configStore';
import { usePermission } from '../../store/authStore';
import {
  PurchaseOrder, POItem, AllocationMethod,
  SegmentApplyStatus, SegmentApplication,
} from '../../types';

const { Text, Title } = Typography;

/** 贴标方式配置 */
const ALLOC_LABEL: Record<AllocationMethod, { label: string; color: string; desc: string; icon: React.ReactNode }> = {
  [AllocationMethod.UNALLOCATED]: {
    label: '待选择', color: 'warning',
    desc: '尚未决定贴标方式',
    icon: <ExclamationCircleOutlined />,
  },
  [AllocationMethod.SYNC_WITH_PO]: {
    label: '供应商打印贴标', color: 'blue',
    desc: '号段通过SRM同步给供应商，供应商自行打印贴标',
    icon: <SendOutlined />,
  },
  [AllocationMethod.SELF_PRINT_SHIP]: {
    label: '基地自行打印快递', color: 'orange',
    desc: '基地打印标签后快递给供应商',
    icon: <PrinterOutlined />,
  },
  [AllocationMethod.WAREHOUSE_INSPECTION]: {
    label: '库管到货查验贴标', color: 'green',
    desc: '不需要供应商处理，到货后仓库管理员检查贴标情况',
    icon: <InboxOutlined />,
  },
};

/** Tab Key 定义 */
type TabKey = 'all' | 'pending' | AllocationMethod.SYNC_WITH_PO | AllocationMethod.SELF_PRINT_SHIP | AllocationMethod.WAREHOUSE_INSPECTION;

/** 工作台顶级 Tab */
type WorkspaceTab = 'po-management' | 'approval-center';

/** 审批子 Tab */
type ApprovalFilter = 'all' | 'pending' | 'approved' | 'rejected';

interface PORow extends PurchaseOrder {
  _allocationMethod: AllocationMethod;
  _totalGenerated: number;
  _totalNeed: number;
}

export default function AdminWorkspace() {
  const navigate = useNavigate();
  const { user } = usePermission();
  const {
    purchaseOrders, segmentBatches, applications,
    updateAllocationMethod, approveApplication, rejectApplication,
  } = useSegmentStore();

  const [selectedPO, setSelectedPO] = useState<PORow | null>(null);
  const [supplierPrintTarget, setSupplierPrintTarget] = useState<PORow | null>(null);
  const [searchText, setSearchText] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('po-management');
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>('all');
  const [approvalSearchText, setApprovalSearchText] = useState('');
  const { filterMaterialCodes } = useConfigStore();
  const [rejectTarget, setRejectTarget] = useState<SegmentApplication | null>(null);
  const [rejectComment, setRejectComment] = useState('');

  // ========== 供应商补号申请（管理员唯一审批事项） ==========
  const pendingRequests = useMemo(
    () => applications.filter((a) => a.status === SegmentApplyStatus.PENDING),
    [applications],
  );

  // ========== PO 统计 ==========
  const poStats = useMemo(() => {
    const total = purchaseOrders.length;
    const needAction = purchaseOrders.filter(
      (p) => p.allocationMethod === AllocationMethod.UNALLOCATED,
    ).length;
    const supplierPrint = purchaseOrders.filter(
      (p) => p.allocationMethod === AllocationMethod.SYNC_WITH_PO,
    ).length;
    const selfPrint = purchaseOrders.filter(
      (p) => p.allocationMethod === AllocationMethod.SELF_PRINT_SHIP,
    ).length;
    const warehouse = purchaseOrders.filter(
      (p) => p.allocationMethod === AllocationMethod.WAREHOUSE_INSPECTION,
    ).length;
    return { total, needAction, supplierPrint, selfPrint, warehouse };
  }, [purchaseOrders]);

  // ========== PO 列表 ==========
  const poWithAllocation = useMemo<PORow[]>(() => {
    let list = purchaseOrders.map((po) => {
      const poBatches = segmentBatches.filter((b) => b.purchaseOrderNo === po.purchaseOrderNo);
      const allocationMethod = poBatches[0]?.allocationMethod || po.allocationMethod;
      const totalGenerated = po.items.reduce((s, i) => {
        const batch = segmentBatches.find(
          (b) => b.purchaseOrderNo === po.purchaseOrderNo && b.materialCode === i.materialCode,
        );
        return s + (batch?.totalCount || i.generatedCodeCount);
      }, 0);
      const totalNeed = po.items.filter((i) => i.needsTraceCode).reduce((s, i) => s + i.quantity, 0);
      return { ...po, _allocationMethod: allocationMethod, _totalGenerated: totalGenerated, _totalNeed: totalNeed };
    });

    // 物料编码筛选（贴标物料设置）
    if (filterMaterialCodes.length > 0) {
      list = list.filter((po) =>
        po.items.some((i) => filterMaterialCodes.includes(i.materialCode)),
      );
    }

    // 搜索过滤
    if (searchText) {
      const q = searchText.toLowerCase();
      list = list.filter(
        (po) =>
          po.purchaseOrderNo.toLowerCase().includes(q) ||
          po.supplierName.toLowerCase().includes(q) ||
          po.items.some((i) => i.materialName.toLowerCase().includes(q)),
      );
    }

    // Tab 过滤
    if (activeTab === 'pending') {
      list = list.filter((po) => po._allocationMethod === AllocationMethod.UNALLOCATED);
    } else if (activeTab === AllocationMethod.SYNC_WITH_PO) {
      list = list.filter((po) => po._allocationMethod === AllocationMethod.SYNC_WITH_PO);
    } else if (activeTab === AllocationMethod.SELF_PRINT_SHIP) {
      list = list.filter((po) => po._allocationMethod === AllocationMethod.SELF_PRINT_SHIP);
    } else if (activeTab === AllocationMethod.WAREHOUSE_INSPECTION) {
      list = list.filter((po) => po._allocationMethod === AllocationMethod.WAREHOUSE_INSPECTION);
    }

    // 待处理的排最前面
    return list.sort((a, b) => {
      if (a._allocationMethod === AllocationMethod.UNALLOCATED && b._allocationMethod !== AllocationMethod.UNALLOCATED) return -1;
      if (a._allocationMethod !== AllocationMethod.UNALLOCATED && b._allocationMethod === AllocationMethod.UNALLOCATED) return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [purchaseOrders, segmentBatches, searchText, activeTab, filterMaterialCodes]);

  // ========== 审批数据 ==========
  const approvalStats = useMemo(() => ({
    all: applications.length,
    pending: applications.filter((a) => a.status === SegmentApplyStatus.PENDING).length,
    approved: applications.filter((a) => a.status === SegmentApplyStatus.APPROVED).length,
    rejected: applications.filter((a) => a.status === SegmentApplyStatus.REJECTED).length,
  }), [applications]);

  const filteredApplications = useMemo(() => {
    let list = applications;
    if (approvalFilter !== 'all') {
      const statusMap: Record<ApprovalFilter, SegmentApplyStatus | null> = {
        pending: SegmentApplyStatus.PENDING,
        approved: SegmentApplyStatus.APPROVED,
        rejected: SegmentApplyStatus.REJECTED,
        all: null,
      };
      const targetStatus = statusMap[approvalFilter];
      if (targetStatus) list = list.filter((a) => a.status === targetStatus);
    }
    if (approvalSearchText) {
      const q = approvalSearchText.toLowerCase();
      list = list.filter(
        (a) =>
          a.applicationId.toLowerCase().includes(q) ||
          a.purchaseOrderNo.toLowerCase().includes(q) ||
          a.supplierName.toLowerCase().includes(q) ||
          a.materialName.toLowerCase().includes(q),
      );
    }
    // PENDING 排最前面，同级按申请时间倒序
    list = [...list].sort((a, b) => {
      if (a.status === SegmentApplyStatus.PENDING && b.status !== SegmentApplyStatus.PENDING) return -1;
      if (a.status !== SegmentApplyStatus.PENDING && b.status === SegmentApplyStatus.PENDING) return 1;
      return b.appliedAt.localeCompare(a.appliedAt);
    });
    return list;
  }, [applications, approvalFilter, approvalSearchText]);

  const approvalColumns: ColumnsType<SegmentApplication> = [
    {
      title: '申请单号', dataIndex: 'applicationId', width: 110,
      render: (v: string) => <span className="mono" style={{ fontSize: 13 }}>{v}</span>,
    },
    {
      title: '物料', dataIndex: 'materialName', width: 220, ellipsis: true,
      render: (v: string) => <Text style={{ fontSize: 13 }}>{v}</Text>,
    },
    {
      title: '供应商', dataIndex: 'supplierName', width: 150, ellipsis: true,
      render: (v: string) => <Text style={{ fontSize: 13 }}>{v}</Text>,
    },
    {
      title: '数量', dataIndex: 'quantity', width: 80, align: 'right',
      render: (v: number) => <Text strong style={{ fontSize: 14 }}>{v}</Text>,
    },
    {
      title: '理由', dataIndex: 'reason', width: 150, ellipsis: true,
      render: (v: string) => <Text style={{ fontSize: 13, color: '#595959' }}>{v}</Text>,
    },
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
    {
      title: '时间', dataIndex: 'appliedAt', width: 95, align: 'center',
      render: (t: string) => <Text style={{ fontSize: 13, color: '#8C8C8C' }}>{t?.slice(5, 10)}</Text>,
    },
    {
      title: '操作', key: 'approval-actions', width: 160, fixed: 'right' as const,
      render: (_: any, r: SegmentApplication) =>
        r.status === SegmentApplyStatus.PENDING ? (
          <Space size={4}>
            <Popconfirm
              title="确认通过此申请？"
              onConfirm={() => { approveApplication(r.applicationId, ''); message.success('已通过'); }}
            >
              <Button size="small" type="primary" icon={<CheckCircleOutlined />}>通过</Button>
            </Popconfirm>
            <Button size="small" danger icon={<CloseCircleOutlined />}
              onClick={() => { setRejectTarget(r); setRejectComment(''); }}>驳回</Button>
          </Space>
        ) : null,
    },
  ];

  // ========== 操作：选择贴标方式 ==========
  const handleSetAllocation = (po: PORow, method: AllocationMethod) => {
    if (method === AllocationMethod.SYNC_WITH_PO) {
      setSupplierPrintTarget(po);
      return;
    }
    updateAllocationMethod(po.purchaseOrderNo, method);
    message.success(`PO ${po.purchaseOrderNo} → ${ALLOC_LABEL[method].label}`);
  };

  const confirmSupplierPrint = () => {
    if (!supplierPrintTarget) return;
    updateAllocationMethod(supplierPrintTarget.purchaseOrderNo, AllocationMethod.SYNC_WITH_PO);
    message.success(`PO ${supplierPrintTarget.purchaseOrderNo} 码段已生成，已同步至供应商门户`);
    setSupplierPrintTarget(null);
  };

  /** 生成操作列的下拉菜单 */
  const getAllocMenuItems = (r: PORow): MenuProps['items'] => [
    {
      key: AllocationMethod.SYNC_WITH_PO,
      icon: <SendOutlined />,
      label: (
        <div>
          <Text strong>供应商打印贴标</Text>
          <br /><Text type="secondary" style={{ fontSize: 11 }}>号段通过SRM同步给供应商，供应商自行打印贴标</Text>
        </div>
      ),
      disabled: r._allocationMethod === AllocationMethod.SYNC_WITH_PO,
      style: r._allocationMethod === AllocationMethod.SYNC_WITH_PO ? { background: '#F0F5FF' } : {},
    },
    {
      key: AllocationMethod.SELF_PRINT_SHIP,
      icon: <PrinterOutlined />,
      label: (
        <div>
          <Text strong>基地自行打印快递</Text>
          <br /><Text type="secondary" style={{ fontSize: 11 }}>基地打印标签后快递给供应商</Text>
        </div>
      ),
      disabled: r._allocationMethod === AllocationMethod.SELF_PRINT_SHIP,
      style: r._allocationMethod === AllocationMethod.SELF_PRINT_SHIP ? { background: '#FFF4EC' } : {},
    },
    {
      key: AllocationMethod.WAREHOUSE_INSPECTION,
      icon: <InboxOutlined />,
      label: (
        <div>
          <Text strong>库管到货查验贴标</Text>
          <br /><Text type="secondary" style={{ fontSize: 11 }}>不需要供应商处理，到货后仓库管理员检查贴标情况</Text>
        </div>
      ),
      disabled: r._allocationMethod === AllocationMethod.WAREHOUSE_INSPECTION,
      style: r._allocationMethod === AllocationMethod.WAREHOUSE_INSPECTION ? { background: '#F0FFF4' } : {},
    },
  ];

  /** 行左边框颜色 */
  const getRowClassName = (r: PORow) => {
    if (r._allocationMethod === AllocationMethod.UNALLOCATED) return 'po-row--pending';
    if (r._allocationMethod === AllocationMethod.SYNC_WITH_PO) return 'po-row--supplier';
    if (r._allocationMethod === AllocationMethod.SELF_PRINT_SHIP) return 'po-row--self';
    if (r._allocationMethod === AllocationMethod.WAREHOUSE_INSPECTION) return 'po-row--warehouse';
    return '';
  };

  const columns: ColumnsType<PORow> = [
    {
      title: '采购单号', dataIndex: 'purchaseOrderNo', key: 'purchaseOrderNo', width: 140,
      render: (v: string) => <span className="mono" style={{ fontWeight: 600, fontSize: 12 }}>{v}</span>,
    },
    {
      title: '供应商', dataIndex: 'supplierName', key: 'supplierName', width: 140, ellipsis: true,
      render: (v: string) => <Text style={{ fontSize: 12 }}>{v}</Text>,
    },
    {
      title: '物料', key: 'material', width: 220,
      render: (_: any, r: PORow) => (
        <Space direction="vertical" size={0}>
          {r.items.map((item) => (
            <Text key={item.materialCode} style={{ fontSize: 12 }}>
              {item.needsTraceCode ? '🏷️ ' : ''}
              {item.materialName.length > 14 ? item.materialName.slice(0, 14) + '...' : item.materialName}
              <Text type="secondary"> ×{item.quantity}</Text>
            </Text>
          ))}
        </Space>
      ),
    },
    {
      title: '所需码数', key: 'generated', width: 90, align: 'center',
      render: (_: any, r: PORow) => (
        <Text strong style={{ fontSize: 13 }}>
          {(r._totalGenerated || r._totalNeed).toLocaleString()}
        </Text>
      ),
    },
    {
      title: '贴标方式', key: 'allocation', width: 135, align: 'center',
      render: (_: any, r: PORow) => {
        const alloc = r._allocationMethod;
        const info = ALLOC_LABEL[alloc];
        if (alloc === AllocationMethod.UNALLOCATED) {
          return <Tag color="warning" style={{ fontWeight: 500, fontSize: 11 }}>⚠️ 待选择</Tag>;
        }
        if (alloc === AllocationMethod.WAREHOUSE_INSPECTION) {
          return <Tag color="green" style={{ fontWeight: 500, fontSize: 11 }}>{info.icon} {info.label}</Tag>;
        }
        return (
          <Tag color={info.color} style={{ fontWeight: 500, fontSize: 11 }}>
            {info.icon} {info.label}
          </Tag>
        );
      },
    },
    {
      title: '创建日期', dataIndex: 'createdAt', key: 'date', width: 100,
      render: (v: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{v.slice(0, 10)}</Text>,
    },
    {
      title: '操作', key: 'action', width: 220, fixed: 'right' as const,
      render: (_: any, r: PORow) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />}
            onClick={() => setSelectedPO(r)}>详情</Button>
          <Dropdown
            menu={{
              items: getAllocMenuItems(r),
              onClick: ({ key }) => handleSetAllocation(r, key as AllocationMethod),
            }}
            trigger={['click']}
          >
            <Button size="small" style={{
              color: r._allocationMethod === AllocationMethod.UNALLOCATED ? '#D97706' : '#595959',
              borderColor: r._allocationMethod === AllocationMethod.UNALLOCATED ? '#FDE68A' : '#D9D9D9',
            }}>
              {r._allocationMethod === AllocationMethod.UNALLOCATED ? '选择方式' : '更改方式'} <DownOutlined style={{ fontSize: 10 }} />
            </Button>
          </Dropdown>
          {r._allocationMethod === AllocationMethod.SELF_PRINT_SHIP && (
            <Button
              type="primary"
              size="small"
              icon={<PrinterOutlined />}
              onClick={() => navigate(`/print-center?po=${r.purchaseOrderNo}`)}
            >
              去打印
            </Button>
          )}
        </Space>
      ),
    },
  ];

  // ========== Tab 配置 ==========
  const tabItems = [
    { key: 'all', label: `全部 (${poStats.total})` },
    {
      key: 'pending',
      label: (
        <span style={{
          color: '#DC2626', fontWeight: 600,
          background: poStats.needAction > 0 ? '#FEF2F2' : 'transparent',
          padding: poStats.needAction > 0 ? '2px 10px' : 0,
          borderRadius: 4,
        }}>
          <ExclamationCircleOutlined style={{ marginRight: 4 }} />
          待处理 ({poStats.needAction})
        </span>
      ),
    },
    { key: AllocationMethod.SYNC_WITH_PO, label: `供应商打印 (${poStats.supplierPrint})` },
    { key: AllocationMethod.SELF_PRINT_SHIP, label: `自行打印 (${poStats.selfPrint})` },
    { key: AllocationMethod.WAREHOUSE_INSPECTION, label: `库管查验 (${poStats.warehouse})` },
  ];

  return (
    <div>
      {/* 页面标题 */}
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>标签管理工作台</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>
          管理采购单贴标方式，处理供应商号段审批申请
        </Text>
      </div>

      {/* ===== 工作台顶级 Tab ===== */}
      <Tabs
        activeKey={workspaceTab}
        onChange={(k) => setWorkspaceTab(k as WorkspaceTab)}
        items={[
          {
            key: 'po-management',
            label: (
              <Space size={4}>
                采购单管理
                {poStats.needAction > 0 && (
                  <Badge count={poStats.needAction} size="small" offset={[4, 0]} style={{ backgroundColor: '#DC2626' }} />
                )}
              </Space>
            ),
            children: (
              <>
                {/* ===== PO 列表（带 Tab） ===== */}
                <Card
                  bodyStyle={{ paddingTop: 8 }}
                  title={
                    <Space>
                      <Text strong style={{ fontSize: 16 }}>采购单列表</Text>
                    </Space>
                  }
                  extra={
                    <Space>
                      <Input
                        prefix={<SearchOutlined />}
                        placeholder="搜索 PO号 / 供应商 / 物料..."
                        size="small"
                        style={{ width: 240 }}
                        allowClear
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                      />
                      <Button icon={<ReloadOutlined />} size="small" onClick={() => { setSearchText(''); setActiveTab('all'); }}>
                        刷新
                      </Button>
                    </Space>
                  }
                >
                  <Tabs
                    activeKey={activeTab}
                    onChange={(k) => setActiveTab(k as TabKey)}
                    items={tabItems}
                    style={{ marginBottom: -16 }}
                  />
                  <Table
                    columns={columns}
                    dataSource={poWithAllocation}
                    rowKey="purchaseOrderNo"
                    rowClassName={getRowClassName}
                    scroll={{ x: 1050 }}
                    size="small"
                    pagination={{
                      defaultPageSize: 10,
                      showSizeChanger: true,
                      pageSizeOptions: ['10', '15', '20', '50'],
                      showTotal: (t: number) => `共 ${t} 条`,
                    }}
                  />
                </Card>

                {/* ===== 行样式注入 ===== */}
                <style>{`
                  .po-row--pending td:first-child { border-left: 3px solid #D97706 !important; }
                  .po-row--supplier td:first-child { border-left: 3px solid #0284C7 !important; }
                  .po-row--self td:first-child { border-left: 3px solid #D97706 !important; }
                  .po-row--warehouse td:first-child { border-left: 3px solid #34D399 !important; }
                `}</style>

                {/* ===== PO 详情弹窗 ===== */}
                <Modal
                  title={<Space><EyeOutlined />采购单详情 — {selectedPO?.purchaseOrderNo}</Space>}
                  open={!!selectedPO}
                  onCancel={() => setSelectedPO(null)}
                  footer={
                    <Space>
                      <Button onClick={() => setSelectedPO(null)}>关闭</Button>
                      {selectedPO && (
                        <Dropdown
                          menu={{
                            items: getAllocMenuItems(selectedPO),
                            onClick: ({ key }) => { handleSetAllocation(selectedPO, key as AllocationMethod); setSelectedPO(null); },
                          }}
                          trigger={['click']}
                        >
                          <Button type="primary" icon={<DownOutlined />}>
                            {selectedPO._allocationMethod === AllocationMethod.UNALLOCATED ? '选择贴标方式' : '更改贴标方式'}
                          </Button>
                        </Dropdown>
                      )}
                    </Space>
                  }
                  width={680}
                >
                  {selectedPO && (
                    <>
                      <Descriptions column={2} bordered size="small">
                        <Descriptions.Item label="采购单号">
                          <span className="mono" style={{ fontWeight: 600 }}>{selectedPO.purchaseOrderNo}</span>
                        </Descriptions.Item>
                        <Descriptions.Item label="供应商">{selectedPO.supplierName}</Descriptions.Item>
                        <Descriptions.Item label="贴标方式">
                          {(() => {
                            const alloc = selectedPO._allocationMethod;
                            const info = ALLOC_LABEL[alloc];
                            return <Tag color={info.color}>{info.icon} {info.label}</Tag>;
                          })()}
                        </Descriptions.Item>
<Descriptions.Item label="创建时间" span={2}>
                          {new Date(selectedPO.createdAt).toLocaleString('zh-CN')}
                        </Descriptions.Item>
                        <Descriptions.Item label="总数量">{selectedPO.totalQuantity} 件</Descriptions.Item>
                        <Descriptions.Item label="需溯源码">{selectedPO.traceableQuantity} 件</Descriptions.Item>
                      </Descriptions>

                      <div style={{ marginTop: 16 }}>
                        <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 12 }}>📋 物料明细</Text>
                        <Table
                          dataSource={selectedPO.items}
                          rowKey="materialCode"
                          pagination={false}
                          size="small"
                          columns={[
                            { title: '物料编码', dataIndex: 'materialCode', width: 150, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
                            {
                              title: '物料名称', dataIndex: 'materialName',
                              render: (v: string, r: POItem) => (
                                <Space size={4}>
                                  {r.needsTraceCode && <span style={{ color: '#ED6A0C' }}>🏷️</span>}
                                  <Text style={{ fontSize: 13 }}>{v}</Text>
                                </Space>
                              ),
                            },
                            { title: '数量', dataIndex: 'quantity', width: 80, align: 'right', render: (v: number) => <Text strong>{v}</Text> },
                            {
                              title: '溯源码', dataIndex: 'needsTraceCode', width: 90, align: 'center',
                              render: (v: boolean) => v ? <Tag color="orange">需要</Tag> : <Tag color="default">不需要</Tag>,
                            },
                            {
                              title: '关联号段', key: 'gen', width: 180, align: 'center',
                              render: (_: any, item: POItem) => {
                                if (!item.needsTraceCode) return <Text type="secondary">—</Text>;
                                const batch = segmentBatches.find(
                                  (b) => b.purchaseOrderNo === selectedPO.purchaseOrderNo && b.materialCode === item.materialCode,
                                );
                                if (!batch) return <Tag>暂无关联数据</Tag>;
                                return (
                                  <Space direction="vertical" size={0}>
                                    <span className="mono" style={{ fontSize: 10, color: '#595959' }}>{batch.startCode.slice(-12)}~{batch.endCode.slice(-12)}</span>
                                    <Text type="secondary" style={{ fontSize: 11 }}>共 {batch.totalCount.toLocaleString()} 个</Text>
                                  </Space>
                                );
                              },
                            },
                          ]}
                        />
                      </div>
                    </>
                  )}
                </Modal>
              </>
            ),
          },
          {
            key: 'approval-center',
            label: (
              <Space size={4}>
                审批中心
                {pendingRequests.length > 0 && (
                  <Badge count={pendingRequests.length} size="small" offset={[4, 0]} style={{ backgroundColor: '#DC2626' }} />
                )}
              </Space>
            ),
            children: (
              <Card
                bodyStyle={{ paddingTop: 8 }}
                title={<Text strong style={{ fontSize: 16 }}>供应商号段申请审批</Text>}
                extra={
                  <Space>
                    <Input
                      prefix={<SearchOutlined />}
                      placeholder="搜索申请单号 / 物料 / 供应商..."
                      size="small"
                      style={{ width: 240 }}
                      allowClear
                      value={approvalSearchText}
                      onChange={(e) => setApprovalSearchText(e.target.value)}
                    />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      共 {applications.length} 条
                    </Text>
                  </Space>
                }
              >
                <Tabs
                  activeKey={approvalFilter}
                  onChange={(k) => setApprovalFilter(k as ApprovalFilter)}
                  items={[
                    { key: 'all', label: `全部 (${approvalStats.all})` },
                    { key: 'pending', label: `待审批 (${approvalStats.pending})` },
                    { key: 'approved', label: `已通过 (${approvalStats.approved})` },
                    { key: 'rejected', label: `已驳回 (${approvalStats.rejected})` },
                  ]}
                  style={{ marginBottom: -16 }}
                />
                <div style={{ overflowX: 'auto', paddingBottom: 8 }}>
                  <Table
                    columns={approvalColumns}
                    dataSource={filteredApplications}
                    rowKey="applicationId"
                    size="small"
                    scroll={{ x: 1250 }}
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
                  pagination={{
                    defaultPageSize: 10,
                    showSizeChanger: true,
                    pageSizeOptions: ['10', '15', '20', '50'],
                    showTotal: (t: number) => `共 ${t} 条`,
                  }}
                />
                </div>
              </Card>
            ),
          },
        ]}
      />

      {/* ===== 驳回审批弹窗 ===== */}
      <Modal
        title={<Space><CloseCircleOutlined />驳回号段申请</Space>}
        open={!!rejectTarget}
        onCancel={() => setRejectTarget(null)}
        onOk={() => {
          if (!rejectComment.trim()) { message.warning('请填写驳回意见'); return; }
          rejectApplication(rejectTarget!.applicationId, rejectComment.trim());
          message.success('已驳回');
          setRejectTarget(null);
        }}
        okText="确认驳回"
        okButtonProps={{ danger: true }}
        cancelText="取消"
        width={480}
      >
        {rejectTarget && (
          <>
            <Descriptions column={2} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="申请单号">
                <span className="mono">{rejectTarget.applicationId}</span>
              </Descriptions.Item>
              <Descriptions.Item label="供应商">{rejectTarget.supplierName}</Descriptions.Item>
              <Descriptions.Item label="物料">{rejectTarget.materialName}</Descriptions.Item>
              <Descriptions.Item label="物料编码">
                <span className="mono" style={{ fontSize: 12 }}>{rejectTarget.materialCode}</span>
              </Descriptions.Item>
              <Descriptions.Item label="申请数量">
                <Text strong>{rejectTarget.quantity} 个</Text>
              </Descriptions.Item>
              <Descriptions.Item label="申请理由">
                <Text style={{ fontSize: 12 }}>{rejectTarget.reason}</Text>
              </Descriptions.Item>
              {rejectTarget.resubmitCount > 0 && (
                <Descriptions.Item label="重提次数" span={2}>
                  <Tag color="orange">第 {rejectTarget.resubmitCount} 次提交</Tag>
                </Descriptions.Item>
              )}
            </Descriptions>
            <Text strong style={{ display: 'block', marginBottom: 8, fontSize: 13 }}>驳回意见 <Text type="danger">*</Text></Text>
            <TextArea
              rows={3}
              placeholder="请填写驳回原因，供应商将看到此意见..."
              value={rejectComment}
              onChange={(e) => setRejectComment(e.target.value)}
            />
          </>
        )}
      </Modal>

      {/* ===== 供应商打印确认弹窗 ===== */}
      <Modal
        title="确认发送至供应商"
        open={!!supplierPrintTarget}
        onCancel={() => setSupplierPrintTarget(null)}
        onOk={confirmSupplierPrint}
        okText="确认生成码段并发送"
        cancelText="取消"
        width={520}
      >
        {supplierPrintTarget && (
          <>
            <Descriptions column={2} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="采购单号">
                <span className="mono" style={{ fontWeight: 600 }}>{supplierPrintTarget.purchaseOrderNo}</span>
              </Descriptions.Item>
              <Descriptions.Item label="供应商">{supplierPrintTarget.supplierName}</Descriptions.Item>
              <Descriptions.Item label="总数量">{supplierPrintTarget.totalQuantity} 件</Descriptions.Item>
              <Descriptions.Item label="需溯源码">{supplierPrintTarget.traceableQuantity} 件</Descriptions.Item>
            </Descriptions>

            <Text strong style={{ display: 'block', marginBottom: 8, fontSize: 13 }}>📋 物料清单</Text>
            <div style={{ background: '#FAFBFC', borderRadius: 6, padding: '8px 12px', marginBottom: 12 }}>
              {supplierPrintTarget.items.filter(i => i.needsTraceCode).map((item) => (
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
                  确认后将自动生成 <Text strong style={{ color: '#ED6A0C', fontSize: 16 }}>{supplierPrintTarget.traceableQuantity.toLocaleString()}</Text> 个码段
                </Text>
                <Text type="secondary" style={{ fontSize: 12 }}>码段将随采购单同步至供应商门户，供应商可在其工作台中打印标签。</Text>
              </Space>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
