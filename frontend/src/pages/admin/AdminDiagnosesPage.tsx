import { useEffect, useMemo, useState } from 'react';
import type { AxiosError } from 'axios';
import { PageCard } from '@/shared/ui/PageCard';
import { InfoTile } from '@/shared/ui/InfoTile';
import { fetchAdminDiagnoses } from '@/features/admin/knowledge-docs.api';
import { resolveDiagnosisImageUrl, type Diagnosis } from '@/features/diagnosis/diagnosis.api';
import { formatDiseaseLabel } from '@/shared/lib/disease-label';

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

export function AdminDiagnosesPage() {
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDiagnoses() {
      try {
        setIsLoading(true);
        setError(null);
        const items = await fetchAdminDiagnoses();
        setDiagnoses(items);
      } catch (error) {
        const apiError = error as AxiosError<ApiErrorResponse>;
        setError(apiError.response?.data?.error?.message ?? '진단 목록을 불러올 수 없습니다.');
      } finally {
        setIsLoading(false);
      }
    }

    void loadDiagnoses();
  }, []);

  const filteredDiagnoses = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) {
      return diagnoses;
    }
    return diagnoses.filter((item) =>
      [item.cropName, item.predictedDisease, ...item.top_k.map((candidate) => candidate.label)]
        .join(' ')
        .toLowerCase()
        .includes(keyword)
    );
  }, [diagnoses, search]);

  return (
    <PageCard title="진단 모니터링" description="최근 진단 결과를 확인하면서 문서 보강이 필요한 질병 영역을 파악할 수 있습니다.">
      {error ? <p className="mb-4 text-sm text-rose-500">{error}</p> : null}
      <div className="mb-5 grid gap-4 rounded-3xl bg-slate-50 p-5 lg:grid-cols-[1fr_auto]">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="작물명, 질병명, 상위 후보로 검색"
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-400"
        />
        <InfoTile label="현재 표시">
          <p className="text-lg font-semibold text-slate-900">{filteredDiagnoses.length}건</p>
        </InfoTile>
      </div>

      {isLoading ? <p className="text-sm text-slate-500">진단 목록을 불러오는 중입니다...</p> : null}

      {!isLoading && filteredDiagnoses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">
          조건에 맞는 진단이 없습니다.
        </div>
      ) : null}

      <div className="space-y-4">
        {filteredDiagnoses.map((diagnosis) => (
          <div key={diagnosis.id} className="grid gap-4 rounded-3xl border border-slate-200 p-4 lg:grid-cols-[112px_1fr]">
            <img
              src={resolveDiagnosisImageUrl(diagnosis.imagePath)}
              alt={`${diagnosis.cropName} 진단 이미지`}
              className="h-28 w-28 rounded-2xl object-cover"
            />
            <div className="min-w-0">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="text-lg font-semibold text-slate-900">
                    {diagnosis.cropName} / {formatDiseaseLabel(diagnosis.predictedDisease)}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    진단 #{diagnosis.id} · 사용자 {diagnosis.userId} · {new Date(diagnosis.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700">
                  신뢰도 {(diagnosis.confidence * 100).toFixed(0)}%
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {diagnosis.top_k.map((candidate, index) => (
                  <span key={`${diagnosis.id}-${candidate.label}-${index}`} className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
                    #{index + 1} {formatDiseaseLabel(candidate.label)} {(candidate.confidence * 100).toFixed(0)}%
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </PageCard>
  );
}
