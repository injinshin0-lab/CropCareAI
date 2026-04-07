from __future__ import annotations

import json
from pathlib import Path
from abc import ABC, abstractmethod
from dataclasses import dataclass
import logging

from app.core.config import settings
from app.schemas.predict import PredictCandidate, PredictCommand
from app.services.image_preprocessor import ImagePreprocessor

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class ClassificationResult:
    predicted_label: str
    confidence: float
    top_k: list[PredictCandidate]
    model_version: str
    summary: str


class BaseClassifierBackend(ABC):
    @abstractmethod
    def classify(self, command: PredictCommand) -> ClassificationResult:
        raise NotImplementedError


class MockClassifierBackend(BaseClassifierBackend):
    def classify(self, command: PredictCommand) -> ClassificationResult:
        top_k = [
            PredictCandidate(label="잎마름병", confidence=0.84),
            PredictCandidate(label="흰가루병", confidence=0.10),
            PredictCandidate(label="세균성 점무늬병", confidence=0.06),
        ]
        return ClassificationResult(
            predicted_label=top_k[0].label,
            confidence=top_k[0].confidence,
            top_k=top_k,
            model_version="mock-classifier-v1",
            summary=(
                f"{command.crop_name} 작물에 대해 {command.filename} 파일을 사용한 예시 진단 결과입니다. "
                "실제 모델을 연결할 준비가 되면 MockClassifierBackend를 실제 분류기로 교체하세요."
            ),
        )


class PlaceholderModelBackend(BaseClassifierBackend):
    def __init__(self, framework_name: str) -> None:
        self.framework_name = framework_name
        self._model_handle: object | None = None

    def classify(self, command: PredictCommand) -> ClassificationResult:
        self._ensure_model_loaded()
        top_k = self._placeholder_top_k(command)
        return ClassificationResult(
            predicted_label=top_k[0].label,
            confidence=top_k[0].confidence,
            top_k=top_k,
            model_version=f"{self.framework_name}-placeholder-v1",
            summary=(
                f"{command.crop_name}에 대한 {self.framework_name} 플레이스홀더 추론입니다. "
                f"모델 경로: {settings.classifier_model_path or '미설정'}. "
                "이 위치에 실제 전처리, 텐서 변환, model.forward/predict 로직을 구현하면 됩니다."
            ),
        )

    def _ensure_model_loaded(self) -> None:
        if self._model_handle is None:
            self._model_handle = self._load_model()

    def _load_model(self) -> dict[str, str]:
        return {
            "framework": self.framework_name,
            "model_path": settings.classifier_model_path,
            "labels_path": settings.classifier_labels_path,
            "device": settings.classifier_device,
        }

    def _placeholder_top_k(self, command: PredictCommand) -> list[PredictCandidate]:
        signal = abs(hash((self.framework_name, command.crop_name, command.filename)))
        variants = [
            ("잎마름병", 0.78 + (signal % 7) / 100),
            ("흰가루병", 0.14),
            ("세균성 점무늬병", 0.08),
        ]
        return [
            PredictCandidate(label=label, confidence=confidence)
            for label, confidence in variants
        ]


