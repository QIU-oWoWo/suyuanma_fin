import React from 'react';
import { Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { UserOutlined, ShopOutlined } from '@ant-design/icons';
import { useAuthStore } from '../store/authStore';
import { UserRole } from '../types';

const { Title, Text } = Typography;

const ROLES = [
  { role: UserRole.ADMIN, icon: UserOutlined, color: '#ED6A0C', bg: '#FFF4EC', desc: '号码打印 / 采购单管理 / 号段审核 / 号段管理 / 查验记录 / 轨迹查询 / 异常台账 / 系统设置', label: '管理员', user: '赵六 · 无锡基地' },
  { role: UserRole.SUPPLIER, icon: ShopOutlined, color: '#16A34A', bg: '#F0FDF4', desc: '号段申请 / 号段管理 / 号段打印', label: '供应商', user: '李四 · 东莞YY科技' },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);

  const handleLogin = (role: UserRole) => {
    login(role);
    const landing: Record<UserRole, string> = {
      [UserRole.ADMIN]: '/admin/po-management',
      [UserRole.SUPPLIER]: '/supplier/segment-apply',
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
          选择角色进入工作台 · v2.0
        </Text>
      </div>

      {/* Role grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: 16, maxWidth: 640, width: '100%',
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
                <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: 12, marginBottom: 4 }}>
                  {r.user}
                </div>
                <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: 11, lineHeight: 1.5 }}>
                  {r.desc}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div style={{ marginTop: 56 }}>
        <Text style={{ color: 'rgba(255,255,255,0.2)', fontSize: 11 }}>雅迪溯源码平台 v2.0 · Mock 演示环境</Text>
      </div>
    </div>
  );
}
