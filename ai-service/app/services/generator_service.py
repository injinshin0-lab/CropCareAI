from __future__ import annotations

import logging
from textwrap import shorten

from app.core.config import settings
from app.schemas.chat import ChatRequest, ReferenceDocument
from app.services.disease_context import canonicalize_disease_label, extract_question_disease, format_disease_label
from app.services.llm_adapter import BaseLlmAdapter, MockLlmAdapter, OpenAiLlmAdapter

MAX_REFERENCE_DOCS = 4
MAX_REFERENCE_SNIPPET_CHARS = 220
MAX_REFERENCE_CONTEXT_CHARS = 1200

logger = logging.getLogger(__name__)


class GeneratorService:
    def __init__(self, llm_adapter: BaseLlmAdapter | None = None) -> None:
        self.llm_adapter = llm_adapter or self._build_adapter()

    @property
    def mode_name(self) -> str:
        return self.llm_adapter.mode_name

    def resolve_answer(
        self,
        payload: ChatRequest,
        reference_docs: list[ReferenceDocument],
    ) -> tuple[str, str]:
        system_prompt = self._build_system_prompt()
        user_prompt = self._build_user_prompt(payload, reference_docs)

        if self.mode_name != "mock":
            try:
                generated_answer = self.llm_adapter.generate(system_prompt, user_prompt)
                if generated_answer:
                    return generated_answer, self.mode_name
            except Exception as exception:
                logger.warning(
                    "LLM generation failed for mode=%s model=%s. Falling back to rule-based response. reason=%s",
                    self.mode_name,
                    settings.openai_model,
                    exception,
                )

        return self._generate_rule_based_answer(payload, reference_docs), "mock-fallback"

    def generate_answer(
        self,
        payload: ChatRequest,
        reference_docs: list[ReferenceDocument],
    ) -> str:
        answer, _actual_mode = self.resolve_answer(payload, reference_docs)
        return answer

    def _generate_rule_based_answer(
        self,
        payload: ChatRequest,
        reference_docs: list[ReferenceDocument],
    ) -> str:
        crop_name = payload.crop_name
        predicted_disease = format_disease_label(payload.predicted_disease)
        question_disease = extract_question_disease(payload.message)
        question_disease_label = format_disease_label(question_disease) if question_disease else ""
        discussing_alternate_disease = bool(question_disease and question_disease != self._canonicalize(payload.predicted_disease))

        if not reference_docs:
            if discussing_alternate_disease:
                return (
                    f"현재 진단 결과는 {predicted_disease}이지만, 질문에서는 {question_disease_label} 가능성을 함께 확인하고 계십니다. "
                    f"질문: {payload.message} "
                    f"{question_disease_label}를 의심한다면 해당 질병 기준으로 증상 위치, 반점 형태, 습도와 통풍 상태를 먼저 다시 확인해 주세요. "
                    "현재 참고 문서가 충분하지 않아 보수적으로 안내하고 있습니다."
                )
            return (
                f"{crop_name}에서 {predicted_disease}가 의심되는 상황입니다. "
                f"질문: {payload.message} "
                "우선 증상이 퍼지는 범위를 확인하고, 가능한 한 잎이 오래 젖어 있지 않게 관리하며 통풍 상태를 개선해 주세요. "
                f"현재 응답 모드: {settings.rag_mode}."
            )

        lead_document = reference_docs[0]
        reference_titles = ", ".join(document.title for document in reference_docs)
        if discussing_alternate_disease:
            return (
                f"현재 진단 결과는 {predicted_disease}이지만, 이번 질문은 {question_disease_label}를 가정한 대응 방법에 더 가깝습니다. "
                f"가장 관련 있는 참고 문서는 '{lead_document.title}'입니다. "
                f"핵심 내용은 다음과 같습니다: {lead_document.snippet} "
                f"따라서 이번 답변은 {question_disease_label} 가능성을 기준으로 참고해 주세요. "
                f"참고한 문서: {reference_titles}."
            )
        return (
            f"{crop_name}의 현재 진단 결과는 {predicted_disease} 쪽 가능성을 우선 가리키고 있습니다. "
            f"질문과 가장 관련 있는 참고 문서는 '{lead_document.title}'입니다. "
            f"핵심 내용은 다음과 같습니다: {lead_document.snippet} "
            "다음 단계로는 병든 부위 정리, 증상 변화 관찰, 필요 시 관수 방식과 통풍 조건 조정이 좋습니다. "
            f"참고한 문서: {reference_titles}. "
            f"현재 응답 모드: {settings.rag_mode}."
        )

    def _build_system_prompt(self) -> str:
        return (
            "당신은 농업 진단을 돕는 AI 상담사입니다.\n"
            "항상 한국어로 답변하세요.\n"
            "작물 이름, 예측 질병, 참고 문서를 바탕으로 신중하고 실용적으로 답변하세요.\n"
            "사용자 질문에 특정 질병명이 따로 들어 있으면, 현재 진단 결과와 구분해서 해석하세요.\n"
            "질문이 현재 진단 질병이 아닌 다른 질병 가능성을 묻는다면, 그 질병을 우선 설명하되 현재 진단 결과와 다를 수 있음을 짧게 밝혀 주세요.\n"
            "참고 문서가 약하거나 부족하면 그 점을 짧게 밝히고, 과도한 확신 없이 보수적인 다음 조치를 제안하세요.\n"
            "답변은 핵심 요약, 원인/해석, 권장 조치 순으로 간결하게 정리해도 좋습니다."
        )

    def _build_user_prompt(self, payload: ChatRequest, reference_docs: list[ReferenceDocument]) -> str:
        references_block = self._build_reference_context(reference_docs)
        question_disease = extract_question_disease(payload.message)
        prompt = (
            f"작물 이름: {payload.crop_name}\n"
            f"현재 진단 질병: {format_disease_label(payload.predicted_disease)}\n"
            f"사용자 질문에서 별도로 언급한 질병: {format_disease_label(question_disease) if question_disease else '없음'}\n"
            f"진단 ID: {payload.diagnosis_id}\n"
            f"사용자 질문: {payload.message}\n\n"
            "참고 문서:\n"
            f"{references_block}"
        )
        logger.info(
            "Built user prompt crop=%s disease=%s reference_docs=%s prompt_chars=%s",
            payload.crop_name,
            payload.predicted_disease,
            min(len(reference_docs), MAX_REFERENCE_DOCS),
            len(prompt),
        )
        return prompt

    def _build_reference_context(self, reference_docs: list[ReferenceDocument]) -> str:
        if not reference_docs:
            return "- 검색된 참고 문서가 없습니다."

        trimmed_lines: list[str] = []
        total_chars = 0

        for document in reference_docs[:MAX_REFERENCE_DOCS]:
            trimmed_snippet = shorten(
                document.snippet.replace("\n", " ").strip(),
                width=MAX_REFERENCE_SNIPPET_CHARS,
                placeholder="...",
            )
            line = f"- [{document.document_id}] {document.title}: {trimmed_snippet} (출처: {document.source})"
            if total_chars + len(line) > MAX_REFERENCE_CONTEXT_CHARS:
                remaining_chars = MAX_REFERENCE_CONTEXT_CHARS - total_chars
                if remaining_chars <= 0:
                    break
                trimmed_lines.append(shorten(line, width=max(remaining_chars, 20), placeholder="..."))
                break

            trimmed_lines.append(line)
            total_chars += len(line)

        logger.info(
            "Prepared reference context docs_in=%s docs_used=%s context_chars=%s",
            len(reference_docs),
            len(trimmed_lines),
            total_chars,
        )
        return "\n".join(trimmed_lines) or "- 검색된 참고 문서가 없습니다."

    def _canonicalize(self, label: str) -> str:
        return canonicalize_disease_label(label)

    def _build_adapter(self) -> BaseLlmAdapter:
        mode = settings.llm_mode.strip().lower()
        if mode == "openai":
            return OpenAiLlmAdapter()
        return MockLlmAdapter()
