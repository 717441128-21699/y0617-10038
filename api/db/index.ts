import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataFilePath = path.join(__dirname, '..', 'data.json');

export interface DataStore {
  users: UserRow[];
  roles: RoleRow[];
  permissions: PermissionRow[];
  userRoles: { user_id: number; role_id: number }[];
  rolePermissions: { role_id: number; permission_id: number }[];
  auditLogs: AuditLogRow[];
  permissionVersion: { id: number; version: number };
  nextIds: {
    users: number;
    roles: number;
    permissions: number;
    auditLogs: number;
  };
}

export interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  name: string;
  email: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface RoleRow {
  id: number;
  name: string;
  code: string;
  description: string;
  parent_id: number | null;
  is_system: number;
  created_at: string;
  updated_at: string;
}

export interface PermissionRow {
  id: number;
  name: string;
  code: string;
  type: string;
  parent_id: number | null;
  path: string | null;
  icon: string | null;
  sort: number;
}

export interface AuditLogRow {
  id: number;
  operator_id: number;
  operator_name: string;
  action: string;
  target_type: string;
  target_id: number;
  old_value: string | null;
  new_value: string | null;
  ip: string;
  created_at: string;
}

let dataStore: DataStore;
let saveTimer: NodeJS.Timeout | null = null;

function now() {
  return new Date().toISOString();
}

function getDefaultData(): DataStore {
  const hash = bcrypt.hashSync('admin123', 10);

  const permissions: PermissionRow[] = [
    { id: 1, name: '仪表盘', code: 'dashboard', type: 'menu', parent_id: null, path: '/dashboard', icon: 'LayoutDashboard', sort: 1 },
    { id: 2, name: '用户管理', code: 'user:view', type: 'menu', parent_id: null, path: '/users', icon: 'Users', sort: 2 },
    { id: 3, name: '新增用户', code: 'user:create', type: 'button', parent_id: 2, path: null, icon: null, sort: 1 },
    { id: 4, name: '编辑用户', code: 'user:edit', type: 'button', parent_id: 2, path: null, icon: null, sort: 2 },
    { id: 5, name: '重置密码', code: 'user:reset_password', type: 'button', parent_id: 2, path: null, icon: null, sort: 3 },
    { id: 6, name: '启用/禁用用户', code: 'user:toggle_status', type: 'button', parent_id: 2, path: null, icon: null, sort: 4 },
    { id: 7, name: '角色管理', code: 'role:view', type: 'menu', parent_id: null, path: '/roles', icon: 'Shield', sort: 3 },
    { id: 8, name: '新增角色', code: 'role:create', type: 'button', parent_id: 7, path: null, icon: null, sort: 1 },
    { id: 9, name: '编辑角色', code: 'role:edit', type: 'button', parent_id: 7, path: null, icon: null, sort: 2 },
    { id: 10, name: '删除角色', code: 'role:delete', type: 'button', parent_id: 7, path: null, icon: null, sort: 3 },
    { id: 11, name: '权限管理', code: 'permission:view', type: 'menu', parent_id: null, path: '/permissions', icon: 'Key', sort: 4 },
    { id: 12, name: '新增权限', code: 'permission:create', type: 'button', parent_id: 11, path: null, icon: null, sort: 1 },
    { id: 13, name: '编辑权限', code: 'permission:edit', type: 'button', parent_id: 11, path: null, icon: null, sort: 2 },
    { id: 14, name: '删除权限', code: 'permission:delete', type: 'button', parent_id: 11, path: null, icon: null, sort: 3 },
    { id: 15, name: '审计日志', code: 'audit:view', type: 'menu', parent_id: null, path: '/audit-logs', icon: 'FileText', sort: 5 },
  ];

  const rolePermissions: { role_id: number; permission_id: number }[] = [];
  for (let i = 1; i <= 15; i++) {
    rolePermissions.push({ role_id: 1, permission_id: i });
  }
  rolePermissions.push({ role_id: 2, permission_id: 1 });

  return {
    users: [
      { id: 1, username: 'admin', password_hash: hash, name: '超级管理员', email: 'admin@example.com', status: 'active', created_at: now(), updated_at: now() },
    ],
    roles: [
      { id: 1, name: '超级管理员', code: 'super_admin', description: '拥有系统全部权限', parent_id: null, is_system: 1, created_at: now(), updated_at: now() },
      { id: 2, name: '普通用户', code: 'user', description: '基础访问权限', parent_id: null, is_system: 1, created_at: now(), updated_at: now() },
    ],
    permissions,
    userRoles: [{ user_id: 1, role_id: 1 }],
    rolePermissions,
    auditLogs: [],
    permissionVersion: { id: 1, version: 1 },
    nextIds: {
      users: 2,
      roles: 3,
      permissions: 16,
      auditLogs: 1,
    },
  };
}

function loadData(): DataStore {
  if (fs.existsSync(dataFilePath)) {
    try {
      const raw = fs.readFileSync(dataFilePath, 'utf-8');
      return JSON.parse(raw);
    } catch (e) {
      console.error('Failed to load data, using default:', e);
      return getDefaultData();
    }
  }
  return getDefaultData();
}

function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.writeFileSync(dataFilePath, JSON.stringify(dataStore, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save data:', e);
    }
  }, 100);
}

export function initDatabase() {
  dataStore = loadData();
  scheduleSave();
}

export function getData(): DataStore {
  return dataStore;
}

export function saveData() {
  scheduleSave();
}

export function incrementPermissionVersion() {
  dataStore.permissionVersion.version += 1;
  scheduleSave();
  return dataStore.permissionVersion.version;
}

export function getPermissionVersion() {
  return dataStore.permissionVersion.version;
}

export function nextId(entity: 'users' | 'roles' | 'permissions' | 'auditLogs'): number {
  const id = dataStore.nextIds[entity];
  dataStore.nextIds[entity] += 1;
  return id;
}
