import { PageCard } from '@/shared/ui/PageCard';
import { InfoTile } from '@/shared/ui/InfoTile';
import { ButtonLink } from '@/shared/ui/Button';

export function HomePage() {
  return (
    <div className="space-y-6">
      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[32px] bg-[linear-gradient(135deg,#0f172a_0%,#111827_52%,#134e4a_100%)] p-8 text-white shadow-panel">
          <p className="text-sm uppercase tracking-[0.28em] text-emerald-200">
            AI 작물 질병 분석
          </p>
          <h2 className="mt-4 text-4xl font-semibold leading-tight">
            잎 사진을 올리면
            <br />
            진단부터 상담까지 한 번에 이어집니다
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300">
            병변이 보이는 이미지를 업로드하면 상위 질병 후보를 확인하고, 참고 문서를 바탕으로
            증상 원인과 다음 조치까지 자연스럽게 이어서 살펴볼 수 있습니다.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/diagnosis">
              진단 시작하기
            </ButtonLink>
            <ButtonLink to="/history" variant="inverse">
              지난 진단 보기
            </ButtonLink>
            <ButtonLink to="/signup" variant="inverse" className="border-emerald-300/30 text-emerald-50">
              계정 만들기
            </ButtonLink>
          </div>
        </div>
        <PageCard
          title="처음이라면 이렇게"
          description="처음 사용하는 분도 바로 이해할 수 있도록 핵심 흐름만 먼저 보여드립니다."
        >
          <div className="grid gap-3 text-sm text-slate-600">
            <InfoTile label="1단계">
              병변이 잘 보이는 잎 사진을 올립니다.
            </InfoTile>
            <InfoTile label="2단계">
              상위 질병 후보와 신뢰도를 확인합니다.
            </InfoTile>
            <InfoTile label="3단계">
              AI 상담으로 원인과 대응 방법을 이어서 살펴봅니다.
            </InfoTile>
          </div>
        </PageCard>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <PageCard title="진단 결과" description="상위 후보를 함께 보여줘서 더 비교하기 쉽습니다.">
          <div className="space-y-3 text-sm text-slate-600">
            <InfoTile>질병 1순위만 보지 않고 상위 후보를 함께 비교</InfoTile>
            <InfoTile>신뢰도 차이를 바탕으로 해석 힌트 제공</InfoTile>
          </div>
        </PageCard>
        <PageCard title="AI 상담" description="진단 결과를 바탕으로 질문을 이어갈 수 있습니다.">
          <div className="space-y-3 text-sm text-slate-600">
            <InfoTile>증상 원인, 방제 시기, 관리 팁을 이어서 질문</InfoTile>
            <InfoTile>참고 문서와 함께 답변 근거 확인</InfoTile>
          </div>
        </PageCard>
        <PageCard title="문서 기반 운영" description="관리자 문서를 계속 쌓아 상담 품질을 높일 수 있습니다.">
          <div className="space-y-3 text-sm text-slate-600">
            <InfoTile>관리자 문서 등록과 가져오기 지원</InfoTile>
            <InfoTile>URL, PDF, OCR, OpenAI 정리 흐름 연동</InfoTile>
          </div>
        </PageCard>
      </section>
    </div>
  );
}
