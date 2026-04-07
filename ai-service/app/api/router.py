from fastapi import APIRouter

from app.api.routes.chat import router as chat_router
from app.api.routes.document_processing import router as document_processing_router
from app.api.routes.predict import router as predict_router
from app.core.config import settings

api_router = APIRouter(prefix=settings.api_prefix)
api_router.include_router(predict_router, tags=["predict"])
api_router.include_router(chat_router, tags=["chat"])
api_router.include_router(document_processing_router, tags=["document-processing"])
