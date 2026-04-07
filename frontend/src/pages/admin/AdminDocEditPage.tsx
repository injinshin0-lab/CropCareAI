import { useEffect, useState } from 'react';
import type { AxiosError } from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { DocumentEditorFields } from '@/features/admin/DocumentEditorFields';
import {
  deleteKnowledgeDocument,
  fetchKnowledgeDocument,
  updateKnowledgeDocument,
  type UpsertKnowledgeDocumentPayload,
} from '@/features/admin/knowledge-docs.api';
import { PageCard } from '@/shared/ui/PageCard';

const fromApiSourceType = (sourceType: string) => (sourceType === 'MANUAL' ? '수동 등록' : sourceType);
const toApiSourceType = (sourceType: string) =>
  sourceType.trim() === '수동 등록' ? 'MANUAL' : sourceType.trim();

export function AdminDocEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState<UpsertKnowledgeDocumentPayload>({
    cropName: '',
    diseaseName: '',
    title: '',
    sourceType: '',
    sourcePath: '',
    contentSummary: '',
    content: '',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDocument(documentId: number) {
      try {
        setIsLoading(true);
        setError(null);
        const document = await fetchKnowledgeDocument(documentId);
        setForm({
          cropName: document.cropName,
          diseaseName: document.diseaseName,
          title: document.title,
          sourceType: fromApiSourceType(document.sourceType),
          sourcePath: document.sourcePath,
          contentSummary: document.contentSummary ?? '',
          content: document.content,
        });
      } catch (error) {
        const apiError = error as AxiosError<{ error?: { message?: string } }>;
        setError(apiError.response?.data?.error?.message ?? '문서를 불러올 수 없습니다.');
      } finally {
        setIsLoading(false);
      }
    }

    if (!id || Number.isNaN(Number(id))) {
      setError('올바르지 않은 지식 문서 번호입니다.');
      setIsLoading(false);
      return;
    }

    void loadDocument(Number(id));
  }, [id]);

  async function handleSubmit() {
    if (!id) {
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await updateKnowledgeDocument(Number(id), {
        cropName: form.cropName.trim(),
        diseaseName: form.diseaseName.trim(),
        title: form.title.trim(),
        sourceType: toApiSourceType(form.sourceType),
        sourcePath: form.sourcePath.trim(),
        contentSummary: form.contentSummary.trim(),
        content: form.content.trim(),
      });
      navigate('/admin/docs', { replace: true });
    } catch (error) {
      const apiError = error as AxiosError<{ error?: { message?: string } }>;
      setError(apiError.response?.data?.error?.message ?? '문서를 수정할 수 없습니다.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!id) {
      return;
    }

    const shouldDelete = window.confirm('이 지식 문서를 삭제할까요?');
    if (!shouldDelete) {
      return;
    }

    try {
      setIsDeleting(true);
      setError(null);
      await deleteKnowledgeDocument(Number(id));
      navigate('/admin/docs', { replace: true });
    } catch (error) {
      const apiError = error as AxiosError<{ error?: { message?: string } }>;
      setError(apiError.response?.data?.error?.message ?? '문서를 삭제할 수 없습니다.');
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    return (
      <PageCard title={`문서 수정 ${id ?? ''}`} description="요청한 지식 문서를 불러오고 있습니다.">
        <p className="text-sm text-slate-500">지식 문서를 불러오는 중입니다...</p>
      </PageCard>
    );
  }

  return (
    <PageCard title={`문서 수정 ${id ?? ''}`} description="관리자 콘솔에서 사용하는 지식 문서를 수정하거나 삭제할 수 있습니다.">
      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-[2rem] bg-slate-50 p-6">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Editing Guide</p>
          <h3 className="mt-3 text-2xl font-semibold text-slate-900">수정 전에 확인해 보세요</h3>
          <div className="mt-5 space-y-3 text-sm leading-6 text-slate-600">
            <p>상담에서 자주 인용될 문장은 요약과 본문 첫 단락에 함께 드러나게 두면 좋습니다.</p>
            <p>질병명 표기를 프로젝트 표준명과 맞추면 검색과 연결 품질이 더 안정적입니다.</p>
            <p>문서를 삭제하면 상담 참고 근거가 줄어들 수 있으니 최신 문서로 교체하는지 먼저 확인해 주세요.</p>
          </div>
        </div>
        <DocumentEditorFields
          form={form}
          onChange={(field, value) => setForm((current) => ({ ...current, [field]: value }))}
          onSubmit={() => void handleSubmit()}
          submitLabel="변경사항 저장"
          isSubmitting={isSubmitting}
          error={error}
          deleteAction={
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => void handleDelete()}
              className="rounded-full border border-rose-200 px-5 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isDeleting ? '삭제 중...' : '문서 삭제'}
            </button>
          }
        />
      </div>
    </PageCard>
  );
}
