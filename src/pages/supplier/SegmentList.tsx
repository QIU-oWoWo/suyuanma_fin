import React, { useMemo, useState } from 'react';
import { Card, Table, Tag, Space, Typography, Select, Input, Progress, Tooltip, Row, Col, Statistic, Alert } from 'antd';
import { SearchOutlined, FilterOutlined, WarningOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useCodeStore } from '../../store/codeStore';
import { usePermission } from '../../store/authStore';
import { mockMaterials } from '../../mock/data';
import { SegmentBatch, SegmentBatchItem, SegmentSource } from '../../types';
import { SEGMENT_SOURCE_LABELS } from '../../types';

const { Title, Text } = Typography;

const STATUS_LABELS: Record<string, { c: string; t: string }> = {
  UNUSED: { c: 'blue', t: '未使用' },
  PARTIAL_USED: { c: 'success', t: '使用中' },
  FULLY_USED: { c: 'default', t: '已用完' },
};

export default function SupplierSegmentList() {
  const { user } = usePermission();
  const supplierCode = user?.supplierCode || '000002';
  const supplierName = user?.supplierName || '东莞YY科技有限公司';
  const { segmentBatches } = useCodeStore();
  const [searchText, setSearchText] = useState('');
  const [filterSource, setFilterSource] = useState<string>('all');
  const [filterMaterial, setFilterMaterial] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const myBatches = useMemo(() =>
    segmentBatches.filter(b => b.supplierCode === supplierCode),
    [segmentBatches, supplierCode]
  );

  const stats = useMemo(() => {
    const totalGenerated = myBatches.reduce((s, b) => s + b.items.reduce((ss, i) => ss + i.totalCount, 0), 0);
    const totalUsed = myBatches.reduce((s, b) => s + b.items.reduce((ss, i) => ss + i.usedCount, 0), 0);
    const totalRemaining = totalGenerated - totalUsed;
    const lowBatches = myBatches.filter(b => {
      const total = b.items.reduce((s, i) => s + i.totalCount, 0);
      const used = b.items.reduce((s, i) => s + i.usedCount, 0);
      return (total - used) < total * 0.2 && b.status !== 'FULLY_USED';
    }).length;
    return { totalGenerated, totalUsed, totalRemaining, totalBatches: myBatches.length, lowBatches };
  }, [myBatches]);

  const filtered = useMemo(() => {
    let list = [...myBatches];
    if (filterSource !== 'all') list = list.filter(b => b.source === filterSource);
    if (filterMaterial !== 'all') list = list.filter(b => b.items.some(i => i.materialCode === filterMaterial));
    if (filterStatus !== 'all') list = list.filter(b => b.status === filterStatus);
    if (searchText) {
      const q = searchText.toLowerCase();
      list = list.filter(b => b.batchId.toLowerCase().includes(q) || b.items.some(i => i.materialName.toLowerCase().includes(q) || i.materialCode.toLowerCase().includes(q)));
    }
    return list.sort((a, b) => b.generatedAt.localeCompare(a.generatedAt));
  }, [myBatches, filterSource, filterMaterial, filterStatus, searchText]);

  const columns: ColumnsType<SegmentBatch> = [
    { title: '批次号', dataIndex: 'batchId', width: 140, fixed: 'left' as const, render: (v: string) => <span className="mono" style={{ fontSize: 12, fontWeight: 600 }}>{v}</span> },
    { title: '物料', dataIndex: 'items', width: 200, ellipsis: true,
      render: (items: SegmentBatch['items']) => (
        <Tooltip title={items.map(i => `${i.materialName} (${i.materialCode})`).join(' · ')}>
          <Text style={{ fontSize: 13 }}>{items.map(i => i.materialName).join(' / ')}</Text>
        </Tooltip>
      ),
    },
    {
      title: '来源', dataIndex: 'source', width: 100, align: 'center' as const,
      render: (s: SegmentSource) => {
        const m: Record<string, string> = { PO_SYNC: 'blue', APPLY_APPROVED: 'green', SELF_GENERATED: 'orange' };
        return <Tag color={m[s]} style={{ fontSize: 11 }}>{SEGMENT_SOURCE_LABELS[s]}</Tag>;
      },
    },
    { title: '总量', key: 'totalCount', width: 80, align: 'right' as const,
      render: (_: any, r: SegmentBatch) => {
        const total = r.items.reduce((s, i) => s + i.totalCount, 0);
        return <Text strong style={{ fontSize: 14 }}>{total.toLocaleString()}</Text>;
      },
    },
    { title: '已使用', key: 'usedCount', width: 80, align: 'right' as const,
      render: (_: any, r: SegmentBatch) => {
        const used = r.items.reduce((s, i) => s + i.usedCount, 0);
        return <Text style={{ fontSize: 13 }}>{used.toLocaleString()}</Text>;
      },
    },
    {
      title: '剩余', key: 'remaining', width: 80, align: 'right' as const,
      render: (_: any, r: SegmentBatch) => {
        const total = r.items.reduce((s, i) => s + i.totalCount, 0);
        const used = r.items.reduce((s, i) => s + i.usedCount, 0);
        const rem = total - used;
        const pct = Math.round((rem / total) * 100);
        return (
          <Space size={4}>
            <Text strong style={{ color: rem === 0 ? '#DC2626' : pct <= 20 ? '#D97706' : '#16A34A', fontSize: 14 }}>{rem.toLocaleString()}</Text>
            {pct <= 20 && rem > 0 && <WarningOutlined style={{ color: '#D97706', fontSize: 12 }} />}
          </Space>
        );
      },
    },
    {
      title: '使用进度', key: 'progress', width: 140,
      render: (_: any, r: SegmentBatch) => {
        const total = r.items.reduce((s, i) => s + i.totalCount, 0);
        const used = r.items.reduce((s, i) => s + i.usedCount, 0);
        const pct = Math.round((used / total) * 100);
        return <Tooltip title={`${pct}%`}><Progress percent={pct} size="small" strokeColor={pct >= 80 ? '#16A34A' : pct >= 40 ? '#D97706' : '#0284C7'} format={() => `${pct}%`} /></Tooltip>;
      },
    },
    {
      title: '状态', dataIndex: 'status', width: 80, align: 'center' as const,
      render: (s: string) => <Tag color={STATUS_LABELS[s]?.c} style={{ fontSize: 12 }}>{STATUS_LABELS[s]?.t}</Tag>,
    },
    { title: '生成时间', dataIndex: 'generatedAt', width: 100, render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t.slice(0, 10)}</Text> },
  ];

  const expandedRowRender = (record: SegmentBatch) => (
    <Table
      dataSource={record.items}
      rowKey="materialCode"
      size="small"
      pagination={false}
      columns={[
        { title: '物料编码', dataIndex: 'materialCode', width: 150, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
        { title: '物料名称', dataIndex: 'materialName', width: 200, ellipsis: true },
        { title: '起始码', dataIndex: 'startCode', width: 160, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
        { title: '结束码', dataIndex: 'endCode', width: 160, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
        { title: '总量', dataIndex: 'totalCount', width: 80, align: 'right' as const, render: (v: number) => <Text strong>{v.toLocaleString()}</Text> },
        { title: '已使用', dataIndex: 'usedCount', width: 80, align: 'right' as const, render: (v: number) => <Text>{v.toLocaleString()}</Text> },
        {
          title: '进度', key: 'pct', width: 100,
          render: (_: any, i: SegmentBatchItem) => {
            const pct = Math.round((i.usedCount / i.totalCount) * 100);
            return <Progress percent={pct} size="small" strokeColor={pct >= 80 ? '#16A34A' : pct >= 40 ? '#D97706' : '#0284C7'} />;
          },
        },
      ]}
      style={{ margin: '-8px 0' }}
    />
  );

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>号段管理</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>{supplierName} · 号段使用情况与进度监控</Text>
      </div>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        {[
          { title: '号段总量', value: stats.totalGenerated, color: '#ED6A0C' },
          { title: '已使用', value: stats.totalUsed, color: '#0284C7' },
          { title: '剩余可用', value: stats.totalRemaining, color: '#16A34A' },
          { title: '不足预警', value: stats.lowBatches, color: '#DC2626' },
        ].map((s, i) => (
          <Col xs={24} sm={12} lg={6} key={i}>
            <Card size="small" style={{ borderRadius: 10, textAlign: 'center' }}>
              <Statistic title={s.title} value={s.value} valueStyle={{ color: s.color, fontWeight: 700, fontSize: 24 }} />
            </Card>
          </Col>
        ))}
      </Row>

      {stats.lowBatches > 0 && (
        <Alert type="warning" showIcon message={`${stats.lowBatches} 个号段剩余不足 20%，建议尽快申请新号段`} style={{ marginBottom: 16, borderRadius: 10 }}
          action={<a href="/supplier/segment-apply">立即申请</a>} />
      )}

      <Card style={{ borderRadius: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'center', justifyContent: 'space-between' }}>
          <Space wrap size={12}>
            <Space size={4}><FilterOutlined />
              <Select size="small" style={{ width: 120 }} value={filterSource} onChange={setFilterSource}
                options={[{ value: 'all', label: '全部来源' }, ...Object.entries(SEGMENT_SOURCE_LABELS).map(([k, v]) => ({ value: k, label: v }))]} />
            </Space>
            <Select size="small" style={{ width: 140 }} value={filterMaterial} onChange={setFilterMaterial} showSearch
              options={[{ value: 'all', label: '全部物料' }, ...mockMaterials.map(m => ({ value: m.materialCode, label: m.materialName }))]}
              filterOption={(input, option) => (option?.label as string || '').toLowerCase().includes(input.toLowerCase())} />
            <Select size="small" style={{ width: 100 }} value={filterStatus} onChange={setFilterStatus}
              options={[{ value: 'all', label: '全部状态' }, { value: 'UNUSED', label: '未使用' }, { value: 'PARTIAL_USED', label: '使用中' }, { value: 'FULLY_USED', label: '已用完' }]} />
          </Space>
          <Input size="small" prefix={<SearchOutlined />} placeholder="搜索批次/物料..." style={{ width: 200 }} allowClear value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        </div>
        <Table columns={columns} dataSource={filtered} rowKey="batchId" size="small" scroll={{ x: 1100 }}
          expandable={{ expandedRowRender, rowExpandable: (r: SegmentBatch) => r.items.length > 0 }}
          pagination={{ defaultPageSize: 10, showSizeChanger: true, showTotal: (t: number) => `共 ${t} 条` }} />
      </Card>
    </div>
  );
}
