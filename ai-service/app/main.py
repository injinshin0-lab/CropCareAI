import json
import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.api.router import api_router
from app.core.config import settings

logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="CropCare AI mock service scaffold for prediction and RAG chat",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.include_router(api_router)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exception: RequestValidationError):
    body_preview = ""
    try:
        body = await request.body()
        body_preview = body.decode("utf-8", errors="ignore")[:1000]
    except Exception:
        body_preview = "<unavailable>"

    logger.warning(
        "Request validation failed path=%s errors=%s body_preview=%s",
        request.url.path,
        json.dumps(exception.errors(), ensure_ascii=False),
        body_preview,
    )
    return JSONResponse(status_code=422, content={"detail": exception.errors()})


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": settings.app_name}


@app.get("/")
def root() -> dict[str, str]:
    return {
        "service": settings.app_name,
        "docs": "/docs",
        "health": "/health",
    }
