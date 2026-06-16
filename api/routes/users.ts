import express from 'express';
import { authMiddleware, type AuthRequest } from '../middleware/auth.ts';
import { requirePermission } from '../middleware/permission.ts';
import * as authService from '../services/authService.ts';
import { logAudit } from '../middleware/audit.ts';
import { getPermissionVersion } from '../db/index.ts';
import type { Response } from 'express';

const router = express.Router();

router.get('/', authMiddleware, requirePermission('user:view'), async (req: AuthRequest, res: Response) => {
  try {
    const page = Number(req.query.page as string) || 1;
    const pageSize = Number(req.query.pageSize as string) || 10;
    const keyword = req.query.keyword as string | undefined;
    const result = authService.listUsers({ page, pageSize, keyword });
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.post('/', authMiddleware, requirePermission('user:create'), async (req: AuthRequest, res: Response) => {
  try {
    const { username, password, name, email, roleIds } = req.body;
    if (!username || !password || !name) {
      res.status(400).json({ success: false, error: '用户名、密码、姓名不能为空' });
      return;
    }
    const user = authService.createUser({ username, password, name, email: email || '' });
    if (roleIds && Array.isArray(roleIds)) {
      authService.assignUserRoles(user.id, roleIds);
    }
    logAudit(req, 'create', 'user', user.id, null, user);
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: user });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.put('/:id', authMiddleware, requirePermission('user:edit'), async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const oldUser = authService.getUserInfo(id);
    const { name, email, status } = req.body;
    const user = authService.updateUser(id, { name, email, status });
    logAudit(req, 'update', 'user', id, oldUser, user);
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: user });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.put('/:id/status', authMiddleware, requirePermission('user:toggle_status'), async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const oldUser = authService.getUserInfo(id);
    const { status } = req.body;
    const user = authService.updateUser(id, { status });
    logAudit(req, 'toggle_status', 'user', id, oldUser, user);
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: user });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.put('/:id/password', authMiddleware, requirePermission('user:reset_password'), async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { password } = req.body;
    if (!password) {
      res.status(400).json({ success: false, error: '新密码不能为空' });
      return;
    }
    authService.resetUserPassword(id, password);
    logAudit(req, 'reset_password', 'user', id, null, { passwordChanged: true });
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, message: '密码重置成功' });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.put('/:id/roles', authMiddleware, requirePermission('user:edit'), async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { roleIds } = req.body;
    if (!roleIds || !Array.isArray(roleIds)) {
      res.status(400).json({ success: false, error: '角色ID列表无效' });
      return;
    }
    authService.assignUserRoles(id, roleIds);
    const userWithRoles = authService.getUserWithRoles(id);
    logAudit(req, 'assign_roles', 'user', id, null, { roleIds });
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: userWithRoles });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.get('/:id', authMiddleware, requirePermission('user:view'), async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const user = authService.getUserWithRoles(id);
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: user });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
