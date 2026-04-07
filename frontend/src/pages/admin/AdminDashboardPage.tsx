import { useEffect, useMemo, useState } from 'react';
import type { AxiosError } from 'axios';
import { PageCard } from '@/shared/ui/PageCard';
import { InfoTile } from '@/shared/ui/InfoTile';
import { fetchKnowledgeDocuments, fetchAdminDiagnoses, type KnowledgeDocument } from '@/features/admin/knowledge-docs.api';
import type { Diagnosis } from '@/features/diagnosis/diagnosis.api';
import { formatDiseaseLabel } from '@/shared/lib/disease-label';

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

export function AdminDashboardPage() {
  const [docs, setDocs] = useState<KnowledgeDocument[]>([]);
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      try {
        setIsLoading(true);
        setError(null);
        const [docItems, diagnosisItems] = await Promise.all([
          fetchKnowledgeDocuments(),
          fetchAdminDiagnoses(),
        ]);
        setDocs(docItems);
        setDiagnoses(diagnosisItems);
      } catch (error) {
        const apiError = error as AxiosError<ApiErrorResponse>;
        setError(apiError.response?.data?.error?.message ?? '운영 현황을 불러올 수 없습니다.');
      } finally {
        setIsLoading(false);
      }
    }

    void loadDashboard();
  }, []);

  const todayCount = useMemo(() => {
    const today = new Date().toDateString();
    return diagnoses.filter((item) => new Date(item.createdAt).toDateString() === today).length;
  }, [diagnoses]);

  const topDisease = useMemo(() => {
    const counts = new Map<string, number>();
    diagnoses.forEach((item) => {
      counts.set(item.predictedDisease, (counts.get(item.predictedDisease) ?? 0) + 1);
    });
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    return sorted[0] ?? null;
  }, [diagnoses]);

  const recentDocs = docs.slice().sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)).slice(0, 3);
  const recentDiagnoses = diagnoses.slice().sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 4);

  return (
    <PageCard title="운영 개요" description="지식 문서와 진단 흐름을 함께 보면서 상담 품질을 관리할 수 있습니다.">
      {isLoading ? <p className="text-sm text-slate-500">운영 현황을 불러오는 중입니다...</p> : null}
      {error ? <p className="mb-4 text-sm text-rose-500">{error}</p> : null}

      {!isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-4">
            <InfoTile label="전체 문서 수">
              <p className="text-2xl font-semibold text-slate-900">{docs.length}</p>
            </InfoTile>
            <InfoTile label="전체 진단 수">
              <p className="text-2xl font-semibold text-slate-900">{diagnoses.length}</p>
            </InfoTile>
            <InfoTile label="오늘 들어온 진단">
              <p className="text-2xl font-semibold text-slate-900">{todayCount}</p>
            </InfoTile>
            <InfoTile label="가장 자주 나온 질병">
              <p className="text-sm font-semibold text-slate-900">
                {topDisease ? `${formatDiseaseLabel(topDisease[0])} · ${topDisease[1]}건` : '아직 없음'}
              </p>
            </InfoTile>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Recent Documents</p>
                  <h3 className="mt-2 text-xl font-semibold text-slate-900">최근 수정된 문서</h3>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                {recentDocs.length === 0 ? (
                  <div className="rounded-2xl bg-white p-4 text-sm text-slate-500">아직 등록된 문서가 없습니다.</div>
                ) : (
                  recentDocs.map((doc) => (
                    <div key={doc.id} className="rounded-2xl bg-white p-4">
                      <p className="font-semibold text-slate-900">{doc.title}</p>
                      <p className="mt-1 text-sm text-slate-500">
                        {doc.cropName} / {doc.diseaseName}
                      </p>
                      <p className="mt-2 text-xs text-slate-400">수정됨 {new Date(doc.updatedAt).toLocaleString()}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Recent Diagnoses</p>
              <h3 className="mt-2 text-xl font-semibold text-slate-900">최근 저장된 진단</h3>
              <div className="mt-4 space-y-3">
                {recentDiagnoses.length === 0 ? (
                  <div className="rounded-2xl bg-white p-4 text-sm text-slate-500">아직 저장된 진단이 없습니다.</div>
                ) : (
                  recentDiagnoses.map((diagnosis) => (
                    <div key={diagnosis.id} className="rounded-2xl bg-white p-4">
                      <p className="font-semibold text-slate-900">
                        {diagnosis.cropName} / {formatDiseaseLabel(diagnosis.predictedDisease)}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        신뢰도 {(diagnosis.confidence * 100).toFixed(0)}% · {new Date(diagnosis.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </PageCard>
  );
}
