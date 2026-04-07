import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import { AuthStatus } from '@/shared/ui/AuthStatus';

export function AdminGuard() {
  const { accessToken, user, hasHydrated, isFetchingProfile } = useAuthStore();

  if (!hasHydrated || (accessToken && isFetchingProfile)) {
    return <AuthStatus title="권한 확인 중" description="계정 권한 정보를 불러오고 있습니다." />;
  }

  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== 'ROLE_ADMIN') {
    return <Navigate to="/diagnosis" replace />;
  }

  return <Outlet />;
}
