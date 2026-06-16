import express from 'express';
import { authMiddleware, type AuthRequest } from '../middleware/auth.ts';
import { requirePermission } from '../middleware/permission.ts';
import * as roleService from '../services/roleService.ts';
import { logAudit } from '../middleware/audit.ts';
import { getPermissionVersion } from '../db/index.ts';
import type { Response } from 'express';

const router = express.Router();

router.get('/', authMiddleware, requirePermission('role:view'), async (req: AuthRequest, res: Response) => {
  try {
    const roles = roleService.listAllRoles();
    const tree = roleService.buildRoleTree(roles);
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: tree });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.post('/', authMiddleware, requirePermission('role:create'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, code, description, parentId } = req.body;
    if (!name || !code) {
      res.status(400).json({ success: false, error: '角色名称和编码不能为空' });
      return;
    }
    const role = roleService.createRole({ name, code, description: description || '', parentId: parentId || null });
    logAudit(req, 'create', 'role', role.id, null, role);
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: role });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.put('/:id', authMiddleware, requirePermission('role:edit'), async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { name, code, description, parentId } = req.body;
    const role = roleService.updateRole(id, { name, code, description, parentId });
    logAudit(req, 'update', 'role', id, null, role);
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: role });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/:id', authMiddleware, requirePermission('role:delete'), async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const success = roleService.deleteRole(id);
    if (success) {
      logAudit(req, 'delete', 'role', id, null, null);
      res.setHeader('X-Permission-Version', String(getPermissionVersion()));
      res.json({ success: true, message: '删除成功' });
    } else {
      res.status(400).json({ success: false, error: '删除失败' });
    }
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.get('/:id/permissions', authMiddleware, requirePermission('role:view'), async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { allPermissions, rolePermissionIds, inheritedPermissionIds } = roleService.getRolePermissions(id);
    const tree = roleService.buildPermissionTree(allPermissions, rolePermissionIds, inheritedPermissionIds);
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: { permissions: tree, checkedIds: rolePermissionIds, inheritedIds: inheritedPermissionIds } });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.put('/:id/permissions', authMiddleware, requirePermission('role:edit'), async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { permissionIds } = req.body;
    if (!permissionIds || !Array.isArray(permissionIds)) {
      res.status(400).json({ success: false, error: '权限ID列表无效' });
      return;
    }
    const { rolePermissionIds } = roleService.getRolePermissions(id);
    roleService.updateRolePermissions(id, permissionIds);
    logAudit(req, 'update_permissions', 'role', id, { permissionIds: rolePermissionIds }, { permissionIds });
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, message: '权限更新成功' });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
