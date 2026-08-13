import React, { useMemo, useState } from 'react';
import { Card, Table, Tag, Space, Button, Typography, Tabs, Modal, Input, Descriptions, message, Popconfirm, Badge } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, SearchOutlined, EyeOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useCodeStore } from '../../store/codeStore';
import { SegmentApplication, SegmentApplyStatus } from '../../types';

const { Title, Text } = Typography;
const { TextArea } = Input;

type AuditFilter = 'all' | 'pending' | 'approved' | 'rejected';

export default function SegmentAudit() {
  const { applications, approveApplication, rejectApplication } = useCodeStore();
  const [filter, setFilter] = useState<AuditFilter>('all');
  const [searchText, setSearchText] = useState('');
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [rejectTarget, setRejectTarget] = useState<SegmentApplication | null>(null);
  const [rejectComment, setRejectComment] = useState('');
  const [detailTarget, setDetailTarget] = useState<SegmentApplication | null>(null);

  const stats = useMemo(() => ({
    all: applications.length,
    pending: applications.filter(a => a.status === SegmentApplyStatus.PENDING).length,
    approved: applications.filter(a => a.status === SegmentApplyStatus.APPROVED).length,
    rejected: applications.filter(a => a.status === SegmentApplyStatus.REJECTED).length,
  }), [applications]);

  const filteredApps = useMemo(() => {
    let list = [...applications];
    if (filter !== 'all') {
      const statusMap: Record<AuditFilter, SegmentApplyStatus | null> = {
        pending: SegmentApplyStatus.PENDING,
        approved: SegmentApplyStatus.APPROVED,
        rejected: SegmentApplyStatus.REJECTED,
        all: null,
      };
      const s = statusMap[filter];
      if (s) list = list.filter(a => a.status === s);
    }
    if (searchText) {
      const q = searchText.toLowerCase();
      list = list.filter(a =>
        a.applicationId.toLowerCase().includes(q) ||
        a.supplierName.toLowerCase().includes(q) ||
        a.materialName.toLowerCase().includes(q)
      );
    }
    return list.sort((a, b) => {
      if (a.status === SegmentApplyStatus.PENDING && b.status !== SegmentApplyStatus.PENDING) return -1;
      if (a.status !== SegmentApplyStatus.PENDING && b.status === SegmentApplyStatus.PENDING) return 1;
      return b.appliedAt.localeCompare(a.appliedAt);
    });
  }, [applications, filter, searchText]);

  const handleBatchApprove = () => {
    if (selectedRows.length === 0) { message.warning('请选择待审核的记录'); return; }
    selectedRows.forEach(id => approveApplication(id, '批量通过'));
    message.success(`已批量通过 ${selectedRows.length} 条申请`);
    setSelectedRows([]);
  };

  const columns: ColumnsType<SegmentApplication> = [
    { title: '申请单号', dataIndex: 'applicationId', width: 110, render: (v: string) => <span className="mono" style={{ fontSize: 12, fontWeight: 600 }}>{v}</span> },
    { title: '供应商', dataIndex: 'supplierName', width: 150, ellipsis: true, render: (v: string) => <Text style={{ fontSize: 13 }}>{v}</Text> },
    { title: '物料', dataIndex: 'materialName', width: 200, ellipsis: true, render: (v: string) => <Text style={{ fontSize: 13 }}>{v}</Text> },
    {
      title: '数量', dataIndex: 'quantity', width: 80, align: 'right' as const,
      render: (v: number) => <Text strong style={{ fontSize: 14 }}>{v}</Text>,
    },
    { title: '理由', dataIndex: 'reason', width: 120, ellipsis: true },
    {
      title: '状态', dataIndex: 'status', width: 80, align: 'center' as const,
      render: (s: SegmentApplyStatus) => {
        const m: Record<string, { c: string; t: string }> = {
          PENDING: { c: 'warning', t: '待审核' },
          APPROVED: { c: 'success', t: '已通过' },
          REJECTED: { c: 'error', t: '已驳回' },
          WITHDRAWN: { c: 'default', t: '已撤回' },
        };
        return <Tag color={m[s]?.c} style={{ fontSize: 12 }}>{m[s]?.t}</Tag>;
      },
    },
    {
      title: '重提', dataIndex: 'resubmitCount', width: 60, align: 'center' as const,
      render: (v: number) => v > 0 ? <Text style={{ color: '#D97706', fontWeight: 600 }}>{v}次</Text> : <Text type="secondary">—</Text>,
    },
    {
      title: '驳回意见', dataIndex: 'approverComment', width: 150, ellipsis: true,
      render: (v: string, r: SegmentApplication) =>
        r.status === SegmentApplyStatus.REJECTED && v ? <Text style={{ fontSize: 12, color: '#DC2626' }}>{v}</Text> : <Text type="secondary">—</Text>,
    },
    { title: '申请时间', dataIndex: 'appliedAt', width: 100, render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t.slice(0, 10)}</Text> },
    {
      title: '操作', key: 'action', width: 180, fixed: 'right' as const,
      render: (_: any, r: SegmentApplication) => (
        <Space size={4}>
          <Button size="small" type="link" icon={<EyeOutlined />} onClick={() => setDetailTarget(r)}>详情</Button>
          {r.status === SegmentApplyStatus.PENDING && (
            <>
              <Popconfirm title="确认通过?" onConfirm={() => { approveApplication(r.applicationId, '审核通过'); message.success('已通过'); }}>
                <Button size="small" type="primary" icon={<CheckCircleOutlined />}>通过</Button>
              </Popconfirm>
              <Button size="small" danger icon={<CloseCircleOutlined />} onClick={() => { setRejectTarget(r); setRejectComment(''); }}>驳回</Button>
            </>
          )}
        </Space>
      ),
    },
  ];

  const tabItems = [
    { key: 'all', label: `全部 (${stats.all})` },
    {
      key: 'pending',
      label: <span style={{ fontWeight: 600 }}>待审核 ({stats.pending})</span>,
    },
    { key: 'approved', label: `已通过 (${stats.approved})` },
    { key: 'rejected', label: `已驳回 (${stats.rejected})` },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>号段审核</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>接收供应商号段申请，审核并返回结果，通过后自动生成溯源码下发</Text>
      </div>

      <Card style={{ borderRadius: 10 }} bodyStyle={{ paddingTop: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Tabs activeKey={filter} onChange={(k) => setFilter(k as AuditFilter)} items={tabItems} style={{ marginBottom: -16 }} />
          <Space>
            <Input
              prefix={<SearchOutlined />}
              placeholder="搜索..."
              size="small"
              style={{ width: 200 }}
              allowClear
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            {filter === 'pending' && (
              <Button type="primary" size="small" onClick={handleBatchApprove} disabled={selectedRows.length === 0}>
                批量通过 ({selectedRows.length})
              </Button>
            )}
          </Space>
        </div>
        <Table
          columns={columns}
          dataSource={filteredApps}
          rowKey="applicationId"
          size="small"
          scroll={{ x: 1200 }}
          rowSelection={filter === 'pending' ? {
            selectedRowKeys: selectedRows,
            onChange: (keys) => setSelectedRows(keys as string[]),
          } : undefined}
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
                  </div>
                ))}
              </div>
            ),
          }}
          pagination={{ defaultPageSize: 10, showSizeChanger: true, showTotal: (t: number) => `共 ${t} 条` }}
        />
      </Card>

      {/* Detail Modal */}
      <Modal title="申请详情" open={!!detailTarget} onCancel={() => setDetailTarget(null)} footer={<Button onClick={() => setDetailTarget(null)}>关闭</Button>} width={600}>
        {detailTarget && (
          <Descriptions column={2} bordered size="small">
            <Descriptions.Item label="申请单号"><span className="mono">{detailTarget.applicationId}</span></Descriptions.Item>
            <Descriptions.Item label="供应商">{detailTarget.supplierName}</Descriptions.Item>
            <Descriptions.Item label="物料编码"><span className="mono" style={{ fontSize: 12 }}>{detailTarget.materialCode}</span></Descriptions.Item>
            <Descriptions.Item label="物料名称">{detailTarget.materialName}</Descriptions.Item>
            <Descriptions.Item label="申请数量"><Text strong>{detailTarget.quantity}</Text></Descriptions.Item>
            <Descriptions.Item label="申请理由">{detailTarget.reason}</Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={detailTarget.status === 'PENDING' ? 'warning' : detailTarget.status === 'APPROVED' ? 'success' : 'error'}>
                {detailTarget.status === 'PENDING' ? '待审核' : detailTarget.status === 'APPROVED' ? '已通过' : '已驳回'}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="重提次数">{detailTarget.resubmitCount} 次</Descriptions.Item>
            {detailTarget.approverComment && (
              <Descriptions.Item label="审核意见" span={2}>{detailTarget.approverComment}</Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal
        title={<Space><CloseCircleOutlined />驳回号段申请</Space>}
        open={!!rejectTarget}
        onCancel={() => setRejectTarget(null)}
        onOk={() => {
          if (!rejectComment.trim() || rejectComment.trim().length < 10) { message.warning('驳回原因至少10字'); return; }
          rejectApplication(rejectTarget!.applicationId, rejectComment.trim());
          message.success('已驳回');
          setRejectTarget(null);
        }}
        okText="确认驳回"
        okButtonProps={{ danger: true }}
        width={480}
      >
        {rejectTarget && (
          <>
            <Descriptions column={2} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="申请单号"><span className="mono">{rejectTarget.applicationId}</span></Descriptions.Item>
              <Descriptions.Item label="供应商">{rejectTarget.supplierName}</Descriptions.Item>
              <Descriptions.Item label="物料">{rejectTarget.materialName}</Descriptions.Item>
              <Descriptions.Item label="数量"><Text strong>{rejectTarget.quantity}</Text></Descriptions.Item>
            </Descriptions>
            <Text strong style={{ display: 'block', marginBottom: 8, fontSize: 13 }}>驳回原因 <Text type="danger">*</Text>（至少10字）</Text>
            <TextArea rows={3} placeholder="请填写驳回原因，供应商将看到此意见..." value={rejectComment} onChange={(e) => setRejectComment(e.target.value)} />
          </>
        )}
      </Modal>
    </div>
  );
}
