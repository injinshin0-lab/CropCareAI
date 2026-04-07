import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { fetchMe } from '@/features/auth/auth.api';
import { useAuthStore } from '@/store/auth.store';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-4 py-2 text-sm font-medium transition ${
    isActive ? 'bg-brand-500 text-white' : 'text-slate-600 hover:bg-white'
  }`;

export function AppLayout() {
  const { accessToken, user, logout, hasHydrated, isFetchingProfile, setFetchingProfile, updateUser } =
    useAuthStore();

  useEffect(() => {
    if (!hasHydrated || !accessToken || user || isFetchingProfile) {
      return;
    }

    let isMounted = true;

    async function syncProfile() {
      setFetchingProfile(true);

      try {
        const profile = await fetchMe();
        if (isMounted) {
          updateUser(profile);
        }
      } catch {
        // The axios interceptor handles invalid tokens by clearing the session.
      } finally {
        if (isMounted) {
          setFetchingProfile(false);
        }
      }
    }

    void syncProfile();

    return () => {
      isMounted = false;
    };
  }, [accessToken, hasHydrated, isFetchingProfile, setFetchingProfile, updateUser, user]);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-700">
              CropCare AI
            </div>
            <h1 className="text-lg font-semibold text-slate-900">
              스마트 작물 진단 플랫폼
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {accessToken
                ? `${user?.nickname ?? '사용자'}님, 오늘도 진단과 상담을 이어서 진행할 수 있어요.`
                : '이미지 진단, AI 상담, 참고 문서 관리를 한 흐름으로 이어서 사용할 수 있어요.'}
            </p>
          </div>
          <div className="flex flex-col gap-3 lg:items-end">
            <nav className="flex flex-wrap items-center gap-2">
              <NavLink to="/" className={navLinkClass}>
                홈
              </NavLink>
              {accessToken ? (
                <>
                  <NavLink to="/diagnosis" className={navLinkClass}>
                    진단하기
                  </NavLink>
                  <NavLink to="/history" className={navLinkClass}>
                    진단 이력
                  </NavLink>
                  <NavLink to="/mypage" className={navLinkClass}>
                    내 정보
                  </NavLink>
                  {user?.role === 'ROLE_ADMIN' ? (
                    <NavLink to="/admin" className={navLinkClass}>
                      관리자
                    </NavLink>
                  ) : null}
                  <button
                    type="button"
                    onClick={logout}
                    className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    로그아웃
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/login" className={navLinkClass}>
                    로그인
                  </NavLink>
                  <NavLink to="/signup" className={navLinkClass}>
                    회원가입
                  </NavLink>
                </>
              )}
            </nav>
            {accessToken ? (
              <div className="text-xs text-slate-500">
                빠르게 이어서 하려면 <span className="font-semibold text-slate-700">진단하기</span>에서 새 이미지를 올려보세요.
              </div>
            ) : (
              <div className="text-xs text-slate-500">
                처음이라면 <span className="font-semibold text-slate-700">회원가입</span> 후 바로 진단을 시작할 수 있어요.
              </div>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-10">
        <Outlet />
      </main>
    </div>
  );
}
