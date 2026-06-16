import { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation, NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Shield,
  Key,
  FileText,
  LogOut,
  User,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { useAuthStore, startPermissionPolling } from '../store/authStore';
import { useAuthStore as _ } from '../store/authStore';

const menuItems = [
  { path: '/dashboard', label: '仪表盘', icon: LayoutDashboard, permission: 'dashboard' },
  { path: '/users', label: '用户管理', icon: Users, permission: 'user:view' },
  { path: '/roles', label: '角色管理', icon: Shield, permission: 'role:view' },
  { path: '/permissions', label: '权限管理', icon: Key, permission: 'permission:view' },
  { path: '/audit-logs', label: '审计日志', icon: FileText, permission: 'audit:view' },
];

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore(s => s.user);
  const permissions = useAuthStore(s => s.permissions);
  const loadPermissions = useAuthStore(s => s.loadPermissions);
  const logout = useAuthStore(s => s.logout);
  const hasMenuPermission = useAuthStore(s => s.hasMenuPermission);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (!permissions && user) {
      loadPermissions();
    }
    startPermissionPolling();
  }, [user]);

  const visibleMenus = menuItems.filter(item => hasMenuPermission(item.permission));

  useEffect(() => {
    if (location.pathname === '/' && visibleMenus.length > 0) {
      navigate(visibleMenus[0].path);
    }
  }, [location.pathname, visibleMenus]);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } bg-[#1e3a5f] text-white flex flex-col transition-all duration-300 fixed h-full z-40`}
      >
        <div className="h-16 flex items-center px-5 border-b border-white/10">
          <div className="w-9 h-9 rounded-lg bg-[#0ea5e9] flex items-center justify-center font-bold text-lg flex-shrink-0">
            P
          </div>
          {sidebarOpen && (
            <span className="ml-3 font-semibold text-lg whitespace-nowrap">权限管理系统</span>
          )}
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {visibleMenus.map(item => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                    isActive
                      ? 'bg-[#0ea5e9] text-white shadow-lg shadow-sky-500/20'
                      : 'text-gray-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon size={20} className="flex-shrink-0" />
                {sidebarOpen && (
                  <>
                    <span className="ml-3 text-sm font-medium">{item.label}</span>
                    <ChevronRight size={14} className="ml-auto opacity-0 group-hover:opacity-100" />
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-full flex items-center justify-center py-2 rounded-lg hover:bg-white/10 text-gray-300 hover:text-white transition-colors"
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </aside>

      <div className={`flex-1 flex flex-col ${sidebarOpen ? 'ml-64' : 'ml-20'} transition-all duration-300`}>
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-6 sticky top-0 z-30">
          <div>
            <h1 className="text-lg font-semibold text-gray-800">
              {visibleMenus.find(m => m.path === location.pathname)?.label || '权限管理系统'}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            {permissions && (
              <span className="text-xs text-gray-400 bg-gray-50 px-2 py-1 rounded">
                权限版本: v{permissions.version}
              </span>
            )}
            <div className="flex items-center gap-2 group relative">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#1e3a5f] flex items-center justify-center text-white text-sm font-medium">
                <User size={16} />
              </div>
              <div className="text-sm">
                <p className="font-medium text-gray-700">{user?.name}</p>
              </div>
              <div className="absolute top-full right-0 mt-2 w-40 bg-white rounded-lg shadow-xl border border-gray-100 py-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                <button
                  onClick={logout}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                >
                  <LogOut size={16} />
                  退出登录
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
