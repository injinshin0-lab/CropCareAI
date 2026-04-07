import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import { AuthStatus } from '@/shared/ui/AuthStatus';

export function GuestGuard() {
  const { accessToken, hasHydrated } = useAuthStore();

  if (!hasHydrated) {
    return <AuthStatus title="페이지 준비 중" description="저장된 로그인 세션을 불러오고 있습니다." />;
  }

  return accessToken ? <Navigate to="/diagnosis" replace /> : <Outlet />;
}
