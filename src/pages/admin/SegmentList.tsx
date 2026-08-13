import React, { useMemo, useState } from 'react';
import { Card, Table, Tag, Space, Button, Typography, Select, Input, Statistic, Row, Col, Progress, Tooltip } from 'antd';
import { SearchOutlined, DownloadOutlined, FilterOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useCodeStore } from '../../store/codeStore';
import { mockMaterials } from '../../mock/data';
import { SegmentBatch, SegmentBatchItem, SegmentSource } from '../../types';
import { SEGMENT_SOURCE_LABELS } from '../../types';

const { Title, Text } = Typography;

const STATUS_LABELS: Record<string, { c: string; t: string }> = {
  UNUSED: { c: 'blue', t: '未使用' },
  PARTIAL_USED: { c: 'success', t: '使用中' },
  FULLY_USED: { c: 'default', t: '已用完' },
};

export default function SegmentList() {
  const { segmentBatches } = useCodeStore();
  const [searchText, setSearchText] = useState('');
  const [filterSource, setFilterSource] = useState<string>('all');
  const [filterMaterial, setFilterMaterial] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const stats = useMemo(() => {
    const totalGenerated = segmentBatches.reduce((s, b) => s + b.items.reduce((ss, i) => ss + i.totalCount, 0), 0);
    const totalUsed = segmentBatches.reduce((s, b) => s + b.items.reduce((ss, i) => ss + i.usedCount, 0), 0);
    const totalRemaining = totalGenerated - totalUsed;
    return { totalGenerated, totalUsed, totalRemaining, totalBatches: segmentBatches.length };
  }, [segmentBatches]);

  const filtered = useMemo(() => {
    let list = [...segmentBatches];
    if (filterSource !== 'all') list = list.filter(b => b.source === filterSource);
    if (filterMaterial !== 'all') list = list.filter(b => b.items.some(i => i.materialCode === filterMaterial));
    if (filterStatus !== 'all') list = list.filter(b => b.status === filterStatus);
    if (searchText) {
      const q = searchText.toLowerCase();
      list = list.filter(b =>
        b.batchId.toLowerCase().includes(q) ||
        b.supplierName.toLowerCase().includes(q) ||
        b.items.some(i => i.materialName.toLowerCase().includes(q) || i.materialCode.toLowerCase().includes(q))
      );
    }
    return list.sort((a, b) => b.generatedAt.localeCompare(a.generatedAt));
  }, [segmentBatches, filterSource, filterMaterial, filterStatus, searchText]);

  const handleExport = () => {
    const header = '批次号,物料,供应商,来源,总量,已使用,剩余,状态,生成时间\n';
    const rows = filtered.map(b => {
      const total = b.items.reduce((s, i) => s + i.totalCount, 0);
      const used = b.items.reduce((s, i) => s + i.usedCount, 0);
      const materials = b.items.map(i => i.materialName).join(' / ');
      return `"${b.batchId}","${materials}","${b.supplierName}","${SEGMENT_SOURCE_LABELS[b.source]}","${total}","${used}","${total - used}","${STATUS_LABELS[b.status]?.t}","${b.generatedAt}"`;
    }).join('\n');
    const blob = new Blob(['﻿' + header + rows], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `号段管理_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns: ColumnsType<SegmentBatch> = [
    { title: '批次号', dataIndex: 'batchId', width: 140, fixed: 'left' as const, render: (v: string) => <span className="mono" style={{ fontSize: 12, fontWeight: 600 }}>{v}</span> },
    { title: '物料', dataIndex: 'items', width: 200, ellipsis: true,
      render: (items: SegmentBatch['items']) => (
        <Tooltip title={items.map(i => `${i.materialName} (${i.materialCode})`).join(' · ')}>
          <Text style={{ fontSize: 13 }}>{items.map(i => i.materialName).join(' / ')}</Text>
        </Tooltip>
      ),
    },
    { title: '供应商', dataIndex: 'supplierName', width: 140, ellipsis: true },
    {
      title: '来源', dataIndex: 'source', width: 100, align: 'center' as const,
      render: (s: SegmentSource) => {
        const m: Record<string, string> = { PO_SYNC: 'blue', APPLY_APPROVED: 'green', SELF_GENERATED: 'orange' };
        return <Tag color={m[s]} style={{ fontSize: 11 }}>{SEGMENT_SOURCE_LABELS[s]}</Tag>;
      },
    },
    {
      title: '总量', key: 'totalCount', width: 80, align: 'right' as const,
      render: (_: any, r: SegmentBatch) => {
        const total = r.items.reduce((s, i) => s + i.totalCount, 0);
        return <Text strong style={{ fontSize: 14 }}>{total.toLocaleString()}</Text>;
      },
    },
    {
      title: '已使用', key: 'usedCount', width: 80, align: 'right' as const,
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
        return <Text strong style={{ color: rem === 0 ? '#DC2626' : '#16A34A', fontSize: 14 }}>{rem.toLocaleString()}</Text>;
      },
    },
    {
      title: '使用进度', key: 'progress', width: 140,
      render: (_: any, r: SegmentBatch) => {
        const total = r.items.reduce((s, i) => s + i.totalCount, 0);
        const used = r.items.reduce((s, i) => s + i.usedCount, 0);
        const pct = Math.round((used / total) * 100);
        return (
          <Tooltip title={`${pct}%`}>
            <Progress percent={pct} size="small" strokeColor={pct >= 90 ? '#16A34A' : pct >= 50 ? '#D97706' : '#0284C7'} />
          </Tooltip>
        );
      },
    },
    {
      title: '状态', dataIndex: 'status', width: 80, align: 'center' as const,
      render: (s: string) => <Tag color={STATUS_LABELS[s]?.c} style={{ fontSize: 12 }}>{STATUS_LABELS[s]?.t}</Tag>,
    },
    {
      title: '生成时间', dataIndex: 'generatedAt', width: 100,
      render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t.slice(0, 10)}</Text>,
    },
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
            return <Progress percent={pct} size="small" strokeColor={pct >= 90 ? '#16A34A' : pct >= 50 ? '#D97706' : '#0284C7'} />;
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
        <Text type="secondary" style={{ fontSize: 13 }}>查看所有号段的使用情况、来源与状态分布</Text>
      </div>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        {[
          { title: '总生成量', value: stats.totalGenerated, color: '#ED6A0C' },
          { title: '已使用量', value: stats.totalUsed, color: '#0284C7' },
          { title: '剩余量', value: stats.totalRemaining, color: '#16A34A' },
          { title: '号段总数', value: stats.totalBatches, color: '#7C3AED' },
        ].map((s, i) => (
          <Col xs={24} sm={12} lg={6} key={i}>
            <Card size="small" style={{ borderRadius: 10, textAlign: 'center' }}>
              <Statistic title={s.title} value={s.value} valueStyle={{ color: s.color, fontWeight: 700, fontSize: 24 }} />
            </Card>
          </Col>
        ))}
      </Row>

      <Card style={{ borderRadius: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'center', justifyContent: 'space-between' }}>
          <Space wrap size={12}>
            <Space size={4}>
              <FilterOutlined />
              <Select size="small" style={{ width: 120 }} value={filterSource} onChange={setFilterSource}
                options={[{ value: 'all', label: '全部来源' }, ...Object.entries(SEGMENT_SOURCE_LABELS).map(([k, v]) => ({ value: k, label: v }))]} />
            </Space>
            <Select size="small" style={{ width: 140 }} value={filterMaterial} onChange={setFilterMaterial} showSearch
              options={[{ value: 'all', label: '全部物料' }, ...mockMaterials.map(m => ({ value: m.materialCode, label: m.materialName }))]}
              filterOption={(input, option) => (option?.label as string || '').toLowerCase().includes(input.toLowerCase())} />
            <Select size="small" style={{ width: 100 }} value={filterStatus} onChange={setFilterStatus}
              options={[{ value: 'all', label: '全部状态' }, { value: 'UNUSED', label: '未使用' }, { value: 'PARTIAL_USED', label: '使用中' }, { value: 'FULLY_USED', label: '已用完' }]} />
          </Space>
          <Space>
            <Input size="small" prefix={<SearchOutlined />} placeholder="搜索批次/供应商/物料..." style={{ width: 220 }} allowClear value={searchText} onChange={(e) => setSearchText(e.target.value)} />
            <Button size="small" icon={<DownloadOutlined />} onClick={handleExport}>导出CSV</Button>
          </Space>
        </div>
        <Table columns={columns} dataSource={filtered} rowKey="batchId" size="small" scroll={{ x: 1200 }}
          expandable={{ expandedRowRender, rowExpandable: (r: SegmentBatch) => r.items.length > 0 }}
          pagination={{ defaultPageSize: 15, showSizeChanger: true, showTotal: (t: number) => `共 ${t} 条` }} />
      </Card>
    </div>
  );
}
