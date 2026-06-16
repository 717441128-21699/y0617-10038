import { create } from 'zustand';
import type { User, UserPermissions } from '../../shared/types';
import { api, onPermissionVersionChange, getPermissionVersion } from '../lib/api';

interface AuthState {
  token: string | null;
  user: User | null;
  permissions: UserPermissions | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  loadPermissions: () => Promise<void>;
  hasMenuPermission: (code: string) => boolean;
  hasButtonPermission: (code: string) => boolean;
  isSuperAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: localStorage.getItem('token'),
  user: localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!) : null,
  permissions: null,
  isLoading: false,

  login: async (username: string, password: string) => {
    set({ isLoading: true });
    try {
      const res = await api.auth.login({ username, password });
      if (res.success && res.data) {
        const { token, user } = res.data as any;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        set({ token, user, isLoading: false });
        await get().loadPermissions();
        return { success: true };
      }
      set({ isLoading: false });
      return { success: false, error: res.error || '登录失败' };
    } catch (err: any) {
      set({ isLoading: false });
      return { success: false, error: err.message || '登录失败' };
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ token: null, user: null, permissions: null });
    window.location.href = '/login';
  },

  loadPermissions: async () => {
    const res = await api.auth.permissions();
    if (res.success && res.data) {
      set({ permissions: res.data as UserPermissions });
    }
  },

  hasMenuPermission: (code: string) => {
    const { permissions, user } = get();
    if (!permissions) return false;
    if (user?.id === 1) return true;
    return permissions.menuPermissions.includes(code);
  },

  hasButtonPermission: (code: string) => {
    const { permissions, user } = get();
    if (!permissions) return false;
    if (user?.id === 1) return true;
    return permissions.buttonPermissions.includes(code);
  },

  isSuperAdmin: () => {
    const { user, permissions } = get();
    if (user?.id === 1) return true;
    return permissions?.roles.some(r => r.code === 'super_admin') || false;
  },
}));

let pollTimer: number | null = null;

export function startPermissionPolling() {
  if (pollTimer) return;
  pollTimer = window.setInterval(async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const currentVersion = getPermissionVersion();
    const storedVersion = useAuthStore.getState().permissions?.version || 0;
    if (currentVersion > storedVersion) {
      await useAuthStore.getState().loadPermissions();
    }
  }, 10000);
}

export function stopPermissionPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

onPermissionVersionChange(async () => {
  const token = localStorage.getItem('token');
  if (!token) return;
  await useAuthStore.getState().loadPermissions();
});
