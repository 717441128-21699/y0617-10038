import { useEffect, useState } from 'react';
import { Plus, Search, Edit3, KeyRound, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import { Card, Table, Pagination, Badge } from '../components/ui/Table';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal, ConfirmDialog } from '../components/ui/Modal';
import { ButtonPermission } from '../components/PermissionGuard';
import { api } from '../lib/api';
import type { User, UserWithRoles, Role, PaginatedResponse } from '../../shared/types';

export default function Users() {
  const [data, setData] = useState<PaginatedResponse<User> | null>(null);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserWithRoles | null>(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordUserId, setPasswordUserId] = useState<number | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; user: User | null }>({ open: false, user: null });
  const [roles, setRoles] = useState<Role[]>([]);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });
  const [formData, setFormData] = useState({ username: '', name: '', email: '', password: '', roleIds: [] as number[] });

  useEffect(() => {
    loadData();
  }, [page]);

  useEffect(() => {
    loadRoles();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const res = await api.users.list({ page, pageSize: 10, keyword });
      if (res.success) setData(res.data as PaginatedResponse<User>);
    } finally {
      setLoading(false);
    }
  }

  async function loadRoles() {
    const res = await api.roles.list();
    if (res.success) {
      const flatten = (items: any[]): any[] => {
        let result: any[] = [];
        for (const item of items) {
          result.push(item);
          if (item.children?.length) result = result.concat(flatten(item.children));
        }
        return result;
      };
      setRoles(flatten(res.data as any[]));
    }
  }

  function showToast(message: string, type: 'success' | 'error' = 'success') {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(s => ({ ...s, show: false })), 2500);
  }

  async function handleCreate() {
    setEditingUser(null);
    setFormData({ username: '', name: '', email: '', password: '', roleIds: [] });
    setEditModalOpen(true);
  }

  async function handleEdit(user: User) {
    const res = await api.users.get(user.id);
    if (res.success) {
      const u = res.data as UserWithRoles;
      setEditingUser(u);
      setFormData({
        username: u.username,
        name: u.name,
        email: u.email,
        password: '',
        roleIds: u.roles.map(r => r.id),
      });
      setEditModalOpen(true);
    }
  }

  async function handleToggleStatus(user: User) {
    const res = await api.users.updateStatus(user.id, user.status === 'active' ? 'disabled' : 'active');
    if (res.success) {
      showToast(`用户已${user.status === 'active' ? '禁用' : '启用'}`);
      loadData();
    } else {
      showToast(res.error || '操作失败', 'error');
    }
  }

  async function handleSubmit() {
    if (!formData.username || !formData.name || (!editingUser && !formData.password)) {
      showToast('请填写必填项', 'error');
      return;
    }
    let res;
    if (editingUser) {
      res = await api.users.update(editingUser.id, { name: formData.name, email: formData.email });
      if (res.success && formData.roleIds.length >= 0) {
        await api.users.assignRoles(editingUser.id, formData.roleIds);
      }
    } else {
      res = await api.users.create({
        username: formData.username,
        name: formData.name,
        email: formData.email,
        password: formData.password,
        roleIds: formData.roleIds,
      });
    }
    if (res.success) {
      showToast(editingUser ? '用户已更新' : '用户已创建');
      setEditModalOpen(false);
      loadData();
    } else {
      showToast(res.error || '操作失败', 'error');
    }
  }

  async function handleResetPassword() {
    if (!passwordUserId || !newPassword) {
      showToast('请输入新密码', 'error');
      return;
    }
    const res = await api.users.resetPassword(passwordUserId, newPassword);
    if (res.success) {
      showToast('密码已重置');
      setPasswordModalOpen(false);
      setNewPassword('');
      setPasswordUserId(null);
    } else {
      showToast(res.error || '操作失败', 'error');
    }
  }

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="w-full sm:w-72">
              <Input
                icon={<Search size={16} />}
                placeholder="搜索用户名/姓名/邮箱"
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && loadData()}
              />
            </div>
            <Button variant="secondary" onClick={loadData}>搜索</Button>
          </div>
          <ButtonPermission permission="user:create">
            <Button icon={<Plus size={16} />} onClick={handleCreate}>新增用户</Button>
          </ButtonPermission>
        </div>

        <Table
          loading={loading}
          columns={[
            { key: 'id', label: 'ID', width: 'w-20' },
            { key: 'username', label: '用户名' },
            { key: 'name', label: '姓名' },
            { key: 'email', label: '邮箱' },
            {
              key: 'status',
              label: '状态',
              render: (row: User) => (
                <Badge color={row.status === 'active' ? 'green' : 'red'}>
                  {row.status === 'active' ? '启用' : '禁用'}
                </Badge>
              ),
            },
            { key: 'createdAt', label: '创建时间', render: (row: User) => new Date(row.createdAt).toLocaleString() },
            {
              key: 'actions',
              label: '操作',
              width: 'w-56',
              render: (row: User) => (
                <div className="flex items-center gap-1">
                  <ButtonPermission permission="user:edit">
                    <Button size="sm" variant="ghost" icon={<Edit3 size={14} />} onClick={() => handleEdit(row)}>编辑</Button>
                  </ButtonPermission>
                  <ButtonPermission permission="user:reset_password">
                    <Button size="sm" variant="ghost" icon={<KeyRound size={14} />} onClick={() => { setPasswordUserId(row.id); setPasswordModalOpen(true); }}>密码</Button>
                  </ButtonPermission>
                  <ButtonPermission permission="user:toggle_status">
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={row.status === 'active' ? <ToggleRight size={16} className="text-green-500" /> : <ToggleLeft size={16} className="text-red-500" />}
                      onClick={() => handleToggleStatus(row)}
                    >
                      {row.status === 'active' ? '禁用' : '启用'}
                    </Button>
                  </ButtonPermission>
                </div>
              ),
            },
          ]}
          data={data?.data || []}
        />
        {data && (
          <Pagination page={page} pageSize={10} total={data.total} onChange={setPage} />
        )}
      </Card>

      <Modal open={editModalOpen} title={editingUser ? '编辑用户' : '新增用户'} onClose={() => setEditModalOpen(false)}>
        <div className="space-y-4">
          <Input
            label="用户名"
            value={formData.username}
            disabled={!!editingUser}
            onChange={e => setFormData({ ...formData, username: e.target.value })}
          />
          <Input
            label="姓名"
            value={formData.name}
            onChange={e => setFormData({ ...formData, name: e.target.value })}
          />
          <Input
            label="邮箱"
            value={formData.email}
            onChange={e => setFormData({ ...formData, email: e.target.value })}
          />
          {!editingUser && (
            <Input
              label="初始密码"
              type="password"
              value={formData.password}
              onChange={e => setFormData({ ...formData, password: e.target.value })}
            />
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">分配角色</label>
            <div className="border border-gray-200 rounded-lg p-3 space-y-2 max-h-48 overflow-y-auto">
              {roles.map(role => (
                <label key={role.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-gray-50 p-1.5 rounded">
                  <input
                    type="checkbox"
                    checked={formData.roleIds.includes(role.id)}
                    onChange={e => {
                      if (e.target.checked) {
                        setFormData({ ...formData, roleIds: [...formData.roleIds, role.id] });
                      } else {
                        setFormData({ ...formData, roleIds: formData.roleIds.filter(id => id !== role.id) });
                      }
                    }}
                    className="rounded text-sky-500 focus:ring-sky-500"
                  />
                  <span className="text-gray-700">{role.name}</span>
                  {role.isSystem && <Badge color="blue">系统</Badge>}
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <Button variant="secondary" onClick={() => setEditModalOpen(false)}>取消</Button>
          <Button onClick={handleSubmit}>{editingUser ? '保存' : '创建'}</Button>
        </div>
      </Modal>

      <Modal open={passwordModalOpen} title="重置密码" onClose={() => setPasswordModalOpen(false)} width="max-w-sm">
        <div className="space-y-4">
          <Input
            label="新密码"
            type="password"
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            placeholder="请输入新密码"
          />
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <Button variant="secondary" onClick={() => setPasswordModalOpen(false)}>取消</Button>
          <Button onClick={handleResetPassword}>确认重置</Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDialog.open}
        title="确认操作"
        message={`确定要${confirmDialog.user?.status === 'active' ? '禁用' : '启用'}用户 "${confirmDialog.user?.name}" 吗？`}
        onConfirm={() => {
          if (confirmDialog.user) handleToggleStatus(confirmDialog.user);
          setConfirmDialog({ open: false, user: null });
        }}
        onCancel={() => setConfirmDialog({ open: false, user: null })}
      />

      {toast.show && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-lg shadow-lg text-white ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}
