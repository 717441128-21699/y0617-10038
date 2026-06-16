import type { ApiResponse } from '../../shared/types';

const BASE_URL = '/api';

export interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
}

let currentPermissionVersion = 0;
let permissionVersionListeners: ((version: number) => void)[] = [];

export function getPermissionVersion(): number {
  return currentPermissionVersion;
}

export function setPermissionVersion(version: number) {
  if (version > currentPermissionVersion) {
    currentPermissionVersion = version;
    permissionVersionListeners.forEach(fn => fn(version));
  }
}

export function onPermissionVersionChange(fn: (version: number) => void) {
  permissionVersionListeners.push(fn);
  return () => {
    permissionVersionListeners = permissionVersionListeners.filter(l => l !== fn);
  };
}

export async function request<T = any>(path: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  const { skipAuth, headers, ...rest } = options;
  const token = localStorage.getItem('token');

  const finalHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string> || {}),
  };

  if (!skipAuth && token) {
    finalHeaders['Authorization'] = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      ...rest,
      headers: finalHeaders,
    });

    const versionHeader = res.headers.get('X-Permission-Version');
    if (versionHeader) {
      setPermissionVersion(Number(versionHeader));
    }

    if (res.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!path.includes('/auth/login')) {
        window.location.href = '/login';
      }
    }

    const data = await res.json().catch(() => ({ success: false, error: '响应解析失败' }));
    return data as ApiResponse<T>;
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export const api = {
  auth: {
    login: (data: { username: string; password: string }) =>
      request('/auth/login', { method: 'POST', body: JSON.stringify(data), skipAuth: true }),
    me: () => request('/auth/me'),
    permissions: () => request('/auth/permissions'),
  },
  users: {
    list: (params: { page?: number; pageSize?: number; keyword?: string }) => {
      const qs = new URLSearchParams(params as any).toString();
      return request(`/users?${qs}`);
    },
    create: (data: any) => request('/users', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: any) => request(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    updateStatus: (id: number, status: string) =>
      request(`/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
    resetPassword: (id: number, password: string) =>
      request(`/users/${id}/password`, { method: 'PUT', body: JSON.stringify({ password }) }),
    assignRoles: (id: number, roleIds: number[]) =>
      request(`/users/${id}/roles`, { method: 'PUT', body: JSON.stringify({ roleIds }) }),
    get: (id: number) => request(`/users/${id}`),
  },
  roles: {
    list: () => request('/roles'),
    create: (data: any) => request('/roles', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: any) => request(`/roles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: number) => request(`/roles/${id}`, { method: 'DELETE' }),
    getPermissions: (id: number) => request(`/roles/${id}/permissions`),
    updatePermissions: (id: number, permissionIds: number[]) =>
      request(`/roles/${id}/permissions`, { method: 'PUT', body: JSON.stringify({ permissionIds }) }),
  },
  permissions: {
    list: () => request('/permissions'),
    create: (data: any) => request('/permissions', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: any) => request(`/permissions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: number) => request(`/permissions/${id}`, { method: 'DELETE' }),
  },
  auditLogs: {
    list: (params: any = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/audit-logs?${qs}`);
    },
  },
};
