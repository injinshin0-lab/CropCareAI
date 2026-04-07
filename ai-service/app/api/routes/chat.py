import logging

from fastapi import APIRouter

from app.schemas.chat import ChatRequest, ChatResponse
from app.services.chat_service import ChatService

router = APIRouter()
chat_service = ChatService()
logger = logging.getLogger(__name__)


@router.post("/chat", response_model=ChatResponse)
def chat(payload: ChatRequest) -> ChatResponse:
    logger.info(
        "Received chat request session_id=%s diagnosis_id=%s crop_name=%s predicted_disease=%s knowledge_documents=%s",
        payload.session_id,
        payload.diagnosis_id,
        payload.crop_name,
        payload.predicted_disease,
        len(payload.knowledge_documents),
    )
    return chat_service.answer(payload)
