import { getData, nextId, saveData, type PermissionRow } from '../db/index.ts';
import type { Permission } from '../../shared/types.ts';

function mapPermissionRow(row: PermissionRow): Permission {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    type: row.type as 'menu' | 'button',
    parentId: row.parent_id,
    path: row.path,
    icon: row.icon,
    sort: row.sort,
  };
}

export function findPermissionById(id: number): Permission | null {
  const row = getData().permissions.find(p => p.id === id);
  return row ? mapPermissionRow(row) : null;
}

export function findPermissionByCode(code: string): Permission | null {
  const row = getData().permissions.find(p => p.code === code);
  return row ? mapPermissionRow(row) : null;
}

export function listAllPermissions(): Permission[] {
  return [...getData().permissions]
    .sort((a, b) => a.sort - b.sort || a.id - b.id)
    .map(mapPermissionRow);
}

export function createPermission(data: {
  name: string;
  code: string;
  type: 'menu' | 'button';
  parentId: number | null;
  path: string | null;
  icon: string | null;
  sort: number;
}): Permission {
  const db = getData();
  const perm: PermissionRow = {
    id: nextId('permissions'),
    name: data.name,
    code: data.code,
    type: data.type,
    parent_id: data.parentId,
    path: data.path,
    icon: data.icon,
    sort: data.sort,
  };
  db.permissions.push(perm);
  saveData();
  return mapPermissionRow(perm);
}

export function updatePermission(id: number, data: Partial<{
  name: string;
  code: string;
  type: 'menu' | 'button';
  parentId: number | null;
  path: string | null;
  icon: string | null;
  sort: number;
}>): Permission | null {
  const db = getData();
  const perm = db.permissions.find(p => p.id === id);
  if (!perm) return null;

  if (data.name !== undefined) perm.name = data.name;
  if (data.code !== undefined) perm.code = data.code;
  if (data.type !== undefined) perm.type = data.type;
  if (data.parentId !== undefined) perm.parent_id = data.parentId;
  if (data.path !== undefined) perm.path = data.path;
  if (data.icon !== undefined) perm.icon = data.icon;
  if (data.sort !== undefined) perm.sort = data.sort;

  saveData();
  return mapPermissionRow(perm);
}

export function deletePermission(id: number): boolean {
  const db = getData();
  const idx = db.permissions.findIndex(p => p.id === id);
  if (idx === -1) return false;
  db.permissions.splice(idx, 1);
  db.rolePermissions = db.rolePermissions.filter(rp => rp.permission_id !== id);
  saveData();
  return true;
}

export function getPermissionsByRoleIds(roleIds: number[]): Permission[] {
  if (roleIds.length === 0) return [];
  const db = getData();
  const permIds = new Set<number>();
  for (const rp of db.rolePermissions) {
    if (roleIds.includes(rp.role_id)) {
      permIds.add(rp.permission_id);
    }
  }
  return db.permissions
    .filter(p => permIds.has(p.id))
    .sort((a, b) => a.sort - b.sort || a.id - b.id)
    .map(mapPermissionRow);
}
