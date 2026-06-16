import { useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, Folder, File, ChevronRight, ChevronDown } from 'lucide-react';
import { Card, Badge } from '../components/ui/Table';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal, ConfirmDialog } from '../components/ui/Modal';
import { ButtonPermission } from '../components/PermissionGuard';
import { api } from '../lib/api';
import type { PermissionWithChildren } from '../../shared/types';

export default function Permissions() {
  const [permissions, setPermissions] = useState<PermissionWithChildren[]>([]);
  const [loading, setLoading] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingPerm, setEditingPerm] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    type: 'menu' as 'menu' | 'button',
    parentId: null as number | null,
    path: '',
    icon: '',
    sort: 0,
  });
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; perm: any }>({ open: false, perm: null });
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });

  useEffect(() => {
    loadData();
  }, []);

  function flatten(items: PermissionWithChildren[]): PermissionWithChildren[] {
    let result: PermissionWithChildren[] = [];
    for (const item of items) {
      result.push(item);
      if (item.children?.length) result = result.concat(flatten(item.children));
    }
    return result;
  }

  async function loadData() {
    setLoading(true);
    try {
      const res = await api.permissions.list();
      if (res.success) {
        setPermissions(res.data as PermissionWithChildren[]);
      }
    } finally {
      setLoading(false);
    }
  }

  function showToast(message: string, type: 'success' | 'error' = 'success') {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(s => ({ ...s, show: false })), 2500);
  }

  function toggleExpand(id: number) {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpanded(next);
  }

  function handleCreate(parentId: number | null = null) {
    setEditingPerm(null);
    setFormData({ name: '', code: '', type: 'menu', parentId, path: '', icon: '', sort: 0 });
    setEditModalOpen(true);
  }

  function handleEdit(perm: any) {
    setEditingPerm(perm);
    setFormData({
      name: perm.name,
      code: perm.code,
      type: perm.type,
      parentId: perm.parentId,
      path: perm.path || '',
      icon: perm.icon || '',
      sort: perm.sort,
    });
    setEditModalOpen(true);
  }

  async function handleSubmit() {
    if (!formData.name || !formData.code) {
      showToast('请填写必填项', 'error');
      return;
    }
    let res;
    if (editingPerm) {
      res = await api.permissions.update(editingPerm.id, {
        name: formData.name,
        type: formData.type,
        path: formData.path || null,
        icon: formData.icon || null,
        sort: formData.sort,
      });
    } else {
      res = await api.permissions.create({
        name: formData.name,
        code: formData.code,
        type: formData.type,
        parentId: formData.parentId,
        path: formData.path || null,
        icon: formData.icon || null,
        sort: formData.sort,
      });
    }
    if (res.success) {
      showToast(editingPerm ? '权限已更新' : '权限已创建');
      setEditModalOpen(false);
      loadData();
    } else {
      showToast(res.error || '操作失败', 'error');
    }
  }

  async function handleDelete() {
    if (!confirmDialog.perm) return;
    const res = await api.permissions.delete(confirmDialog.perm.id);
    if (res.success) {
      showToast('权限已删除');
      setConfirmDialog({ open: false, perm: null });
      loadData();
    } else {
      showToast(res.error || '删除失败', 'error');
      setConfirmDialog({ open: false, perm: null });
    }
  }

  const allFlat = flatten(permissions);

  function renderTree(items: PermissionWithChildren[], level = 0) {
    return items.map(item => {
      const hasChildren = item.children?.length > 0;
      const isExpanded = expanded.has(item.id);
      return (
        <div key={item.id}>
          <div
            className="flex items-center gap-2 px-3 py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
            style={{ paddingLeft: `${level * 24 + 12}px` }}
          >
            {hasChildren ? (
              <button onClick={() => toggleExpand(item.id)} className="p-0.5 hover:bg-gray-100 rounded">
                {isExpanded ? <ChevronDown size={14} className="text-gray-500" /> : <ChevronRight size={14} className="text-gray-500" />}
              </button>
            ) : (
              <span className="w-6" />
            )}
            {item.type === 'menu' ? (
              <Folder size={16} className="text-amber-500" />
            ) : (
              <File size={16} className="text-sky-500" />
            )}
            <span className="flex-1 text-sm font-medium text-gray-700">{item.name}</span>
            <span className="text-xs text-gray-400 font-mono">{item.code}</span>
            <Badge color={item.type === 'menu' ? 'yellow' : 'blue'}>{item.type === 'menu' ? '菜单' : '按钮'}</Badge>
            {item.path && <span className="text-xs text-gray-400">{item.path}</span>}
            <div className="flex items-center gap-1 ml-2">
              <ButtonPermission permission="permission:edit">
                <Button size="sm" variant="ghost" icon={<Edit3 size={14} />} onClick={() => handleEdit(item)} />
              </ButtonPermission>
              <ButtonPermission permission="permission:delete">
                <Button size="sm" variant="ghost" icon={<Trash2 size={14} className="text-red-500" />} onClick={() => setConfirmDialog({ open: true, perm: item })} />
              </ButtonPermission>
            </div>
          </div>
          {hasChildren && isExpanded && renderTree(item.children, level + 1)}
        </div>
      );
    });
  }

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-semibold text-gray-800">权限配置</h3>
            <p className="text-sm text-gray-500 mt-1">配置系统菜单权限和按钮操作权限</p>
          </div>
          <ButtonPermission permission="permission:create">
            <Button icon={<Plus size={16} />} onClick={() => handleCreate(null)}>新增权限</Button>
          </ButtonPermission>
        </div>

        <div className="border border-gray-100 rounded-lg divide-y divide-gray-50">
          {loading ? (
            <div className="py-12 text-center text-gray-400">加载中...</div>
          ) : permissions.length === 0 ? (
            <div className="py-12 text-center text-gray-400">暂无权限配置</div>
          ) : (
            renderTree(permissions)
          )}
        </div>
      </Card>

      <Modal open={editModalOpen} title={editingPerm ? '编辑权限' : '新增权限'} onClose={() => setEditModalOpen(false)}>
        <div className="space-y-4">
          <Input label="权限名称" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
          <Input
            label="权限编码"
            value={formData.code}
            disabled={!!editingPerm}
            onChange={e => setFormData({ ...formData, code: e.target.value })}
          />
          <Select
            label="类型"
            value={formData.type}
            onChange={e => setFormData({ ...formData, type: e.target.value as 'menu' | 'button' })}
            options={[
              { value: 'menu', label: '菜单权限' },
              { value: 'button', label: '按钮权限' },
            ]}
          />
          <Select
            label="父权限（可选）"
            value={formData.parentId || ''}
            onChange={e => setFormData({ ...formData, parentId: e.target.value ? Number(e.target.value) : null })}
            options={[
              { value: '', label: '无（顶级权限）' },
              ...allFlat.filter(p => !editingPerm || p.id !== editingPerm.id).map(p => ({ value: p.id, label: `${p.name} (${p.code})` })),
            ]}
          />
          {formData.type === 'menu' && (
            <>
              <Input label="路由路径" value={formData.path} onChange={e => setFormData({ ...formData, path: e.target.value })} placeholder="如: /users" />
              <Input label="图标（Lucide图标名）" value={formData.icon} onChange={e => setFormData({ ...formData, icon: e.target.value })} placeholder="如: Users" />
            </>
          )}
          <Input label="排序" type="number" value={formData.sort} onChange={e => setFormData({ ...formData, sort: Number(e.target.value) })} />
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <Button variant="secondary" onClick={() => setEditModalOpen(false)}>取消</Button>
          <Button onClick={handleSubmit}>{editingPerm ? '保存' : '创建'}</Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDialog.open}
        title="删除权限"
        message={`确定要删除权限 "${confirmDialog.perm?.name}" 吗？此操作不可撤销。`}
        danger
        confirmText="删除"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDialog({ open: false, perm: null })}
      />

      {toast.show && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-lg shadow-lg text-white ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}
