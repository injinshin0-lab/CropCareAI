import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { AxiosError } from 'axios';
import { createDiagnosis } from '@/features/diagnosis/diagnosis.api';
import { PageCard } from '@/shared/ui/PageCard';
import { FormInput } from '@/shared/ui/FormField';
import { Button } from '@/shared/ui/Button';

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

const DIAGNOSIS_BUTTON_STYLE = {
  width: '340px',
  fontSize: '14px',
  paddingTop: '16px',
  paddingBottom: '16px',
};

export function DiagnosisCreatePage() {
  const navigate = useNavigate();
  const [cropName, setCropName] = useState('토마토');
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!file) {
      setError('진단을 시작하기 전에 이미지를 선택해 주세요.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      const diagnosis = await createDiagnosis({
        cropName: cropName.trim(),
        file,
      });
      navigate(`/diagnosis/${diagnosis.id}`, { replace: true });
    } catch (error) {
      const apiError = error as AxiosError<ApiErrorResponse>;
      if (apiError.code === 'ECONNABORTED') {
        setError('첫 진단은 모델 준비 때문에 조금 더 오래 걸릴 수 있습니다. 잠시 후 다시 시도해 주세요.');
      } else {
        setError(apiError.response?.data?.error?.message ?? '지금은 진단을 생성할 수 없습니다.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageCard
      title="새 진단"
      description="작물 이미지를 올리면 질병 후보와 상담 흐름까지 한 번에 이어서 확인할 수 있습니다."
    >
      <form className="grid gap-6" onSubmit={handleSubmit}>
        <section className="overflow-hidden rounded-[2rem] bg-[linear-gradient(145deg,#f8fff6_0%,#eef7ff_48%,#ffffff_100%)] p-6">
          <div className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-brand-700">Diagnosis Flow</p>
                <h3 className="mt-3 text-3xl font-semibold leading-tight text-slate-900">
                  잎 사진 한 장으로
                  <br />
                  진단과 상담을 바로 시작하세요
                </h3>
                <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600">
                  작물명과 이미지가 준비되면 바로 진단을 시작할 수 있습니다. 결과 페이지에서는 상위 후보를 보고 상담까지 이어서 진행할 수 있습니다.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <span className="rounded-full bg-white/80 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                    상위 질병 후보 제공
                  </span>
                  <span className="rounded-full bg-white/80 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                    결과 후 바로 상담 가능
                  </span>
                </div>
              </div>

              <div className="rounded-3xl bg-white p-5 shadow-panel">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Step 1</p>
                    <h4 className="mt-2 text-xl font-semibold text-slate-900">작물과 이미지를 선택해 주세요</h4>
                  </div>
                  <div className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
                    {cropName.trim() || '작물명 입력'}
                  </div>
                </div>

                <div className="mt-5">
                  <FormInput
                    placeholder="작물 이름"
                    value={cropName}
                    onChange={(event) => setCropName(event.target.value)}
                  />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {['토마토', '고추', '딸기', '오이'].map((crop) => (
                    <button
                      key={crop}
                      type="button"
                      onClick={() => setCropName(crop)}
                      className={`rounded-full px-3 py-2 text-xs font-semibold transition ${
                        cropName === crop
                          ? 'bg-brand-500 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {crop}
                    </button>
                  ))}
                </div>
                <label className="mt-5 block rounded-3xl border border-dashed border-slate-300 bg-[linear-gradient(180deg,#f8fafc_0%,#f8fff6_100%)] p-6 text-sm text-slate-600 transition hover:border-brand-300 hover:bg-brand-50/40">
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Image Upload</span>
                  <span className="mb-3 block font-semibold text-slate-900">작물 이미지 업로드</span>
                  <span className="mb-4 block text-sm leading-6 text-slate-500">
                    JPG 또는 PNG 파일을 선택하면 오른쪽 미리보기 영역에 바로 반영됩니다.
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                    className="block w-full text-sm text-slate-500"
                  />
                </label>
                {file ? (
                  <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                    <span className="font-semibold text-slate-900">선택한 파일</span>
                    <span className="ml-2">{file.name}</span>
                  </div>
                ) : null}

                {error ? <p className="mt-4 text-sm text-rose-500">{error}</p> : null}
              </div>

            </div>

            <div className="space-y-4">
              <div className="rounded-3xl bg-white/80 p-5 shadow-panel">
                <p className="text-xs uppercase tracking-[0.22em] text-slate-400">준비 팁</p>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                  <li>병변이 잘 보이도록 잎을 화면 가득 촬영하면 좋습니다.</li>
                  <li>흐리거나 너무 멀리서 찍은 사진보다 근접 사진이 더 유리합니다.</li>
                  <li>첫 진단은 모델 로딩 때문에 조금 더 오래 걸릴 수 있습니다.</li>
                </ul>
              </div>

              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-panel">
                {previewUrl ? (
                  <>
                    <img src={previewUrl} alt="선택한 작물 미리보기" className="h-80 w-full object-cover" />
                    <div className="border-t border-slate-100 px-5 py-4 text-sm text-slate-600">
                      선택한 이미지로 바로 진단을 시작할 수 있습니다.
                    </div>
                  </>
                ) : (
                  <div className="flex min-h-80 flex-col items-center justify-center px-8 text-center">
                    <div className="rounded-full bg-brand-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-brand-700">
                      Preview
                    </div>
                    <p className="mt-5 text-lg font-semibold text-slate-900">아직 선택된 이미지가 없습니다</p>
                    <p className="mt-3 max-w-sm text-sm leading-7 text-slate-500">
                      잎 사진을 올리면 여기에서 먼저 확인한 뒤 진단을 시작할 수 있습니다.
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white px-6 py-6 text-center shadow-panel">
                
                <div className="mt-6 flex justify-center">
                  <Button
                    type="submit"
                    disabled={isSubmitting || !file || !cropName.trim()}
                    style={DIAGNOSIS_BUTTON_STYLE}
                    className="px-16"
                  >
                    {isSubmitting ? '진단 저장 중...' : '진단 시작하기'}
                  </Button>
                </div>

                <p className="mt-5 pb-6 text-center text-xs leading-6 text-slate-500">
                  지난 결과를 다시 보고 싶다면{' '}
                  <Link to="/history" className="font-semibold text-brand-700">
                    진단 이력
                  </Link>
                  으로 이동해 주세요.
                </p>
              </div>
            </div>
          </div>
        </section>
      </form>
    </PageCard>
  );
}
