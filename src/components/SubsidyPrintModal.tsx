import React, { useState } from 'react';
import { Modal, Form, InputNumber, Select, Descriptions, Alert } from 'antd';
import { TagOutlined } from '@ant-design/icons';
import { SubsidyReason, SUBSIDY_REASON_LABELS } from '../types';

interface SubsidyPrintModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: (quantity: number, reason: SubsidyReason) => void;
  materialName: string;
  materialCode: string;
  maxQuantity: number;
  defaultReason?: SubsidyReason;
}

export default function SubsidyPrintModal({
  open, onCancel, onConfirm,
  materialName, materialCode, maxQuantity,
  defaultReason = SubsidyReason.NOT_LABELED,
}: SubsidyPrintModalProps) {
  const [quantity, setQuantity] = useState(maxQuantity);
  const [reason, setReason] = useState<SubsidyReason>(defaultReason);
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 600));
    onConfirm(quantity, reason);
    setLoading(false);
  };

  return (
    <Modal
      title={
        <span>
          <TagOutlined style={{ marginRight: 8 }} />
          补贴标打印
        </span>
      }
      open={open}
      onCancel={onCancel}
      onOk={handleConfirm}
      confirmLoading={loading}
      okText="打印标签"
      cancelText="取消"
      width={440}
    >
      <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
        <Descriptions.Item label="物料">{materialName}</Descriptions.Item>
        <Descriptions.Item label="编码">{materialCode}</Descriptions.Item>
      </Descriptions>

      <Form layout="vertical">
        <Form.Item label="数量" required>
          <InputNumber
            min={1}
            max={maxQuantity}
            value={quantity}
            onChange={(v) => setQuantity(v || 1)}
            style={{ width: '100%' }}
          />
        </Form.Item>
        <Form.Item label="原因" required>
          <Select
            value={reason}
            onChange={(v) => setReason(v)}
            options={Object.entries(SUBSIDY_REASON_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
          />
        </Form.Item>
      </Form>

      <Alert
        message="补贴标的码同样走完整状态机，计入补贴标占比监控"
        type="info"
        showIcon
        style={{ fontSize: 12 }}
      />
    </Modal>
  );
}
