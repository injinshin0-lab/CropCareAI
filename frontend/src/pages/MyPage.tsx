import { PageCard } from '@/shared/ui/PageCard';
import { InfoTile } from '@/shared/ui/InfoTile';
import { useAuthStore } from '@/store/auth.store';

export function MyPage() {
  const user = useAuthStore((state) => state.user);

  return (
    <PageCard title="내 정보" description="계정 정보와 프로필 상태를 확인할 수 있습니다.">
      <div className="grid gap-4 md:grid-cols-3">
        <InfoTile label="이메일">
          <p className="text-sm font-medium text-slate-900">{user?.email ?? '-'}</p>
        </InfoTile>
        <InfoTile label="닉네임">
          <p className="text-sm font-medium text-slate-900">{user?.nickname ?? '-'}</p>
        </InfoTile>
        <InfoTile label="권한">
          <p className="text-sm font-medium text-slate-900">
            {user?.role === 'ROLE_ADMIN' ? '관리자' : user?.role === 'ROLE_USER' ? '일반 사용자' : '-'}
          </p>
        </InfoTile>
      </div>
    </PageCard>
  );
}
