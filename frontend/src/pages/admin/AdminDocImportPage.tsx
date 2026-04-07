import { useMemo, useState } from 'react';
import type { AxiosError } from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  createKnowledgeDocument,
  previewKnowledgeDocumentImport,
  previewKnowledgeDocumentImportFromPdf,
  previewKnowledgeDocumentImportFromUrl,
  type DuplicateKnowledgeDocument,
  type KnowledgeImportPreview,
  type UpsertKnowledgeDocumentPayload,
} from '@/features/admin/knowledge-docs.api';
import { PageCard } from '@/shared/ui/PageCard';
import { FormInput, FormTextArea } from '@/shared/ui/FormField';
import { DocumentEditorFields } from '@/features/admin/DocumentEditorFields';
import { Button } from '@/shared/ui/Button';

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

type ImportFormState = {
  title: string;
  sourceType: string;
  sourcePath: string;
  cropName: string;
  diseaseName: string;
  rawContent: string;
};

type ImportMethod = 'url' | 'pdf' | 'manual';

const initialImportForm: ImportFormState = {
  title: '',
  sourceType: 'WEB',
  sourcePath: '',
  cropName: '',
  diseaseName: '',
  rawContent: '',
};

const importMethodCopy: Record<
  ImportMethod,
  {
    badge: string;
    title: string;
    description: string;
    tip: string;
    sourceType: 'WEB' | 'PDF' | 'MANUAL';
  }
> = {
  url: {
    badge: '자동 수집',
    title: 'URL에서 바로 가져오기',
    description: '주소를 넣으면 본문을 수집해 문서 초안을 만듭니다.',
    tip: '가장 빠른 방법입니다.',
    sourceType: 'WEB',
  },
  pdf: {
    badge: 'PDF 분석',
    title: 'PDF에서 본문 추출하기',
    description: '텍스트 PDF는 바로 읽고, 스캔본은 OCR을 시도합니다.',
    tip: '스캔본 PDF는 시간이 조금 더 걸릴 수 있습니다.',
    sourceType: 'PDF',
  },
  manual: {
    badge: '직접 입력',
    title: '원문을 직접 붙여넣기',
    description: '정리한 원문이나 내부 자료를 바로 붙여넣을 수 있습니다.',
    tip: '내부 운영 문서를 넣을 때 잘 맞습니다.',
    sourceType: 'MANUAL',
  },
};

