import { create } from 'zustand';
import { PlatformRole, UserInfo } from '../types';

interface AuthState {
  user: UserInfo | null;
  isLoggedIn: boolean;
  login: (role: PlatformRole) => void;
  logout: () => void;
  switchRole: (role: PlatformRole) => void;
}

const ROLE_USER_MAP: Record<PlatformRole, UserInfo> = {
  [PlatformRole.ADMIN]: {
    userId: 'admin-001',
    userName: '赵六',
    role: PlatformRole.ADMIN,
    baseCode: 'BASE-WX-01',
    baseName: '无锡基地',
  },
  [PlatformRole.SUPPLIER]: {
    userId: 'sup-001',
    userName: '李四',
    role: PlatformRole.SUPPLIER,
    supplierCode: '000002',
    supplierName: '东莞YY科技有限公司',
  },
  [PlatformRole.WAREHOUSE]: {
    userId: 'wh-001',
    userName: '王五',
    role: PlatformRole.WAREHOUSE,
    baseCode: 'BASE-WX-01',
    baseName: '无锡基地',
  },
  [PlatformRole.SHIPPING]: {
    userId: 'ship-001',
    userName: '赵六',
    role: PlatformRole.SHIPPING,
    baseCode: 'BASE-WX-01',
    baseName: '无锡基地',
  },
  [PlatformRole.SCAN_USER]: {
    userId: 'scan-001',
    userName: '服务经理A',
    role: PlatformRole.SCAN_USER,
  },
  [PlatformRole.INSPECTION]: {
    userId: 'insp-001',
    userName: '稽查员A',
    role: PlatformRole.INSPECTION,
  },
};

const STORAGE_KEY = 'yadi_trace_user';

function loadUser(): UserInfo | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: loadUser(),
  isLoggedIn: !!loadUser(),

  login: (role: PlatformRole) => {
    const user = ROLE_USER_MAP[role];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    set({ user, isLoggedIn: true });
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({ user: null, isLoggedIn: false });
  },

  switchRole: (role: PlatformRole) => {
    const user = ROLE_USER_MAP[role];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    set({ user, isLoggedIn: true });
  },
}));

/** RBAC helper: check if current user has permission for an action */
export function usePermission() {
  const user = useAuthStore((s) => s.user);

  const canAccess = (allowedRoles: PlatformRole[]): boolean => {
    if (!user) return false;
    return allowedRoles.includes(user.role);
  };

  const isRole = (role: PlatformRole): boolean => {
    return user?.role === role;
  };

  return { user, canAccess, isRole };
}
