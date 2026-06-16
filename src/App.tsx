import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from './store/authStore';
import Layout from './components/Layout';
import Login from './pages/Login';
import Forbidden from './pages/Forbidden';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import Roles from './pages/Roles';
import Permissions from './pages/Permissions';
import AuditLogs from './pages/AuditLogs';

interface RequireAuthProps {
  children: React.ReactNode;
  permission?: string;
}

function RequireAuth({ children, permission }: RequireAuthProps) {
  const token = useAuthStore(s => s.token);
  const permissions = useAuthStore(s => s.permissions);
  const loadPermissions = useAuthStore(s => s.loadPermissions);
  const hasMenuPermission = useAuthStore(s => s.hasMenuPermission);
  const isSuperAdmin = useAuthStore(s => s.isSuperAdmin);
  const location = useLocation();

  useEffect(() => {
    if (token && !permissions) {
      loadPermissions();
    }
  }, [token, permissions]);

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (permission && permissions) {
    if (!isSuperAdmin() && !hasMenuPermission(permission)) {
      return <Navigate to="/403" replace />;
    }
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/403" element={<Forbidden />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          <Route path="dashboard" element={<RequireAuth permission="dashboard"><Dashboard /></RequireAuth>} />
          <Route path="users" element={<RequireAuth permission="user:view"><Users /></RequireAuth>} />
          <Route path="roles" element={<RequireAuth permission="role:view"><Roles /></RequireAuth>} />
          <Route path="permissions" element={<RequireAuth permission="permission:view"><Permissions /></RequireAuth>} />
          <Route path="audit-logs" element={<RequireAuth permission="audit:view"><AuditLogs /></RequireAuth>} />
          <Route index element={<Navigate to="/dashboard" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/403" replace />} />
      </Routes>
    </Router>
  );
}
