import { useEffect, useState } from 'react';
import { Search, User, Activity } from 'lucide-react';
import { Card, Table, Pagination } from '../components/ui/Table';
import { Input, Select } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { api } from '../lib/api';
import type { AuditLog, PaginatedResponse } from '../../shared/types';

export default function AuditLogs() {
  const [data, setData] = useState<PaginatedResponse<AuditLog> | null>(null);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    targetType: '',
    action: '',
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    loadData();
  }, [page]);

  async function loadData() {
    setLoading(true);
    try {
      const params: any = { page, pageSize: 20 };
      if (filters.targetType) params.targetType = filters.targetType;
      if (filters.action) params.action = filters.action;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      const res = await api.auditLogs.list(params);
      if (res.success) setData(res.data as PaginatedResponse<AuditLog>);
    } finally {
      setLoading(false);
    }
  }

  const actionLabels: Record<string, { label: string; color: string }> = {
    login: { label: '登录', color: 'text-sky-600 bg-sky-50' },
    create: { label: '创建', color: 'text-emerald-600 bg-emerald-50' },
    update: { label: '更新', color: 'text-amber-600 bg-amber-50' },
    delete: { label: '删除', color: 'text-red-600 bg-red-50' },
    toggle_status: { label: '状态变更', color: 'text-purple-600 bg-purple-50' },
    reset_password: { label: '重置密码', color: 'text-orange-600 bg-orange-50' },
    assign_roles: { label: '分配角色', color: 'text-indigo-600 bg-indigo-50' },
    update_permissions: { label: '更新权限', color: 'text-pink-600 bg-pink-50' },
  };

  const targetTypeLabels: Record<string, string> = {
    user: '用户',
    role: '角色',
    permission: '权限',
  };

  function tryParseJson(str: string | null) {
    if (!str) return null;
    try {
      return JSON.stringify(JSON.parse(str), null, 2);
    } catch {
      return str;
    }
  }

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-col md:flex-row gap-4 mb-5">
          <div className="w-full md:w-44">
            <Select
              label="操作类型"
              value={filters.action}
              onChange={e => setFilters({ ...filters, action: e.target.value })}
              options={[
                { value: '', label: '全部' },
                { value: 'login', label: '登录' },
                { value: 'create', label: '创建' },
                { value: 'update', label: '更新' },
                { value: 'delete', label: '删除' },
                { value: 'toggle_status', label: '状态变更' },
                { value: 'reset_password', label: '重置密码' },
                { value: 'assign_roles', label: '分配角色' },
                { value: 'update_permissions', label: '更新权限' },
              ]}
            />
          </div>
          <div className="w-full md:w-44">
            <Select
              label="目标类型"
              value={filters.targetType}
              onChange={e => setFilters({ ...filters, targetType: e.target.value })}
              options={[
                { value: '', label: '全部' },
                { value: 'user', label: '用户' },
                { value: 'role', label: '角色' },
                { value: 'permission', label: '权限' },
              ]}
            />
          </div>
          <div className="w-full md:w-40">
            <Input label="开始日期" type="date" value={filters.startDate} onChange={e => setFilters({ ...filters, startDate: e.target.value })} />
          </div>
          <div className="w-full md:w-40">
            <Input label="结束日期" type="date" value={filters.endDate} onChange={e => setFilters({ ...filters, endDate: e.target.value })} />
          </div>
          <div className="flex items-end gap-2">
            <Button onClick={loadData}>筛选</Button>
            <Button variant="secondary" onClick={() => { setFilters({ targetType: '', action: '', startDate: '', endDate: '' }); setTimeout(loadData, 0); }}>重置</Button>
          </div>
        </div>

        <Table
          loading={loading}
          columns={[
            { key: 'id', label: 'ID', width: 'w-16' },
            {
              key: 'operator',
              label: '操作人',
              render: (row: AuditLog) => (
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-sky-400 to-sky-600 flex items-center justify-center text-white text-xs">
                    <User size={12} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">{row.operatorName}</p>
                    <p className="text-xs text-gray-400">ID: {row.operatorId}</p>
                  </div>
                </div>
              ),
            },
            {
              key: 'action',
              label: '操作',
              render: (row: AuditLog) => {
                const info = actionLabels[row.action] || { label: row.action, color: 'text-gray-600 bg-gray-100' };
                return (
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${info.color}`}>
                    <Activity size={10} className="mr-1" />
                    {info.label}
                  </span>
                );
              },
            },
            {
              key: 'target',
              label: '目标',
              render: (row: AuditLog) => (
                <div>
                  <p className="text-sm text-gray-700">{targetTypeLabels[row.targetType] || row.targetType}</p>
                  <p className="text-xs text-gray-400">ID: {row.targetId}</p>
                </div>
              ),
            },
            {
              key: 'detail',
              label: '变更详情',
              width: 'w-80',
              render: (row: AuditLog) => {
                const oldValue = tryParseJson(row.oldValue);
                const newValue = tryParseJson(row.newValue);
                if (!oldValue && !newValue) return <span className="text-xs text-gray-400">-</span>;
                return (
                  <div className="text-xs space-y-1 max-w-xs">
                    {oldValue && (
                      <div className="bg-red-50 text-red-700 px-2 py-1 rounded truncate" title={oldValue}>
                        旧值: {oldValue.length > 40 ? oldValue.slice(0, 40) + '...' : oldValue}
                      </div>
                    )}
                    {newValue && (
                      <div className="bg-green-50 text-green-700 px-2 py-1 rounded truncate" title={newValue}>
                        新值: {newValue.length > 40 ? newValue.slice(0, 40) + '...' : newValue}
                      </div>
                    )}
                  </div>
                );
              },
            },
            { key: 'ip', label: 'IP地址', render: (row: AuditLog) => <span className="text-xs text-gray-500 font-mono">{row.ip}</span> },
            {
              key: 'createdAt',
              label: '时间',
              render: (row: AuditLog) => (
                <span className="text-xs text-gray-500 whitespace-nowrap">{new Date(row.createdAt).toLocaleString()}</span>
              ),
            },
          ]}
          data={data?.data || []}
        />

        {data && (
          <Pagination page={page} pageSize={20} total={data.total} onChange={setPage} />
        )}
      </Card>
    </div>
  );
}
