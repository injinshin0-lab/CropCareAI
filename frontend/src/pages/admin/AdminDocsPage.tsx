import { useEffect, useMemo, useState } from 'react';
import type { AxiosError } from 'axios';
import { Link } from 'react-router-dom';
import {
  deleteKnowledgeDocument,
  fetchKnowledgeDocuments,
  type KnowledgeDocument,
} from '@/features/admin/knowledge-docs.api';
import { PageCard } from '@/shared/ui/PageCard';
import { Button, ButtonLink } from '@/shared/ui/Button';

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

const sourceLabels: Record<string, string> = {
  MANUAL: '직접 등록',
  WEB: '웹 문서',
  PDF: 'PDF 문서',
};

function countBySource(docs: KnowledgeDocument[], sourceType: string) {
  return docs.filter((doc) => doc.sourceType === sourceType).length;
}

export function AdminDocsPage() {
  const [docs, setDocs] = useState<KnowledgeDocument[]>([]);
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('전체');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    async function loadDocuments() {
      try {
        setIsLoading(true);
        setError(null);
        const items = await fetchKnowledgeDocuments();
        setDocs(items);
      } catch (error) {
        const apiError = error as AxiosError<ApiErrorResponse>;
        setError(apiError.response?.data?.error?.message ?? '지식 문서를 불러올 수 없습니다.');
      } finally {
        setIsLoading(false);
      }
    }

    void loadDocuments();
  }, []);

  async function handleDelete(id: number) {
    const shouldDelete = window.confirm('이 지식 문서를 삭제할까요?');
    if (!shouldDelete) {
      return;
    }

    try {
      setDeletingId(id);
      await deleteKnowledgeDocument(id);
      setDocs((current) => current.filter((item) => item.id !== id));
    } catch (error) {
      const apiError = error as AxiosError<ApiErrorResponse>;
      setError(apiError.response?.data?.error?.message ?? '문서를 삭제할 수 없습니다.');
    } finally {
      setDeletingId(null);
    }
  }

  const filteredDocs = useMemo(
    () =>
      docs.filter((doc) => {
        const matchesSource = sourceFilter === '전체' || doc.sourceType === sourceFilter;
        const keyword = search.trim().toLowerCase();
        const matchesKeyword =
          !keyword ||
          [doc.title, doc.cropName, doc.diseaseName, doc.contentSummary ?? '', doc.sourcePath]
            .join(' ')
            .toLowerCase()
            .includes(keyword);

        return matchesSource && matchesKeyword;
      }),
    [docs, search, sourceFilter],
  );

  return (
    <div className="grid gap-6">
      <PageCard
        title="지식 문서"
        description="상담에 쓰이는 문서를 관리합니다."
      >
        <div className="rounded-[2rem] bg-[linear-gradient(145deg,#f8fff6_0%,#eef7ff_50%,#ffffff_100%)] p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-brand-700">Knowledge Desk</p>
            <h3 className="mt-3 text-3xl font-semibold text-slate-900">문서 운영 현황을 한 번에 확인하세요</h3>
            <p className="mt-3 max-w-2xl text-sm text-slate-600">필요한 문서를 찾고, 부족한 내용은 바로 가져와 보강할 수 있습니다.</p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-3xl border border-white/80 bg-white p-5 shadow-sm">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">전체 문서</p>
                <p className="mt-3 text-3xl font-semibold text-slate-900">{docs.length}</p>
                <p className="mt-2 text-sm text-slate-500">현재 상담과 검색에 활용되는 문서 수</p>
              </div>
              <div className="rounded-3xl border border-white/80 bg-white p-5 shadow-sm">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">웹 문서</p>
                <p className="mt-3 text-3xl font-semibold text-slate-900">{countBySource(docs, 'WEB')}</p>
                <p className="mt-2 text-sm text-slate-500">URL에서 수집해 정리한 문서</p>
              </div>
              <div className="rounded-3xl border border-white/80 bg-white p-5 shadow-sm">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">PDF 문서</p>
                <p className="mt-3 text-3xl font-semibold text-slate-900">{countBySource(docs, 'PDF')}</p>
                <p className="mt-2 text-sm text-slate-500">PDF/OCR로 불러온 문서</p>
              </div>
              <div className="rounded-3xl border border-white/80 bg-white p-5 shadow-sm">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">직접 등록</p>
                <p className="mt-3 text-3xl font-semibold text-slate-900">{countBySource(docs, 'MANUAL')}</p>
                <p className="mt-2 text-sm text-slate-500">운영자가 직접 작성한 기준 문서</p>
              </div>
            </div>
        </div>
      </PageCard>

      <PageCard
        title="문서 목록"
        description="검색과 필터로 필요한 문서를 빠르게 찾고, 바로 수정하거나 삭제할 수 있습니다."
      >
        {error ? <p className="mb-4 text-sm text-rose-500">{error}</p> : null}

        <div className="grid gap-4 rounded-[2rem] border border-slate-200 bg-slate-50 p-5 lg:grid-cols-[1fr_auto_auto]">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="제목, 작물명, 질병명, 요약, 출처로 검색"
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-400"
          />
          <select
            value={sourceFilter}
            onChange={(event) => setSourceFilter(event.target.value)}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-400"
          >
            <option>전체</option>
            <option>MANUAL</option>
            <option>WEB</option>
            <option>PDF</option>
          </select>
          <div className="rounded-2xl bg-white px-4 py-3 text-sm text-slate-600">
            검색 결과 <span className="font-semibold text-slate-900">{filteredDocs.length}</span>건
          </div>
        </div>

        {isLoading ? <p className="mt-5 text-sm text-slate-500">지식 문서를 불러오는 중입니다...</p> : null}

        {!isLoading && filteredDocs.length === 0 ? (
          <div className="mt-5 rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
            <p className="font-semibold text-slate-900">조건에 맞는 지식 문서가 없습니다.</p>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              검색어를 바꾸거나, 새로운 문서를 가져와 상담 지식을 채워 보세요.
            </p>
          </div>
        ) : null}

        <div className="mt-6 grid gap-4 xl:grid-cols-2">
          {filteredDocs.map((doc) => (
            <article
              key={doc.id}
              className="rounded-[2rem] border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                      {sourceLabels[doc.sourceType] ?? doc.sourceType}
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-500">
                      {doc.cropName} / {doc.diseaseName}
                    </span>
                  </div>
                  <h3 className="mt-3 text-xl font-semibold text-slate-900">{doc.title}</h3>
                </div>
                <div className="rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
                  수정됨 {new Date(doc.updatedAt).toLocaleDateString()}
                </div>
              </div>

              <p className="mt-4 min-h-16 text-sm leading-7 text-slate-600">
                {doc.contentSummary || '요약이 아직 등록되지 않았습니다. 수정 화면에서 요약을 보강하면 상담 품질이 더 좋아집니다.'}
              </p>

              <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">출처</p>
                <p className="mt-2 break-all">{doc.sourcePath || '출처 경로 없음'}</p>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <ButtonLink to={`/admin/docs/${doc.id}/edit`} variant="secondary" size="sm" className="py-2.5">
                  수정
                </ButtonLink>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={deletingId === doc.id}
                  onClick={() => void handleDelete(doc.id)}
                  className="py-2.5"
                >
                  {deletingId === doc.id ? '삭제 중...' : '삭제'}
                </Button>
              </div>
            </article>
          ))}
        </div>
      </PageCard>
    </div>
  );
}