export function AdminDocImportPage() {
  const navigate = useNavigate();
  const [activeMethod, setActiveMethod] = useState<ImportMethod>('url');
  const [importForm, setImportForm] = useState<ImportFormState>(initialImportForm);
  const [draft, setDraft] = useState<UpsertKnowledgeDocumentPayload | null>(null);
  const [preview, setPreview] = useState<KnowledgeImportPreview | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isUrlLoading, setIsUrlLoading] = useState(false);
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const duplicateSummary = useMemo(() => preview?.duplicateCandidates ?? [], [preview]);
  const warningSummary = useMemo(() => preview?.warnings ?? [], [preview]);

  function updateSourceType(nextMethod: ImportMethod) {
    setActiveMethod(nextMethod);
    setImportForm((current) => ({
      ...current,
      sourceType: importMethodCopy[nextMethod].sourceType,
    }));
  }

  async function handlePreview() {
    try {
      setIsPreviewLoading(true);
      setError(null);
      const result = await previewKnowledgeDocumentImport({
        title: importForm.title.trim(),
        sourceType: importForm.sourceType.trim(),
        sourcePath: importForm.sourcePath.trim(),
        cropName: importForm.cropName.trim() || undefined,
        diseaseName: importForm.diseaseName.trim() || undefined,
        rawContent: importForm.rawContent.trim(),
      });
      setPreview(result);
      setDraft(result.suggestedDocument);
    } catch (error) {
      const apiError = error as AxiosError<ApiErrorResponse>;
      setError(apiError.response?.data?.error?.message ?? '가져오기 미리보기를 생성할 수 없습니다.');
    } finally {
      setIsPreviewLoading(false);
    }
  }

  async function handleUrlImport() {
    try {
      setIsUrlLoading(true);
      setError(null);
      const result = await previewKnowledgeDocumentImportFromUrl({
        url: importForm.sourcePath.trim(),
        title: importForm.title.trim() || undefined,
        cropName: importForm.cropName.trim() || undefined,
        diseaseName: importForm.diseaseName.trim() || undefined,
      });
      setImportForm((current) => ({
        ...current,
        sourceType: 'WEB',
        title: result.suggestedDocument.title,
        rawContent: result.suggestedDocument.content,
        cropName: result.suggestedDocument.cropName,
        diseaseName: result.suggestedDocument.diseaseName,
      }));
      setPreview(result);
      setDraft(result.suggestedDocument);
    } catch (error) {
      const apiError = error as AxiosError<ApiErrorResponse>;
      setError(apiError.response?.data?.error?.message ?? 'URL 문서를 불러올 수 없습니다.');
    } finally {
      setIsUrlLoading(false);
    }
  }

  async function handlePdfImport() {
    if (!pdfFile) {
      setError('PDF 파일을 먼저 선택해 주세요.');
      return;
    }

    try {
      setIsPdfLoading(true);
      setError(null);
      const result = await previewKnowledgeDocumentImportFromPdf({
        file: pdfFile,
        title: importForm.title.trim() || undefined,
        cropName: importForm.cropName.trim() || undefined,
        diseaseName: importForm.diseaseName.trim() || undefined,
      });
      setImportForm((current) => ({
        ...current,
        sourceType: 'PDF',
        sourcePath: pdfFile.name,
        title: result.suggestedDocument.title,
        rawContent: result.suggestedDocument.content,
        cropName: result.suggestedDocument.cropName,
        diseaseName: result.suggestedDocument.diseaseName,
      }));
      setPreview(result);
      setDraft(result.suggestedDocument);
    } catch (error) {
      const apiError = error as AxiosError<ApiErrorResponse>;
      if (apiError.code === 'ECONNABORTED') {
        setError('PDF 분석 시간이 오래 걸려 요청이 중단되었습니다. 스캔본은 OCR 때문에 수 분 정도 걸릴 수 있어 잠시 뒤 다시 시도해 주세요.');
      } else {
        setError(apiError.response?.data?.error?.message ?? 'PDF 문서를 읽을 수 없습니다.');
      }
    } finally {
      setIsPdfLoading(false);
    }
  }

  async function handleCreate() {
    if (!draft) {
      return;
    }

    try {
      setIsSaving(true);
      setError(null);
      const created = await createKnowledgeDocument({
        cropName: draft.cropName.trim(),
        diseaseName: draft.diseaseName.trim(),
        title: draft.title.trim(),
        sourceType: draft.sourceType.trim(),
        sourcePath: draft.sourcePath.trim(),
        contentSummary: draft.contentSummary.trim(),
        content: draft.content.trim(),
      });
      navigate(`/admin/docs/${created.id}/edit`, { replace: true });
    } catch (error) {
      const apiError = error as AxiosError<ApiErrorResponse>;
      setError(apiError.response?.data?.error?.message ?? '문서를 저장할 수 없습니다.');
    } finally {
      setIsSaving(false);
    }
  }

  function resetAll() {
    setImportForm(initialImportForm);
    setPreview(null);
    setDraft(null);
    setError(null);
    setPdfFile(null);
    setActiveMethod('url');
  }

  const activeCopy = importMethodCopy[activeMethod];

  return (
    <div className="grid gap-6">
      <PageCard
        title="문서 가져오기"
        description="외부 자료를 불러와 문서 초안으로 만듭니다."
      >
        <div className="grid gap-6">
          <section className="rounded-[2rem] bg-[linear-gradient(145deg,#f8fff6_0%,#eef7ff_48%,#ffffff_100%)] p-6">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-brand-700">Import Studio</p>
                <h3 className="mt-3 text-3xl font-semibold text-slate-900">가져오기 방식을 선택하세요</h3>
                <p className="mt-3 max-w-2xl text-sm text-slate-600">하나를 고르면 아래에서 바로 미리보기까지 이어집니다.</p>
              </div>
            </div>

            <div className="mt-6 grid gap-3 md:grid-cols-3">
              {(Object.keys(importMethodCopy) as ImportMethod[]).map((method) => {
                const item = importMethodCopy[method];
                const isActive = activeMethod === method;

                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => updateSourceType(method)}
                    className={`rounded-3xl px-5 py-4 text-left transition ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'border border-white/80 bg-white text-slate-700 hover:border-brand-200 hover:bg-brand-50'
                    }`}
                  >
                    <p className={`text-xs font-semibold uppercase tracking-[0.22em] ${isActive ? 'text-white/70' : 'text-slate-400'}`}>
                      {item.badge}
                    </p>
                    <p className="mt-2 text-base font-semibold">{item.title}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 rounded-[2rem] border border-white/80 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <span className="inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                    {activeCopy.badge}
                  </span>
                  <h4 className="mt-3 text-2xl font-semibold text-slate-900">{activeCopy.title}</h4>
                  <p className="mt-2 max-w-2xl text-sm text-slate-600">{activeCopy.description}</p>
                </div>
                <div className="rounded-3xl bg-slate-50 px-4 py-3 text-sm text-slate-600 lg:max-w-xs">
                  {activeCopy.tip}
                </div>
              </div>

              {activeMethod === 'url' ? (
                <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_auto]">
                  <FormInput
                    placeholder="https://example.com/article"
                    value={importForm.sourcePath}
                    onChange={(event) =>
                      setImportForm((current) => ({
                        ...current,
                        sourcePath: event.target.value,
                        sourceType: 'WEB',
                      }))
                    }
                  />
                  <Button
                    disabled={isUrlLoading || !importForm.sourcePath.trim()}
                    onClick={() => void handleUrlImport()}
                  >
                    {isUrlLoading ? '불러오는 중...' : 'URL에서 불러오기'}
                  </Button>
                </div>
              ) : null}

              {activeMethod === 'pdf' ? (
                <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
                  <div className="rounded-3xl bg-slate-50 p-4">
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(event) => {
                        const nextFile = event.target.files?.[0] ?? null;
                        setPdfFile(nextFile);
                        setImportForm((current) => ({
                          ...current,
                          sourceType: 'PDF',
                          sourcePath: nextFile?.name ?? '',
                        }));
                      }}
                      className="block w-full text-sm text-slate-500 file:mr-4 file:rounded-full file:border-0 file:bg-slate-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-slate-700"
                    />
                    <p className="mt-3 text-sm text-slate-500">
                      {pdfFile ? `선택한 파일: ${pdfFile.name}` : '텍스트 PDF 또는 스캔 PDF를 선택해 주세요.'}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    disabled={isPdfLoading || !pdfFile}
                    onClick={() => void handlePdfImport()}
                  >
                    {isPdfLoading ? '분석 중...' : 'PDF에서 불러오기'}
                  </Button>
                </div>
              ) : null}

              {activeMethod === 'manual' ? (
                <div className="mt-6 rounded-3xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-600">
                    아래 원문 입력칸에 텍스트를 붙여 넣고 <span className="font-semibold text-slate-900">가져오기 미리보기</span>를 눌러 주세요.
                  </p>
                </div>
              ) : null}
            </div>

            <div className="mt-6 rounded-[2rem] border border-slate-200 bg-white p-6">
              <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Document Draft</p>
                  <h4 className="mt-2 text-2xl font-semibold text-slate-900">문서 정보와 원문을 함께 점검해 주세요</h4>
                  <p className="mt-2 text-sm text-slate-500">자동으로 채워진 값도 여기에서 바로 수정할 수 있습니다.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="rounded-full bg-slate-100 px-4 py-2 text-sm text-slate-600">
                    현재 방식 <span className="font-semibold text-slate-900">{activeCopy.title}</span>
                  </div>
                  <div className="rounded-full bg-slate-100 px-4 py-2 text-sm text-slate-600">
                    원문 길이 <span className="font-semibold text-slate-900">{importForm.rawContent.trim().length}</span>자
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <FormInput
                  placeholder="문서 제목"
                  value={importForm.title}
                  onChange={(event) => setImportForm((current) => ({ ...current, title: event.target.value }))}
                />
                <FormInput
                  placeholder="출처 경로 또는 URL"
                  value={importForm.sourcePath}
                  onChange={(event) => setImportForm((current) => ({ ...current, sourcePath: event.target.value }))}
                />
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <FormInput
                  placeholder="작물명 직접 지정 (선택)"
                  value={importForm.cropName}
                  onChange={(event) => setImportForm((current) => ({ ...current, cropName: event.target.value }))}
                />
                <FormInput
                  placeholder="질병명 직접 지정 (선택)"
                  value={importForm.diseaseName}
                  onChange={(event) => setImportForm((current) => ({ ...current, diseaseName: event.target.value }))}
                />
              </div>

              <div className="mt-4">
                <FormTextArea
                  placeholder="가져온 원문 또는 직접 붙여넣은 텍스트를 확인해 주세요."
                  value={importForm.rawContent}
                  onChange={(event) => setImportForm((current) => ({ ...current, rawContent: event.target.value }))}
                />
              </div>

              {error ? <p className="mt-4 text-sm text-rose-500">{error}</p> : null}

              <div className="mt-6 flex justify-center">
                <Button
                  size="lg"
                  disabled={isPreviewLoading || !importForm.rawContent.trim()}
                  onClick={() => void handlePreview()}
                  className="shadow-sm"
                >
                  {isPreviewLoading ? '미리보기 생성 중...' : '가져오기 미리보기'}
                </Button>
              </div>
            </div>
          </section>
        </div>
      </PageCard>

      {preview ? (
        <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
          <PageCard
            title="가져오기 점검"
            description="중복 후보와 자동 정리 결과를 확인합니다."
          >
            <div className="grid gap-5">
              <div className="rounded-3xl bg-slate-50 p-5">
                <p className="text-sm font-semibold text-slate-900">중복 가능성이 있는 문서</p>
                {duplicateSummary.length === 0 ? (
                  <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                    높은 유사도의 기존 문서를 찾지 못했습니다.
                  </div>
                ) : (
                  <div className="mt-3 space-y-3">
                    {duplicateSummary.map((item: DuplicateKnowledgeDocument) => (
                      <div key={item.id} className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                        <p className="font-semibold text-slate-900">{item.title}</p>
                        <p className="mt-1 text-sm text-slate-600">
                          {item.cropName} / {item.diseaseName}
                        </p>
                        <p className="mt-2 text-xs text-amber-700">
                          {item.duplicateReason} · 유사도 {Math.round(item.similarityScore * 100)}%
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl bg-slate-50 p-5">
                <p className="text-sm font-semibold text-slate-900">자동 정리 메모</p>
                <div className="mt-3 space-y-2">
                  {warningSummary.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
                      자동 정리 결과가 안정적으로 생성되었습니다. 바로 저장하거나, 오른쪽 초안을 조금 더 다듬어도 좋습니다.
                    </div>
                  ) : (
                    warningSummary.map((warning) => (
                      <div key={warning} className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
                        {warning}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-5">
                <p className="text-sm font-semibold text-slate-900">추천 결과 요약</p>
                <div className="mt-4 grid gap-3">
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-400">작물 / 질병</p>
                    <p className="mt-2 font-medium text-slate-900">
                      {preview.suggestedDocument.cropName} / {preview.suggestedDocument.diseaseName}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-400">요약</p>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{preview.suggestedDocument.contentSummary}</p>
                  </div>
                </div>
              </div>
            </div>
          </PageCard>

          <PageCard
            title="저장 전 최종 편집"
            description="추천 결과를 다듬고 저장합니다."
          >
            {draft ? (
              <DocumentEditorFields
                form={draft}
                onChange={(field, value) => setDraft((current) => (current ? { ...current, [field]: value } : current))}
                onSubmit={() => void handleCreate()}
                submitLabel="문서로 저장"
                isSubmitting={isSaving}
                error={error}
                description="필요한 부분만 다듬은 뒤 저장해 주세요."
              />
            ) : null}
          </PageCard>
        </div>
      ) : null}
    </div>
  );
}
