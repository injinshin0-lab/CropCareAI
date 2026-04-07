from pydantic import BaseModel, Field


class PredictCommand(BaseModel):
    crop_name: str = Field(..., description="Detected or user-selected crop name")
    filename: str = Field(..., description="Uploaded image file name")
    content_type: str = Field(..., description="Uploaded image content type")
    image_bytes: bytes = Field(default=b"", description="Raw uploaded image bytes for model inference")


class PredictCandidate(BaseModel):
    label: str
    confidence: float


class PredictResponse(BaseModel):
    predicted_disease: str
    confidence: float
    top_k: list[PredictCandidate]
    summary: str
    model_version: str
