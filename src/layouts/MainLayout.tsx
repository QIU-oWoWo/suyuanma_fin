import React, { useState } from 'react';
import { Layout, Menu, Button, Typography, Tag, Space } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  FileTextOutlined, PrinterOutlined,
  SafetyCertificateOutlined, AuditOutlined, UnorderedListOutlined,
  TableOutlined, SearchOutlined,
  WarningOutlined, SendOutlined,
  MenuFoldOutlined, MenuUnfoldOutlined,
  LogoutOutlined, SwapOutlined, CheckCircleOutlined, SettingOutlined,
  ApartmentOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../store/authStore';
import { UserRole, USER_ROLE_LABELS } from '../types';

const { Sider, Header, Content } = Layout;
const { Text } = Typography;

const ROLE_COLORS: Record<UserRole, string> = {
  [UserRole.ADMIN]: 'blue',
  [UserRole.SUPPLIER]: 'green',
};

const ROLE_OPTIONS = Object.entries(USER_ROLE_LABELS).map(([value, label]) => ({ value, label }));

function getMenuItems(role: UserRole) {
  switch (role) {
    case UserRole.ADMIN:
      return [
        { key: 'group-code', type: 'group' as const, label: '号码与号段' },
        { key: '/admin/print', icon: <PrinterOutlined />, label: '号码打印' },
        { key: '/admin/po-management', icon: <FileTextOutlined />, label: '采购单管理' },
        { key: '/admin/segment-audit', icon: <CheckCircleOutlined />, label: '号段审核' },
        { key: '/admin/segment-list', icon: <UnorderedListOutlined />, label: '号段管理' },
        { key: 'group-manage', type: 'group' as const, label: '管理与追溯' },
        { key: '/admin/verification-log', icon: <TableOutlined />, label: '查验记录' },
        { key: '/admin/trace', icon: <SearchOutlined />, label: '溯源码轨迹查询' },
        { key: '/admin/special-case-audit', icon: <AuditOutlined />, label: '特殊情况审批' },
        { key: 'group-anomaly', type: 'group' as const, label: '异常台账' },
        { key: '/admin/supplier-private-sale', icon: <WarningOutlined />, label: '供应商私售' },
        { key: '/admin/channel-diversion', icon: <SwapOutlined />, label: '经销商窜货' },
        { key: 'group-settings', type: 'group' as const, label: '系统' },
        { key: '/admin/settings', icon: <SettingOutlined />, label: '系统设置' },
        { key: '/admin/resources', icon: <ApartmentOutlined />, label: '资源管理' },
      ];
    case UserRole.SUPPLIER:
      return [
        { key: 'group-segment', type: 'group' as const, label: '号码与号段' },
        { key: '/supplier/print', icon: <PrinterOutlined />, label: '号码打印' },
        { key: '/supplier/segment-apply', icon: <SendOutlined />, label: '号段申请' },
        { key: '/supplier/segment-list', icon: <UnorderedListOutlined />, label: '号段管理' },
      ];
    default:
      return [];
  }
}

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, switchRole, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);

  if (!user) return <Outlet />;

  const menuItems = getMenuItems(user.role);
  const pathParts = location.pathname.split('/');
  const selectedKey = '/' + pathParts.slice(1, 3).join('/');

  const handleMenuClick = ({ key }: { key: string }) => {
    if (!key.startsWith('group')) navigate(key);
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* Dark Sidebar */}
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={220}
        collapsedWidth={64}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          zIndex: 100,
          background: '#1A1A1A',
        }}
      >
        <div style={{
          height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
        }}>
          {collapsed ? (
            <span style={{ fontSize: 24 }}>🏷️</span>
          ) : (
            <Text strong style={{ color: '#fff', fontSize: 16, whiteSpace: 'nowrap' }}>
              🏷️ 雅迪溯源码
            </Text>
          )}
        </div>

        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={handleMenuClick}
          style={{ borderInlineEnd: 'none', marginTop: 8 }}
        />
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 64 : 220, transition: 'all 0.2s' }}>
        <Header style={{
          padding: '0 24px', background: '#FFFFFF', display: 'flex',
          alignItems: 'center', justifyContent: 'space-between',
          position: 'sticky', top: 0, zIndex: 99, height: 56,
          borderBottom: '1px solid #F0F0F0',
        }}>
          <Space>
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              style={{ fontSize: 16, width: 40, height: 40 }}
            />
            <Tag color={ROLE_COLORS[user.role]} style={{ fontSize: 12 }}>
              {USER_ROLE_LABELS[user.role]}
            </Tag>
            {user.supplierName && (
              <Text type="secondary" style={{ fontSize: 13 }}>{user.supplierName}</Text>
            )}
            {user.baseName && (
              <Text type="secondary" style={{ fontSize: 13 }}>{user.baseName}</Text>
            )}
          </Space>

          <Space>
            <Button
              size="small"
              icon={<SwapOutlined />}
              onClick={() => switchRole(user.role === UserRole.ADMIN ? UserRole.SUPPLIER : UserRole.ADMIN)}
            >
              切换{user.role === UserRole.ADMIN ? '供应商' : '管理员'}
            </Button>
            <Button type="text" icon={<LogoutOutlined />} onClick={logout} danger>
              退出
            </Button>
          </Space>
        </Header>

        <Content style={{ padding: 24, background: '#F5F5F5', minHeight: 'calc(100vh - 56px)' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
