import * as auditDao from '../dao/auditDao.ts';

export function listAuditLogs(params: {
  page: number;
  pageSize: number;
  operatorId?: number;
  targetType?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
}) {
  return auditDao.listAuditLogs(params);
}
