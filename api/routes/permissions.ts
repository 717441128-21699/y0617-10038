import express from 'express';
import { authMiddleware, type AuthRequest } from '../middleware/auth.ts';
import { requirePermission } from '../middleware/permission.ts';
import * as roleService from '../services/roleService.ts';
import { logAudit } from '../middleware/audit.ts';
import { getPermissionVersion } from '../db/index.ts';
import type { Response } from 'express';

const router = express.Router();

router.get('/', authMiddleware, requirePermission('permission:view'), async (req: AuthRequest, res: Response) => {
  try {
    const permissions = roleService.listAllPermissions();
    const tree = roleService.buildPermissionTree(permissions);
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: tree });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.post('/', authMiddleware, requirePermission('permission:create'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, code, type, parentId, path, icon, sort } = req.body;
    if (!name || !code || !type) {
      res.status(400).json({ success: false, error: '权限名称、编码、类型不能为空' });
      return;
    }
    const permission = roleService.createPermission({
      name,
      code,
      type,
      parentId: parentId || null,
      path: path || null,
      icon: icon || null,
      sort: sort || 0,
    });
    logAudit(req, 'create', 'permission', permission.id, null, permission);
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: permission });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.put('/:id', authMiddleware, requirePermission('permission:edit'), async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { name, code, type, parentId, path, icon, sort } = req.body;
    const permission = roleService.updatePermission(id, {
      name,
      code,
      type,
      parentId,
      path,
      icon,
      sort,
    });
    logAudit(req, 'update', 'permission', id, null, permission);
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: permission });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/:id', authMiddleware, requirePermission('permission:delete'), async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const success = roleService.deletePermission(id);
    if (success) {
      logAudit(req, 'delete', 'permission', id, null, null);
      res.setHeader('X-Permission-Version', String(getPermissionVersion()));
      res.json({ success: true, message: '删除成功' });
    } else {
      res.status(400).json({ success: false, error: '删除失败' });
    }
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
