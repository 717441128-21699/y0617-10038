import bcrypt from 'bcryptjs';
import * as userDao from '../dao/userDao.ts';
import * as roleDao from '../dao/roleDao.ts';
import { generateToken } from '../middleware/auth.ts';
import { getUserPermissionCodes } from '../middleware/permission.ts';
import { getPermissionVersion } from '../db/index.ts';
import type { UserPermissions } from '../../shared/types.ts';

export function login(username: string, password: string) {
  const user = userDao.findUserByUsername(username);
  if (!user) {
    throw new Error('用户名或密码错误');
  }
  if (user.status === 'disabled') {
    throw new Error('用户已被禁用');
  }
  const valid = bcrypt.compareSync(password, user.passwordHash);
  if (!valid) {
    throw new Error('用户名或密码错误');
  }
  const token = generateToken(user.id, user.username);
  const { passwordHash, ...userWithoutPassword } = user;
  return { token, user: userWithoutPassword };
}

export function getUserInfo(userId: number) {
  return userDao.findUserById(userId);
}

export function getUserPermissions(userId: number): UserPermissions {
  const roleIds = userDao.getUserRoleIds(userId);
  const allRoleIds = new Set<number>();
  for (const roleId of roleIds) {
    const ancestors = roleDao.getRoleAndAncestorIds(roleId);
    ancestors.forEach(id => allRoleIds.add(id));
  }
  const roles = roleDao.listAllRoles().filter(r => allRoleIds.has(r.id));
  const { menuPermissions, buttonPermissions } = getUserPermissionCodes(userId);
  return {
    version: getPermissionVersion(),
    menuPermissions,
    buttonPermissions,
    roles,
  };
}

export function listUsers(params: { page: number; pageSize: number; keyword?: string }) {
  return userDao.listUsers(params);
}

export function createUser(data: { username: string; password: string; name: string; email: string }) {
  const existing = userDao.findUserByUsername(data.username);
  if (existing) {
    throw new Error('用户名已存在');
  }
  const passwordHash = bcrypt.hashSync(data.password, 10);
  return userDao.createUser({
    username: data.username,
    passwordHash,
    name: data.name,
    email: data.email,
  });
}

export function updateUser(id: number, data: { name?: string; email?: string; status?: 'active' | 'disabled' }) {
  return userDao.updateUser(id, data);
}

export function resetUserPassword(id: number, newPassword: string) {
  const passwordHash = bcrypt.hashSync(newPassword, 10);
  userDao.updateUserPassword(id, passwordHash);
}

export function getUserWithRoles(userId: number) {
  const user = userDao.findUserById(userId);
  if (!user) return null;
  const roleIds = userDao.getUserRoleIds(userId);
  const allRoles = roleDao.listAllRoles();
  const roles = allRoles.filter(r => roleIds.includes(r.id));
  return { ...user, roles };
}

export function assignUserRoles(userId: number, roleIds: number[]) {
  userDao.setUserRoles(userId, roleIds);
}
