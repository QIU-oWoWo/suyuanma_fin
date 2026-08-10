import React, { useState, useMemo, useCallback } from 'react';
import { Card, Tabs, Table, Tag, Space, Button, Typography, Drawer, Descriptions, Select, DatePicker, Input, Row, Col, Modal, message, Badge } from 'antd';
import { EyeOutlined, CheckCircleOutlined, CloseCircleOutlined, SearchOutlined, LinkOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useInspectionStore } from '../../store/inspectionStore';
import { AuditStatus, AUDIT_STATUS_LABELS, SpecialType, SPECIAL_TYPE_LABELS } from '../../types';
import type { SpecialCaseReport } from '../../types';
import type { ColumnsType } from 'antd/es/table';

const { Text } = Typography;
const { RangePicker } = DatePicker;
const { TextArea } = Input;

type TabKey = 'all' | AuditStatus.PENDING_AUDIT | AuditStatus.APPROVED | AuditStatus.REJECTED;

const AUDIT_STATUS_COLORS: Record<string, string> = {
  [AuditStatus.PENDING_AUDIT]: 'orange',
  [AuditStatus.APPROVED]: 'green',
  [AuditStatus.REJECTED]: 'red',
};

export default function SpecialCaseAudit() {
  const navigate = useNavigate();
  const { specialCaseReports, approveReport, rejectReport } = useInspectionStore();

  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [typeFilter, setTypeFilter] = useState<SpecialType | undefined>(undefined);
  const [dateRange, setDateRange] = useState<[string, string] | null>(null);
  const [searchText, setSearchText] = useState('');

  // Drawer
  const [selectedReport, setSelectedReport] = useState<SpecialCaseReport | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Reject modal
  const [rejectModal, setRejectModal] = useState<string | null>(null);
  const [rejectComment, setRejectComment] = useState('');

  // Stats
  const stats = useMemo(() => ({
    all: specialCaseReports.length,
    pending: specialCaseReports.filter((r) => r.auditStatus === AuditStatus.PENDING_AUDIT).length,
    approved: specialCaseReports.filter((r) => r.auditStatus === AuditStatus.APPROVED).length,
    rejected: specialCaseReports.filter((r) => r.auditStatus === AuditStatus.REJECTED).length,
  }), [specialCaseReports]);

  // Filtered data
  const filtered = useMemo(() => {
    let result = [...specialCaseReports];

    if (activeTab !== 'all') {
      result = result.filter((r) => r.auditStatus === activeTab);
    }
    if (typeFilter) result = result.filter((r) => r.specialType === typeFilter);
    if (dateRange?.[0] && dateRange?.[1]) {
      result = result.filter((r) => {
        const d = r.reportTime.slice(0, 10);
        return d >= dateRange[0] && d <= dateRange[1];
      });
    }
    if (searchText) {
      const kw = searchText.toLowerCase();
      result = result.filter((r) =>
        r.reportId.toLowerCase().includes(kw) ||
        r.traceCode.toLowerCase().includes(kw) ||
        r.reporterName.toLowerCase().includes(kw)
      );
    }

    // PENDING 排最前面
    return [...result].sort((a, b) => {
      if (a.auditStatus === AuditStatus.PENDING_AUDIT && b.auditStatus !== AuditStatus.PENDING_AUDIT) return -1;
      if (a.auditStatus !== AuditStatus.PENDING_AUDIT && b.auditStatus === AuditStatus.PENDING_AUDIT) return 1;
      return b.reportTime.localeCompare(a.reportTime);
    });
  }, [specialCaseReports, activeTab, typeFilter, dateRange, searchText]);

  const openDetail = useCallback((report: SpecialCaseReport) => {
    setSelectedReport(report);
    setDrawerOpen(true);
  }, []);

  const handleApprove = useCallback((reportId: string) => {
    Modal.confirm({
      title: '确认通过该特殊情况上报？',
      content: '关联台账将自动关闭。',
      okText: '确认通过',
      cancelText: '取消',
      onOk: () => {
        approveReport(reportId, '管理员A');
        message.success('审核已通过，关联台账已自动关闭');
        if (selectedReport?.reportId === reportId) {
          setSelectedReport(specialCaseReports.find((r) => r.reportId === reportId) || null);
        }
      },
    });
  }, [approveReport, selectedReport, specialCaseReports]);

  const handleReject = useCallback((reportId: string) => {
    if (rejectComment.length < 10) {
      message.warning('驳回原因至少需要 10 个字');
      return;
    }
    rejectReport(reportId, '管理员A', rejectComment);
    message.success('已驳回');
    setRejectModal(null);
    setRejectComment('');
    if (selectedReport?.reportId === reportId) {
      setSelectedReport(specialCaseReports.find((r) => r.reportId === reportId) || null);
    }
  }, [rejectComment, rejectReport, selectedReport, specialCaseReports]);

  const columns: ColumnsType<SpecialCaseReport> = [
    {
      title: '上报单号', dataIndex: 'reportId', width: 160,
      render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span>,
    },
    {
      title: '溯源码', dataIndex: 'traceCode', width: 260,
      render: (v: string) => <span className="mono" style={{ fontSize: 11 }}>{v}</span>,
    },
    {
      title: '关联台账', dataIndex: 'recordId', width: 160,
      render: (v: string) => <span className="mono" style={{ fontSize: 11 }}>{v}</span>,
    },
    {
      title: '特殊情况类型', dataIndex: 'specialType', width: 100,
      render: (v: SpecialType) => <Tag style={{ fontSize: 12 }}>{SPECIAL_TYPE_LABELS[v]}</Tag>,
    },
    {
      title: '上报人', dataIndex: 'reporterName', width: 80,
      render: (v: string) => <Text style={{ fontSize: 13 }}>{v}</Text>,
    },
    {
      title: '上报时间', dataIndex: 'reportTime', width: 110,
      render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t.slice(0, 16).replace('T', ' ')}</Text>,
    },
    {
      title: '审核状态', dataIndex: 'auditStatus', width: 90, align: 'center',
      render: (s: AuditStatus) => <Tag color={AUDIT_STATUS_COLORS[s]} style={{ fontSize: 12, margin: 0 }}>{AUDIT_STATUS_LABELS[s]}</Tag>,
    },
    {
      title: '操作', key: 'actions', width: 140, fixed: 'right',
      render: (_: any, r: SpecialCaseReport) => (
        <Space size={0}>
          <Button size="small" type="link" icon={<LinkOutlined />}
            onClick={() => navigate(`/trace-query/${encodeURIComponent(r.traceCode)}`)}>
            详情
          </Button>
          <Button size="small" type="link" icon={<EyeOutlined />} onClick={() => openDetail(r)}>
            审核
          </Button>
        </Space>
      ),
    },
  ];

  const tabItems = [
    { key: 'all', label: `全部 (${stats.all})` },
    {
      key: AuditStatus.PENDING_AUDIT,
      label: (
        <span style={{ color: stats.pending > 0 ? '#DC2626' : undefined, fontWeight: stats.pending > 0 ? 600 : 400 }}>
          待审核 ({stats.pending})
        </span>
      ),
    },
    { key: AuditStatus.APPROVED, label: `已通过 (${stats.approved})` },
    { key: AuditStatus.REJECTED, label: `已驳回 (${stats.rejected})` },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>📋 特殊情况上报审核</h2>
        <Text type="secondary" style={{ fontSize: 13 }}>
          服务经理线下核实后提交的特殊情况申诉，管理员审核通过后关联台账自动关闭
        </Text>
      </div>

      <Card
        bodyStyle={{ paddingTop: 8 }}
        title={<Text strong style={{ fontSize: 16 }}>审核列表</Text>}
        extra={
          <Space>
            <Input
              prefix={<SearchOutlined />}
              placeholder="搜索上报单号 / 溯源码 / 上报人..."
              size="small"
              style={{ width: 240 }}
              allowClear
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>共 {filtered.length} 条</Text>
          </Space>
        }
      >
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TabKey)}
          items={tabItems}
          style={{ marginBottom: -8 }}
        />

        {/* Filter bar */}
        <div style={{ padding: '12px 0', borderBottom: '1px solid #F0F0F0', marginBottom: 8 }}>
          <Row gutter={[12, 8]} align="middle">
            <Col>
              <Space align="center" size={4}>
                <Text style={{ fontSize: 12, color: '#8C8C8C' }}>特殊情况类型</Text>
                <Select size="small" style={{ width: 120 }} placeholder="全部" allowClear
                  value={typeFilter} onChange={setTypeFilter}
                  options={Object.entries(SPECIAL_TYPE_LABELS).map(([v, l]) => ({ value: v, label: l }))} />
              </Space>
            </Col>
            <Col>
              <Space align="center" size={4}>
                <Text style={{ fontSize: 12, color: '#8C8C8C' }}>上报时间</Text>
                <RangePicker size="small" style={{ width: 220 }}
                  value={dateRange ? dateRange as any : null}
                  onChange={(dates) => setDateRange(dates?.[0] && dates[1] ? [dates[0].format('YYYY-MM-DD'), dates[1].format('YYYY-MM-DD')] : null)} />
              </Space>
            </Col>
          </Row>
        </div>

        <Table
          columns={columns}
          dataSource={filtered}
          rowKey="reportId"
          size="small"
          scroll={{ x: 1160 }}
          pagination={{
            defaultPageSize: 10,
            showSizeChanger: true,
            pageSizeOptions: ['10', '15', '20', '50'],
            showTotal: (total, range) => `${range[0]}-${range[1]} / 共 ${total} 条`,
          }}
          locale={{ emptyText: '暂无审核记录' }}
        />
      </Card>

      {/* Detail drawer */}
      <Drawer
        title="上报单详情"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={560}
        extra={
          selectedReport?.auditStatus === AuditStatus.PENDING_AUDIT && (
            <Space>
              <Button type="primary" icon={<CheckCircleOutlined />}
                onClick={() => handleApprove(selectedReport.reportId)}>通过</Button>
              <Button danger icon={<CloseCircleOutlined />}
                onClick={() => { setRejectModal(selectedReport.reportId); setRejectComment(''); }}>驳回</Button>
            </Space>
          )
        }
      >
        {selectedReport && (
          <>
            <Descriptions column={1} size="small" bordered style={{ marginBottom: 16 }}>
              <Descriptions.Item label="上报单号"><span className="mono">{selectedReport.reportId}</span></Descriptions.Item>
              <Descriptions.Item label="溯源码"><span className="mono">{selectedReport.traceCode}</span></Descriptions.Item>
              <Descriptions.Item label="关联台账">{selectedReport.recordId}</Descriptions.Item>
              <Descriptions.Item label="上报人">{selectedReport.reporterName}</Descriptions.Item>
              <Descriptions.Item label="上报时间">{selectedReport.reportTime.slice(0, 16).replace('T', ' ')}</Descriptions.Item>
              <Descriptions.Item label="特殊情况类型"><Tag>{SPECIAL_TYPE_LABELS[selectedReport.specialType]}</Tag></Descriptions.Item>
              <Descriptions.Item label="审核状态">
                <Tag color={AUDIT_STATUS_COLORS[selectedReport.auditStatus]}>{AUDIT_STATUS_LABELS[selectedReport.auditStatus]}</Tag>
              </Descriptions.Item>
            </Descriptions>

            <div style={{ marginBottom: 16 }}>
              <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>情况说明</Text>
              <div style={{ background: '#FAFAFA', padding: 12, borderRadius: 4, fontSize: 13, lineHeight: 1.6 }}>
                {selectedReport.description}
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>证明材料</Text>
              <Space wrap>
                {selectedReport.attachments.map((f, i) => (
                  <Tag key={i} color="blue" style={{ cursor: 'pointer' }}>📎 {f}</Tag>
                ))}
              </Space>
            </div>

            {selectedReport.auditStatus !== AuditStatus.PENDING_AUDIT && (
              <>
                <div style={{ marginBottom: 8 }}>
                  <Text strong style={{ fontSize: 13 }}>审核信息</Text>
                </div>
                <Descriptions column={1} size="small" bordered>
                  <Descriptions.Item label="审核人">{selectedReport.auditorName}</Descriptions.Item>
                  <Descriptions.Item label="审核时间">{selectedReport.auditTime?.slice(0, 16).replace('T', ' ')}</Descriptions.Item>
                  <Descriptions.Item label={selectedReport.auditStatus === AuditStatus.APPROVED ? '审核意见' : '驳回原因'}>
                    <Text type={selectedReport.auditStatus === AuditStatus.REJECTED ? 'danger' : undefined}>
                      {selectedReport.auditComment}
                    </Text>
                  </Descriptions.Item>
                </Descriptions>
              </>
            )}
          </>
        )}
      </Drawer>

      {/* Reject modal */}
      <Modal
        title="驳回上报"
        open={!!rejectModal}
        onOk={() => rejectModal && handleReject(rejectModal)}
        onCancel={() => { setRejectModal(null); setRejectComment(''); }}
        okText="确认驳回"
        okButtonProps={{ danger: true }}
        cancelText="取消"
      >
        <p style={{ color: '#8C8C8C', fontSize: 13, marginBottom: 8 }}>
          请输入驳回原因（至少 10 个字，供服务经理查看并修改重提）
        </p>
        <TextArea rows={4} value={rejectComment} onChange={(e) => setRejectComment(e.target.value)}
          placeholder="如：证明材料不全，仅提供快递单不足以证明物流错发，请补充物流公司正式出具的错发证明文件后重新提交" />
      </Modal>
    </div>
  );
}
