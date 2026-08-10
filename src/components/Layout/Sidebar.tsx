import React from 'react';
import { Layout, Menu } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  HomeOutlined, UnorderedListOutlined,
  PrinterOutlined,
  TableOutlined, AuditOutlined,
  SettingOutlined, SafetyCertificateOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../../store/authStore';
import { PlatformRole } from '../../types';
import type { NavGroup } from '../../types';

const { Sider } = Layout;

function getNavGroups(role: PlatformRole): NavGroup[] {
  switch (role) {
    case PlatformRole.ADMIN:
      return [
        {
          groupLabel: '生码打印',
          items: [
            { key: '/admin/workspace', label: '采购单管理', icon: <HomeOutlined />, path: '/admin/workspace' },
          ],
        },
        {
          groupLabel: '查询追溯',
          items: [
            { key: '/trace-query', label: '溯源码查询', icon: <SafetyCertificateOutlined />, path: '/trace-query' },
          ],
        },
      ];
    case PlatformRole.SUPPLIER:
      return [
        {
          groupLabel: '标签打印',
          items: [
            { key: '/supplier/pending-list', label: '待打印清单', icon: <UnorderedListOutlined />, path: '/supplier/pending-list' },
            { key: '/supplier/print-center', label: '打印中心', icon: <PrinterOutlined />, path: '/supplier/print-center' },
          ],
        },
        {
          groupLabel: '查询追溯',
          items: [
            { key: '/trace-query', label: '溯源码查询', icon: <SafetyCertificateOutlined />, path: '/trace-query' },
          ],
        },
      ];
    case PlatformRole.WAREHOUSE:
      return [
        {
          groupLabel: '标签打印',
          items: [
            { key: '/print-center', label: '打印标签', icon: <PrinterOutlined />, path: '/print-center' },
          ],
        },
      ];
    case PlatformRole.SHIPPING:
      return [
        {
          groupLabel: '标签打印',
          items: [
            { key: '/print-center', label: '打印标签', icon: <PrinterOutlined />, path: '/print-center' },
          ],
        },
      ];
    case PlatformRole.INSPECTION:
      return [
        {
          groupLabel: '稽查监控',
          items: [
            { key: '/inspection/ledger', label: '台账明细', icon: <TableOutlined />, path: '/inspection/ledger' },
          ],
        },
        {
          groupLabel: '审核管理',
          items: [
            { key: '/inspection/special-case', label: '特殊情况审核', icon: <AuditOutlined />, path: '/inspection/special-case' },
          ],
        },
        {
          groupLabel: '报告与配置',
          items: [
            { key: '/settings', label: '系统配置', icon: <SettingOutlined />, path: '/settings' },
          ],
        },
        {
          groupLabel: '查询追溯',
          items: [
            { key: '/trace-query', label: '溯源码查询', icon: <SafetyCertificateOutlined />, path: '/trace-query' },
          ],
        },
      ];
    default:
      return [];
  }
}

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);

  if (!user) return null;

  const navGroups = getNavGroups(user.role);

  // Build menu items with groups
  const menuItems = navGroups.flatMap((group) => [
    {
      type: 'group' as const,
      label: <span style={{ fontSize: 12, color: '#8c8c8c', fontWeight: 600 }}>{group.groupLabel}</span>,
      key: `group-${group.groupLabel}`,
    },
    ...group.items.map((item) => ({
      key: item.key,
      icon: item.icon,
      label: item.label,
    })),
  ]);

  // Determine selected key
  const selectedKey = navGroups
    .flatMap((g) => g.items)
    .find((item) => location.pathname === item.path || location.pathname.startsWith(item.path + '/'))?.key || '';

  return (
    <Sider
      width={220}
      style={{
        background: '#fff',
        borderRight: '1px solid #f0f0f0',
        height: 'calc(100vh - 64px)',
        overflow: 'auto',
        position: 'fixed',
        left: 0,
        top: 64,
      }}
    >
      <Menu
        mode="inline"
        selectedKeys={[selectedKey]}
        style={{ borderRight: 0, paddingTop: 8 }}
        items={menuItems}
        onClick={({ key }) => {
          const item = navGroups.flatMap((g) => g.items).find((i) => i.key === key);
          if (item?.path) navigate(item.path);
        }}
      />
    </Sider>
  );
}
