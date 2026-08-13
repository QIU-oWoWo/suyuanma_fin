import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Row, Col, Statistic, Table, Tag, Space, Button, Typography } from 'antd';
import { SendOutlined, UnorderedListOutlined, PrinterOutlined, ArrowRightOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useCodeStore } from '../../store/codeStore';
import { usePermission } from '../../store/authStore';
import { SegmentApplication, SegmentApplyStatus, PrintTask, UserRole } from '../../types';

const { Title, Text } = Typography;

export default function SupplierWorkspace() {
  const navigate = useNavigate();
  const { user } = usePermission();
  const supplierCode = user?.supplierCode || '000002';
  const { applications, segmentBatches, printTasks } = useCodeStore();

  const stats = useMemo(() => {
    const myApps = applications.filter(a => a.supplierCode === supplierCode);
    const myBatches = segmentBatches.filter(b => b.supplierCode === supplierCode);
    const pendingApps = myApps.filter(a => a.status === SegmentApplyStatus.PENDING).length;
    const approvedApps = myApps.filter(a => a.status === SegmentApplyStatus.APPROVED).length;
    const activeBatches = myBatches.filter(b => b.status !== 'FULLY_USED').length;
    const totalPrinted = myBatches.reduce((s, b) => s + b.items.reduce((sum, i) => sum + i.usedCount, 0), 0);

    return { pendingApps, approvedApps, activeBatches, totalPrinted };
  }, [applications, segmentBatches, supplierCode]);

  const recentAppColumns: ColumnsType<SegmentApplication> = [
    { title: '申请单号', dataIndex: 'applicationId', width: 110, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
    { title: '物料', dataIndex: 'materialName', width: 180, ellipsis: true },
    { title: '数量', dataIndex: 'quantity', width: 70, align: 'right' as const, render: (v: number) => <Text strong>{v}</Text> },
    {
      title: '状态', dataIndex: 'status', width: 80, align: 'center' as const,
      render: (s: SegmentApplyStatus) => {
        const m: Record<string, { c: string; t: string }> = {
          PENDING: { c: 'warning', t: '待审批' },
          APPROVED: { c: 'success', t: '已通过' },
          REJECTED: { c: 'error', t: '已驳回' },
        };
        return <Tag color={m[s]?.c}>{m[s]?.t}</Tag>;
      },
    },
    { title: '时间', dataIndex: 'appliedAt', width: 90, render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t.slice(0, 10)}</Text> },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>供应商工作台</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>
          {user?.supplierName || '供应商'} · 号段申请与管理
        </Text>
      </div>

      {/* Stats */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        {[
          { title: '待审批申请', value: stats.pendingApps, icon: <SendOutlined />, color: '#D97706', bg: '#FFFBEB', suffix: '条', onClick: () => navigate('/supplier/segment-apply') },
          { title: '已通过申请', value: stats.approvedApps, icon: <UnorderedListOutlined />, color: '#16A34A', bg: '#F0FDF4', suffix: '条' },
          { title: '可用号段', value: stats.activeBatches, icon: <PrinterOutlined />, color: '#0284C7', bg: '#F0F9FF', suffix: '个', onClick: () => navigate('/supplier/segment-list') },
          { title: '已打印标签', value: stats.totalPrinted, icon: <PrinterOutlined />, color: '#ED6A0C', bg: '#FFF4EC', suffix: '张' },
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
        <Col xs={24} lg={12}>
          <Card
            title={<Text strong style={{ fontSize: 16 }}>最近号段申请</Text>}
            extra={<Button type="link" size="small" onClick={() => navigate('/supplier/segment-apply')}>查看全部 <ArrowRightOutlined /></Button>}
            style={{ borderRadius: 10, marginBottom: 16 }}
          >
            <Table columns={recentAppColumns} dataSource={applications.filter(a => a.supplierCode === supplierCode).slice(0, 5)} rowKey="applicationId" size="small" pagination={false} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title={<Text strong style={{ fontSize: 16 }}>最近打印记录</Text>}
            extra={<Button type="link" size="small" onClick={() => navigate('/supplier/print')}>查看全部 <ArrowRightOutlined /></Button>}
            style={{ borderRadius: 10, marginBottom: 16 }}
          >
            <Table
              dataSource={printTasks.filter(t => t.operatorRole === UserRole.SUPPLIER).slice(0, 5)}
              rowKey="taskId"
              size="small"
              pagination={false}
              columns={[
                { title: '物料', dataIndex: 'materialName', ellipsis: true },
                { title: '数量', dataIndex: 'quantity', width: 60, align: 'right' as const, render: (v: number) => <Text strong>{v}</Text> },
                { title: '时间', dataIndex: 'createdAt', width: 90, render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t.slice(0, 10)}</Text> },
              ]}
            />
          </Card>
        </Col>
      </Row>

      {/* Quick Actions */}
      <Card title={<Text strong style={{ fontSize: 16 }}>快捷操作</Text>} style={{ borderRadius: 10 }}>
        <Space wrap size={12}>
          <Button type="primary" icon={<SendOutlined />} onClick={() => navigate('/supplier/segment-apply')}>申请号段</Button>
          <Button icon={<UnorderedListOutlined />} onClick={() => navigate('/supplier/segment-list')}>查看号段</Button>
          <Button icon={<PrinterOutlined />} onClick={() => navigate('/supplier/print')}>打印标签</Button>
        </Space>
      </Card>
    </div>
  );
}
