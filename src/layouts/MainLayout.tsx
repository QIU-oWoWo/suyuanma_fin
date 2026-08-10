import React, { useState, useMemo } from 'react';
import { Layout, Menu, Button, Typography, Select, Tag, Space, Modal, message, Input } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  HomeOutlined, FileTextOutlined,
  PrinterOutlined, UnorderedListOutlined,
  TableOutlined, AuditOutlined,
  SettingOutlined, SafetyCertificateOutlined,
  MenuFoldOutlined, MenuUnfoldOutlined,
  LogoutOutlined, SwapOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../store/authStore';
import { useConfigStore } from '../store/configStore';
import { useSegmentStore } from '../store/segmentStore';
import { PlatformRole, ROLE_LABELS } from '../types';

const { Sider, Header, Content } = Layout;
const { Text } = Typography;

const ROLE_COLORS: Record<PlatformRole, string> = {
  [PlatformRole.ADMIN]: 'blue',
  [PlatformRole.SUPPLIER]: 'green',
  [PlatformRole.WAREHOUSE]: 'orange',
  [PlatformRole.SHIPPING]: 'purple',
  [PlatformRole.SCAN_USER]: 'cyan',
  [PlatformRole.INSPECTION]: 'red',
};

const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));

function getMenuItems(role: PlatformRole) {
  switch (role) {
    case PlatformRole.ADMIN:
      return [
        { key: 'group-code', type: 'group' as const, label: '生码打印' },
        { key: '/admin/workspace', icon: <HomeOutlined />, label: '标签管理工作台' },
        { key: '/pending-list', icon: <PrinterOutlined />, label: '待打印清单' },
        { key: '/print-center', icon: <FileTextOutlined />, label: '打印标签' },
        { key: 'group-query', type: 'group' as const, label: '查询追溯' },
        { key: '/trace-query', icon: <SafetyCertificateOutlined />, label: '溯源码查询' },
        { key: 'group-config', type: 'group' as const, label: '系统配置' },
        { key: 'config:material', icon: <SettingOutlined />, label: '贴标物料设置' },
      ];
    case PlatformRole.SUPPLIER:
      return [
        { key: 'group-print', type: 'group' as const, label: '标签打印' },
        { key: '/supplier/pending-list', icon: <PrinterOutlined />, label: '待打印清单' },
        { key: '/supplier/material-pending', icon: <UnorderedListOutlined />, label: '物料待打印' },
        { key: '/supplier/print-center', icon: <FileTextOutlined />, label: '打印标签' },
      ];
    case PlatformRole.WAREHOUSE:
      return [
        { key: 'group-print', type: 'group' as const, label: '标签打印' },
        { key: '/print-center', icon: <PrinterOutlined />, label: '打印标签' },
      ];
    case PlatformRole.SHIPPING:
      return [
        { key: 'group-print', type: 'group' as const, label: '标签打印' },
        { key: '/print-center', icon: <PrinterOutlined />, label: '打印标签' },
      ];
    case PlatformRole.INSPECTION:
      return [
        { key: 'group-inspect', type: 'group' as const, label: '稽查监控' },
        { key: '/inspection/ledger', icon: <TableOutlined />, label: '台账明细' },
        { key: 'group-audit', type: 'group' as const, label: '审核管理' },
        { key: '/inspection/special-case', icon: <AuditOutlined />, label: '特殊情况审核' },
        { key: 'group-config', type: 'group' as const, label: '报告与配置' },
        { key: '/settings', icon: <SettingOutlined />, label: '系统配置' },
        { key: 'group-query5', type: 'group' as const, label: '查询追溯' },
        { key: '/trace-query', icon: <SafetyCertificateOutlined />, label: '溯源码查询' },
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
  const { filterMaterialCodes, setFilterMaterialCodes, settingsOpen, setSettingsOpen } = useConfigStore();
  const { purchaseOrders } = useSegmentStore();

  // 物料选项（用于贴标物料设置弹窗）
  const allMaterialOptions = useMemo(() => {
    const seen = new Set<string>();
    const options: { value: string; label: string }[] = [];
    purchaseOrders.forEach((po) => {
      po.items.forEach((item) => {
        if (!seen.has(item.materialCode)) {
          seen.add(item.materialCode);
          options.push({
            value: item.materialCode,
            label: `${item.materialName}（${item.materialCode}）`,
          });
        }
      });
    });
    return options;
  }, [purchaseOrders]);

  if (!user) return <Outlet />;

  const menuItems = getMenuItems(user.role);

  // Select key: match deepest path. Also handle special config keys.
  const pathParts = location.pathname.split('/');
  const selectedKey = '/' + pathParts.slice(1, 3).join('/');

  // 侧边栏菜单点击：配置类 key 打开弹窗而非路由跳转
  const handleMenuClick = ({ key }: { key: string }) => {
    if (key === 'config:material') {
      setSettingsOpen(true);
      return;
    }
    if (!key.startsWith('group')) navigate(key);
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* Dark Sidebar - fixed */}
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
        {/* Logo */}
        <div style={{
          height: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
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

      {/* Right main area */}
      <Layout style={{
        marginLeft: collapsed ? 64 : 220,
        transition: 'all 0.2s',
      }}>
        {/* Sticky Header */}
        <Header style={{
          padding: '0 24px',
          background: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 99,
          height: 56,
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
              {ROLE_LABELS[user.role]}
            </Tag>
            {user.supplierName && (
              <Text type="secondary" style={{ fontSize: 13 }}>{user.supplierName}</Text>
            )}
            {user.baseName && (
              <Text type="secondary" style={{ fontSize: 13 }}>{user.baseName}</Text>
            )}
          </Space>

          <Space>
            <Select
              size="small"
              value={user.role}
              onChange={(v) => switchRole(v as PlatformRole)}
              options={ROLE_OPTIONS}
              style={{ width: 160 }}
              prefix={<SwapOutlined />}
            />
            <Button type="text" icon={<LogoutOutlined />} onClick={logout} danger>
              退出
            </Button>
          </Space>
        </Header>

        {/* Content */}
        <Content style={{
          padding: 24,
          background: '#F5F5F5',
          minHeight: 'calc(100vh - 56px)',
        }}>
          <Outlet />
        </Content>
      </Layout>

      {/* ===== 贴标物料设置弹窗（全局：仅ADMIN可见） ===== */}
      {user.role === PlatformRole.ADMIN && (
        <Modal
          title={<Space><SettingOutlined />贴标物料设置</Space>}
          open={settingsOpen}
          onCancel={() => setSettingsOpen(false)}
          footer={
            <Space>
              <Button onClick={() => { setFilterMaterialCodes([]); setSettingsOpen(false); message.success('已清空筛选'); }}>
                清空筛选
              </Button>
              <Button onClick={() => setSettingsOpen(false)}>取消</Button>
              <Button type="primary" onClick={() => { setSettingsOpen(false); message.success('设置已保存'); }}>
                保存
              </Button>
            </Space>
          }
          width={520}
        >
          <Text type="secondary" style={{ display: 'block', marginBottom: 16, fontSize: 13 }}>
            设置需要贴溯源码的物料编码。系统从计划中台获取采购单后，仅包含所选物料的采购单会显示在各页面列表中。不选则显示全部采购单。
          </Text>
          <Select
            mode="multiple"
            style={{ width: '100%' }}
            placeholder="搜索并选择物料..."
            value={filterMaterialCodes}
            onChange={setFilterMaterialCodes}
            options={allMaterialOptions}
            filterOption={(input, option) =>
              (option?.label as string || '').toLowerCase().includes(input.toLowerCase())
            }
          />
          <div style={{ marginTop: 12 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              已选 {filterMaterialCodes.length} 项
            </Text>
          </div>
        </Modal>
      )}
    </Layout>
  );
}
