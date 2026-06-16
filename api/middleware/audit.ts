import type { AuthRequest } from '../middleware/auth.ts';
import type { Response } from 'express';
import * as auditDao from '../dao/auditDao.ts';

export function logAudit(
  req: AuthRequest,
  action: string,
  targetType: string,
  targetId: number,
  oldValue?: any,
  newValue?: any,
) {
  const ip = (req.headers['x-forwarded-for'] as string) || req.ip || '127.0.0.1';
  auditDao.createAuditLog({
    operatorId: req.userId || 0,
    operatorName: req.username || 'system',
    action,
    targetType,
    targetId,
    oldValue,
    newValue,
    ip,
  });
}

export function getClientIp(req: AuthRequest): string {
  return (req.headers['x-forwarded-for'] as string) || req.ip || '127.0.0.1';
}
