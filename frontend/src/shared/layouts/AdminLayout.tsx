import { NavLink, Outlet } from 'react-router-dom';

const items = [
  { to: '/admin', label: '운영 개요' },
  {
    to: '/admin/docs',
    label: '지식 문서',
    children: [
      { to: '/admin/docs/import', label: '문서 가져오기' },
    ],
  },
  { to: '/admin/diagnoses', label: '진단 모니터링' },
];

export function AdminLayout() {
  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-panel">
        <div className="mb-5 rounded-2xl bg-[linear-gradient(145deg,#f8fff6_0%,#eef7ff_48%,#ffffff_100%)] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand-700">
            Admin Console
          </p>
          <h2 className="mt-2 text-lg font-semibold text-slate-900">운영 도구 모음</h2>
          <p className="mt-2 text-sm text-slate-600">문서와 진단 흐름을 함께 관리합니다.</p>
        </div>
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.to} className="space-y-2">
              <NavLink
                to={item.to}
                end={item.to === '/admin'}
                className={({ isActive }) =>
                  `block rounded-2xl px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-500 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
              {item.children ? (
                <div className="ml-3 space-y-2 border-l border-slate-200 pl-3">
                  {item.children.map((child) => (
                    <NavLink
                      key={child.to}
                      to={child.to}
                      className={({ isActive }) =>
                        `block rounded-xl px-3 py-2 text-sm transition ${
                          isActive
                            ? 'bg-brand-50 font-semibold text-brand-700'
                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                        }`
                      }
                    >
                      {child.label}
                    </NavLink>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </div>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          추천 흐름: <span className="font-semibold text-slate-900">문서 가져오기 → 검수 → 저장</span>
        </div>
      </aside>
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-panel">
        <Outlet />
      </section>
    </div>
  );
}
