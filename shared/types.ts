export interface User {
  id: number;
  username: string;
  name: string;
  email: string;
  status: 'active' | 'disabled';
  createdAt: string;
  updatedAt: string;
}

export interface UserWithRoles extends User {
  roles: Role[];
}

export interface Role {
  id: number;
  name: string;
  code: string;
  description: string;
  parentId: number | null;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RoleWithChildren extends Role {
  children: RoleWithChildren[];
}

export interface Permission {
  id: number;
  name: string;
  code: string;
  type: 'menu' | 'button';
  parentId: number | null;
  path: string | null;
  icon: string | null;
  sort: number;
}

export interface PermissionWithChildren extends Permission {
  children: PermissionWithChildren[];
  inherited?: boolean;
  checked?: boolean;
}

export interface AuditLog {
  id: number;
  operatorId: number;
  operatorName: string;
  action: string;
  targetType: string;
  targetId: number;
  oldValue: string | null;
  newValue: string | null;
  ip: string;
  createdAt: string;
}

export interface UserPermissions {
  version: number;
  menuPermissions: string[];
  buttonPermissions: string[];
  roles: Role[];
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
  keyword?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
