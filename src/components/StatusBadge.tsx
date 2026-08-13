import React from 'react';
import { Tag } from 'antd';
import { TraceCodeStatus, TRACE_CODE_STATUS_LABELS, PrintTaskStatus, PRINT_TASK_STATUS_LABELS } from '../types';

interface StatusBadgeProps {
  status: TraceCodeStatus | PrintTaskStatus | string;
  type?: 'code' | 'print' | 'default';
}

const CODE_COLORS: Record<string, string> = {
  GENERATED: 'blue',
  ALLOCATED: 'cyan',
  PRINTED: 'orange',
  OUTBOUND: 'purple',
  VERIFIED: 'green',
};

const PRINT_COLORS: Record<string, string> = {
  CREATED: 'default',
  SENT: 'processing',
  COMPLETED: 'success',
  FAILED: 'error',
};

export default function StatusBadge({ status, type = 'code' }: StatusBadgeProps) {
  const getLabel = () => {
    if (type === 'code') return TRACE_CODE_STATUS_LABELS[status as TraceCodeStatus] || status;
    if (type === 'print') return PRINT_TASK_STATUS_LABELS[status as PrintTaskStatus] || status;
    return status;
  };

  const getColor = () => {
    if (type === 'code') return CODE_COLORS[status] || 'default';
    if (type === 'print') return PRINT_COLORS[status] || 'default';
    return 'default';
  };

  return <Tag color={getColor()}>{getLabel()}</Tag>;
}
