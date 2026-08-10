import React from 'react';
import { Layout, Select, Tag, Button, Space, Dropdown } from 'antd';
import { LogoutOutlined, SwapOutlined, UserOutlined } from '@ant-design/icons';
import { useAuthStore } from '../../store/authStore';
import { PlatformRole, ROLE_LABELS } from '../../types';

const { Header: AntHeader } = Layout;

const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

const ROLE_COLORS: Record<PlatformRole, string> = {
  [PlatformRole.ADMIN]: 'blue',
  [PlatformRole.SUPPLIER]: 'green',
  [PlatformRole.WAREHOUSE]: 'orange',
  [PlatformRole.SHIPPING]: 'purple',
  [PlatformRole.SCAN_USER]: 'cyan',
  [PlatformRole.INSPECTION]: 'red',
};

export default function Header() {
  const { user, switchRole, logout } = useAuthStore();

  if (!user) return null;

  const handleRoleSwitch = (role: string) => {
    switchRole(role as PlatformRole);
  };

  return (
    <AntHeader
      style={{
        background: '#fff',
        borderBottom: '1px solid #f0f0f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        height: 64,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: '#1677ff', whiteSpace: 'nowrap' }}>
          🏷️ 雅迪溯源码平台
        </div>
        <Tag color={ROLE_COLORS[user.role]} style={{ fontSize: 13 }}>
          {ROLE_LABELS[user.role]}
        </Tag>
        {user.supplierName && (
          <span style={{ color: '#8c8c8c', fontSize: 13 }}>{user.supplierName}</span>
        )}
        {user.baseName && (
          <span style={{ color: '#8c8c8c', fontSize: 13 }}>{user.baseName}</span>
        )}
      </div>

      <Space>
        <Select
          size="small"
          value={user.role}
          onChange={handleRoleSwitch}
          options={ROLE_OPTIONS}
          style={{ width: 160 }}
          prefix={<SwapOutlined />}
        />
        <Button
          type="text"
          icon={<LogoutOutlined />}
          onClick={logout}
        >
          退出
        </Button>
      </Space>
    </AntHeader>
  );
}
