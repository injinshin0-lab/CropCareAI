import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { AxiosError } from 'axios';
import { login } from '@/features/auth/auth.api';
import { PageCard } from '@/shared/ui/PageCard';
import { FormInput } from '@/shared/ui/FormField';
import { Button } from '@/shared/ui/Button';
import { useAuthStore } from '@/store/auth.store';

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const data = await login({ email: email.trim(), password });
      setAuth(data);
      const redirectTo = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      const defaultPath = data.user.role === 'ROLE_ADMIN' ? '/admin/docs' : '/diagnosis';
      navigate(redirectTo ?? defaultPath, { replace: true });
    } catch (error) {
      const apiError = error as AxiosError<ApiErrorResponse>;
      setError(
        apiError.response?.data?.error?.message ??
          '지금은 로그인할 수 없습니다. 백엔드 상태나 계정 정보를 확인해 주세요.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageCard title="로그인" description="저장된 진단 결과와 상담 기록을 이어서 확인할 수 있습니다.">
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div className="rounded-[2rem] bg-[linear-gradient(145deg,#f8fff6_0%,#eef7ff_48%,#ffffff_100%)] p-6">
          <p className="text-xs uppercase tracking-[0.24em] text-brand-700">Welcome Back</p>
          <h3 className="mt-3 text-2xl font-semibold text-slate-900">이어서 확인할 수 있어요</h3>
          <div className="mt-5 space-y-3 text-sm text-slate-600">
            <p>이전에 저장한 진단 결과를 다시 열어볼 수 있습니다.</p>
            <p>AI 상담 기록과 참고 문서를 이어서 확인할 수 있습니다.</p>
            <p>관리자 계정이라면 문서 관리와 가져오기 작업도 바로 진행할 수 있습니다.</p>
          </div>
        </div>
        <form className="mx-auto w-full max-w-lg space-y-4" onSubmit={handleSubmit}>
        <FormInput
          placeholder="이메일"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FormInput
          placeholder="비밀번호"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error ? <p className="text-sm text-rose-500">{error}</p> : null}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? '로그인 중...' : '로그인'}
        </Button>
        <p className="text-sm text-slate-500">
          아직 계정이 없으신가요?{' '}
          <Link to="/signup" className="font-semibold text-brand-700">
            회원가입
          </Link>
        </p>
        </form>
      </div>
    </PageCard>
  );
}
