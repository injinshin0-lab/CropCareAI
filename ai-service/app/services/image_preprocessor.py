from __future__ import annotations

from dataclasses import dataclass
from io import BytesIO


@dataclass(frozen=True)
class PreprocessedImage:
    tensor_like: object
    width: int
    height: int
    color_mode: str
    image_like: object | None = None


class ImagePreprocessor:
    def __init__(self, image_size: int = 224) -> None:
        self.image_size = image_size

    def preprocess_for_pytorch(self, image_bytes: bytes) -> PreprocessedImage:
        """
        Real model integration point for:
        - PIL image decode
        - resize / center crop
        - normalization
        - torch tensor conversion
        - batch dimension creation
        """
        image = self._load_pil_image(image_bytes)
        resized_image = image.resize((self.image_size, self.image_size))
        tensor_like = self._to_pytorch_tensor(resized_image)
        return PreprocessedImage(
            tensor_like=tensor_like,
            width=image.width,
            height=image.height,
            color_mode=image.mode,
            image_like=image,
        )

    def preprocess_for_huggingface(self, image_bytes: bytes) -> PreprocessedImage:
        image = self._load_pil_image(image_bytes)
        return PreprocessedImage(
            tensor_like=None,
            width=image.width,
            height=image.height,
            color_mode=image.mode,
            image_like=image,
        )

    def _load_pil_image(self, image_bytes: bytes):
        if not image_bytes:
            raise ValueError("Image bytes are required for preprocessing.")

        try:
            from PIL import Image
        except ImportError as exception:
            raise RuntimeError(
                "Pillow is required for image preprocessing. Install it before enabling model-backed inference."
            ) from exception

        image = Image.open(BytesIO(image_bytes))
        return image.convert("RGB")

    def _to_pytorch_tensor(self, image):
        try:
            import torch
        except ImportError as exception:
            raise RuntimeError(
                "Pillow 기반 전처리 뒤 텐서 변환을 하려면 PyTorch가 필요합니다."
            ) from exception

        pixels = list(image.getdata())
        tensor = torch.tensor(pixels, dtype=torch.float32)
        tensor = tensor.view(image.height, image.width, 3).permute(2, 0, 1) / 255.0

        mean = torch.tensor([0.485, 0.456, 0.406], dtype=torch.float32).view(3, 1, 1)
        std = torch.tensor([0.229, 0.224, 0.225], dtype=torch.float32).view(3, 1, 1)
        normalized_tensor = (tensor - mean) / std
        return normalized_tensor.unsqueeze(0)
