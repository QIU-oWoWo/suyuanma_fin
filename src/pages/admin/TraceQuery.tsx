import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Table, Tag, Typography, Space, Input, Select, Row, Col, Breadcrumb,
  Descriptions, Timeline, Empty, Button,
} from 'antd';
import {
  SearchOutlined, EyeOutlined, ArrowLeftOutlined,
  SafetyCertificateOutlined, WarningOutlined,
  TruckOutlined, AuditOutlined, PrinterOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useCodeStore } from '../../store/codeStore';
import { useAdminStore } from '../../store/adminStore';
import { mockMaterials, mockSuppliers } from '../../mock/data';
import { TraceCode, TraceCodeStatus, VerificationEvent, VerifyResult } from '../../types';
import { TRACE_CODE_STATUS_LABELS, VERIFY_RESULT_LABELS, VERIFY_ROLE_LABELS } from '../../types';

const { Title, Text } = Typography;

/* ===== 状态色板 ===== */
const STATUS_COLORS: Record<string, string> = {
  GENERATED: '#4F46E5', ALLOCATED: '#7C3AED', PRINTED: '#D97706', OUTBOUND: '#16A34A', VERIFIED: '#6B7280',
};

/* ===== 时间轴节点样式 ===== */
const DOT_BASE = { width: 32, height: 32, borderRadius: '50%', display: 'flex' as const, alignItems: 'center' as const, justifyContent: 'center' as const, color: '#fff', fontSize: 14, flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.12)' };
const dot = (color: string, icon: React.ReactNode) => (
  <div style={{ ...DOT_BASE, background: color }}>{icon}</div>
);
const timeFmt = (t: string) => t?.replace('T', ' ').slice(0, 16) || '—';

