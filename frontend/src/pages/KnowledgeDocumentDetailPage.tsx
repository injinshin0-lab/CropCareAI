import { useEffect, useState } from 'react';
import type { AxiosError } from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchKnowledgeDocumentDetail } from '@/features/knowledge/knowledge-docs.api';
import { formatDiseaseLabel } from '@/shared/lib/disease-label';
import { PageCard } from '@/shared/ui/PageCard';
import { InfoTile } from '@/shared/ui/InfoTile';

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

const localizeSource = (sourceType: string) => (sourceType === 'MANUAL' ? '수동 등록 문서' : sourceType);

export function KnowledgeDocumentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [document, setDocument] = useState<Awaited<ReturnType<typeof fetchKnowledgeDocumentDetail>> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDocument(documentId: number) {
      try {
        setIsLoading(true);
        setError(null);
        const result = await fetchKnowledgeDocumentDetail(documentId);
        setDocument(result);
      } catch (error) {
        const apiError = error as AxiosError<ApiErrorResponse>;
        setError(apiError.response?.data?.error?.message ?? '참고 문서를 불러올 수 없습니다.');
      } finally {
        setIsLoading(false);
      }
    }

    if (!id || Number.isNaN(Number(id))) {
      setError('올바르지 않은 문서 번호입니다.');
      setIsLoading(false);
      return;
    }

    void loadDocument(Number(id));
  }, [id]);

  return (
    <PageCard
      title={`참고 문서 ${id ?? ''}`}
      description="AI 상담이 참고한 지식 문서를 자세히 확인해 보세요."
      action={(
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
        >
          뒤로가기
        </button>
      )}
    >
      {isLoading ? <p className="text-sm text-slate-500">참고 문서를 불러오는 중입니다...</p> : null}
      {error ? <p className="text-sm text-rose-500">{error}</p> : null}
      {document ? (
        <div className="space-y-6">
          <section className="rounded-[2rem] bg-[linear-gradient(145deg,#f8fff6_0%,#eef7ff_48%,#ffffff_100%)] p-6">
            <p className="text-xs uppercase tracking-[0.24em] text-brand-700">Reference Document</p>
            <h3 className="mt-3 text-3xl font-semibold text-slate-900">{document.title}</h3>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              AI 답변이 참고한 문서의 원문 내용과 요약을 확인할 수 있습니다. 관리자 문서가 더 풍부할수록 상담 품질도 함께 좋아집니다.
            </p>
          </section>

          <div className="grid gap-4 md:grid-cols-3">
            <InfoTile label="작물">
              <p className="text-lg font-semibold text-slate-900">{document.cropName}</p>
            </InfoTile>
            <InfoTile label="질병">
              <p className="text-lg font-semibold text-slate-900">{formatDiseaseLabel(document.diseaseName)}</p>
            </InfoTile>
            <InfoTile label="출처">
              <p className="text-lg font-semibold text-slate-900">{localizeSource(document.sourceType)}</p>
            </InfoTile>
          </div>

          <section className="rounded-3xl bg-slate-50 p-6">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">요약</p>
            <p className="mt-4 text-sm leading-7 text-slate-700">
              {document.contentSummary || '등록된 요약이 없습니다. 아래 본문을 확인해 주세요.'}
            </p>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">본문</p>
            <article className="mt-4 whitespace-pre-wrap text-sm leading-8 text-slate-700">
              {document.content}
            </article>
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <InfoTile label="등록 경로">
              <p className="text-sm text-slate-700">{document.sourcePath || '내부 등록 문서'}</p>
            </InfoTile>
            <InfoTile label="최근 수정">
              <p className="text-sm text-slate-700">{new Date(document.updatedAt).toLocaleString()}</p>
            </InfoTile>
          </div>
        </div>
      ) : null}
    </PageCard>
  );
}
