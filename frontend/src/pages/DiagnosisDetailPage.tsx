import { useEffect, useState } from 'react';
import type { AxiosError } from 'axios';
import { Link, useParams } from 'react-router-dom';
import { DiagnosisChatPanel } from '@/features/chat/DiagnosisChatPanel';
import { fetchDiagnosis, resolveDiagnosisImageUrl, type Diagnosis } from '@/features/diagnosis/diagnosis.api';
import { formatDiseaseLabel } from '@/shared/lib/disease-label';
import { PageCard } from '@/shared/ui/PageCard';
import { InfoTile } from '@/shared/ui/InfoTile';

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

export function DiagnosisDetailPage() {
  const { id } = useParams();
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDiagnosis(diagnosisId: number) {
      try {
        setIsLoading(true);
        setError(null);
        const result = await fetchDiagnosis(diagnosisId);
        setDiagnosis(result);
      } catch (error) {
        const apiError = error as AxiosError<ApiErrorResponse>;
        setError(apiError.response?.data?.error?.message ?? '진단 결과를 불러올 수 없습니다.');
      } finally {
        setIsLoading(false);
      }
    }

    if (!id || Number.isNaN(Number(id))) {
      setError('올바르지 않은 진단 번호입니다.');
      setIsLoading(false);
      return;
    }

    void loadDiagnosis(Number(id));
  }, [id]);

  const confidenceDelta = diagnosis && diagnosis.top_k.length > 1
    ? Math.max(0, diagnosis.top_k[0].confidence - diagnosis.top_k[1].confidence)
    : 0;

  return (
    <PageCard title={`진단 결과 ${id ?? ''}`} description="저장된 진단 내용과 상위 질병 예측 결과를 확인해 보세요.">
      {isLoading ? <p className="text-sm text-slate-500">진단 결과를 불러오는 중입니다...</p> : null}
      {error ? <p className="text-sm text-rose-500">{error}</p> : null}
      {diagnosis ? (
        <>
          <div className="mb-6 rounded-[2rem] bg-[linear-gradient(135deg,#f8fff6_0%,#eef7ff_46%,#ffffff_100%)] p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-brand-700">Diagnosis Overview</p>
                <h3 className="mt-3 text-3xl font-semibold text-slate-900">
                  {diagnosis.cropName}에서 {formatDiseaseLabel(diagnosis.predictedDisease)} 가능성이 가장 높습니다
                </h3>
                <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
                  저장된 이미지와 상위 예측 결과를 함께 보면서 실제 증상 위치, 습도, 통풍 조건을 같이 판단해 보세요.
                  아래 상담 영역에서 바로 추가 질문도 이어갈 수 있습니다.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/diagnosis"
                  className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white"
                >
                  새 진단하기
                </Link>
                <Link
                  to="/history"
                  className="rounded-full bg-brand-500 px-4 py-2 text-sm font-semibold text-white"
                >
                  진단 이력 보기
                </Link>
              </div>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
            <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-panel">
              <img
                src={resolveDiagnosisImageUrl(diagnosis.imagePath)}
                alt={`${diagnosis.cropName} 진단 업로드 이미지`}
                className="h-full min-h-[26rem] w-full object-cover"
              />
            </div>
            <div className="space-y-4">
              <section className="rounded-[2rem] bg-[linear-gradient(145deg,#f8fff6_0%,#eef7ff_48%,#ffffff_100%)] p-6">
                <p className="text-xs uppercase tracking-[0.24em] text-brand-700">Diagnosis Summary</p>
                <h3 className="mt-3 text-3xl font-semibold text-slate-900">
                  {formatDiseaseLabel(diagnosis.predictedDisease)}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  현재 업로드 이미지에서는 위 질병 후보가 가장 먼저 감지되었습니다. 아래 상위 후보와 신뢰도 차이를 함께 보면서 판단할 수 있습니다.
                </p>

                <div className="mt-6 grid gap-4 md:grid-cols-3">
                  <InfoTile label="작물">
                    <p className="text-xl font-semibold text-slate-900">{diagnosis.cropName}</p>
                  </InfoTile>
                  <InfoTile label="신뢰도">
                    <p className="text-xl font-semibold text-slate-900">
                      {(diagnosis.confidence * 100).toFixed(0)}%
                    </p>
                  </InfoTile>
                  <InfoTile label="저장 시각">
                    <p className="text-sm font-medium leading-6 text-slate-900">
                      {new Date(diagnosis.createdAt).toLocaleString()}
                    </p>
                  </InfoTile>
                </div>
              </section>

              <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
                <InfoTile label="판단 힌트">
                  <p className="text-sm font-medium text-slate-900">
                    1순위와 2순위 차이: {(confidenceDelta * 100).toFixed(0)}%p
                  </p>
                  <div className="mt-4 h-2 rounded-full bg-slate-200">
                    <div
                      className="h-2 rounded-full bg-brand-500"
                      style={{ width: `${Math.max(6, Math.min(100, diagnosis.confidence * 100))}%` }}
                    />
                  </div>
                  <p className="mt-4 text-sm leading-6 text-slate-600">
                    {confidenceDelta >= 0.3
                      ? '현재 이미지는 1순위 질병 특징이 비교적 뚜렷해 보입니다.'
                      : '상위 후보 간 차이가 크지 않아 실제 증상 위치와 환경 정보를 함께 보는 것이 좋습니다.'}
                  </p>
                </InfoTile>

                <div className="rounded-[2rem] bg-slate-900 p-6 text-sm text-slate-200">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs uppercase tracking-[0.24em] text-emerald-200">상위 예측 결과</p>
                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-emerald-100">
                      top {diagnosis.top_k.length}
                    </span>
                  </div>
                  <div className="mt-4 space-y-3">
                    {diagnosis.top_k.map((candidate, index) => (
                      <div key={`${candidate.label}-${index}`} className="rounded-2xl bg-white/5 px-4 py-3">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <span className="mr-3 text-emerald-200">#{index + 1}</span>
                            <span>{formatDiseaseLabel(candidate.label)}</span>
                          </div>
                          <span className="text-emerald-200/80">
                            {(candidate.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                        <div className="mt-3 h-2 rounded-full bg-white/10">
                          <div
                            className="h-2 rounded-full bg-emerald-300"
                            style={{ width: `${Math.max(4, Math.min(100, candidate.confidence * 100))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <InfoTile label="이 결과를 볼 때 함께 확인할 것">
                  <p className="text-sm leading-6 text-slate-600">
                    병반 위치, 하엽부터 번지는지 여부, 주변 잎의 색 변화, 최근 습도와 통풍 상태를 함께 보면 해석이 더 정확해집니다.
                  </p>
                </InfoTile>
                <InfoTile label="다음 행동 추천">
                  <p className="text-sm leading-6 text-slate-600">
                    아래 AI 상담에서 증상 원인, 방제 시기, 환경 관리 방법을 이어서 질문해 보세요.
                  </p>
                </InfoTile>
              </div>
            </div>
          </div>
          <DiagnosisChatPanel
            diagnosisId={diagnosis.id}
            diagnosisName={formatDiseaseLabel(diagnosis.predictedDisease)}
          />
        </>
      ) : null}
    </PageCard>
  );
}
