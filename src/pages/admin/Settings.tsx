import React from 'react';
import {
  Card, Form, InputNumber, Select, Button, Typography, Divider,
  Table, message,
} from 'antd';
import {
  SaveOutlined, HistoryOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useSettingsStore } from '../../store/settingsStore';
import { useAuthStore } from '../../store/authStore';
import { ConfigChangeLog } from '../../types';

const { Title, Text } = Typography;

export default function AdminSettings() {
  const { config, changeLogs, updateConfig } = useSettingsStore();
  const { user } = useAuthStore();
  const [form] = Form.useForm();

  const handleFinish = (values: any) => {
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
    updateConfig(changes, user?.userName || '管理员');
    message.success('配置已保存');
    form.setFieldsValue({ ...config, ...changes });
  };

  const logColumns: ColumnsType<ConfigChangeLog> = [
    { title: '操作人', dataIndex: 'operator', width: 100 },
    { title: '操作时间', dataIndex: 'operatedAt', width: 170,
      render: (t: string) => t.slice(0, 16).replace('T', ' ') },
    { title: '变更内容', dataIndex: 'description' },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>⚙️ 系统设置</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>
          标签管理参数配置
        </Text>
      </div>

      <Card style={{ borderRadius: 10, marginBottom: 24 }} title="标签管理参数">
        <Form form={form} layout="vertical" initialValues={config} onFinish={handleFinish}
          style={{ maxWidth: 560 }}>
          <Form.Item name="maxPrintPerTask" label="单个打印任务上限"
            rules={[{ required: true }]}
            extra="超过此数量需拆分打印任务，范围 1-99999">
            <InputNumber min={1} max={99999} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="dataRetentionPeriod" label="数据保留周期"
            rules={[{ required: true }]}
            extra="超过保留周期的台账数据自动归档">
            <Select options={[
              { value: '1y', label: '1 年' },
              { value: '2y', label: '2 年' },
              { value: '3y', label: '3 年' },
              { value: 'permanent', label: '永久保留' },
            ]} />
          </Form.Item>
          <Form.Item name="archiveSchedule" label="归档触发时间"
            rules={[{ required: true }]}
            extra="Cron 表达式，控制定时归档任务触发时间">
            <Select options={[
              { value: '0 1 1 * *', label: '每月 1 日 凌晨 1:00' },
              { value: '0 2 1 * *', label: '每月 1 日 凌晨 2:00' },
              { value: '0 3 1 * *', label: '每月 1 日 凌晨 3:00' },
              { value: '0 0 1 * *', label: '每月 1 日 凌晨 0:00' },
            ]} />
          </Form.Item>
          <Divider />
          <Button type="primary" icon={<SaveOutlined />} htmlType="submit" block>
            保存配置
          </Button>
        </Form>
      </Card>

      {/* Change log */}
      <Card
        title={<span><HistoryOutlined style={{ marginRight: 8 }} />配置变更日志（最近 50 条）</span>}
        style={{ borderRadius: 10 }}
      >
        <Table
          columns={logColumns}
          dataSource={changeLogs}
          rowKey={(r) => `${r.operator}-${r.operatedAt}-${r.description}`}
          pagination={{ pageSize: 10, showTotal: (t: number) => `共 ${t} 条` }}
          size="small"
          locale={{ emptyText: '暂无变更记录' }}
        />
      </Card>
    </div>
  );
}
