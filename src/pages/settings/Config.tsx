import React, { useState } from 'react';
import { Card, Form, InputNumber, Select, Button, Typography, Divider, Table, Modal, Input, message } from 'antd';
import { SaveOutlined, HistoryOutlined } from '@ant-design/icons';
import { useInspectionStore } from '../../store/inspectionStore';
import type { ConfigChangeLog } from '../../types';
import type { ColumnsType } from 'antd/es/table';

const { Title, Text } = Typography;
const { TextArea } = Input;

export default function SettingsConfig() {
  const { config, updateConfig, configChangeLogs } = useInspectionStore();
  const [form] = Form.useForm();
  const [reasonModal, setReasonModal] = useState(false);
  const [pendingValues, setPendingValues] = useState<Record<string, any>>({});
  const [changeReason, setChangeReason] = useState('');

  const handleFinish = (values: any) => {
    // Check if anything actually changed
    const changes: Record<string, any> = {};
    for (const key of Object.keys(values)) {
      if (String(values[key]) !== String((config as any)[key])) {
        changes[key] = values[key];
      }
    }
    if (Object.keys(changes).length === 0) {
      message.info('配置未发生变更');
      return;
    }
    setPendingValues(changes);
    setChangeReason('');
    setReasonModal(true);
  };

  const handleConfirmSave = () => {
    if (changeReason.length < 5) {
      message.warning('变更原因至少需要 5 个字');
      return;
    }
    updateConfig(pendingValues, changeReason);
    message.success('配置已保存');
    setReasonModal(false);
    setPendingValues({});
    setChangeReason('');
  };

  const logColumns: ColumnsType<ConfigChangeLog> = [
    { title: '操作人', dataIndex: 'operator', width: 100 },
    { title: '操作时间', dataIndex: 'operatedAt', width: 140, render: (t: string) => t.slice(0, 16).replace('T', ' ') },
    { title: '配置项', dataIndex: 'configKey', width: 140, render: (k: string) => {
      const labels: Record<string, string> = { crossSellDistanceKm: '窜货距离阈值', maxPrintPerTask: '打印任务上限', subsidyRateAlertPercent: '补贴标告警阈值', labelTemplateVersion: '标签模板版本', dataRetentionPeriod: '数据保留周期', archiveSchedule: '归档触发时间' };
      return labels[k] || k;
    }},
    { title: '变更前', dataIndex: 'oldValue', width: 100 },
    { title: '变更后', dataIndex: 'newValue', width: 100 },
    { title: '变更原因', dataIndex: 'changeReason', ellipsis: true },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-header__title">⚙️ 系统配置</h2>
          <p className="page-header__sub">窜货阈值、打印上限、数据保留策略等参数管理</p>
        </div>
      </div>

      <Card style={{ maxWidth: 600, marginBottom: 24 }}>
        <Form form={form} layout="vertical" initialValues={config} onFinish={handleFinish}>
          <Form.Item name="crossSellDistanceKm" label="窜货判定距离阈值（km）" rules={[{ required: true }]} extra="发货城市与查验城市直线距离超过此值判定为窜货，范围 0-9999">
            <InputNumber min={0} max={9999} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="maxPrintPerTask" label="单个打印任务上限" rules={[{ required: true }]} extra="超过此数量需拆分打印任务，范围 1-99999">
            <InputNumber min={1} max={99999} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="subsidyRateAlertPercent" label="补贴标占比告警阈值（%）" rules={[{ required: true }]} extra="超出触发供应商贴标质量告警，范围 0-100">
            <InputNumber min={0} max={100} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="labelTemplateVersion" label="标签模板版本">
            <Input readOnly />
          </Form.Item>
          <Form.Item name="dataRetentionPeriod" label="数据保留周期" rules={[{ required: true }]} extra="超过保留周期的台账数据自动归档，仍可查询但不在默认列表中展示">
            <Select options={[
              { value: '1y', label: '1 年' }, { value: '2y', label: '2 年' },
              { value: '3y', label: '3 年' }, { value: 'permanent', label: '永久保留' },
            ]} />
          </Form.Item>
          <Form.Item name="archiveSchedule" label="归档触发时间" rules={[{ required: true }]} extra="Cron 表达式，控制定时归档任务触发时间">
            <Select options={[
              { value: '0 1 1 * *', label: '每月 1 日 凌晨 1:00' },
              { value: '0 2 1 * *', label: '每月 1 日 凌晨 2:00' },
              { value: '0 3 1 * *', label: '每月 1 日 凌晨 3:00' },
              { value: '0 0 1 * *', label: '每月 1 日 凌晨 0:00' },
            ]} />
          </Form.Item>
          <Divider />
          <Button type="primary" icon={<SaveOutlined />} htmlType="submit" block>保存配置</Button>
        </Form>
      </Card>

      {/* Change log */}
      <Card title={<span><HistoryOutlined style={{ marginRight: 8 }} />配置变更日志（最近 50 条）</span>} size="small">
        <Table
          columns={logColumns}
          dataSource={configChangeLogs}
          rowKey={(r) => `${r.operatedAt}-${r.configKey}`}
          pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条` }}
          size="small"
        />
      </Card>

      {/* Reason modal */}
      <Modal
        title="配置变更确认"
        open={reasonModal}
        onOk={handleConfirmSave}
        onCancel={() => setReasonModal(false)}
        okText="确认保存"
        cancelText="取消"
      >
        <p style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 8 }}>检测到以下配置项发生变更，请填写变更原因（至少 5 个字）：</p>
        <div style={{ marginBottom: 12, fontSize: 13 }}>
          {Object.entries(pendingValues).map(([k, v]) => (
            <div key={k} style={{ marginBottom: 4 }}>· <Text strong>{k}</Text>：{String((config as any)[k])} → <Text type="danger">{String(v)}</Text></div>
          ))}
        </div>
        <TextArea rows={3} value={changeReason} onChange={(e) => setChangeReason(e.target.value)} placeholder="请填写变更原因，如：根据最新渠道管理政策调整窜货判定标准" />
      </Modal>
    </div>
  );
}
