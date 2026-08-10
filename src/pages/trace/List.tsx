import React, { useState, useMemo } from 'react';
import { Table, Tag, Typography, Space, Input, Select, Row, Col } from 'antd';
import { SearchOutlined, EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useTraceStore } from '../../store/traceStore';
import { mockMaterials, mockSuppliers, mockInspectionRecords } from '../../mock/data';
import { TraceCodeStatus, TRACE_CODE_STATUS_LABELS } from '../../types';
import type { TraceCode } from '../../types';
import type { ColumnsType } from 'antd/es/table';

const { Text } = Typography;


const STATUS_COLORS: Record<string, string> = {
  GENERATED: '#4F46E5', PRINTED: '#D97706', ACTIVATED: '#16A34A', VERIFIED: '#6B7280',
};

export default function TraceList() {
  const navigate = useNavigate();
  const [searchCode, setSearchCode] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [materialFilter, setMaterialFilter] = useState<string | undefined>(undefined);
  const [supplierFilter, setSupplierFilter] = useState<string | undefined>(undefined);

  const traceCodes = useTraceStore((s) => s.traceCodes);
  const verificationEvents = useTraceStore((s) => s.verificationEvents);

  /** 最近更新时间：取所有节点中最新时间（查验 > 激活 > 打印 > 生成） */
  const latestUpdate = (c: TraceCode) => {
    const verTimes = verificationEvents
      .filter(e => e.traceCode === c.traceCode)
      .map(e => e.scannedAt);
    const times = [...verTimes, c.activatedAt, c.printedAt, c.generatedAt].filter(Boolean) as string[];
    return times.sort().reverse()[0];
  };

  const filtered = useMemo(() => {
    let result = [...traceCodes];
    if (searchCode.trim()) {
      const kw = searchCode.trim().toLowerCase();
      result = result.filter(c => c.traceCode.toLowerCase().includes(kw));
    }
    if (statusFilter) result = result.filter(c => c.status === statusFilter);
    if (materialFilter) result = result.filter(c => c.materialCode === materialFilter);
    if (supplierFilter) result = result.filter(c => c.supplierCode === supplierFilter);
    // 按最近更新时间倒序
    result.sort((a, b) => latestUpdate(b).localeCompare(latestUpdate(a)));
    return result.slice(0, 200);
  }, [traceCodes, searchCode, statusFilter, materialFilter, supplierFilter]);

  const columns: ColumnsType<TraceCode> = [
    {
      title: '溯源码编码', dataIndex: 'traceCode', width: 260,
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
      title: '状态', dataIndex: 'status', width: 80, align: 'center',
      render: (s: TraceCodeStatus) => (
        <Tag color={STATUS_COLORS[s]} style={{ fontSize: 11, margin: 0 }}>
          {TRACE_CODE_STATUS_LABELS[s]}
        </Tag>
      ),
    },
    {
      title: '是否异常', key: 'anomaly', width: 80, align: 'center',
      render: (_: any, r: TraceCode) => {
        const isAnomaly = mockInspectionRecords.some(ir => ir.traceCode === r.traceCode);
        return isAnomaly
          ? <Tag color="red" style={{ fontSize: 11, margin: 0 }}>⚠️ 异常</Tag>
          : <Text type="secondary" style={{ fontSize: 12 }}>正常</Text>;
      },
    },
    {
      title: '最近更新时间', key: 'latestUpdate', width: 140,
      sorter: (a, b) => latestUpdate(a).localeCompare(latestUpdate(b)),
      render: (_: any, r: TraceCode) => {
        const t = latestUpdate(r);
        return <Text style={{ fontSize: 11, color: '#8C8C8C' }}>{t.slice(0, 16).replace('T', ' ')}</Text>;
      },
    },
    {
      title: '操作', key: 'actions', width: 80, fixed: 'right',
      render: (_: any, r: TraceCode) => (
        <span className="mono" style={{ fontSize: 11, color: '#ED6A0C', cursor: 'pointer', whiteSpace: 'nowrap' }}
          onClick={() => navigate(`/trace-query/${encodeURIComponent(r.traceCode)}`)}>
          <EyeOutlined style={{ marginRight: 2 }} />详情
        </span>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-header__title">🔎 溯源码查询</h2>
          <p className="page-header__sub">查询、筛选溯源码，点击「详情」查看全生命周期轨迹</p>
        </div>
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
          rowKey="traceCode"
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
            onClick: () => navigate(`/trace-query/${encodeURIComponent(r.traceCode)}`),
          })}
          locale={{ emptyText: '未找到匹配的溯源码' }}
        />
      </div>
    </div>
  );
}
