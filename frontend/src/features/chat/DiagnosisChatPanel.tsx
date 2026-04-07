import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { AxiosError } from 'axios';
import { Link } from 'react-router-dom';
import {
  createChatSession,
  fetchChatMessages,
  sendChatMessage,
  type ChatMessage,
  type ReferenceDocument,
} from '@/features/chat/chat.api';

type DiagnosisChatPanelProps = {
  diagnosisId: number;
  diagnosisName: string;
};

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

export function DiagnosisChatPanel({ diagnosisId, diagnosisName }: DiagnosisChatPanelProps) {
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function bootstrapChat() {
      try {
        if (isMounted) {
          setIsLoading(true);
          setError(null);
          setMessages([]);
          setSessionId(null);
        }
        const session = await createChatSession(diagnosisId);
        if (!isMounted) {
          return;
        }

        setSessionId(session.id);
        const existingMessages = await fetchChatMessages(session.id);
        if (isMounted) {
          setMessages(existingMessages);
        }
      } catch (error) {
        const apiError = error as AxiosError<ApiErrorResponse>;
        if (isMounted) {
          setError(apiError.response?.data?.error?.message ?? '챗 세션을 불러올 수 없습니다.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void bootstrapChat();

    return () => {
      isMounted = false;
    };
  }, [diagnosisId]);

  const latestReferenceDocs = useMemo<ReferenceDocument[]>(() => {
    const referencedMessage = [...messages].reverse().find((message) => message.reference_docs.length > 0);
    return referencedMessage?.reference_docs ?? [];
  }, [messages]);

  const latestGuidanceMode = useMemo(() => {
    if (latestReferenceDocs.some((doc) => doc.matched_by === '질문에서 언급한 질병 기준')) {
      return '질문에서 언급한 질병을 우선 반영한 답변';
    }
    if (latestReferenceDocs.some((doc) => doc.matched_by === '현재 진단 결과 기준')) {
      return '현재 진단 결과를 우선 반영한 답변';
    }
    return '질문 문맥과 참고 문서를 함께 반영한 답변';
  }, [latestReferenceDocs]);

  async function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!sessionId || !draft.trim()) {
      return;
    }

    const submittedContent = draft.trim();
    const pendingMessageId = Date.now();

    try {
      setIsSubmitting(true);
      setError(null);

      const userMessage: ChatMessage = {
        id: pendingMessageId,
        sessionId,
        role: 'USER',
        content: submittedContent,
        reference_docs: [],
        createdAt: new Date().toISOString(),
      };
      setMessages((current) => [...current, userMessage]);

      setDraft('');

      const assistantMessage = await sendChatMessage(sessionId, submittedContent);
      setMessages((current) =>
        current.filter((message) => message.id !== userMessage.id).concat(userMessage, assistantMessage),
      );
    } catch (error) {
      setMessages((current) => current.filter((message) => message.id !== pendingMessageId));
      const apiError = error as AxiosError<ApiErrorResponse>;
      setError(apiError.response?.data?.error?.message ?? '메시지를 전송할 수 없습니다.');
      if (!draft.trim()) {
        setDraft(submittedContent);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-panel">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-brand-700">진단 상담</p>
            <h3 className="mt-2 text-xl font-semibold text-slate-900">
              {diagnosisName}에 대해 추가로 질문해 보세요
            </h3>
            <p className="mt-2 text-sm text-slate-500">{latestGuidanceMode}</p>
          </div>
        </div>

        {isLoading ? <p className="mt-4 text-sm text-slate-500">챗 세션을 준비하는 중입니다...</p> : null}
        {error ? <p className="mt-4 text-sm text-rose-500">{error}</p> : null}

        <div className="mt-6 space-y-4">
          {messages.length === 0 && !isLoading ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-500">
              증상, 원인, 예방법, 방제 시기 등에 대해 질문하며 상담을 시작해 보세요.
            </div>
          ) : null}
          {messages.map((message) => (
            <div
              key={`${message.role}-${message.id}`}
              className={`rounded-3xl px-5 py-4 text-sm ${
                message.role === 'USER'
                  ? 'ml-auto max-w-[85%] bg-brand-500 text-white'
                  : 'mr-auto max-w-[90%] bg-slate-100 text-slate-800'
              }`}
            >
              <p className="text-xs uppercase tracking-[0.2em] opacity-70">
                {message.role === 'USER' ? '사용자' : 'AI 상담'}
              </p>
              <p className="mt-2 whitespace-pre-wrap leading-6">{message.content}</p>
            </div>
          ))}
        </div>

        <form className="mt-6 space-y-3" onSubmit={handleSendMessage}>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="가능한 원인, 다음 조치, 참고 문서 내용을 AI에게 물어보세요."
            className="min-h-28 w-full rounded-3xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          <button
            type="submit"
            disabled={!sessionId || isSubmitting || !draft.trim()}
            className="rounded-full bg-brand-500 px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isSubmitting ? '전송 중...' : '메시지 보내기'}
          </button>
        </form>
      </section>

      <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-panel">
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">참고 문서</p>
        <h3 className="mt-2 text-xl font-semibold text-slate-900">추천 지식 문서</h3>
        <p className="mt-2 text-sm text-slate-500">
          최근 AI 답변은 아래 문서를 근거로 생성되었습니다. 문서 제목을 누르면 상세 내용을 확인할 수 있습니다.
        </p>
        <div className="mt-6 space-y-3">
          {latestReferenceDocs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500">
              AI 응답에 참고 자료가 포함되면 이곳에 관련 문서가 표시됩니다.
            </div>
          ) : (
            latestReferenceDocs.map((doc) => (
              <div key={doc.document_id} className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
                    {doc.matched_by ?? '일반 참고'}
                  </span>
                  <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-medium text-slate-600">
                    관련도 {(doc.relevance_score ?? 0).toFixed(2)}
                  </span>
                </div>
                <div className="mt-3">
                  {doc.source_url?.startsWith('/') ? (
                    <Link to={doc.source_url} className="font-semibold text-brand-700 underline-offset-4 hover:underline">
                      {doc.title}
                    </Link>
                  ) : doc.source_url ? (
                    <a
                      href={doc.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-brand-700 underline-offset-4 hover:underline"
                    >
                      {doc.title}
                    </a>
                  ) : (
                    <p className="font-semibold text-slate-900">{doc.title}</p>
                  )}
                </div>
                <p className="mt-2 leading-6 text-slate-600">{doc.snippet}</p>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="text-xs tracking-[0.08em] text-slate-400">{doc.source}</p>
                  {doc.source_url ? (
                    <span className="text-xs font-medium text-brand-700">근거 문서 열기</span>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
