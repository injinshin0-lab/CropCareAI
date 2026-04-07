from __future__ import annotations

import re
from dataclasses import dataclass

from app.core.config import settings
from app.schemas.chat import ChatRequest, KnowledgeDocument, ReferenceDocument
from app.services.disease_context import canonicalize_disease_label, extract_question_disease


@dataclass
class ScoredChunk:
    text: str
    score: float


class RetrieverService:
    def retrieve(self, payload: ChatRequest, limit: int = 3) -> list[ReferenceDocument]:
        question_disease = extract_question_disease(payload.message)
        scored_documents = [
            (document, *self._score_document(document, payload, question_disease))
            for document in payload.knowledge_documents
        ]
        ranked_documents = sorted(scored_documents, key=lambda item: item[1], reverse=True)

        selected_documents = [(document, score, matched_by, best_chunk) for document, score, matched_by, best_chunk in ranked_documents if score > 0][:limit]
        if not selected_documents:
            selected_documents = [(document, score, matched_by, best_chunk) for document, score, matched_by, best_chunk in ranked_documents[:limit]]

        return [
            self._to_reference_document(document, score, matched_by, best_chunk)
            for document, score, matched_by, best_chunk in selected_documents
        ]

    def _score_document(self, document: KnowledgeDocument, payload: ChatRequest, question_disease: str) -> tuple[float, str, ScoredChunk]:
        score = 0.0
        document_disease = canonicalize_disease_label(document.disease_name)
        predicted_disease = canonicalize_disease_label(payload.predicted_disease)
        matched_by = "general"

        if document.crop_name.strip().lower() == payload.crop_name.strip().lower():
            score += 10.0
        if document_disease == predicted_disease:
            score += 15.0
            matched_by = "current_diagnosis"
        if question_disease and document_disease == question_disease:
            score += 22.0
            matched_by = "question_disease"

        haystack = " ".join(
            [
                document.title,
                document.content_summary,
                document.content,
                document.crop_name,
                document.disease_name,
            ]
        ).lower()

        for token in self._tokenize(payload.message):
            if token in haystack:
                score += 2.0

        if predicted_disease and predicted_disease in haystack:
            score += 3.0
        if question_disease and question_disease in haystack:
            score += 6.0
            matched_by = "question_disease" if matched_by == "general" else matched_by
        if payload.crop_name.strip().lower() in haystack:
            score += 2.0

        best_chunk = self._find_best_chunk(document, payload, question_disease)
        score += best_chunk.score

        if matched_by == "general" and score > 0:
            matched_by = "keyword_context"
        return score, matched_by, best_chunk

    def _to_reference_document(self, document: KnowledgeDocument, relevance_score: float, matched_by: str, best_chunk: ScoredChunk) -> ReferenceDocument:
        snippet_source = best_chunk.text or document.content_summary.strip() or document.content.strip()
        snippet = self._localize_snippet(snippet_source[:220])
        return ReferenceDocument(
            document_id=document.document_id,
            title=self._localize_title(document.title),
            snippet=snippet,
            source=self._localize_source(document.source_path or document.source_type or settings.rag_mode),
            source_url=self._resolve_source_url(document),
            matched_by=self._localize_matched_by(matched_by),
            relevance_score=round(relevance_score, 2),
        )

    def _tokenize(self, text: str) -> list[str]:
        return [token for token in re.split(r"[^a-zA-Z0-9가-힣]+", text.lower()) if len(token) >= 2]

    def _chunk_document(self, document: KnowledgeDocument, chunk_size: int = 260, overlap: int = 60) -> list[str]:
        normalized = re.sub(r"\s+", " ", document.content.strip())
        if not normalized:
            return [document.content_summary.strip()] if document.content_summary.strip() else []

        if len(normalized) <= chunk_size:
            return [normalized]

        chunks: list[str] = []
        start = 0
        while start < len(normalized):
            end = min(len(normalized), start + chunk_size)
            chunk = normalized[start:end].strip()
            if chunk:
                chunks.append(chunk)
            if end == len(normalized):
                break
            start = max(0, end - overlap)
        return chunks

    def _find_best_chunk(
            self,
            document: KnowledgeDocument,
            payload: ChatRequest | None,
            question_disease: str | None,
    ) -> ScoredChunk:
        chunks = self._chunk_document(document)
        if not chunks:
            fallback_text = document.content_summary.strip() or document.content.strip()
            return ScoredChunk(text=fallback_text, score=0.0)

        if payload is None:
            return ScoredChunk(text=chunks[0], score=0.0)

        predicted_disease = canonicalize_disease_label(payload.predicted_disease)
        crop_name = payload.crop_name.strip().lower()
        question_tokens = self._tokenize(payload.message)
        best_chunk = ScoredChunk(text=chunks[0], score=0.0)

        for chunk in chunks:
            chunk_lower = chunk.lower()
            score = 0.0
            for token in question_tokens:
                if token in chunk_lower:
                    score += 2.5
            if crop_name and crop_name in chunk_lower:
                score += 1.5
            if predicted_disease and predicted_disease in chunk_lower:
                score += 3.0
            if question_disease and question_disease in chunk_lower:
                score += 5.0
            if score > best_chunk.score:
                best_chunk = ScoredChunk(text=chunk, score=score)

        return best_chunk

    def _localize_title(self, title: str) -> str:
        replacements = {
            "Tomato Leaf Blight Guide": "토마토 잎마름병 안내",
            "Tomato Early Blight Guide": "토마토 겹무늬병 안내",
            "Tomato Septoria Leaf Spot Guide": "토마토 점무늬병 안내",
            "Humidity Management Notes": "습도 관리 메모",
            "Tomato Disease Prevention": "토마토 병해 예방 가이드",
            "General Crop Care Guide": "작물 기본 관리 안내",
        }
        return replacements.get(title, title)

    def _localize_snippet(self, snippet: str) -> str:
        replacements = {
            "Blight risk rises with humidity and leaf wetness.": "습도와 잎 표면의 수분이 많아지면 병 발생 위험이 높아집니다.",
            "Favor morning irrigation and canopy ventilation.": "가능하면 아침에 관수하고 수관 내부 통풍을 확보해 주세요.",
            "Mock knowledge content for early scaffold.": "초기 구조 확인을 위한 예시 지식 문서입니다.",
            "Foundational knowledge for tomato leaf blight": "토마토 잎마름병에 대한 기본 참고 문서",
            "Early blight often shows concentric brown lesions.": "겹무늬병은 갈색 동심원 무늬 반점이 나타나는 경우가 많습니다.",
            "Septoria leaf spot causes many small round spots.": "점무늬병은 작은 둥근 반점이 많이 생기는 경향이 있습니다.",
        }
        return replacements.get(snippet, snippet)

    def _localize_source(self, source: str) -> str:
        replacements = {
            "MANUAL": "수동 등록",
            "mock": "예시 문서",
            "legacy": "기존 문서",
            "seed/manual": "기본 제공 문서",
        }
        return replacements.get(source, source)

    def _resolve_source_url(self, document: KnowledgeDocument) -> str:
        if document.source_path.startswith("http://") or document.source_path.startswith("https://"):
            return document.source_path
        if document.document_id.isdigit():
            return f"/knowledge-docs/{document.document_id}"
        return ""

    def _localize_matched_by(self, matched_by: str) -> str:
        replacements = {
            "question_disease": "질문에서 언급한 질병 기준",
            "current_diagnosis": "현재 진단 결과 기준",
            "keyword_context": "질문 문맥 기준",
            "general": "일반 참고",
        }
        return replacements.get(matched_by, matched_by)
