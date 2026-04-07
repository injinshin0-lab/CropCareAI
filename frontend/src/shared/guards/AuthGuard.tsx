import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import { AuthStatus } from '@/shared/ui/AuthStatus';

export function AuthGuard() {
  const location = useLocation();
  const { accessToken, hasHydrated, isFetchingProfile } = useAuthStore();

  if (!hasHydrated || (accessToken && isFetchingProfile)) {
    return <AuthStatus />;
  }

  if (!accessToken) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
