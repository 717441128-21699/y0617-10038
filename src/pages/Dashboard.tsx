import { useEffect, useState } from 'react';
import { Users, Shield, Key, FileText, TrendingUp, Activity } from 'lucide-react';
import { Card } from '../components/ui/Table';
import { api } from '../lib/api';
import type { AuditLog, PaginatedResponse } from '../../shared/types';

export default function Dashboard() {
  const [stats, setStats] = useState({ users: 0, roles: 0, permissions: 0, logs: 0 });
  const [recentLogs, setRecentLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [usersRes, rolesRes, permsRes, logsRes] = await Promise.all([
        api.users.list({ page: 1, pageSize: 1 }),
        api.roles.list(),
        api.permissions.list(),
        api.auditLogs.list({ page: 1, pageSize: 5 }),
      ]);
      setStats({
        users: (usersRes.data as PaginatedResponse<any>)?.total || 0,
        roles: Array.isArray(rolesRes.data) ? rolesRes.data.length : 0,
        permissions: Array.isArray(permsRes.data) ? countTreeItems(permsRes.data) : 0,
        logs: (logsRes.data as PaginatedResponse<any>)?.total || 0,
      });
      setRecentLogs((logsRes.data as PaginatedResponse<AuditLog>)?.data || []);
    } finally {
      setLoading(false);
    }
  }

  function countTreeItems(items: any[]): number {
    let count = 0;
    for (const item of items) {
      count++;
      if (item.children?.length) count += countTreeItems(item.children);
    }
    return count;
  }

  const actionLabels: Record<string, string> = {
    login: '登录',
    create: '创建',
    update: '更新',
    delete: '删除',
    toggle_status: '状态变更',
    reset_password: '重置密码',
    assign_roles: '分配角色',
    update_permissions: '更新权限',
  };

  const statCards = [
    { label: '用户总数', value: stats.users, icon: Users, color: 'from-sky-500 to-sky-600' },
    { label: '角色总数', value: stats.roles, icon: Shield, color: 'from-emerald-500 to-emerald-600' },
    { label: '权限总数', value: stats.permissions, icon: Key, color: 'from-amber-500 to-amber-600' },
    { label: '操作日志', value: stats.logs, icon: FileText, color: 'from-purple-500 to-purple-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <Card key={idx} className="relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">{card.label}</p>
                  <p className="text-3xl font-bold text-gray-800">
                    {loading ? <span className="inline-block w-16 h-8 bg-gray-100 rounded animate-pulse" /> : card.value}
                  </p>
                </div>
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                  <Icon size={22} className="text-white" />
                </div>
              </div>
              <div className="mt-4 flex items-center gap-1 text-xs text-green-600">
                <TrendingUp size={14} />
                <span>实时数据</span>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title="最近操作日志" action={<span className="text-xs text-gray-400">最近5条</span>}>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-16 bg-gray-50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : recentLogs.length === 0 ? (
            <div className="py-8 text-center text-gray-400 text-sm">暂无日志记录</div>
          ) : (
            <div className="space-y-3">
              {recentLogs.map(log => (
                <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50/50 hover:bg-gray-50 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-sky-100 flex items-center justify-center flex-shrink-0">
                    <Activity size={14} className="text-sky-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-800">{log.operatorName}</span>
                      <span className="text-xs px-2 py-0.5 bg-sky-50 text-sky-600 rounded-full">
                        {actionLabels[log.action] || log.action}
                      </span>
                      <span className="text-xs text-gray-400">{log.targetType}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {new Date(log.createdAt).toLocaleString()} · IP: {log.ip}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="系统说明">
          <div className="space-y-4 text-sm text-gray-600">
            <div className="p-4 rounded-lg bg-sky-50 border border-sky-100">
              <h4 className="font-semibold text-sky-800 mb-2">权限实时更新</h4>
              <p className="text-sky-700">当管理员修改角色权限后，所有在线用户无需重新登录，系统会在下次请求时自动应用新权限。</p>
            </div>
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-100">
              <h4 className="font-semibold text-emerald-800 mb-2">角色继承机制</h4>
              <p className="text-emerald-700">子角色会自动继承父角色的所有权限，可在权限配置中查看继承关系。</p>
            </div>
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-100">
              <h4 className="font-semibold text-amber-800 mb-2">审计日志</h4>
              <p className="text-amber-700">系统会记录所有权限变更操作，包括操作人、变更内容和时间，便于安全审计。</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
