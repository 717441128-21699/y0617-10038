import { useAuthStore } from '../store/authStore';

interface PermissionGuardProps {
  permission: string;
  type?: 'menu' | 'button';
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function PermissionGuard({ permission, type = 'button', children, fallback = null }: PermissionGuardProps) {
  const hasMenu = useAuthStore(s => s.hasMenuPermission);
  const hasButton = useAuthStore(s => s.hasButtonPermission);
  const isSuperAdmin = useAuthStore(s => s.isSuperAdmin);

  if (isSuperAdmin()) return <>{children}</>;

  const hasPermission = type === 'menu' ? hasMenu(permission) : hasButton(permission);

  if (!hasPermission) return <>{fallback}</>;

  return <>{children}</>;
}

interface ButtonPermissionProps {
  permission: string;
  children: React.ReactElement;
  mode?: 'disable' | 'hide';
}

export function ButtonPermission({ permission, children, mode = 'disable' }: ButtonPermissionProps) {
  const hasButton = useAuthStore(s => s.hasButtonPermission);
  const isSuperAdmin = useAuthStore(s => s.isSuperAdmin);

  if (isSuperAdmin() || hasButton(permission)) {
    return children;
  }

  if (mode === 'hide') return null;

  const disabledChild = {
    ...children,
    props: {
      ...children.props,
      disabled: true,
      className: `${children.props.className || ''} opacity-50 cursor-not-allowed`,
    },
  };

  return disabledChild;
}