/* ===== 列表页 ===== */
function TraceList({ onViewDetail }: { onViewDetail: (code: string) => void }) {
  const navigate = useNavigate();
  const { traceCodes } = useCodeStore();
  const { verificationEvents, anomalyRecords } = useAdminStore();

  const [searchCode, setSearchCode] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [materialFilter, setMaterialFilter] = useState<string | undefined>(undefined);
  const [supplierFilter, setSupplierFilter] = useState<string | undefined>(undefined);

  /** 最近查验 / 更新时间 */
  const latestUpdate = (c: TraceCode) => {
    const verTimes = verificationEvents
      .filter(e => e.traceCode === c.code)
      .map(e => e.verifiedAt);
    const times = [...verTimes, c.updatedAt, c.createdAt].filter(Boolean) as string[];
    return times.sort().reverse()[0];
  };

  const filtered = useMemo(() => {
    let result = [...traceCodes];
    if (searchCode.trim()) {
      const kw = searchCode.trim().toLowerCase();
      result = result.filter(c => c.code.toLowerCase().includes(kw));
    }
    if (statusFilter) result = result.filter(c => c.status === statusFilter);
    if (materialFilter) result = result.filter(c => c.materialCode === materialFilter);
    if (supplierFilter) result = result.filter(c => c.supplierCode === supplierFilter);
    result.sort((a, b) => latestUpdate(b).localeCompare(latestUpdate(a)));
    return result.slice(0, 200);
  }, [traceCodes, searchCode, statusFilter, materialFilter, supplierFilter, verificationEvents]);

  const columns: ColumnsType<TraceCode> = [
    {
      title: '溯源码编码', dataIndex: 'code', width: 260,
      render: (v: string) => <span className="mono" style={{ fontSize: 11 }}>{v}</span>,
    },
    {
      title: '物料编码', dataIndex: 'materialCode', width: 150,
      render: (v: string) => <span className="mono" style={{ fontSize: 11 }}>{v}</span>,
    },
    {
      title: '物料名称', key: 'materialName', width: 180, ellipsis: true,
      render: (_: any, r: TraceCode) => {
        const m = mockMaterials.find(mt => mt.materialCode === r.materialCode);
        return <Text style={{ fontSize: 13 }}>{m?.materialName || r.materialCode}</Text>;
      },
    },
    {
      title: '供应商', key: 'supplier', width: 140,
      render: (_: any, r: TraceCode) => {
        const s = mockSuppliers.find(sp => sp.supplierCode === r.supplierCode);
        return <Text style={{ fontSize: 12 }}>{s?.supplierName || r.supplierCode}</Text>;
      },
    },
    {
      title: '状态', dataIndex: 'status', width: 80, align: 'center' as const,
      render: (s: TraceCodeStatus) => (
        <Tag color={STATUS_COLORS[s]} style={{ fontSize: 11, margin: 0 }}>
          {TRACE_CODE_STATUS_LABELS[s]}
        </Tag>
      ),
    },
    {
      title: '是否异常', key: 'anomaly', width: 80, align: 'center' as const,
      render: (_: any, r: TraceCode) => {
        const isAnomaly = anomalyRecords.some(ir => ir.traceCode === r.code);
        return isAnomaly
          ? <Tag color="red" style={{ fontSize: 11, margin: 0 }}>⚠️ 异常</Tag>
          : <Text type="secondary" style={{ fontSize: 12 }}>正常</Text>;
      },
    },
    {
      title: '最近更新时间', key: 'latestUpdate', width: 140,
      defaultSortOrder: 'descend' as const,
      sorter: (a, b) => latestUpdate(a).localeCompare(latestUpdate(b)),
      render: (_: any, r: TraceCode) => {
        const t = latestUpdate(r);
        return <Text style={{ fontSize: 11, color: '#8C8C8C' }}>{timeFmt(t)}</Text>;
      },
    },
    {
      title: '操作', key: 'actions', width: 80, fixed: 'right' as const,
      render: (_: any, r: TraceCode) => (
        <span className="mono" style={{ fontSize: 11, color: '#ED6A0C', cursor: 'pointer', whiteSpace: 'nowrap' }}
          onClick={(e) => { e.stopPropagation(); onViewDetail(r.code); }}>
          <EyeOutlined style={{ marginRight: 2 }} />详情
        </span>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>🔎 溯源码轨迹查询</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>查询、筛选溯源码，点击「详情」查看全生命周期轨迹</Text>
      </div>

      {/* Filters */}
      <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #F0F0F0', padding: '12px 20px', marginBottom: 16 }}>
        <Row gutter={[12, 8]} align="middle">
          <Col flex="auto">
            <Input
              placeholder="搜索溯源码编码..."
              prefix={<SearchOutlined style={{ color: '#8C8C8C' }} />}
              value={searchCode}
              onChange={e => setSearchCode(e.target.value)}
              allowClear
              style={{ maxWidth: 360 }}
            />
          </Col>
          <Col>
            <Space size={8}>
              <Select placeholder="状态" allowClear style={{ width: 110 }}
                value={statusFilter} onChange={setStatusFilter}
                options={Object.entries(TRACE_CODE_STATUS_LABELS).map(([v, l]) => ({ value: v, label: l }))} />
              <Select placeholder="物料" allowClear showSearch style={{ width: 200 }}
                value={materialFilter} onChange={setMaterialFilter}
                options={mockMaterials.map(m => ({ value: m.materialCode, label: `${m.materialCode} ${m.materialName}` }))}
                filterOption={(input, option) => (option?.label as string || '').toLowerCase().includes(input.toLowerCase())} />
              <Select placeholder="供应商" allowClear style={{ width: 160 }}
                value={supplierFilter} onChange={setSupplierFilter}
                options={mockSuppliers.map(s => ({ value: s.supplierCode, label: s.supplierName }))} />
            </Space>
          </Col>
        </Row>
      </div>

      {/* Table */}
      <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #F0F0F0', overflow: 'hidden' }}>
        <Table
          columns={columns}
          dataSource={filtered}
          rowKey="code"
          size="middle"
          scroll={{ x: 1200 }}
          pagination={{
            defaultPageSize: 20,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total, range) => `${range[0]}-${range[1]} / 共 ${total} 条`,
          }}
          onRow={(r) => ({
            style: { cursor: 'pointer' },
            onClick: () => onViewDetail(r.code),
          })}
          locale={{ emptyText: '未找到匹配的溯源码' }}
        />
      </div>
    </div>
  );
}

/* ===== 详情页 ===== */
function TraceDetail({ code, onBack }: { code: string; onBack: () => void }) {
  const navigate = useNavigate();
  const { traceCodes } = useCodeStore();
  const { verificationEvents } = useAdminStore();

  const tc = useMemo(() => traceCodes.find(c => c.code === code), [traceCodes, code]);
  const verEvents = useMemo(() => verificationEvents.filter(e => e.traceCode === code), [verificationEvents, code]);

  const material = useMemo(() => mockMaterials.find(m => m.materialCode === tc?.materialCode), [tc]);
  const supplier = useMemo(() => mockSuppliers.find(s => s.supplierCode === tc?.supplierCode), [tc]);

  if (!code) {
    return (
      <div>
        <Breadcrumb style={{ marginBottom: 12 }} items={[{ title: <a onClick={onBack}>溯源码轨迹查询</a> }, { title: '详情' }]} />
        <div style={{ textAlign: 'center', padding: 80, background: '#fff', borderRadius: 10, border: '1px solid #F0F0F0' }}>
          <Empty description={<Text type="secondary">未指定溯源码</Text>} />
          <Button type="primary" style={{ marginTop: 12 }} onClick={onBack}>前往查询列表</Button>
        </div>
      </div>
    );
  }

  if (!tc) {
    return (
      <div>
        <Breadcrumb style={{ marginBottom: 12 }} items={[{ title: <a onClick={onBack}>溯源码轨迹查询</a> }, { title: '详情' }]} />
        <div style={{ textAlign: 'center', padding: 80, background: '#fff', borderRadius: 10, border: '1px solid #F0F0F0' }}>
          <Empty description={<div><Title level={5} style={{ color: '#E11D48' }}>未找到该溯源码</Title><Text type="secondary">{code}</Text></div>} />
          <Button style={{ marginTop: 12 }} onClick={onBack}>返回列表</Button>
        </div>
      </div>
    );
  }

  const materialName = material?.materialName || tc.materialCode;
  const supplierName = supplier?.supplierName || tc.supplierCode;
  const statusText = TRACE_CODE_STATUS_LABELS[tc.status as TraceCodeStatus] || tc.status;

  const sep = <Text type="secondary" style={{ margin: '0 8px', fontSize: 12 }}>·</Text>;
  const kv = (label: string, value: string) => (
    <span style={{ fontSize: 12, color: '#595959', whiteSpace: 'nowrap' }}>
      <Text type="secondary" style={{ fontSize: 12 }}>{label}：</Text>{value}
    </span>
  );

  /* ===== 构建时间轴 ===== */
  const timelineItems = useMemo(() => {
    const items: Array<{ dot: React.ReactNode; color: string; children: React.ReactNode }> = [];

    const NodeWrap = ({ title, time, children }: { title: string; time: string; children: React.ReactNode }) => (
      <div>
        <div style={{ marginBottom: 4 }}>
          <Text strong style={{ fontSize: 14 }}>{title}</Text>
          <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>{timeFmt(time)}</Text>
        </div>
        <div style={{ lineHeight: '22px' }}>{children}</div>
      </div>
    );

    // 1. 码生成
    items.push({
      color: '#4F46E5', dot: dot('#4F46E5', <SafetyCertificateOutlined />),
      children: <NodeWrap title="码生成" time={tc.createdAt}>
        {kv('物料编码', tc.materialCode)}{sep}
        {kv('物料名称', materialName)}{sep}
        {kv('供应商', supplierName)}
      </NodeWrap>,
    });

    // 2. 标签打印
    const hasPrinted = [TraceCodeStatus.PRINTED, TraceCodeStatus.OUTBOUND, TraceCodeStatus.VERIFIED].includes(tc.status as TraceCodeStatus);
    if (hasPrinted) {
      const printSource = tc.allocationMethod === 'SELF_GENERATED' ? '雅迪基地' : supplierName;
      items.push({
        color: '#3B82F6', dot: dot('#3B82F6', <PrinterOutlined />),
        children: <NodeWrap title="标签打印" time={tc.updatedAt}>
          {kv('打印方', printSource)}{sep}
          {kv('打印任务', tc.printTaskId || '—')}
        </NodeWrap>,
      });
    }

    // 3. 出库激活
    const hasOutbound = [TraceCodeStatus.OUTBOUND, TraceCodeStatus.VERIFIED].includes(tc.status as TraceCodeStatus);
    if (hasOutbound) {
      items.push({
        color: '#16A34A', dot: dot('#16A34A', <TruckOutlined />),
        children: <NodeWrap title="出库激活" time={tc.updatedAt}>
          {kv('出库单号', tc.outboundRecordId || '—')}{sep}
          {kv('目标城市', tc.currentCity || '—')}
        </NodeWrap>,
      });
    }

    // 异常检测：已打印但无出库记录，却有查验事件（疑似供应商私售）
    const hasVerEvents = verEvents.length > 0;
    if (hasVerEvents && !hasOutbound && hasPrinted) {
      items.push({
        color: '#E11D48', dot: dot('#E11D48', <WarningOutlined />),
        children: (
          <div style={{ border: '1px solid #FECACA', borderRadius: 6, padding: '12px 16px', background: '#FFF5F5' }}>
            <NodeWrap title="出库激活 — 缺失" time="—">
              <Text style={{ fontSize: 12, color: '#E11D48' }}>标签已打印但无出库记录，却存在查验事件（疑似供应商私售）</Text>
            </NodeWrap>
          </div>
        ),
      });
    }

    // 4. 查验节点（经销商/车主/服务经理，无固定顺序）
    const VERIFY_ROLE_ORDER: Record<string, number> = { dealer: 0, consumer: 1, service_manager: 2 };
    const sortedVerEvents = [...verEvents].sort((a, b) =>
      (VERIFY_ROLE_ORDER[a.verifyRole] ?? 9) - (VERIFY_ROLE_ORDER[b.verifyRole] ?? 9)
    );
    sortedVerEvents.forEach((evt) => {
      const isAnomaly = evt.result !== VerifyResult.NORMAL;
      const color = isAnomaly ? '#E11D48' : '#D97706';
      const icon = isAnomaly ? <WarningOutlined /> : <AuditOutlined />;
      const roleLabel = VERIFY_ROLE_LABELS[evt.verifyRole] || evt.verifyRole;

      items.push({
        color, dot: dot(color, icon),
        children: (
          <NodeWrap title={`${roleLabel}查验`} time={evt.verifiedAt}>
            {kv('账号', evt.deviceId)}{sep}
            {kv('省份', evt.province)}{sep}
            {kv('城市', evt.city)}
            {isAnomaly && <><br />{kv('异常类型', VERIFY_RESULT_LABELS[evt.result])}</>}
          </NodeWrap>
        ),
      });
    });

    return items;
  }, [tc, verEvents, materialName, supplierName]);

  return (
    <div>
      <Breadcrumb style={{ marginBottom: 16 }} items={[
        { title: <a onClick={onBack}>溯源码轨迹查询</a> },
        { title: '详情' },
      ]} />

      {/* 板块一：溯源码编码（橙色顶部强调条） */}
      <div style={{ background: '#FFFFFF', borderTop: '3px solid #ED6A0C', borderBottom: '1px solid #F0F0F0', borderLeft: '1px solid #F0F0F0', borderRight: '1px solid #F0F0F0', borderRadius: '0 0 10px 10px', padding: '20px 28px', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 10 }}>
          <Space size={12}>
            <Button icon={<ArrowLeftOutlined />}
              onClick={onBack}
              style={{ color: '#ED6A0C', borderColor: '#ED6A0C', fontWeight: 500 }}>
              返回
            </Button>
            <Text type="secondary" style={{ fontSize: 12 }}>溯源码编码</Text>
          </Space>
          <Tag color={STATUS_COLORS[tc.status]} style={{ fontSize: 14, padding: '3px 16px', borderRadius: 4, margin: 0, fontWeight: 600 }}>
            {statusText}
          </Tag>
        </div>
        <span className="mono" style={{ fontSize: 22, fontWeight: 700, color: '#1A1A1A', letterSpacing: '0.3px', wordBreak: 'break-all', lineHeight: 1.3 }}>
          {tc.code}
        </span>
      </div>

      {/* 板块二：关联物料信息 */}
      <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #F0F0F0', padding: '20px 24px', marginBottom: 16 }}>
        <Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 12 }}>关联物料信息</Text>
        <Descriptions column={{ xs: 1, sm: 3 }} size="small" colon={false}>
          <Descriptions.Item label={<Text type="secondary" style={{ fontSize: 12 }}>物料编码</Text>}>
            <span className="mono" style={{ fontSize: 13 }}>{tc.materialCode}</span>
          </Descriptions.Item>
          <Descriptions.Item label={<Text type="secondary" style={{ fontSize: 12 }}>物料名称</Text>}>
            <Text strong>{materialName}</Text>
          </Descriptions.Item>
          <Descriptions.Item label={<Text type="secondary" style={{ fontSize: 12 }}>供应商名称</Text>}>
            <Text strong>{supplierName}</Text>
          </Descriptions.Item>
        </Descriptions>
      </div>

      {/* 板块三：关键节点 */}
      <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #F0F0F0', padding: '20px 24px', marginBottom: 16 }}>
        <Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 16 }}>关键节点</Text>
        <Timeline items={timelineItems} />
      </div>
    </div>
  );
}

/* ===== 入口组件 ===== */
export default function TraceQuery() {
  const { code: routeCode } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const decoded = routeCode ? decodeURIComponent(routeCode) : '';

  const handleViewDetail = (c: string) => {
    navigate(`/admin/trace/${encodeURIComponent(c)}`);
  };

  const handleBack = () => {
    navigate('/admin/trace');
  };

  if (decoded) {
    return <TraceDetail code={decoded} onBack={handleBack} />;
  }

  return <TraceList onViewDetail={handleViewDetail} />;
}
