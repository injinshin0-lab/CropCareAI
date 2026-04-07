import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AxiosError } from 'axios';
import {
  createKnowledgeDocument,
  type UpsertKnowledgeDocumentPayload,
} from '@/features/admin/knowledge-docs.api';
import { DocumentEditorFields } from '@/features/admin/DocumentEditorFields';
import { PageCard } from '@/shared/ui/PageCard';

const toApiSourceType = (sourceType: string) =>
  sourceType.trim() === '수동 등록' ? 'MANUAL' : sourceType.trim();

export function AdminDocCreatePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<UpsertKnowledgeDocumentPayload>({
    cropName: '',
    diseaseName: '',
    title: '',
    sourceType: '수동 등록',
    sourcePath: '',
    contentSummary: '',
    content: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    try {
      setIsSubmitting(true);
      setError(null);
      const created = await createKnowledgeDocument({
        cropName: form.cropName.trim(),
        diseaseName: form.diseaseName.trim(),
        title: form.title.trim(),
        sourceType: toApiSourceType(form.sourceType),
        sourcePath: form.sourcePath.trim(),
        contentSummary: form.contentSummary.trim(),
        content: form.content.trim(),
      });
      navigate(`/admin/docs/${created.id}/edit`, { replace: true });
    } catch (error) {
      const apiError = error as AxiosError<{ error?: { message?: string } }>;
      setError(apiError.response?.data?.error?.message ?? '문서를 생성할 수 없습니다.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const contentLength = form.content.trim().length;

  return (
    <div className="grid gap-6">
      <PageCard
        title="직접 등록"
        description="내부 운영 가이드나 직접 정리한 병해 정보를 상담용 문서로 바로 등록할 수 있는 작성 화면입니다."
      >
        <div className="grid gap-6 xl:grid-cols-[1.02fr_0.98fr]">
          <section className="rounded-[2rem] bg-[linear-gradient(145deg,#f8fff6_0%,#eef7ff_52%,#ffffff_100%)] p-6">
            <p className="text-xs uppercase tracking-[0.28em] text-brand-700">Manual Authoring</p>
            <h3 className="mt-3 text-3xl font-semibold text-slate-900">운영 문서를 직접 작성할 때의 기준</h3>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
              직접 등록 문서는 상담 품질의 기준 문서가 됩니다. 작물명과 질병명을 명확하게 적고, 현장에서 바로 참고할 수 있는 조치 중심으로 내용을 정리해 두면 활용도가 높아집니다.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-3xl border border-white/80 bg-white p-5 shadow-sm">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">문서 목적</p>
                <p className="mt-3 font-semibold text-slate-900">상담 기준 만들기</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">AI가 자주 참조할 핵심 내용을 먼저 정리합니다.</p>
              </div>
              <div className="rounded-3xl border border-white/80 bg-white p-5 shadow-sm">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">권장 분량</p>
                <p className="mt-3 font-semibold text-slate-900">요약 2~3문장</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">짧은 요약과 충분한 본문을 함께 넣는 편이 좋습니다.</p>
              </div>
              <div className="rounded-3xl border border-white/80 bg-white p-5 shadow-sm">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">현재 본문 길이</p>
                <p className="mt-3 text-2xl font-semibold text-slate-900">{contentLength}</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">너무 짧으면 상담 근거가 부족할 수 있습니다.</p>
              </div>
            </div>

            <div className="mt-6 grid gap-3">
              <div className="rounded-3xl border border-slate-200 bg-white p-5">
                <p className="font-semibold text-slate-900">좋은 문서 초안의 체크리스트</p>
                <div className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                  <p>작물명과 질병명이 실제 검색/상담 질문에서 쓰일 표현과 맞는지 확인합니다.</p>
                  <p>요약에는 증상, 원인, 권장 조치 중 최소 한 가지 이상이 드러나야 합니다.</p>
                  <p>본문은 현장 적용 시 참고할 수 있도록 관리 포인트나 방제 시기까지 포함하면 좋습니다.</p>
                </div>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-5">
                <p className="font-semibold text-slate-900">추천 작성 흐름</p>
                <div className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                  <p>1. 제목을 먼저 정하고 작물명과 질병명을 정확히 입력합니다.</p>
                  <p>2. 한눈에 읽히는 요약을 작성합니다.</p>
                  <p>3. 증상, 원인, 조치, 예방 순서로 본문을 정리하면 활용도가 높습니다.</p>
                </div>
              </div>
            </div>
          </section>

          <PageCard
            title="문서 작성"
            description="오른쪽 입력 영역에서 문서를 완성하면 저장 후 바로 수정 화면으로 이동합니다."
          >
            <DocumentEditorFields
              form={form}
              onChange={(field, value) => setForm((current) => ({ ...current, [field]: value }))}
              onSubmit={() => void handleSubmit()}
              submitLabel="문서 등록"
              isSubmitting={isSubmitting}
              error={error}
              description="작물명, 질병명, 요약, 본문을 순서대로 채워 보세요. 작성 중인 내용은 바로 아래 구조에 맞춰 정리할 수 있습니다."
            />
          </PageCard>
        </div>
      </PageCard>
    </div>
  );
}
