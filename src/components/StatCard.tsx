import React from 'react';
import { Card, Statistic, Tooltip } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';

interface StatCardProps {
  title: string;
  value: number | string;
  prefix?: React.ReactNode;
  suffix?: string;
  change?: number;
  color?: string;
  onClick?: () => void;
  tooltip?: string;
}

export default function StatCard({ title, value, prefix, suffix, change, color, onClick, tooltip }: StatCardProps) {
  const cardContent = (
    <Card
      hoverable={!!onClick}
      onClick={onClick}
      style={{
        borderRadius: 8,
        borderTop: color ? `3px solid ${color}` : undefined,
        cursor: onClick ? 'pointer' : 'default',
      }}
      bodyStyle={{ padding: '20px' }}
    >
      <Statistic
        title={title}
        value={value}
        prefix={prefix}
        suffix={suffix}
        valueStyle={{ color: color || '#262626', fontSize: 28, fontWeight: 700 }}
      />
      {change !== undefined && (
        <div style={{ marginTop: 8, fontSize: 12, color: change >= 0 ? '#52c41a' : '#f5222d' }}>
          {change >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
          <span style={{ marginLeft: 4 }}>
            {Math.abs(change)} vs昨日
          </span>
        </div>
      )}
    </Card>
  );

  if (tooltip) {
    return <Tooltip title={tooltip}>{cardContent}</Tooltip>;
  }

  return cardContent;
}
