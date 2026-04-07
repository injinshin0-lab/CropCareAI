from __future__ import annotations

import re

DISEASE_ALIASES: dict[str, tuple[str, ...]] = {
    "leaf blight": ("leaf blight", "잎마름병", "late blight", "역병"),
    "early blight": ("early blight", "겹무늬병"),
    "powdery mildew": ("powdery mildew", "흰가루병"),
    "bacterial spot": ("bacterial spot", "세균성 점무늬병"),
    "septoria leaf spot": ("septoria leaf spot", "점무늬병"),
    "anthracnose": ("anthracnose", "탄저병"),
    "leaf curl": ("leaf curl", "잎말림병"),
    "downy mildew": ("downy mildew", "노균병"),
    "angular leaf spot": ("angular leaf spot", "점각반점병"),
    "leaf mold": ("leaf mold", "잎곰팡이병"),
    "target spot": ("target spot", "표적무늬병"),
    "tomato mosaic virus": ("tomato mosaic virus", "토마토 모자이크바이러스병"),
    "tomato yellow leaf curl virus": ("tomato yellow leaf curl virus", "황화잎말림바이러스병", "토마토 황화잎말림바이러스병"),
    "two-spotted spider mite": ("two-spotted spider mite", "응애", "응애 피해"),
    "healthy": ("healthy", "정상", "건강"),
}

DISPLAY_LABELS: dict[str, str] = {
    "leaf blight": "잎마름병(Leaf Blight)",
    "early blight": "겹무늬병(Early Blight)",
    "powdery mildew": "흰가루병(Powdery Mildew)",
    "bacterial spot": "세균성 점무늬병(Bacterial Spot)",
    "septoria leaf spot": "점무늬병(Septoria Leaf Spot)",
    "anthracnose": "탄저병(Anthracnose)",
    "leaf curl": "잎말림병(Leaf Curl)",
    "downy mildew": "노균병(Downy Mildew)",
    "angular leaf spot": "점각반점병(Angular Leaf Spot)",
    "leaf mold": "잎곰팡이병(Leaf Mold)",
    "target spot": "표적무늬병(Target Spot)",
    "tomato mosaic virus": "토마토 모자이크바이러스병(Tomato Mosaic Virus)",
    "tomato yellow leaf curl virus": "토마토 황화잎말림바이러스병(Tomato Yellow Leaf Curl Virus)",
    "two-spotted spider mite": "응애 피해(Two-Spotted Spider Mite)",
    "healthy": "건강한 잎(Healthy)",
}


def canonicalize_disease_label(label: str) -> str:
    normalized = normalize_text(label)
    if not normalized:
        return ""

    for canonical, aliases in DISEASE_ALIASES.items():
        if normalized == canonical or normalized in aliases:
            return canonical
        if normalized.startswith("a tomato leaf with "):
            suffix = normalized.removeprefix("a tomato leaf with ").strip()
            if suffix == canonical or suffix in aliases:
                return canonical
        if normalized.startswith("a healthy tomato leaf") and canonical == "healthy":
            return canonical

    return normalized


def extract_question_disease(message: str) -> str:
    normalized_message = normalize_text(message)
    if not normalized_message:
        return ""

    matched: list[tuple[int, str]] = []
    for canonical, aliases in DISEASE_ALIASES.items():
        for alias in aliases:
            position = normalized_message.find(alias)
            if position >= 0:
                matched.append((position, canonical))
                break

    if not matched:
        return ""

    matched.sort(key=lambda item: item[0])
    return matched[0][1]


def format_disease_label(label: str) -> str:
    canonical = canonicalize_disease_label(label)
    if not canonical:
        return label
    return DISPLAY_LABELS.get(canonical, label)


def normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip().lower())
