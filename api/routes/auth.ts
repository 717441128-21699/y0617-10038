import express from 'express';
import { authMiddleware, type AuthRequest } from '../middleware/auth.ts';
import * as authService from '../services/authService.ts';
import type { Response } from 'express';
import { getPermissionVersion } from '../db/index.ts';
import { getClientIp } from '../middleware/audit.ts';
import * as auditDao from '../dao/auditDao.ts';

const router = express.Router();

router.post('/login', async (req: AuthRequest, res: Response) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ success: false, error: '用户名和密码不能为空' });
      return;
    }
    const result = authService.login(username, password);

    auditDao.createAuditLog({
      operatorId: result.user.id,
      operatorName: result.user.username,
      action: 'login',
      targetType: 'user',
      targetId: result.user.id,
      ip: getClientIp(req),
    });

    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.get('/me', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const user = authService.getUserInfo(req.userId!);
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: user });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.get('/permissions', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const permissions = authService.getUserPermissions(req.userId!);
    res.setHeader('X-Permission-Version', String(permissions.version));
    res.json({ success: true, data: permissions });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
