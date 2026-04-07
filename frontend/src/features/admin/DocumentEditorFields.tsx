import type { ReactNode } from 'react';
import { FormInput, FormTextArea } from '@/shared/ui/FormField';
import { Button, ButtonLink } from '@/shared/ui/Button';

type DocumentEditorFieldsProps = {
  form: {
    cropName: string;
    diseaseName: string;
    title: string;
    sourceType: string;
    sourcePath: string;
    contentSummary: string;
    content: string;
  };
  onChange: (field: string, value: string) => void;
  onSubmit: () => void;
  submitLabel: string;
  isSubmitting?: boolean;
  error?: string | null;
  description?: string;
  deleteAction?: ReactNode;
};

const sourceTypeChips = ['수동 등록', 'MANUAL', 'WEB', 'PDF'] as const;

export function DocumentEditorFields({
  form,
  onChange,
  onSubmit,
  submitLabel,
  isSubmitting = false,
  error,
  description,
  deleteAction,
}: DocumentEditorFieldsProps) {
  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {description ? <p className="text-sm leading-6 text-slate-500">{description}</p> : null}

      <section className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Basic Info</p>
        <h3 className="mt-2 text-lg font-semibold text-slate-900">문서의 기본 정보를 먼저 정리해 주세요</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <FormInput
            placeholder="작물 이름"
            value={form.cropName}
            onChange={(event) => onChange('cropName', event.target.value)}
          />
          <FormInput
            placeholder="질병 이름"
            value={form.diseaseName}
            onChange={(event) => onChange('diseaseName', event.target.value)}
          />
        </div>
        <div className="mt-4">
          <FormInput
            placeholder="문서 제목"
            value={form.title}
            onChange={(event) => onChange('title', event.target.value)}
          />
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Source</p>
        <h3 className="mt-2 text-lg font-semibold text-slate-900">출처 정보를 남겨 두면 이후 관리가 쉬워집니다</h3>
        <div className="mt-4 flex flex-wrap gap-2">
          {sourceTypeChips.map((sourceType) => {
            const isActive = form.sourceType === sourceType;

            return (
              <button
                key={sourceType}
                type="button"
                onClick={() => onChange('sourceType', sourceType)}
                className={`rounded-full px-3 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-brand-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {sourceType === 'MANUAL' ? '수동 등록' : sourceType}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <FormInput
            placeholder="출처 유형"
            value={form.sourceType}
            onChange={(event) => onChange('sourceType', event.target.value)}
          />
          <FormInput
            placeholder="출처 경로"
            value={form.sourcePath}
            onChange={(event) => onChange('sourcePath', event.target.value)}
          />
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Summary</p>
        <h3 className="mt-2 text-lg font-semibold text-slate-900">상담에서 먼저 보여줄 짧은 요약을 작성해 주세요</h3>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          2~3문장 안에 핵심 증상, 원인, 권장 조치를 담아 두면 문서 활용도가 높아집니다.
        </p>
        <div className="mt-4">
          <FormTextArea
            placeholder="문서 요약"
            value={form.contentSummary}
            onChange={(event) => onChange('contentSummary', event.target.value)}
          />
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Content</p>
            <h3 className="mt-2 text-lg font-semibold text-slate-900">본문은 상담의 근거 문서가 됩니다</h3>
          </div>
          <div className="rounded-full bg-slate-100 px-4 py-2 text-sm text-slate-600">
            현재 본문 길이 <span className="font-semibold text-slate-900">{form.content.trim().length}</span>자
          </div>
        </div>
        <div className="mt-4">
          <FormTextArea
            placeholder="문서 본문"
            value={form.content}
            onChange={(event) => onChange('content', event.target.value)}
          />
        </div>
      </section>

      {error ? <p className="text-sm text-rose-500">{error}</p> : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? '저장 중...' : submitLabel}
        </Button>
        <ButtonLink to="/admin/docs" variant="outline">
          목록으로 돌아가기
        </ButtonLink>
        {deleteAction}
      </div>
    </form>
  );
}
