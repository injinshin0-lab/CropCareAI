import { useEffect, useState } from 'react';
import type { AxiosError } from 'axios';
import { Link } from 'react-router-dom';
import {
  fetchDiagnosisHistory,
  resolveDiagnosisImageUrl,
  type Diagnosis,
} from '@/features/diagnosis/diagnosis.api';
import { formatDiseaseLabel } from '@/shared/lib/disease-label';
import { PageCard } from '@/shared/ui/PageCard';

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

export function HistoryPage() {
  const [history, setHistory] = useState<Diagnosis[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadHistory() {
      try {
        setIsLoading(true);
        setError(null);
        const items = await fetchDiagnosisHistory();
        setHistory(items);
      } catch (error) {
        const apiError = error as AxiosError<ApiErrorResponse>;
        setError(apiError.response?.data?.error?.message ?? '진단 이력을 불러올 수 없습니다.');
      } finally {
        setIsLoading(false);
      }
    }

    void loadHistory();
  }, []);

  return (
    <PageCard title="진단 이력" description="이전에 저장한 진단을 다시 확인하고 결과 화면을 열 수 있습니다.">
      {isLoading ? <p className="text-sm text-slate-500">진단 이력을 불러오는 중입니다...</p> : null}
      {error ? <p className="mb-4 text-sm text-rose-500">{error}</p> : null}
      {!isLoading && history.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">
          <p>아직 저장된 진단이 없습니다. 첫 진단을 생성해 이력을 시작해 보세요.</p>
          <Link
            to="/diagnosis"
            className="mt-4 inline-flex rounded-full bg-brand-500 px-4 py-2 text-sm font-semibold text-white"
          >
            첫 진단 시작하기
          </Link>
        </div>
      ) : null}
      <div className="space-y-3">
        {history.map((item) => (
          <Link
            key={item.id}
            to={`/diagnosis/${item.id}`}
            className="grid items-center gap-4 rounded-2xl border border-slate-200 p-4 transition hover:-translate-y-0.5 hover:bg-slate-50 md:grid-cols-[88px_1fr_auto]"
          >
            <img
              src={resolveDiagnosisImageUrl(item.imagePath)}
              alt={`${item.cropName} 진단 썸네일`}
              className="h-20 w-20 rounded-2xl object-cover"
            />
            <div>
              <p className="font-medium text-slate-900">
                {item.cropName} / {formatDiseaseLabel(item.predictedDisease)}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                저장됨 {new Date(item.createdAt).toLocaleString()}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                상위 예측: {item.top_k.map((candidate) => formatDiseaseLabel(candidate.label)).join(', ')}
              </p>
            </div>
            <span className="text-sm font-semibold text-brand-700">결과 보기</span>
          </Link>
        ))}
      </div>
    </PageCard>
  );
}
