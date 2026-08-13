import { create } from 'zustand';
import { UserRole, UserInfo } from '../types';

interface AuthState {
  user: UserInfo | null;
  isLoggedIn: boolean;
  login: (role: UserRole) => void;
  logout: () => void;
  switchRole: (role: UserRole) => void;
}

const ROLE_USER_MAP: Record<UserRole, UserInfo> = {
  [UserRole.ADMIN]: {
    userId: 'admin-001',
    userName: '赵六',
    role: UserRole.ADMIN,
    baseCode: 'BASE-WX-01',
    baseName: '无锡基地',
  },
  [UserRole.SUPPLIER]: {
    userId: 'sup-001',
    userName: '李四',
    role: UserRole.SUPPLIER,
    supplierCode: '000002',
    supplierName: '东莞YY科技有限公司',
  },
};

const STORAGE_KEY = 'yadi_trace_user_v2';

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

  login: (role: UserRole) => {
    const user = ROLE_USER_MAP[role];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    set({ user, isLoggedIn: true });
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({ user: null, isLoggedIn: false });
  },

  switchRole: (role: UserRole) => {
    const user = ROLE_USER_MAP[role];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    set({ user, isLoggedIn: true });
  },
}));

/** RBAC helper: check if current user has permission for an action */
export function usePermission() {
  const user = useAuthStore((s) => s.user);

  const canAccess = (allowedRoles: UserRole[]): boolean => {
    if (!user) return false;
    return allowedRoles.includes(user.role);
  };

  const isRole = (role: UserRole): boolean => {
    return user?.role === role;
  };

  return { user, canAccess, isRole };
}
