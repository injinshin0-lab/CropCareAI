type AuthStatusProps = {
  title?: string;
  description?: string;
};

export function AuthStatus({
  title = '세션 확인 중',
  description = '로그인 상태를 확인하고 있습니다.',
}: AuthStatusProps) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-panel">
      <p className="font-semibold text-slate-900">{title}</p>
      <p className="mt-2">{description}</p>
    </div>
  );
}
