from __future__ import annotations

import json
import logging
import re

from app.core.config import settings
from app.schemas.document_processing import (
    DocumentNormalizationRequest,
    DocumentNormalizationResponse,
)
from app.services.generator_service import GeneratorService

logger = logging.getLogger(__name__)

MULTI_SPACE = re.compile(r"\s+")
DISEASE_LABEL_ALIASES = {
    "early blight": "겹무늬병",
    "조기 점무늬병": "겹무늬병",
    "조기 마름병": "겹무늬병",
    "조기 블라이트": "겹무늬병",
    "leaf blight": "잎마름병",
    "septoria leaf spot": "점무늬병",
    "septoria": "점무늬병",
    "powdery mildew": "흰가루병",
    "bacterial spot": "세균성 점무늬병",
}


class DocumentProcessingService:
    def __init__(self, generator_service: GeneratorService | None = None) -> None:
        self.generator_service = generator_service or GeneratorService()

    def normalize(self, payload: DocumentNormalizationRequest) -> DocumentNormalizationResponse:
        fallback = self._build_fallback(payload)

        if self.generator_service.mode_name != "mock":
            try:
                normalized = self._normalize_with_llm(payload)
                if normalized:
                    return normalized
            except Exception as exception:
                logger.warning("Document normalization failed in llm mode=%s reason=%s", self.generator_service.mode_name, exception)

        return fallback

    def _normalize_with_llm(self, payload: DocumentNormalizationRequest) -> DocumentNormalizationResponse:
        system_prompt = (
            "당신은 농업 문서 정리 도우미입니다.\n"
            "항상 한국어로 응답하고, 반드시 JSON만 반환하세요.\n"
            "입력된 문서의 의미를 보존하면서 사람이 읽기 쉬운 본문으로 정리하세요.\n"
            "요약은 2~3문장 이내로 작성하고, 작물명과 질병명을 가능한 경우 추정하세요.\n"
            "질병명은 프로젝트 표준명을 우선 사용하세요. 예: Early Blight=겹무늬병, Leaf Blight=잎마름병, Septoria Leaf Spot=점무늬병.\n"
            "확실하지 않으면 crop_name 또는 disease_name에 빈 문자열을 두세요.\n"
            "JSON 형식:\n"
            "{\n"
            '  "title": "...",\n'
            '  "cleaned_content": "...",\n'
            '  "content_summary": "...",\n'
            '  "crop_name": "...",\n'
            '  "disease_name": "...",\n'
            '  "warnings": ["..."]\n'
            "}"
        )

        raw_content = payload.raw_content.strip()
        if len(raw_content) > 6000:
            raw_content = raw_content[:6000].strip() + "\n...[중략]"

        user_prompt = (
            f"문서 제목: {payload.title or '미입력'}\n"
            f"출처 유형: {payload.source_type or '미입력'}\n"
            f"출처 경로: {payload.source_path or '미입력'}\n"
            f"관리자가 입력한 작물명: {payload.crop_name or '미입력'}\n"
            f"관리자가 입력한 질병명: {payload.disease_name or '미입력'}\n\n"
            "원문 텍스트:\n"
            f"{raw_content}"
        )

        response_text = self.generator_service.llm_adapter.generate(system_prompt, user_prompt)
        parsed = self._parse_json(response_text)
        cleaned_content = self._normalize_imported_content(parsed.get("cleaned_content", ""))

        if not cleaned_content:
            raise RuntimeError("LLM returned empty cleaned_content")

        return DocumentNormalizationResponse(
            title=(parsed.get("title") or payload.title or "가져온 문서").strip(),
            cleaned_content=cleaned_content,
            content_summary=(parsed.get("content_summary") or self._summarize(cleaned_content)).strip(),
            crop_name=(parsed.get("crop_name") or payload.crop_name or self._infer_crop_name(payload.title, cleaned_content)).strip(),
            disease_name=self._canonicalize_disease_name(
                (parsed.get("disease_name") or payload.disease_name or self._infer_disease_name(payload.title, cleaned_content)).strip()
            ),
            warnings=[warning for warning in parsed.get("warnings", []) if isinstance(warning, str) and warning.strip()],
            normalization_mode=f"{settings.llm_mode}-llm",
        )

    def _build_fallback(self, payload: DocumentNormalizationRequest) -> DocumentNormalizationResponse:
        cleaned_content = self._normalize_imported_content(payload.raw_content)
        return DocumentNormalizationResponse(
            title=(payload.title or "가져온 문서").strip(),
            cleaned_content=cleaned_content,
            content_summary=self._summarize(cleaned_content),
            crop_name=(payload.crop_name or self._infer_crop_name(payload.title, cleaned_content)).strip(),
            disease_name=self._canonicalize_disease_name(
                (payload.disease_name or self._infer_disease_name(payload.title, cleaned_content)).strip()
            ),
            warnings=[],
            normalization_mode="rule-based-fallback",
        )

    def _parse_json(self, text: str) -> dict:
        normalized = text.strip()
        if normalized.startswith("```"):
            normalized = normalized.strip("`")
            if normalized.startswith("json"):
                normalized = normalized[4:].strip()

        start = normalized.find("{")
        end = normalized.rfind("}")
        if start >= 0 and end > start:
            normalized = normalized[start:end + 1]

        parsed = json.loads(normalized)
        if not isinstance(parsed, dict):
            raise RuntimeError("LLM response is not a JSON object")
        return parsed

    def _normalize_imported_content(self, value: str) -> str:
        if not value or not value.strip():
            return ""

        normalized_newlines = value.replace("\r\n", "\n").replace("\r", "\n")
        paragraphs: list[str] = []
        current: list[str] = []

        for line in normalized_newlines.split("\n"):
            cleaned = MULTI_SPACE.sub(" ", line.strip()).strip()
            if not cleaned:
                if current:
                    paragraphs.append(" ".join(current))
                    current = []
                continue
            current.append(cleaned)

        if current:
            paragraphs.append(" ".join(current))

        return "\n\n".join(paragraphs).strip()

    def _summarize(self, content: str) -> str:
        single_line = content.replace("\n", " ").strip()
        if len(single_line) <= 220:
            return single_line
        sentences = re.split(r"(?<=[.!?다요])\s+", single_line)
        summary_parts: list[str] = []
        for sentence in sentences:
            trimmed = sentence.strip()
            if not trimmed:
                continue
            summary_parts.append(trimmed)
            candidate = " ".join(summary_parts)
            if len(candidate) >= 180:
                return candidate[:220].strip() + ("..." if len(candidate) > 220 else "")
        return single_line[:220].strip() + "..."

    def _infer_crop_name(self, title: str, content: str) -> str:
        haystack = f"{title}\n{content}".lower()
        if "tomato" in haystack or "토마토" in haystack:
            return "토마토"
        if "pepper" in haystack or "고추" in haystack:
            return "고추"
        if "strawberry" in haystack or "딸기" in haystack:
            return "딸기"
        if "apple" in haystack or "사과" in haystack:
            return "사과"
        return "미분류 작물"

    def _infer_disease_name(self, title: str, content: str) -> str:
        haystack = f"{title}\n{content}".lower()
        if "early blight" in haystack or "겹무늬병" in haystack:
            return "겹무늬병"
        if "leaf blight" in haystack or "잎마름병" in haystack:
            return "잎마름병"
        if "septoria leaf spot" in haystack or "점무늬병" in haystack:
            return "점무늬병"
        if "powdery mildew" in haystack or "흰가루병" in haystack:
            return "흰가루병"
        if "bacterial spot" in haystack or "세균성 점무늬병" in haystack:
            return "세균성 점무늬병"
        return "미분류 질병"

    def _canonicalize_disease_name(self, disease_name: str) -> str:
        lowered = disease_name.strip().lower()
        return DISEASE_LABEL_ALIASES.get(lowered, disease_name)
