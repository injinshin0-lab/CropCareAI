from app.schemas.predict import PredictCandidate, PredictCommand, PredictResponse
from app.services.classifier_service import ClassificationResult, ImageClassifierService


class PredictService:
    def __init__(self, classifier_service: ImageClassifierService | None = None) -> None:
        self.classifier_service = classifier_service or ImageClassifierService()

    def predict(self, command: PredictCommand) -> PredictResponse:
        inference_command = self._build_inference_command(command)
        result = self.classifier_service.classify(inference_command)
        return self._to_response(result)

    def _build_inference_command(self, command: PredictCommand) -> PredictCommand:
        return PredictCommand(
            crop_name=command.crop_name.strip(),
            filename=command.filename,
            content_type=command.content_type,
            image_bytes=command.image_bytes,
        )

    def _to_response(self, result: ClassificationResult) -> PredictResponse:
        top_k = self._normalize_top_k(result.top_k)
        return PredictResponse(
            predicted_disease=result.predicted_label,
            confidence=result.confidence,
            top_k=top_k,
            summary=result.summary,
            model_version=result.model_version,
        )

    def _normalize_top_k(self, top_k: list[PredictCandidate]) -> list[PredictCandidate]:
        normalized = [
            PredictCandidate(
                label=candidate.label.strip(),
                confidence=max(0.0, min(1.0, candidate.confidence)),
            )
            for candidate in top_k
            if candidate.label.strip()
        ]
        return sorted(normalized, key=lambda candidate: candidate.confidence, reverse=True)
