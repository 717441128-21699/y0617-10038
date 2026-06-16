import * as roleDao from '../dao/roleDao.ts';
import * as permissionDao from '../dao/permissionDao.ts';
import { incrementPermissionVersion } from '../db/index.ts';
import type { Role, Permission, RoleWithChildren, PermissionWithChildren } from '../../shared/types.ts';

export function listAllRoles(): Role[] {
  return roleDao.listAllRoles();
}

export function buildRoleTree(roles: Role[]): RoleWithChildren[] {
  const roleMap = new Map<number, RoleWithChildren>();
  const roots: RoleWithChildren[] = [];

  for (const role of roles) {
    roleMap.set(role.id, { ...role, children: [] });
  }

  for (const role of roles) {
    const node = roleMap.get(role.id)!;
    if (role.parentId && roleMap.has(role.parentId)) {
      roleMap.get(role.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export function createRole(data: { name: string; code: string; description: string; parentId: number | null }) {
  const existing = roleDao.findRoleByCode(data.code);
  if (existing) {
    throw new Error('角色编码已存在');
  }
  if (data.parentId) {
    const parent = roleDao.findRoleById(data.parentId);
    if (!parent) {
      throw new Error('父角色不存在');
    }
  }
  return roleDao.createRole(data);
}

export function updateRole(id: number, data: { name?: string; code?: string; description?: string; parentId?: number | null }) {
  if (data.code) {
    const existing = roleDao.findRoleByCode(data.code);
    if (existing && existing.id !== id) {
      throw new Error('角色编码已存在');
    }
  }
  const role = roleDao.findRoleById(id);
  if (!role) {
    throw new Error('角色不存在');
  }
  if (role.isSystem) {
    if (data.code || data.parentId !== undefined) {
      throw new Error('系统内置角色不允许修改编码或父角色');
    }
  }
  return roleDao.updateRole(id, data);
}

export function deleteRole(id: number) {
  const role = roleDao.findRoleById(id);
  if (!role) {
    throw new Error('角色不存在');
  }
  if (role.isSystem) {
    throw new Error('系统内置角色不允许删除');
  }
  return roleDao.deleteRole(id);
}

export function getRolePermissions(roleId: number) {
  const allPermissions = permissionDao.listAllPermissions();
  const rolePermissionIds = new Set(roleDao.getRolePermissionIds(roleId));

  const role = roleDao.findRoleById(roleId);
  const inheritedPermissionIds = new Set<number>();
  if (role?.parentId) {
    const ancestors = roleDao.getRoleAndAncestorIds(role.parentId);
    for (const ancestorId of ancestors) {
      const permIds = roleDao.getRolePermissionIds(ancestorId);
      permIds.forEach(id => inheritedPermissionIds.add(id));
    }
  }

  return {
    allPermissions,
    rolePermissionIds: Array.from(rolePermissionIds),
    inheritedPermissionIds: Array.from(inheritedPermissionIds),
  };
}

export function updateRolePermissions(roleId: number, permissionIds: number[]) {
  roleDao.setRolePermissions(roleId, permissionIds);
  incrementPermissionVersion();
}

export function listAllPermissions(): Permission[] {
  return permissionDao.listAllPermissions();
}

export function buildPermissionTree(
  permissions: Permission[],
  checkedIds?: number[],
  inheritedIds?: number[],
): PermissionWithChildren[] {
  const permMap = new Map<number, PermissionWithChildren>();
  const roots: PermissionWithChildren[] = [];
  const checkedSet = new Set(checkedIds || []);
  const inheritedSet = new Set(inheritedIds || []);

  for (const perm of permissions) {
    permMap.set(perm.id, {
      ...perm,
      children: [],
      checked: checkedSet.has(perm.id) || inheritedSet.has(perm.id),
      inherited: inheritedSet.has(perm.id),
    });
  }

  for (const perm of permissions) {
    const node = permMap.get(perm.id)!;
    if (perm.parentId && permMap.has(perm.parentId)) {
      permMap.get(perm.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export function createPermission(data: {
  name: string;
  code: string;
  type: 'menu' | 'button';
  parentId: number | null;
  path: string | null;
  icon: string | null;
  sort: number;
}) {
  const existing = permissionDao.findPermissionByCode(data.code);
  if (existing) {
    throw new Error('权限编码已存在');
  }
  return permissionDao.createPermission(data);
}

export function updatePermission(id: number, data: Partial<{
  name: string;
  code: string;
  type: 'menu' | 'button';
  parentId: number | null;
  path: string | null;
  icon: string | null;
  sort: number;
}>) {
  if (data.code) {
    const existing = permissionDao.findPermissionByCode(data.code);
    if (existing && existing.id !== id) {
      throw new Error('权限编码已存在');
    }
  }
  return permissionDao.updatePermission(id, data);
}

export function deletePermission(id: number) {
  return permissionDao.deletePermission(id);
}
