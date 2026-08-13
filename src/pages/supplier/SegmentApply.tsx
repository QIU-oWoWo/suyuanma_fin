import React, { useMemo, useState } from 'react';
import { Card, Form, Select, InputNumber, Button, Table, Tag, Space, Typography, message, Popconfirm, Empty, Modal, Input } from 'antd';
import { SendOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useCodeStore } from '../../store/codeStore';
import { usePermission } from '../../store/authStore';
import { mockMaterials } from '../../mock/data';
import { SegmentApplication, SegmentApplyStatus } from '../../types';

const { Title, Text } = Typography;
const { TextArea } = Input;

export default function SegmentApply() {
  const { user } = usePermission();
  const { applications, submitApplication, withdrawApplication, resubmitApplication } = useCodeStore();
  const supplierCode = user?.supplierCode || '000002';
  const supplierName = user?.supplierName || '东莞YY科技有限公司';

  const [modalOpen, setModalOpen] = useState(false);
  const [materialCode, setMaterialCode] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(0);
  const [reason, setReason] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const myApps = useMemo(() =>
    applications.filter(a => a.supplierCode === supplierCode).sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)),
    [applications, supplierCode]
  );

  const openModal = () => {
    setMaterialCode('');
    setQuantity(0);
    setReason('');
    setModalOpen(true);
  };

  const handleSubmit = () => {
    if (!materialCode) { message.warning('请选择物料'); return; }
    if (quantity <= 0 || quantity > 99999) { message.warning('申请数量需在1-99999之间'); return; }
    if (!reason.trim()) { message.warning('请填写申请理由'); return; }

    setSubmitting(true);
    const mat = mockMaterials.find(m => m.materialCode === materialCode);
    submitApplication({
      supplierCode,
      supplierName,
      materialCode,
      materialName: mat?.materialName || materialCode,
      quantity,
      reason: reason.trim(),
      appliedAt: new Date().toISOString(),
    });
    message.success('号段申请已提交');
    setSubmitting(false);
    setModalOpen(false);
  };

  const columns: ColumnsType<SegmentApplication> = [
    { title: '申请单号', dataIndex: 'applicationId', width: 110, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
    { title: '物料', dataIndex: 'materialName', width: 200, ellipsis: true, render: (v: string) => <Text style={{ fontSize: 13 }}>{v}</Text> },
    { title: '数量', dataIndex: 'quantity', width: 80, align: 'right' as const, render: (v: number) => <Text strong style={{ fontSize: 14 }}>{v}</Text> },
    { title: '理由', dataIndex: 'reason', width: 160, ellipsis: true },
    {
      title: '状态', dataIndex: 'status', width: 90, align: 'center' as const,
      render: (s: SegmentApplyStatus) => {
        const m: Record<string, { c: string; t: string }> = {
          PENDING: { c: 'warning', t: '待审批' },
          APPROVED: { c: 'success', t: '已通过' },
          REJECTED: { c: 'error', t: '已驳回' },
          WITHDRAWN: { c: 'default', t: '已撤回' },
        };
        return <Tag color={m[s]?.c} style={{ fontSize: 12 }}>{m[s]?.t}</Tag>;
      },
    },
    {
      title: '审核结果', dataIndex: 'approverComment', width: 150, ellipsis: true,
      render: (v: string, r: SegmentApplication) =>
        r.status === SegmentApplyStatus.REJECTED && v
          ? <Text style={{ fontSize: 12, color: '#DC2626' }}>{v}</Text>
          : <Text type="secondary" style={{ fontSize: 12 }}>—</Text>,
    },
    { title: '提交时间', dataIndex: 'appliedAt', width: 100, render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t.slice(0, 10)}</Text> },
    {
      title: '操作', key: 'action', width: 140, fixed: 'right' as const,
      render: (_: any, r: SegmentApplication) => (
        <Space size={4}>
          {r.status === SegmentApplyStatus.PENDING && (
            <Popconfirm title="确认撤回?" onConfirm={() => { withdrawApplication(r.applicationId); message.success('已撤回'); }}>
              <Button size="small" danger>撤回</Button>
            </Popconfirm>
          )}
          {r.status === SegmentApplyStatus.REJECTED && r.resubmitCount < 1 && (
            <Button size="small" type="primary" onClick={() => resubmitApplication(r.applicationId, r.quantity, r.reason)}>重提</Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>号段申请</Title>
          <Text type="secondary" style={{ fontSize: 13 }}>提交号段审核申请，通过后自动下发溯源码</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={openModal}>
          新建申请
        </Button>
      </div>

      {/* History */}
      <Card title={<Text strong style={{ fontSize: 16 }}>申请记录</Text>} style={{ borderRadius: 10 }}>
        {myApps.length === 0 ? (
          <Empty description="暂无申请记录" />
        ) : (
          <Table
            columns={columns}
            dataSource={myApps}
            rowKey="applicationId"
            size="small"
            scroll={{ x: 1000 }}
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
                    </div>
                  ))}
                </div>
              ),
            }}
            pagination={{ defaultPageSize: 10, showSizeChanger: true, showTotal: (t: number) => `共 ${t} 条` }}
          />
        )}
      </Card>

      {/* Apply Modal */}
      <Modal
        title="新建号段申请"
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        okText="提交申请"
        cancelText="取消"
        confirmLoading={submitting}
        destroyOnClose
      >
        <Form layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item label="选择物料" required>
            <Select
              showSearch
              placeholder="搜索物料名称或编码..."
              value={materialCode || undefined}
              onChange={(v) => setMaterialCode(v || '')}
              options={mockMaterials.map(m => ({ value: m.materialCode, label: `${m.materialName}（${m.materialCode}）` }))}
              filterOption={(input, option) => (option?.label as string || '').toLowerCase().includes(input.toLowerCase())}
            />
          </Form.Item>
          <Form.Item label="申请数量" required>
            <InputNumber style={{ width: '100%' }} min={1} max={99999} value={quantity || null} onChange={(v) => setQuantity(v || 0)} placeholder="输入申请数量（上限99,999）" />
          </Form.Item>
          <Form.Item label="申请理由" required>
            <TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="请填写申请理由，如：新增订单需求、产能不足等" maxLength={200} showCount />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
