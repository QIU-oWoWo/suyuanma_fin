import React, { useState } from 'react';
import { Modal, Form, InputNumber, Select, Alert, Descriptions } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';

interface PrintConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: (quantity: number) => void;
  materialName: string;
  materialCode: string;
  maxQuantity: number;
  startCode: string;
  endCode: string;
  defaultPrinter?: string;
}

export default function PrintConfirmModal({
  open, onCancel, onConfirm,
  materialName, materialCode, maxQuantity,
  startCode, endCode, defaultPrinter = '默认打印机',
}: PrintConfirmModalProps) {
  const [quantity, setQuantity] = useState(maxQuantity);
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    // Simulate print delay
    await new Promise((r) => setTimeout(r, 800));
    onConfirm(quantity);
    setLoading(false);
  };

  return (
    <Modal
      title={
        <span>
          <PrinterOutlined style={{ marginRight: 8 }} />
          确认打印
        </span>
      }
      open={open}
      onCancel={onCancel}
      onOk={handleConfirm}
      confirmLoading={loading}
      okText="确认打印"
      cancelText="取消"
      width={480}
    >
      <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
        <Descriptions.Item label="物料">{materialName}</Descriptions.Item>
        <Descriptions.Item label="编码">{materialCode}</Descriptions.Item>
        <Descriptions.Item label="号段范围">
          <code style={{ fontSize: 11 }}>{startCode}</code>
          <br />
          <code style={{ fontSize: 11 }}>{endCode}</code>
        </Descriptions.Item>
      </Descriptions>

      <Form layout="vertical">
        <Form.Item label="打印数量" required>
          <InputNumber
            min={1}
            max={maxQuantity}
            value={quantity}
            onChange={(v) => setQuantity(v || 1)}
            style={{ width: '100%' }}
            addonAfter={`/ ${maxQuantity}`}
          />
        </Form.Item>
        <Form.Item label="打印机">
          <Select
            defaultValue={defaultPrinter}
            options={[
              { value: '默认打印机', label: '默认打印机' },
              { value: 'PRINT-SZ-FAC01', label: 'PRINT-SZ-FAC01 (深圳)' },
              { value: 'PRINT-DG-FAC01', label: 'PRINT-DG-FAC01 (东莞)' },
            ]}
          />
        </Form.Item>
      </Form>

      <Alert
        message="打印后码状态立即变为PRINTED（已打印），不可撤销"
        type="warning"
        showIcon
        style={{ marginTop: 8 }}
      />
    </Modal>
  );
}
