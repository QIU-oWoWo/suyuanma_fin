import React, { useMemo, useState } from 'react';
import { Card, Table, Tag, Space, Typography, Select, Input, Button, Row, Col, Statistic } from 'antd';
import { SearchOutlined, DownloadOutlined, WarningOutlined, CheckCircleOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useAdminStore } from '../../store/adminStore';
import { VerificationEvent, VerifyRole, VerifyResult } from '../../types';
import { VERIFY_ROLE_LABELS, VERIFY_RESULT_LABELS } from '../../types';

const { Title, Text } = Typography;

const RESULT_TAGS: Record<string, { c: string; i: React.ReactNode }> = {
  [VerifyResult.NORMAL]: { c: 'success', i: <CheckCircleOutlined /> },
  [VerifyResult.SUSPECT_PRIVATE_SALE]: { c: 'error', i: <WarningOutlined /> },
  [VerifyResult.SUSPECT_DIVERSION]: { c: 'error', i: <WarningOutlined /> },
};

export default function VerificationLog() {
  const { verificationEvents } = useAdminStore();
  const [searchText, setSearchText] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterResult, setFilterResult] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<string>('all');

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const todayEvents = verificationEvents.filter(e => e.verifiedAt.startsWith(today));
    const anomalyCount = verificationEvents.filter(e => e.result !== VerifyResult.NORMAL).length;
    return {
      today: todayEvents.length,
      total: verificationEvents.length,
      anomaly: anomalyCount,
      anomalyRate: verificationEvents.length > 0 ? ((anomalyCount / verificationEvents.length) * 100).toFixed(1) : '0',
    };
  }, [verificationEvents]);

  const filtered = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    let list = [...verificationEvents];
    if (filterRole !== 'all') list = list.filter(e => e.verifyRole === filterRole);
    if (filterResult !== 'all') list = list.filter(e => e.result === filterResult);
    if (timeRange === 'today') list = list.filter(e => e.verifiedAt.startsWith(today));
    else if (timeRange === 'week') {
      const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
      list = list.filter(e => e.verifiedAt >= weekAgo);
    }
    if (searchText) {
      const q = searchText.toLowerCase();
      list = list.filter(e => e.traceCode.toLowerCase().includes(q) || e.city.toLowerCase().includes(q) || e.province.toLowerCase().includes(q));
    }
    return list.sort((a, b) => b.verifiedAt.localeCompare(a.verifiedAt));
  }, [verificationEvents, filterRole, filterResult, timeRange, searchText]);

  const handleExport = () => {
    const header = '溯源码,查验角色,查验结果,省份,城市,设备ID,查验时间\n';
    const rows = filtered.map(e =>
      `"${e.traceCode}","${VERIFY_ROLE_LABELS[e.verifyRole]}","${VERIFY_RESULT_LABELS[e.result]}","${e.province}","${e.city}","${e.deviceId}","${e.verifiedAt}"`
    ).join('\n');
    const blob = new Blob(['﻿' + header + rows], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `查验记录_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns: ColumnsType<VerificationEvent> = [
    { title: '溯源码', dataIndex: 'traceCode', width: 150, fixed: 'left' as const, render: (v: string) => <span className="mono" style={{ fontSize: 11, fontWeight: 600 }}>{v.slice(0, 16)}...</span> },
    {
      title: '角色', dataIndex: 'verifyRole', width: 90, align: 'center' as const,
      render: (v: VerifyRole) => <Tag color="blue" style={{ fontSize: 12 }}>{VERIFY_ROLE_LABELS[v]}</Tag>,
    },
    {
      title: '查验结果', dataIndex: 'result', width: 110, align: 'center' as const,
      render: (v: VerifyResult) => {
        const tag = RESULT_TAGS[v] || { c: 'default', i: null };
        return <Tag color={tag.c} icon={tag.i} style={{ fontSize: 12 }}>{VERIFY_RESULT_LABELS[v]}</Tag>;
      },
    },
    { title: '省市', key: 'location', width: 130, render: (_: any, r: VerificationEvent) => <Text style={{ fontSize: 12 }}>{r.province} {r.city}</Text> },
    { title: '设备ID', dataIndex: 'deviceId', width: 120, render: (v: string) => <span className="mono" style={{ fontSize: 11, color: '#8C8C8C' }}>{v}</span> },
    { title: '查验时间', dataIndex: 'verifiedAt', width: 110, render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t.slice(0, 16).replace('T', ' ')}</Text> },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>查验记录</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>消费者扫码查验记录，监控异常查验行为</Text>
      </div>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        {[
          { title: '今日查验量', value: stats.today, color: '#0284C7' },
          { title: '累计查验量', value: stats.total, color: '#ED6A0C' },
          { title: '异常查验量', value: stats.anomaly, color: '#DC2626' },
          { title: '异常占比', value: `${stats.anomalyRate}%`, color: parseFloat(stats.anomalyRate) > 5 ? '#DC2626' : '#16A34A' },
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
            <Select size="small" style={{ width: 120 }} value={filterRole} onChange={setFilterRole}
              options={[{ value: 'all', label: '全部角色' }, ...Object.entries(VERIFY_ROLE_LABELS).map(([k, v]) => ({ value: k, label: v }))]} />
            <Select size="small" style={{ width: 130 }} value={filterResult} onChange={setFilterResult}
              options={[{ value: 'all', label: '全部结果' }, ...Object.entries(VERIFY_RESULT_LABELS).map(([k, v]) => ({ value: k, label: v }))]} />
            <Select size="small" style={{ width: 100 }} value={timeRange} onChange={setTimeRange}
              options={[{ value: 'all', label: '全部时间' }, { value: 'today', label: '今日' }, { value: 'week', label: '近7天' }]} />
          </Space>
          <Space>
            <Input size="small" prefix={<SearchOutlined />} placeholder="搜索溯源码/城市..." style={{ width: 200 }} allowClear value={searchText} onChange={(e) => setSearchText(e.target.value)} />
            <Button size="small" icon={<DownloadOutlined />} onClick={handleExport}>导出CSV</Button>
          </Space>
        </div>
        <Table columns={columns} dataSource={filtered} rowKey="eventId" size="small" scroll={{ x: 900 }}
          pagination={{ defaultPageSize: 15, showSizeChanger: true, showTotal: (t: number) => `共 ${t} 条` }} />
      </Card>
    </div>
  );
}
