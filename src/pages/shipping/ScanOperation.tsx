import React, { useState, useRef, useCallback } from 'react';
import { Card, Input, Button, Tag, Typography, Space, Row, Col, Progress, Alert, Modal, Form, Select, InputNumber, message, Breadcrumb } from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import { ScanOutlined, SendOutlined, TagOutlined, CheckCircleOutlined, CloseCircleOutlined, WarningOutlined } from '@ant-design/icons';
import { useShippingStore } from '../../store/shippingStore';
import { SubsidyReason, SUBSIDY_REASON_LABELS } from '../../types';

const { Title, Text } = Typography;

export default function ScanOperation() {
  const { dnNo } = useParams<{ dnNo: string }>();
  const navigate = useNavigate();
  const { deliveryNotes, scanCode, getScanProgress, submitOutbound, scanResults, addReprintRecord } = useShippingStore();
  const [codeInput, setCodeInput] = useState('');
  const [lastResult, setLastResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<any>(null);
  const [reprintOpen, setReprintOpen] = useState(false);
  const inputRef = useRef<any>(null);

  const dn = deliveryNotes.find((d) => d.deliveryNoteNo === dnNo);
  const progress = getScanProgress(dnNo || '');
  const results = scanResults[dnNo || ''] || [];
  const okCount = results.filter((r: any) => r.status === 'ok').length;

  const handleScan = useCallback(() => {
    if (!codeInput.trim() || !dnNo) return;
    const result = scanCode(dnNo, codeInput.trim());
    setLastResult(result);
    setCodeInput('');
    setTimeout(() => inputRef.current?.focus(), 100);
  }, [codeInput, dnNo]);

  const handleSubmit = async () => {
    if (!dnNo) return;
    setSubmitting(true);
    const r = await submitOutbound(dnNo);
    setSubmitResult(r);
    setSubmitting(false);
    if (r.wms && r.platform && r.logistics) message.success('出库提交成功！三路并行回传全部完成');
    else message.warning('部分回传失败，已成功的不会回滚');
  };

  const handleReprint = (values: any) => {
    const item = dn?.items.find((i: any) => i.materialCode === values.materialCode);
    addReprintRecord({ materialCode: values.materialCode, materialName: item?.materialName || '', quantity: values.quantity, reason: values.reason, inboundBatch: null, deliveryNoteNo: dnNo || null, printTaskId: `PT-${Date.now()}`, operator: '赵六' });
    message.success(`补打标签：${values.quantity}张`);
    setReprintOpen(false);
  };

  if (!dn) return <Card><Text type="secondary">交货单 {dnNo} 不存在</Text><Button type="link" onClick={() => navigate('/shipping/workspace')}>返回工作台</Button></Card>;

  const totalQty = dn.items.reduce((s: number, i: any) => s + i.quantity, 0);

  return (
    <div>
      <Breadcrumb style={{ marginBottom: 16 }} items={[{ title: <a onClick={() => navigate('/shipping/workspace')}>出库工作台</a> }, { title: `扫码 ${dn.deliveryNoteNo}` }]} />
      <Title level={4} style={{ marginBottom: 16 }}>📦 扫码操作台 - {dn.deliveryNoteNo}</Title>

      <Row gutter={24}>
        <Col xs={24} md={16}>
          <Card style={{ marginBottom: 16 }}>
            <Space.Compact style={{ width: '100%' }}>
              <Input ref={inputRef} size="large" placeholder="扫描或输入溯源码..." value={codeInput} onChange={(e) => setCodeInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleScan()} prefix={<ScanOutlined />} autoFocus />
              <Button size="large" type="primary" onClick={handleScan}>扫描</Button>
            </Space.Compact>
            {lastResult && (
              <Card size="small" style={{ marginTop: 12, borderLeft: `4px solid ${lastResult.status === 'ok' ? '#16A34A' : lastResult.status === 'duplicate' ? '#D97706' : '#E11D48'}` }}>
                <Space>
                  {lastResult.status === 'ok' ? <CheckCircleOutlined style={{ color: '#16A34A', fontSize: 20 }} /> : lastResult.status === 'duplicate' ? <WarningOutlined style={{ color: '#D97706', fontSize: 20 }} /> : <CloseCircleOutlined style={{ color: '#E11D48', fontSize: 20 }} />}
                  <div><Text strong>{lastResult.traceCode}</Text><br /><Text type="secondary" style={{ fontSize: 12 }}>{lastResult.message}</Text></div>
                </Space>
              </Card>
            )}
          </Card>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <Button type="primary" size="large" icon={<SendOutlined />} onClick={handleSubmit} loading={submitting} disabled={okCount === 0} style={{ minWidth: 200 }}>提交出库 ({okCount}/{totalQty})</Button>
            </div>
            {submitResult && (
              <div style={{ marginTop: 16 }}>
                <Text strong>并行回传结果：</Text>
                <Space direction="vertical" style={{ marginTop: 8 }}>
                  <Tag color={submitResult.wms ? 'success' : 'error'}>① WMS关联回传 {submitResult.wms ? '✅' : '❌'}</Tag>
                  <Tag color={submitResult.platform ? 'success' : 'error'}>② 溯源码平台事件 {submitResult.platform ? '✅' : '❌'}</Tag>
                  <Tag color={submitResult.logistics ? 'success' : 'error'}>③ 物流平台推送 {submitResult.logistics ? '✅' : '❌'}</Tag>
                </Space>
                {(!submitResult.wms || !submitResult.platform || !submitResult.logistics) && <Button size="small" style={{ marginTop: 8 }}>重试失败项</Button>}
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card title="📋 交货单信息" size="small" style={{ marginBottom: 16 }}>
            <div><Text type="secondary">经销商:</Text> {dn.dealerName}</div>
            <div><Text type="secondary">目的地:</Text> {dn.destinationCity}</div>
            <div><Text type="secondary">发货日期:</Text> {dn.shipDate}</div>
            <div style={{ marginTop: 8 }}>{dn.items.map((item: any, i: number) => <Tag key={i}>{item.materialName} ×{item.quantity}</Tag>)}</div>
            <Progress percent={totalQty > 0 ? Math.round((okCount / totalQty) * 100) : 0} format={() => `${okCount}/${totalQty}`} style={{ marginTop: 12 }} strokeColor="#ED6A0C" />
          </Card>
          <Button icon={<TagOutlined />} onClick={() => setReprintOpen(true)} style={{ marginBottom: 16, width: '100%' }}>补打标签（标签脱落）</Button>
          <Card title={`已扫列表 (${okCount})`} size="small" bodyStyle={{ maxHeight: 300, overflow: 'auto', padding: 8 }}>
            {results.length === 0 ? <Text type="secondary">等待扫码...</Text> : results.slice().reverse().map((r: any, i: number) => (
              <div key={i} style={{ padding: '4px 0', borderBottom: '1px solid #F0F0F0', fontSize: 12 }}>
                <Space>
                  {r.status === 'ok' ? <CheckCircleOutlined style={{ color: '#16A34A' }} /> : r.status === 'duplicate' ? <WarningOutlined style={{ color: '#D97706' }} /> : <CloseCircleOutlined style={{ color: '#E11D48' }} />}
                  <Text code style={{ fontSize: 10 }}>{r.traceCode?.slice(-20)}</Text>
                  <Text type="secondary">{r.status === 'ok' ? r.materialName : r.message}</Text>
                </Space>
              </div>
            ))}
          </Card>
        </Col>
      </Row>

      <Modal title="🏷️ 补打标签" open={reprintOpen} onCancel={() => setReprintOpen(false)} footer={null} width={400}>
        <Form onFinish={handleReprint} layout="vertical">
          <Form.Item name="materialCode" label="物料" rules={[{ required: true }]}><Select options={dn.items.map((item: any) => ({ value: item.materialCode, label: item.materialName }))} /></Form.Item>
          <Form.Item name="quantity" label="数量" rules={[{ required: true }]}><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="reason" label="原因" initialValue={SubsidyReason.LABEL_FALLEN_OFF}><Select options={Object.entries(SUBSIDY_REASON_LABELS).map(([v, l]) => ({ value: v, label: l }))} /></Form.Item>
          <Button type="primary" htmlType="submit" block>打印标签</Button>
        </Form>
      </Modal>
    </div>
  );
}
