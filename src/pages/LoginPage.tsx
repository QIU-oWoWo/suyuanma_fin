import React from 'react';
import { Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import {
  UserOutlined, ShopOutlined, InboxOutlined, SendOutlined,
  SafetyCertificateOutlined, DashboardOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../store/authStore';
import { PlatformRole, ROLE_LABELS } from '../types';

const { Title, Text } = Typography;

const ROLES = [
  { role: PlatformRole.ADMIN, icon: UserOutlined, color: '#ED6A0C', bg: '#FFF4EC', desc: '号段生成 / 审批管理 / 标签打印监控', label: '基地管理员' },
  { role: PlatformRole.SUPPLIER, icon: ShopOutlined, color: '#16A34A', bg: '#F0FDF4', desc: '码段接收 / 按PO打印 / 号段申请', label: '供应商' },
  { role: PlatformRole.WAREHOUSE, icon: InboxOutlined, color: '#D97706', bg: '#FFFBEB', desc: '标签打印', label: '仓库管理员' },
  { role: PlatformRole.SHIPPING, icon: SendOutlined, color: '#4F46E5', bg: '#EEF2FF', desc: '标签打印', label: '发货员' },
  { role: PlatformRole.SCAN_USER, icon: SafetyCertificateOutlined, color: '#0284C7', bg: '#F0F9FF', desc: '扫码验真 / 异常上报', label: '扫码用户' },
  { role: PlatformRole.INSPECTION, icon: DashboardOutlined, color: '#E11D48', bg: '#FFF1F2', desc: '稽查仪表盘 / 台账 / 报告生成', label: '稽查团队' },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);

  const handleLogin = (role: PlatformRole) => {
    login(role);
    const landing: Record<PlatformRole, string> = {
      [PlatformRole.ADMIN]: '/admin/workspace',
      [PlatformRole.SUPPLIER]: '/supplier/pending-list',
      [PlatformRole.WAREHOUSE]: '/print-center',
      [PlatformRole.SHIPPING]: '/print-center',
      [PlatformRole.SCAN_USER]: '/verify/32110-G005-0100.000001.000000001',
      [PlatformRole.INSPECTION]: '/inspection/dashboard',
    };
    navigate(landing[role]);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(160deg, #0F0F0F 0%, #1A1A1A 40%, #2D1F10 100%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '40px 24px',
    }}>
      {/* Brand */}
      <div style={{ textAlign: 'center', marginBottom: 56 }}>
        <div style={{
          width: 72, height: 72, borderRadius: 20, margin: '0 auto 20px',
          background: 'linear-gradient(135deg, #ED6A0C, #F07F2E)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 8px 32px rgba(237,106,12,0.3)',
        }}>
          <span style={{ fontSize: 32 }}>🏷️</span>
        </div>
        <Title level={2} style={{ color: '#FFF', marginBottom: 6, fontWeight: 700, letterSpacing: 2, fontSize: 28 }}>
          雅迪溯源码平台
        </Title>
        <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: 14 }}>
          选择角色进入工作台 · Mock 演示环境
        </Text>
      </div>

      {/* Role grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 14, maxWidth: 920, width: '100%',
      }}>
        {ROLES.map((r) => {
          const Icon = r.icon;
          return (
            <div
              key={r.role}
              onClick={() => handleLogin(r.role)}
              style={{
                background: 'rgba(255,255,255,0.04)',
                backdropFilter: 'blur(12px)',
                borderRadius: 14,
                border: '1px solid rgba(255,255,255,0.08)',
                padding: '24px 20px',
                cursor: 'pointer',
                transition: 'all 0.25s ease',
                display: 'flex', flexDirection: 'column', gap: 12,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.08)';
                e.currentTarget.style.borderColor = r.color + '60';
                e.currentTarget.style.transform = 'translateY(-3px)';
                e.currentTarget.style.boxShadow = `0 8px 24px ${r.color}20`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: r.bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Icon style={{ fontSize: 22, color: r.color }} />
              </div>
              <div>
                <div style={{ color: '#FFF', fontWeight: 600, fontSize: 15, marginBottom: 2 }}>
                  {r.label}
                </div>
                <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, lineHeight: 1.5 }}>
                  {r.desc}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div style={{ marginTop: 56 }}>
        <Text style={{ color: 'rgba(255,255,255,0.2)', fontSize: 11 }}>雅迪溯源码平台 v2.1</Text>
      </div>
    </div>
  );
}
