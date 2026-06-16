import { getData, nextId, saveData, type RoleRow } from '../db/index.ts';
import type { Role } from '../../shared/types.ts';

function mapRoleRow(row: RoleRow): Role {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description,
    parentId: row.parent_id,
    isSystem: Boolean(row.is_system),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function findRoleById(id: number): Role | null {
  const row = getData().roles.find(r => r.id === id);
  return row ? mapRoleRow(row) : null;
}

export function findRoleByCode(code: string): Role | null {
  const row = getData().roles.find(r => r.code === code);
  return row ? mapRoleRow(row) : null;
}

export function listAllRoles(): Role[] {
  return getData().roles.map(mapRoleRow).sort((a, b) => a.id - b.id);
}

export function createRole(data: { name: string; code: string; description: string; parentId: number | null }): Role {
  const db = getData();
  const now = new Date().toISOString();
  const role: RoleRow = {
    id: nextId('roles'),
    name: data.name,
    code: data.code,
    description: data.description,
    parent_id: data.parentId,
    is_system: 0,
    created_at: now,
    updated_at: now,
  };
  db.roles.push(role);
  saveData();
  return mapRoleRow(role);
}

export function updateRole(id: number, data: { name?: string; code?: string; description?: string; parentId?: number | null }): Role | null {
  const db = getData();
  const role = db.roles.find(r => r.id === id);
  if (!role) return null;

  if (data.name !== undefined) role.name = data.name;
  if (data.code !== undefined) role.code = data.code;
  if (data.description !== undefined) role.description = data.description;
  if (data.parentId !== undefined) role.parent_id = data.parentId;
  role.updated_at = new Date().toISOString();

  saveData();
  return mapRoleRow(role);
}

export function deleteRole(id: number): boolean {
  const db = getData();
  const idx = db.roles.findIndex(r => r.id === id && r.is_system === 0);
  if (idx === -1) return false;
  db.roles.splice(idx, 1);
  db.rolePermissions = db.rolePermissions.filter(rp => rp.role_id !== id);
  db.userRoles = db.userRoles.filter(ur => ur.role_id !== id);
  saveData();
  return true;
}

export function getRolePermissionIds(roleId: number): number[] {
  return getData().rolePermissions.filter(rp => rp.role_id === roleId).map(rp => rp.permission_id);
}

export function setRolePermissions(roleId: number, permissionIds: number[]): void {
  const db = getData();
  db.rolePermissions = db.rolePermissions.filter(rp => rp.role_id !== roleId);
  for (const permId of permissionIds) {
    db.rolePermissions.push({ role_id: roleId, permission_id: permId });
  }
  saveData();
}

export function getRoleAndAncestorIds(roleId: number): number[] {
  const result: number[] = [];
  let currentId: number | null = roleId;
  const visited = new Set<number>();
  const roles = getData().roles;

  while (currentId !== null && !visited.has(currentId)) {
    visited.add(currentId);
    result.push(currentId);
    const row = roles.find(r => r.id === currentId);
    currentId = row?.parent_id ?? null;
  }

  return result;
}
