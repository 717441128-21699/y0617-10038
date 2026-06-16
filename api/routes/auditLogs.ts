import express from 'express';
import { authMiddleware, type AuthRequest } from '../middleware/auth.ts';
import { requirePermission } from '../middleware/permission.ts';
import * as auditService from '../services/auditService.ts';
import { getPermissionVersion } from '../db/index.ts';
import type { Response } from 'express';

const router = express.Router();

router.get('/', authMiddleware, requirePermission('audit:view'), async (req: AuthRequest, res: Response) => {
  try {
    const page = Number(req.query.page as string) || 1;
    const pageSize = Number(req.query.pageSize as string) || 20;
    const operatorId = req.query.operatorId ? Number(req.query.operatorId as string) : undefined;
    const targetType = req.query.targetType as string | undefined;
    const action = req.query.action as string | undefined;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;
    const result = auditService.listAuditLogs({ page, pageSize, operatorId, targetType, action, startDate, endDate });
    res.setHeader('X-Permission-Version', String(getPermissionVersion()));
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
