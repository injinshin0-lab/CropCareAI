import logging

from fastapi import APIRouter

from app.schemas.document_processing import DocumentNormalizationRequest, DocumentNormalizationResponse
from app.services.document_processing_service import DocumentProcessingService

router = APIRouter()
document_processing_service = DocumentProcessingService()
logger = logging.getLogger(__name__)


@router.post("/document-processing/normalize", response_model=DocumentNormalizationResponse)
def normalize_document(payload: DocumentNormalizationRequest) -> DocumentNormalizationResponse:
    logger.info(
        "Received document normalization request title=%s source_type=%s source_path=%s raw_chars=%s",
        payload.title,
        payload.source_type,
        payload.source_path,
        len(payload.raw_content),
    )
    return document_processing_service.normalize(payload)
