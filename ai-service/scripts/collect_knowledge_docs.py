from __future__ import annotations

import argparse
import json
import re
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup
from pypdf import PdfReader


ROOT_DIR = Path(__file__).resolve().parents[2]
DEFAULT_MANIFEST = ROOT_DIR / "ai-service" / "data" / "knowledge-ingestion" / "manifest.example.json"
DEFAULT_OUTPUT = ROOT_DIR / "ai-service" / "data" / "knowledge-ingestion" / "normalized"

CROP_KEYWORDS = {
    "tomato": "토마토",
    "토마토": "토마토",
    "pepper": "고추",
    "고추": "고추",
    "strawberry": "딸기",
    "딸기": "딸기",
    "apple": "사과",
    "사과": "사과",
}

DISEASE_KEYWORDS = {
    "leaf blight": "잎마름병",
    "early blight": "겹무늬병",
    "septoria leaf spot": "점무늬병",
    "powdery mildew": "흰가루병",
    "bacterial spot": "세균성 점무늬병",
    "yellow leaf curl virus": "황화잎말림바이러스병",
    "잎마름병": "잎마름병",
    "겹무늬병": "겹무늬병",
    "점무늬병": "점무늬병",
    "흰가루병": "흰가루병",
    "세균성 점무늬병": "세균성 점무늬병",
    "황화잎말림바이러스병": "황화잎말림바이러스병",
}


@dataclass
class SourceDocument:
    source_type: str
    source_path: str
    title: str | None = None
    crop_name: str | None = None
    disease_name: str | None = None


@dataclass
class NormalizedKnowledgeDocument:
    crop_name: str
    disease_name: str
    title: str
    content: str
    content_summary: str
    source_type: str
    source_path: str


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Collect external knowledge docs and normalize them for CropCare knowledge_document import.",
    )
    parser.add_argument(
        "--manifest",
        type=Path,
        default=DEFAULT_MANIFEST,
        help="Path to a JSON manifest file describing the sources to ingest.",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_OUTPUT,
        help="Directory where normalized JSON files will be written.",
    )
    return parser.parse_args()


def load_manifest(path: Path) -> list[SourceDocument]:
    raw_items = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(raw_items, list):
        raise ValueError("Manifest must contain a top-level JSON array.")
    return [SourceDocument(**item) for item in raw_items]


def extract_text(document: SourceDocument) -> tuple[str, str]:
    source_type = document.source_type.upper()
    if source_type == "WEB":
        return extract_web_text(document)
    if source_type == "PDF":
        return extract_pdf_text(document)
    if source_type == "TEXT":
        return extract_text_file(document)
    raise ValueError(f"Unsupported source_type: {document.source_type}")


def extract_web_text(document: SourceDocument) -> tuple[str, str]:
    response = requests.get(document.source_path, timeout=15)
    response.raise_for_status()
    soup = BeautifulSoup(response.text, "html.parser")

    for tag_name in ("script", "style", "noscript"):
        for tag in soup.find_all(tag_name):
            tag.decompose()

    title = document.title or (soup.title.string.strip() if soup.title and soup.title.string else infer_title_from_url(document.source_path))
    texts = [node.get_text(" ", strip=True) for node in soup.find_all(["h1", "h2", "h3", "p", "li"])]
    content = "\n".join(filter(None, texts))
    return title, normalize_text(content)


def extract_pdf_text(document: SourceDocument) -> tuple[str, str]:
    pdf_path = resolve_source_path(document.source_path)
    reader = PdfReader(str(pdf_path))
    chunks: list[str] = []
    for page in reader.pages:
        page_text = page.extract_text() or ""
        if page_text.strip():
            chunks.append(page_text)
    title = document.title or pdf_path.stem.replace("_", " ").replace("-", " ").strip()
    return title, normalize_text("\n".join(chunks))


def extract_text_file(document: SourceDocument) -> tuple[str, str]:
    text_path = resolve_source_path(document.source_path)
    title = document.title or text_path.stem.replace("_", " ").replace("-", " ").strip()
    return title, normalize_text(text_path.read_text(encoding="utf-8"))


def resolve_source_path(value: str) -> Path:
    path = Path(value)
    if path.is_absolute():
        return path
    return ROOT_DIR / value


def normalize_text(value: str) -> str:
    compact = re.sub(r"\r\n?", "\n", value)
    compact = re.sub(r"[ \t]+", " ", compact)
    compact = re.sub(r"\n{3,}", "\n\n", compact)
    return compact.strip()


def build_summary(content: str, max_length: int = 220) -> str:
    sentence_candidates = re.split(r"(?<=[.!?다])\s+", content)
    summary = " ".join(part.strip() for part in sentence_candidates[:2] if part.strip())
    if not summary:
        summary = content[:max_length]
    if len(summary) > max_length:
        return summary[: max_length - 1].rstrip() + "…"
    return summary


def infer_crop_name(title: str, content: str, fallback: str | None) -> str:
    if fallback:
        return fallback
    search_space = f"{title}\n{content}".lower()
    for keyword, crop_name in CROP_KEYWORDS.items():
        if keyword in search_space:
            return crop_name
    return "미분류 작물"


def infer_disease_name(title: str, content: str, fallback: str | None) -> str:
    if fallback:
        return fallback
    search_space = f"{title}\n{content}".lower()
    for keyword, disease_name in DISEASE_KEYWORDS.items():
        if keyword in search_space:
            return disease_name
    return "미분류 질병"


def infer_title_from_url(url: str) -> str:
    parsed = urlparse(url)
    tail = parsed.path.rstrip("/").split("/")[-1] or parsed.netloc
    cleaned = tail.replace("-", " ").replace("_", " ").strip()
    return cleaned or "수집 문서"


def slugify(value: str) -> str:
    lowered = value.lower()
    slug = re.sub(r"[^a-z0-9가-힣]+", "-", lowered)
    return slug.strip("-") or "knowledge-doc"


def normalize_document(document: SourceDocument) -> NormalizedKnowledgeDocument:
    title, content = extract_text(document)
    crop_name = infer_crop_name(title, content, document.crop_name)
    disease_name = infer_disease_name(title, content, document.disease_name)
    summary = build_summary(content)
    return NormalizedKnowledgeDocument(
        crop_name=crop_name,
        disease_name=disease_name,
        title=title,
        content=content,
        content_summary=summary,
        source_type=document.source_type.upper(),
        source_path=document.source_path,
    )


def save_documents(documents: list[NormalizedKnowledgeDocument], output_dir: Path) -> None:
    output_dir = output_dir if output_dir.is_absolute() else (ROOT_DIR / output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    for index, document in enumerate(documents, start=1):
        filename = f"{index:02d}-{slugify(document.crop_name)}-{slugify(document.disease_name)}.json"
        target_path = output_dir / filename
        target_path.write_text(
            json.dumps(asdict(document), ensure_ascii=False, indent=2),
            encoding="utf-8",
        )


def main() -> None:
    args = parse_args()
    sources = load_manifest(args.manifest)
    normalized_documents = [normalize_document(source) for source in sources]
    save_documents(normalized_documents, args.output_dir)
    print(f"Normalized {len(normalized_documents)} knowledge documents into {args.output_dir}")


if __name__ == "__main__":
    main()
