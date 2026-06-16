import { getData, nextId, saveData, type AuditLogRow } from '../db/index.ts';
import type { AuditLog } from '../../shared/types.ts';

function mapAuditLogRow(row: AuditLogRow): AuditLog {
  return {
    id: row.id,
    operatorId: row.operator_id,
    operatorName: row.operator_name,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id,
    oldValue: row.old_value,
    newValue: row.new_value,
    ip: row.ip,
    createdAt: row.created_at,
  };
}

export function createAuditLog(data: {
  operatorId: number;
  operatorName: string;
  action: string;
  targetType: string;
  targetId: number;
  oldValue?: any;
  newValue?: any;
  ip: string;
}): AuditLog {
  const db = getData();
  const log: AuditLogRow = {
    id: nextId('auditLogs'),
    operator_id: data.operatorId,
    operator_name: data.operatorName,
    action: data.action,
    target_type: data.targetType,
    target_id: data.targetId,
    old_value: data.oldValue !== undefined ? JSON.stringify(data.oldValue) : null,
    new_value: data.newValue !== undefined ? JSON.stringify(data.newValue) : null,
    ip: data.ip,
    created_at: new Date().toISOString(),
  };
  db.auditLogs.push(log);
  saveData();
  return mapAuditLogRow(log);
}

export function listAuditLogs(params: {
  page: number;
  pageSize: number;
  operatorId?: number;
  targetType?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
}) {
  const { page, pageSize, operatorId, targetType, action, startDate, endDate } = params;
  const offset = (page - 1) * pageSize;

  let list = getData().auditLogs;

  if (operatorId !== undefined) list = list.filter(l => l.operator_id === operatorId);
  if (targetType) list = list.filter(l => l.target_type === targetType);
  if (action) list = list.filter(l => l.action === action);
  if (startDate) list = list.filter(l => l.created_at >= startDate);
  if (endDate) list = list.filter(l => l.created_at <= endDate + ' 23:59:59');

  const total = list.length;
  const sorted = [...list].sort((a, b) => b.id - a.id);
  const paginated = sorted.slice(offset, offset + pageSize);

  return {
    data: paginated.map(mapAuditLogRow),
    total,
    page,
    pageSize,
  };
}
