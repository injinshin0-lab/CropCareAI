from app.core.config import settings
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.generator_service import GeneratorService
from app.services.retriever_service import RetrieverService


class ChatService:
    def __init__(
        self,
        retriever_service: RetrieverService | None = None,
        generator_service: GeneratorService | None = None,
    ) -> None:
        self.retriever_service = retriever_service or RetrieverService()
        self.generator_service = generator_service or GeneratorService()

    def answer(self, payload: ChatRequest) -> ChatResponse:
        reference_docs = self.retriever_service.retrieve(payload)
        answer, actual_generator_mode = self.generator_service.resolve_answer(
            payload=payload,
            reference_docs=reference_docs,
        )
        return ChatResponse(
            answer=answer,
            reference_docs=reference_docs,
            retrieval_mode=f"{settings.rag_mode}-knowledge-doc-retriever",
            generator_mode=f"{settings.llm_mode}-{actual_generator_mode}-generator",
        )
