import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { AxiosError } from 'axios';
import { signup } from '@/features/auth/auth.api';
import { PageCard } from '@/shared/ui/PageCard';
import { FormInput } from '@/shared/ui/FormField';
import { Button } from '@/shared/ui/Button';
import { useAuthStore } from '@/store/auth.store';

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

export function SignupPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [form, setForm] = useState({
    email: '',
    nickname: '',
    password: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const data = await signup({
        email: form.email.trim(),
        nickname: form.nickname.trim(),
        password: form.password,
      });
      setAuth(data);
      navigate('/diagnosis', { replace: true });
    } catch (error) {
      const apiError = error as AxiosError<ApiErrorResponse>;
      setError(apiError.response?.data?.error?.message ?? '지금은 계정을 만들 수 없습니다.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageCard title="회원가입" description="계정을 만들면 진단 이력과 상담 내용을 계속 이어서 관리할 수 있습니다.">
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div className="rounded-[2rem] bg-[linear-gradient(145deg,#fff8f1_0%,#eef7ff_48%,#ffffff_100%)] p-6">
          <p className="text-xs uppercase tracking-[0.24em] text-brand-700">Get Started</p>
          <h3 className="mt-3 text-2xl font-semibold text-slate-900">가입 후 바로 할 수 있는 일</h3>
          <div className="mt-5 space-y-3 text-sm text-slate-600">
            <p>작물 이미지를 올려 진단을 시작할 수 있습니다.</p>
            <p>진단 결과를 저장하고 AI 상담을 이어서 진행할 수 있습니다.</p>
            <p>앞으로의 진단 이력을 한곳에서 다시 확인할 수 있습니다.</p>
          </div>
        </div>
        <form className="mx-auto w-full max-w-lg space-y-4" onSubmit={handleSubmit}>
        <FormInput
          placeholder="이메일"
          value={form.email}
          onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
        />
        <FormInput
          placeholder="닉네임"
          value={form.nickname}
          onChange={(event) => setForm((prev) => ({ ...prev, nickname: event.target.value }))}
        />
        <FormInput
          placeholder="비밀번호"
          type="password"
          value={form.password}
          onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
        />
        {error ? <p className="text-sm text-rose-500">{error}</p> : null}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? '계정 생성 중...' : '회원가입'}
        </Button>
        <p className="text-sm text-slate-500">
          이미 계정이 있으신가요?{' '}
          <Link to="/login" className="font-semibold text-brand-700">
            로그인
          </Link>
        </p>
        </form>
      </div>
    </PageCard>
  );
}
