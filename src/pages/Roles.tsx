import { useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, Shield, ChevronDown, ChevronRight, Check, ArrowUpRight } from 'lucide-react';
import { Card } from '../components/ui/Table';
import { Button } from '../components/ui/Button';
import { Input, TextArea, Select } from '../components/ui/Input';
import { Modal, ConfirmDialog } from '../components/ui/Modal';
import { ButtonPermission } from '../components/PermissionGuard';
import { api } from '../lib/api';
import type { RoleWithChildren, PermissionWithChildren } from '../../shared/types';

export default function Roles() {
  const [roles, setRoles] = useState<RoleWithChildren[]>([]);
  const [allRolesFlat, setAllRolesFlat] = useState<RoleWithChildren[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any>(null);
  const [formData, setFormData] = useState({ name: '', code: '', description: '', parentId: null as number | null });
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; role: any }>({ open: false, role: null });
  const [permModalOpen, setPermModalOpen] = useState(false);
  const [permissions, setPermissions] = useState<PermissionWithChildren[]>([]);
  const [checkedPermIds, setCheckedPermIds] = useState<Set<number>>(new Set());
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });

  useEffect(() => {
    loadRoles();
  }, []);

  function flattenRoles(items: RoleWithChildren[]): RoleWithChildren[] {
    let result: RoleWithChildren[] = [];
    for (const item of items) {
      result.push(item);
      if (item.children?.length) result = result.concat(flattenRoles(item.children));
    }
    return result;
  }

  async function loadRoles() {
    setLoading(true);
    try {
      const res = await api.roles.list();
      if (res.success) {
        const data = res.data as RoleWithChildren[];
        setRoles(data);
        setAllRolesFlat(flattenRoles(data));
        if (!selectedRoleId && allRolesFlat.length === 0 && flattenRoles(data).length > 0) {
          setSelectedRoleId(flattenRoles(data)[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  function showToast(message: string, type: 'success' | 'error' = 'success') {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(s => ({ ...s, show: false })), 2500);
  }

  function handleCreate(parentId: number | null = null) {
    setEditingRole(null);
    setFormData({ name: '', code: '', description: '', parentId });
    setEditModalOpen(true);
  }

  function handleEdit(role: any) {
    setEditingRole(role);
    setFormData({ name: role.name, code: role.code, description: role.description, parentId: role.parentId });
    setEditModalOpen(true);
  }

  async function handleSubmit() {
    if (!formData.name || !formData.code) {
      showToast('请填写必填项', 'error');
      return;
    }
    let res;
    if (editingRole) {
      res = await api.roles.update(editingRole.id, { name: formData.name, description: formData.description });
    } else {
      res = await api.roles.create({
        name: formData.name,
        code: formData.code,
        description: formData.description,
        parentId: formData.parentId,
      });
    }
    if (res.success) {
      showToast(editingRole ? '角色已更新' : '角色已创建');
      setEditModalOpen(false);
      loadRoles();
    } else {
      showToast(res.error || '操作失败', 'error');
    }
  }

  async function handleDelete() {
    if (!confirmDialog.role) return;
    const res = await api.roles.delete(confirmDialog.role.id);
    if (res.success) {
      showToast('角色已删除');
      setConfirmDialog({ open: false, role: null });
      if (selectedRoleId === confirmDialog.role.id) setSelectedRoleId(null);
      loadRoles();
    } else {
      showToast(res.error || '删除失败', 'error');
      setConfirmDialog({ open: false, role: null });
    }
  }

  async function handleOpenPermissions(roleId: number) {
    setSelectedRoleId(roleId);
    const res = await api.roles.getPermissions(roleId);
    if (res.success) {
      const data = res.data as any;
      setPermissions(data.permissions);
      setCheckedPermIds(new Set(data.checkedIds || []));
      setPermModalOpen(true);
    }
  }

  function togglePermId(id: number, children: PermissionWithChildren[] = []) {
    const next = new Set(checkedPermIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    const addChildren = (items: PermissionWithChildren[]) => {
      for (const child of items) {
        if (!child.inherited) {
          if (next.has(id)) next.add(child.id);
          addChildren(child.children || []);
        }
      }
    };
    addChildren(children);
    setCheckedPermIds(next);
  }

  async function handleSavePermissions() {
    if (!selectedRoleId) return;
    const res = await api.roles.updatePermissions(selectedRoleId, Array.from(checkedPermIds));
    if (res.success) {
      showToast('权限已更新');
      setPermModalOpen(false);
    } else {
      showToast(res.error || '保存失败', 'error');
    }
  }

  function renderRoleTree(items: RoleWithChildren[], level = 0) {
    return items.map(role => (
      <div key={role.id}>
        <div
          className={`flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
            selectedRoleId === role.id ? 'bg-sky-50 text-sky-700' : 'hover:bg-gray-50 text-gray-700'
          }`}
          style={{ paddingLeft: `${level * 16 + 12}px` }}
          onClick={() => setSelectedRoleId(role.id)}
        >
          <Shield size={16} className={role.isSystem ? 'text-amber-500' : 'text-gray-400'} />
          <span className="flex-1 text-sm font-medium">{role.name}</span>
          {role.isSystem && (
            <span className="text-xs px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded">系统</span>
          )}
        </div>
        {role.children?.length > 0 && renderRoleTree(role.children, level + 1)}
      </div>
    ));
  }

  function renderPermTree(items: PermissionWithChildren[], level = 0) {
    return items.map(perm => (
      <div key={perm.id}>
        <div
          className={`flex items-center gap-2 py-2 rounded ${perm.inherited ? 'opacity-60' : ''}`}
          style={{ paddingLeft: `${level * 20 + 4}px` }}
        >
          <button
            onClick={() => !perm.inherited && togglePermId(perm.id, perm.children)}
            disabled={perm.inherited}
            className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
              checkedPermIds.has(perm.id) || perm.inherited
                ? perm.inherited ? 'bg-emerald-400 border-emerald-400' : 'bg-sky-500 border-sky-500'
                : 'border-gray-300 hover:border-sky-400'
            } ${perm.inherited ? 'cursor-not-allowed' : 'cursor-pointer'}`}
          >
            {checkedPermIds.has(perm.id) || perm.inherited ? <Check size={12} className="text-white" /> : null}
          </button>
          <span className="text-sm text-gray-700">{perm.name}</span>
          <span className="text-xs text-gray-400">{perm.type === 'menu' ? '菜单' : '按钮'}</span>
          {perm.inherited && (
            <span className="text-xs px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded flex items-center gap-1">
              <ArrowUpRight size={10} /> 继承
            </span>
          )}
        </div>
        {perm.children?.length > 0 && renderPermTree(perm.children, level + 1)}
      </div>
    ));
  }

  const selectedRole = allRolesFlat.find(r => r.id === selectedRoleId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
      <Card className="lg:col-span-1">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-gray-800">角色列表</h3>
          <ButtonPermission permission="role:create">
            <Button size="sm" icon={<Plus size={14} />} onClick={() => handleCreate(null)}>新增</Button>
          </ButtonPermission>
        </div>
        <div className="space-y-1 -mx-2">
          {loading ? (
            <div className="py-8 text-center text-gray-400">加载中...</div>
          ) : (
            renderRoleTree(roles)
          )}
        </div>
      </Card>

      <Card className="lg:col-span-3">
        {selectedRole ? (
          <>
            <div className="flex items-start justify-between mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-gray-800">{selectedRole.name}</h2>
                  {selectedRole.isSystem && (
                    <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded">系统内置</span>
                  )}
                </div>
                <p className="text-sm text-gray-500 mt-1">编码：{selectedRole.code}</p>
                {selectedRole.description && (
                  <p className="text-sm text-gray-500 mt-0.5">{selectedRole.description}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <ButtonPermission permission="role:edit">
                  <Button variant="secondary" icon={<Edit3 size={14} />} onClick={() => handleEdit(selectedRole)}>编辑</Button>
                </ButtonPermission>
                <ButtonPermission permission="role:edit">
                  <Button icon={<Shield size={14} />} onClick={() => handleOpenPermissions(selectedRole.id)}>配置权限</Button>
                </ButtonPermission>
                {!selectedRole.isSystem && (
                  <ButtonPermission permission="role:delete">
                    <Button variant="danger" icon={<Trash2 size={14} />} onClick={() => setConfirmDialog({ open: true, role: selectedRole })}>删除</Button>
                  </ButtonPermission>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">角色编码</p>
                <p className="text-sm font-medium text-gray-800 mt-1">{selectedRole.code}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">创建时间</p>
                <p className="text-sm font-medium text-gray-800 mt-1">{new Date(selectedRole.createdAt).toLocaleString()}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">子角色数量</p>
                <p className="text-sm font-medium text-gray-800 mt-1">{selectedRole.children?.length || 0}</p>
              </div>
            </div>
            {selectedRole.children?.length > 0 && (
              <div className="mt-6">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">子角色</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedRole.children.map(child => (
                    <button
                      key={child.id}
                      onClick={() => setSelectedRoleId(child.id)}
                      className="px-3 py-1.5 text-sm bg-white border border-gray-200 rounded-lg hover:border-sky-300 hover:text-sky-600 transition-colors"
                    >
                      {child.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="py-16 text-center text-gray-400">请选择一个角色</div>
        )}
      </Card>

      <Modal open={editModalOpen} title={editingRole ? '编辑角色' : '新增角色'} onClose={() => setEditModalOpen(false)}>
        <div className="space-y-4">
          <Input label="角色名称" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
          <Input
            label="角色编码"
            value={formData.code}
            disabled={!!editingRole?.isSystem || !!editingRole}
            onChange={e => setFormData({ ...formData, code: e.target.value })}
          />
          <TextArea label="描述" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
          {!editingRole && (
            <Select
              label="父角色（可选）"
              value={formData.parentId || ''}
              onChange={e => setFormData({ ...formData, parentId: e.target.value ? Number(e.target.value) : null })}
              options={[{ value: '', label: '无（顶级角色）' }, ...allRolesFlat.filter(r => !editingRole || r.id !== editingRole.id).map(r => ({ value: r.id, label: r.name }))]}
            />
          )}
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <Button variant="secondary" onClick={() => setEditModalOpen(false)}>取消</Button>
          <Button onClick={handleSubmit}>{editingRole ? '保存' : '创建'}</Button>
        </div>
      </Modal>

      <Modal open={permModalOpen} title={`配置权限 - ${selectedRole?.name || ''}`} onClose={() => setPermModalOpen(false)} width="max-w-2xl">
        <div className="mb-4 flex items-center gap-3 text-sm">
          <span className="flex items-center gap-1 text-gray-500">
            <span className="w-4 h-4 rounded bg-sky-500" /> 已配置
          </span>
          <span className="flex items-center gap-1 text-gray-500">
            <span className="w-4 h-4 rounded bg-emerald-400" /> 继承获得
          </span>
        </div>
        <div className="border border-gray-200 rounded-lg p-4 max-h-[50vh] overflow-y-auto">
          {renderPermTree(permissions)}
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <Button variant="secondary" onClick={() => setPermModalOpen(false)}>取消</Button>
          <ButtonPermission permission="role:edit">
            <Button onClick={handleSavePermissions}>保存权限</Button>
          </ButtonPermission>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDialog.open}
        title="删除角色"
        message={`确定要删除角色 "${confirmDialog.role?.name}" 吗？此操作不可撤销。`}
        danger
        confirmText="删除"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDialog({ open: false, role: null })}
      />

      {toast.show && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-lg shadow-lg text-white ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}
