import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Row, Col, Statistic, Table, Tag, Space, Button, Typography } from 'antd';
import {
  FileTextOutlined, CheckCircleOutlined, WarningOutlined,
  PrinterOutlined, ApartmentOutlined, SearchOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useCodeStore } from '../../store/codeStore';
import { useAdminStore } from '../../store/adminStore';
import { SegmentApplication, SegmentApplyStatus, PrintTask, PrintTaskStatus, AnomalyStatus } from '../../types';

const { Title, Text } = Typography;

export default function AdminWorkspace() {
  const navigate = useNavigate();
  const { applications, codeGenerationBatches, segmentBatches, printTasks } = useCodeStore();
  const { anomalyRecords } = useAdminStore();

  const stats = useMemo(() => {
    const totalCodes = codeGenerationBatches.reduce((s, b) => s + b.totalCount, 0);
    const pendingAudits = applications.filter(a => a.status === SegmentApplyStatus.PENDING).length;
    const activeBatches = segmentBatches.filter(b => b.status !== 'FULLY_USED').length;
    const pendingAnomalies = anomalyRecords.filter(r => r.status === AnomalyStatus.PENDING).length;
    return { totalCodes, pendingAudits, activeBatches, pendingAnomalies };
  }, [codeGenerationBatches, applications, segmentBatches, anomalyRecords]);

  const recentAppColumns: ColumnsType<SegmentApplication> = [
    { title: '申请单号', dataIndex: 'applicationId', width: 110, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
    { title: '供应商', dataIndex: 'supplierName', width: 140, ellipsis: true },
    { title: '物料', dataIndex: 'materialName', width: 180, ellipsis: true, render: (v: string) => <Text style={{ fontSize: 13 }}>{v}</Text> },
    { title: '数量', dataIndex: 'quantity', width: 70, align: 'right' as const, render: (v: number) => <Text strong>{v}</Text> },
    {
      title: '状态', dataIndex: 'status', width: 80, align: 'center' as const,
      render: (s: SegmentApplyStatus) => {
        const m: Record<string, { c: string; t: string }> = {
          PENDING: { c: 'warning', t: '待审核' },
          APPROVED: { c: 'success', t: '已通过' },
          REJECTED: { c: 'error', t: '已驳回' },
        };
        return <Tag color={m[s]?.c} style={{ fontSize: 12 }}>{m[s]?.t}</Tag>;
      },
    },
    { title: '时间', dataIndex: 'appliedAt', width: 90, render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t.slice(0, 10)}</Text> },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>管理员工作台</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>溯源码全生命周期管理与追溯</Text>
      </div>

      {/* Stats */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        {[
          { title: '累计生成码数', value: stats.totalCodes, icon: <FileTextOutlined />, color: '#ED6A0C', bg: '#FFF4EC', suffix: '个' },
          { title: '待审核申请', value: stats.pendingAudits, icon: <CheckCircleOutlined />, color: '#D97706', bg: '#FFFBEB', suffix: '条', onClick: () => navigate('/admin/segment-audit') },
          { title: '活跃号段', value: stats.activeBatches, icon: <PrinterOutlined />, color: '#0284C7', bg: '#F0F9FF', suffix: '个', onClick: () => navigate('/admin/segment-list') },
          { title: '待处理异常', value: stats.pendingAnomalies, icon: <WarningOutlined />, color: '#DC2626', bg: '#FEF2F2', suffix: '条', onClick: () => navigate('/admin/anomaly-ledger') },
        ].map((s, i) => (
          <Col xs={24} sm={12} lg={6} key={i}>
            <Card hoverable={!!(s as any).onClick} onClick={(s as any).onClick} style={{ borderRadius: 10, cursor: (s as any).onClick ? 'pointer' : 'default' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <Statistic title={s.title} value={s.value} suffix={s.suffix} valueStyle={{ color: s.color, fontWeight: 700, fontSize: 28 }} />
                <div style={{ width: 40, height: 40, borderRadius: 10, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {React.cloneElement(s.icon as React.ReactElement, { style: { fontSize: 20, color: s.color } })}
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={16}>
        {/* Recent Applications */}
        <Col xs={24} lg={12}>
          <Card
            title={<Text strong style={{ fontSize: 16 }}>最近号段申请</Text>}
            extra={<Button type="link" size="small" onClick={() => navigate('/admin/segment-audit')}>查看全部 <ArrowRightOutlined /></Button>}
            style={{ borderRadius: 10, marginBottom: 16 }}
          >
            <Table columns={recentAppColumns} dataSource={applications.slice(0, 5)} rowKey="applicationId" size="small" pagination={false} scroll={{ x: 650 }} />
          </Card>
        </Col>

        {/* Recent Print Tasks */}
        <Col xs={24} lg={12}>
          <Card
            title={<Text strong style={{ fontSize: 16 }}>最近打印任务</Text>}
            extra={<Button type="link" size="small" onClick={() => navigate('/admin/print')}>查看全部 <ArrowRightOutlined /></Button>}
            style={{ borderRadius: 10, marginBottom: 16 }}
          >
            <Table
              dataSource={printTasks.slice(0, 5)}
              rowKey="taskId"
              size="small"
              pagination={false}
              columns={[
                { title: '物料', dataIndex: 'materialName', ellipsis: true, render: (v: string) => <Text style={{ fontSize: 13 }}>{v}</Text> },
                { title: '数量', dataIndex: 'quantity', width: 70, align: 'right' as const, render: (v: number) => <Text strong>{v}</Text> },
                { title: '状态', dataIndex: 'status', width: 80, align: 'center' as const, render: (s: PrintTaskStatus) => <Tag color={s === 'COMPLETED' ? 'success' : 'processing'} style={{ fontSize: 12 }}>{s === 'COMPLETED' ? '已完成' : '处理中'}</Tag> },
                { title: '时间', dataIndex: 'createdAt', width: 100, render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t.slice(0, 10)}</Text> },
              ]}
            />
          </Card>
        </Col>
      </Row>

      {/* Quick Actions */}
      <Card title={<Text strong style={{ fontSize: 16 }}>快捷操作</Text>} style={{ borderRadius: 10 }}>
        <Space wrap size={12}>
          <Button type="primary" icon={<FileTextOutlined />} onClick={() => navigate('/admin/po-management')}>采购单管理</Button>
          <Button type="primary" icon={<CheckCircleOutlined />} onClick={() => navigate('/admin/segment-audit')}>号段审核</Button>
          <Button icon={<PrinterOutlined />} onClick={() => navigate('/admin/print')}>打印标签</Button>
          <Button icon={<ApartmentOutlined />} onClick={() => navigate('/admin/node-management')}>节点管理</Button>
          <Button icon={<SearchOutlined />} onClick={() => navigate('/admin/trace')}>轨迹查询</Button>
          <Button icon={<WarningOutlined />} onClick={() => navigate('/admin/anomaly-ledger')}>异常台账</Button>
        </Space>
      </Card>
    </div>
  );
}
