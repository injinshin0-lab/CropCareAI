import logging

from fastapi import APIRouter, HTTPException, Request

from app.schemas.predict import PredictCommand, PredictResponse
from app.services.predict_service import PredictService

router = APIRouter()
predict_service = PredictService()
logger = logging.getLogger(__name__)


@router.post("/predict", response_model=PredictResponse)
async def predict(request: Request) -> PredictResponse:
    form = await request.form()
    crop_name = str(form.get("crop_name") or form.get("cropName") or "").strip()
    upload = form.get("file") or form.get("image")

    logger.info(
        "Received predict request crop_name=%s form_keys=%s upload_type=%s",
        crop_name,
        list(form.keys()),
        type(upload).__name__ if upload is not None else "None",
    )

    if not crop_name:
        raise HTTPException(status_code=422, detail="`crop_name` 또는 `cropName` 값이 필요합니다.")

    if upload is None or not hasattr(upload, "read") or not hasattr(upload, "filename"):
        raise HTTPException(status_code=422, detail="업로드 파일 필드 `file` 이 필요합니다.")

    file = upload
    image_bytes = await file.read()
    command = PredictCommand(
        crop_name=crop_name,
        filename=file.filename or "uploaded-image",
        content_type=file.content_type or "application/octet-stream",
        image_bytes=image_bytes,
    )
    return predict_service.predict(command)
