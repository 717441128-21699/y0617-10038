import { getData, nextId, saveData, type UserRow } from '../db/index.ts';
import type { User } from '../../shared/types.ts';

function mapUserRow(row: UserRow): User {
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    email: row.email,
    status: row.status as 'active' | 'disabled',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function findUserByUsername(username: string): (User & { passwordHash: string }) | null {
  const row = getData().users.find(u => u.username === username);
  if (!row) return null;
  return { ...mapUserRow(row), passwordHash: row.password_hash };
}

export function findUserById(id: number): User | null {
  const row = getData().users.find(u => u.id === id);
  return row ? mapUserRow(row) : null;
}

export function listUsers(params: { page: number; pageSize: number; keyword?: string }) {
  const { page, pageSize, keyword } = params;
  const offset = (page - 1) * pageSize;

  let list = getData().users;

  if (keyword) {
    const search = keyword.toLowerCase();
    list = list.filter(u =>
      u.username.toLowerCase().includes(search) ||
      u.name.toLowerCase().includes(search) ||
      u.email.toLowerCase().includes(search)
    );
  }

  const total = list.length;
  const sorted = [...list].sort((a, b) => b.id - a.id);
  const paginated = sorted.slice(offset, offset + pageSize);

  return {
    data: paginated.map(mapUserRow),
    total,
    page,
    pageSize,
  };
}

export function createUser(data: { username: string; passwordHash: string; name: string; email: string }): User {
  const db = getData();
  const now = new Date().toISOString();
  const user: UserRow = {
    id: nextId('users'),
    username: data.username,
    password_hash: data.passwordHash,
    name: data.name,
    email: data.email,
    status: 'active',
    created_at: now,
    updated_at: now,
  };
  db.users.push(user);
  saveData();
  return mapUserRow(user);
}

export function updateUser(id: number, data: { name?: string; email?: string; status?: string }): User | null {
  const db = getData();
  const user = db.users.find(u => u.id === id);
  if (!user) return null;

  if (data.name !== undefined) user.name = data.name;
  if (data.email !== undefined) user.email = data.email;
  if (data.status !== undefined) user.status = data.status;
  user.updated_at = new Date().toISOString();

  saveData();
  return mapUserRow(user);
}

export function updateUserPassword(id: number, passwordHash: string): void {
  const db = getData();
  const user = db.users.find(u => u.id === id);
  if (user) {
    user.password_hash = passwordHash;
    user.updated_at = new Date().toISOString();
    saveData();
  }
}

export function getUserRoleIds(userId: number): number[] {
  return getData().userRoles.filter(ur => ur.user_id === userId).map(ur => ur.role_id);
}

export function setUserRoles(userId: number, roleIds: number[]): void {
  const db = getData();
  db.userRoles = db.userRoles.filter(ur => ur.user_id !== userId);
  for (const roleId of roleIds) {
    db.userRoles.push({ user_id: userId, role_id: roleId });
  }
  saveData();
}