class PyTorchClassifierBackend(PlaceholderModelBackend):
    def __init__(self) -> None:
        super().__init__("pytorch")
        self.preprocessor = ImagePreprocessor()
        self._labels: list[str] | None = None
        self._torch = None
        self._transformers_mode = False
        self._hf_processor = None

    def classify(self, command: PredictCommand) -> ClassificationResult:
        self._ensure_model_loaded()
        if self._transformers_mode:
            input_batch = self.preprocessor.preprocess_for_huggingface(command.image_bytes)
            labels = self._load_labels()
            top_k = self._predict_top_k_transformers(input_batch.image_like, labels)
        else:
            input_batch = self.preprocessor.preprocess_for_pytorch(command.image_bytes)
            labels = self._load_labels()
            top_k = self._predict_top_k(input_batch.tensor_like, labels)

        return ClassificationResult(
            predicted_label=top_k[0].label,
            confidence=top_k[0].confidence,
            top_k=top_k,
            model_version=self._build_model_version(),
            summary=(
                f"{command.crop_name}에 대한 {self.framework_name} 추론이 실행되었습니다. "
                f"모델 경로: {settings.classifier_model_path or settings.classifier_hf_model_id or '미설정'}. "
                f"라벨 경로: {settings.classifier_labels_path or '기본 라벨'}. "
                f"입력 이미지: {input_batch.width}x{input_batch.height} {input_batch.color_mode}."
            ),
        )

    def _load_model(self):
        if settings.classifier_hf_model_id:
            return self._load_huggingface_model()

        if not settings.classifier_model_path:
            raise RuntimeError("PyTorch 분류 모드를 사용하려면 CLASSIFIER_MODEL_PATH가 설정되어야 합니다.")

        try:
            import torch
        except ImportError as exception:
            raise RuntimeError(
                "CLASSIFIER_MODE=pytorch를 사용하려면 PyTorch가 필요합니다. torch를 설치한 뒤 이 백엔드를 활성화해 주세요."
            ) from exception
        self._torch = torch

        map_location = settings.classifier_device or "cpu"

        # Model load point for a TorchScript artifact:
        if settings.classifier_scripted:
            model = torch.jit.load(settings.classifier_model_path, map_location=map_location)
        else:
            # Model load point for a stateful/model object artifact:
            # Replace this with project-specific model class construction and state_dict loading if needed.
            model = torch.load(settings.classifier_model_path, map_location=map_location)

        if hasattr(model, "eval"):
            model.eval()
        return model

    def _load_huggingface_model(self):
        try:
            import torch
            from transformers import AutoImageProcessor, AutoModelForImageClassification
            from huggingface_hub import try_to_load_from_cache
        except ImportError as exception:
            raise RuntimeError(
                "Hugging Face PyTorch 모델을 사용하려면 torch, transformers, pillow가 필요합니다."
            ) from exception

        self._torch = torch
        self._transformers_mode = True
        model_id = settings.classifier_hf_model_id.strip()
        local_only = all(
            try_to_load_from_cache(model_id, filename) is not None
            for filename in ("config.json", "preprocessor_config.json")
        )
        self._hf_processor = AutoImageProcessor.from_pretrained(model_id, local_files_only=local_only)
        model = AutoModelForImageClassification.from_pretrained(model_id, local_files_only=local_only)
        model.to(settings.classifier_device or "cpu")
        model.eval()

        config = getattr(model, "config", None)
        id2label = getattr(config, "id2label", None)
        if isinstance(id2label, dict) and id2label:
            self._labels = [
                str(value).strip()
                for _key, value in sorted(id2label.items(), key=lambda item: int(item[0]))
                if str(value).strip()
            ]

        logger.info(
            "Loaded Hugging Face classifier model_id=%s labels=%s device=%s local_only=%s",
            model_id,
            len(self._labels or []),
            settings.classifier_device or "cpu",
            local_only,
        )
        return model

    def _load_labels(self) -> list[str]:
        if self._labels is not None:
            return self._labels

        if not settings.classifier_labels_path:
            self._labels = ["잎마름병", "흰가루병", "세균성 점무늬병"]
            return self._labels

        labels_path = Path(settings.classifier_labels_path)
        if not labels_path.exists():
            raise RuntimeError("CLASSIFIER_LABELS_PATH 파일을 찾을 수 없습니다.")

        if labels_path.suffix.lower() == ".json":
            with labels_path.open("r", encoding="utf-8") as label_file:
                loaded = json.load(label_file)
            if isinstance(loaded, list):
                self._labels = [str(item).strip() for item in loaded if str(item).strip()]
            elif isinstance(loaded, dict):
                self._labels = [str(value).strip() for _key, value in sorted(loaded.items(), key=lambda item: int(item[0])) if str(value).strip()]
            else:
                raise RuntimeError("CLASSIFIER_LABELS_PATH JSON 형식이 올바르지 않습니다.")
        else:
            with labels_path.open("r", encoding="utf-8") as label_file:
                self._labels = [line.strip() for line in label_file.readlines() if line.strip()]

        if not self._labels:
            raise RuntimeError("CLASSIFIER_LABELS_PATH에서 라벨을 불러오지 못했습니다.")
        return self._labels

    def _predict_top_k(self, input_tensor, labels: list[str]) -> list[PredictCandidate]:
        if self._torch is None:
            raise RuntimeError("PyTorch 런타임이 초기화되지 않았습니다.")

        model_input = input_tensor.to(settings.classifier_device or "cpu")
        with self._torch.no_grad():
            raw_output = self._model_handle(model_input)

        logits = self._extract_logits(raw_output)
        if logits.ndim == 1:
            logits = logits.unsqueeze(0)
        if logits.ndim != 2:
            raise RuntimeError("모델 출력 logits 차원이 예상과 다릅니다.")

        probabilities = self._torch.softmax(logits, dim=-1)[0]
        top_k_count = min(3, probabilities.shape[0], len(labels))
        if top_k_count == 0:
            raise RuntimeError("예측 가능한 라벨이 없습니다.")

        top_probs, top_indices = self._torch.topk(probabilities, k=top_k_count)
        return [
            PredictCandidate(
                label=labels[index.item()],
                confidence=round(float(probability.item()), 6),
            )
            for probability, index in zip(top_probs, top_indices)
        ]

    def _predict_top_k_transformers(self, image, labels: list[str]) -> list[PredictCandidate]:
        if self._torch is None or self._hf_processor is None:
            raise RuntimeError("Hugging Face PyTorch 런타임이 초기화되지 않았습니다.")

        encoded = self._hf_processor(
            images=image,
            return_tensors="pt",
            input_data_format="channels_last",
        )
        encoded = {
            key: value.to(settings.classifier_device or "cpu")
            for key, value in encoded.items()
        }

        with self._torch.no_grad():
            raw_output = self._model_handle(**encoded)

        logits = self._extract_logits(raw_output)
        if logits.ndim == 1:
            logits = logits.unsqueeze(0)
        probabilities = self._torch.softmax(logits, dim=-1)[0]
        top_k_count = min(3, probabilities.shape[0], len(labels))
        if top_k_count == 0:
            raise RuntimeError("예측 가능한 라벨이 없습니다.")

        top_probs, top_indices = self._torch.topk(probabilities, k=top_k_count)
        return [
            PredictCandidate(
                label=labels[index.item()],
                confidence=round(float(probability.item()), 6),
            )
            for probability, index in zip(top_probs, top_indices)
        ]

    def _extract_logits(self, raw_output):
        if self._torch is None:
            raise RuntimeError("PyTorch 런타임이 초기화되지 않았습니다.")

        if isinstance(raw_output, self._torch.Tensor):
            return raw_output

        if isinstance(raw_output, (list, tuple)) and raw_output:
            first_tensor = raw_output[0]
            if isinstance(first_tensor, self._torch.Tensor):
                return first_tensor

        if isinstance(raw_output, dict):
            for key in ("logits", "output", "outputs", "predictions"):
                value = raw_output.get(key)
                if isinstance(value, self._torch.Tensor):
                    return value

        raise RuntimeError(
            "모델 출력에서 logits 텐서를 찾지 못했습니다. Tensor, tuple/list[Tensor], dict['logits'] 형식을 사용해 주세요."
        )

    def _build_model_version(self) -> str:
        if settings.classifier_hf_model_id:
            return f"{settings.classifier_hf_model_id}@hf"
        return f"{self.framework_name}-classifier-v1"


class TensorFlowClassifierBackend(PlaceholderModelBackend):
    def __init__(self) -> None:
        super().__init__("tensorflow")


class ImageClassifierService:
    def __init__(self, backend: BaseClassifierBackend | None = None) -> None:
        self.backend = backend or self._build_backend()
        self.fallback_backend = MockClassifierBackend()

    def classify(self, command: PredictCommand) -> ClassificationResult:
        try:
            return self.backend.classify(command)
        except Exception as exception:
            logger.warning(
                "Classifier backend failed mode=%s model_path=%s hf_model_id=%s reason=%s. Falling back to mock.",
                settings.classifier_mode,
                settings.classifier_model_path,
                settings.classifier_hf_model_id,
                exception,
            )
            return self.fallback_backend.classify(command)

    def _build_backend(self) -> BaseClassifierBackend:
        mode = settings.classifier_mode.strip().lower()
        if mode == "pytorch":
            return PyTorchClassifierBackend()
        if mode == "tensorflow":
            return TensorFlowClassifierBackend()
        return MockClassifierBackend()
