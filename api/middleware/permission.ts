import type { Response, NextFunction } from 'express';
import type { AuthRequest } from './auth.ts';
import * as userDao from '../dao/userDao.ts';
import * as roleDao from '../dao/roleDao.ts';
import * as permissionDao from '../dao/permissionDao.ts';

export function getUserPermissionCodes(userId: number): { menuPermissions: string[]; buttonPermissions: string[]; allPermissionCodes: Set<string> } {
  const roleIds = userDao.getUserRoleIds(userId);
  const allRoleIds = new Set<number>();

  for (const roleId of roleIds) {
    const ancestors = roleDao.getRoleAndAncestorIds(roleId);
    ancestors.forEach(id => allRoleIds.add(id));
  }

  const permissions = permissionDao.getPermissionsByRoleIds(Array.from(allRoleIds));
  const menuPermissions = permissions.filter(p => p.type === 'menu').map(p => p.code);
  const buttonPermissions = permissions.filter(p => p.type === 'button').map(p => p.code);
  const allPermissionCodes = new Set(permissions.map(p => p.code));

  return { menuPermissions, buttonPermissions, allPermissionCodes };
}

export function requirePermission(permissionCode: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.userId) {
      res.status(401).json({ success: false, error: '未登录' });
      return;
    }

    const roleIds = userDao.getUserRoleIds(req.userId);
    const allRoleIds = new Set<number>();
    for (const roleId of roleIds) {
      const ancestors = roleDao.getRoleAndAncestorIds(roleId);
      ancestors.forEach(id => allRoleIds.add(id));
    }

    const isSuperAdmin = roleIds.includes(1) || Array.from(allRoleIds).includes(1);
    if (isSuperAdmin) {
      next();
      return;
    }

    const permissions = permissionDao.getPermissionsByRoleIds(Array.from(allRoleIds));
    const hasPermission = permissions.some(p => p.code === permissionCode);

    if (!hasPermission) {
      res.status(403).json({ success: false, error: '无权限执行该操作' });
      return;
    }

    next();
  };
}
