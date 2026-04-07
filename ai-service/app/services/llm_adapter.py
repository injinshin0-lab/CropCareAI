from __future__ import annotations

import logging
from abc import ABC, abstractmethod
from typing import Any

from app.core.config import settings

logger = logging.getLogger(__name__)

MODEL_PRICING_USD_PER_1M_TOKENS: dict[str, tuple[float, float]] = {
    "gpt-4.1-mini": (0.40, 1.60),
    "gpt-4.1": (2.00, 8.00),
    "gpt-4o-mini": (0.15, 0.60),
    "gpt-4o": (5.00, 15.00),
}


class BaseLlmAdapter(ABC):
    mode_name: str = "mock"

    @abstractmethod
    def generate(self, system_prompt: str, user_prompt: str) -> str:
        raise NotImplementedError


class MockLlmAdapter(BaseLlmAdapter):
    mode_name = "mock"

    def generate(self, system_prompt: str, user_prompt: str) -> str:
        raise RuntimeError("MockLlmAdapter does not perform remote generation.")


class OpenAiLlmAdapter(BaseLlmAdapter):
    mode_name = "openai"

    def __init__(self) -> None:
        self._client = None

    def generate(self, system_prompt: str, user_prompt: str) -> str:
        if not settings.openai_api_key.strip():
            raise RuntimeError("OPENAI_API_KEY is not configured.")

        client = self._get_client()
        response = client.responses.create(model=settings.openai_model, input=[
            {
                "role": "system",
                "content": [{"type": "input_text", "text": system_prompt}],
            },
            {
                "role": "user",
                "content": [{"type": "input_text", "text": user_prompt}],
            },
        ])
        self._log_usage(response)
        return getattr(response, "output_text", "").strip()

    def _get_client(self):
        if self._client is None:
            from openai import OpenAI

            client_kwargs: dict[str, str] = {"api_key": settings.openai_api_key}
            if settings.openai_base_url:
                client_kwargs["base_url"] = settings.openai_base_url
            self._client = OpenAI(**client_kwargs)
        return self._client

    def _log_usage(self, response: Any) -> None:
        usage = getattr(response, "usage", None)
        if usage is None:
            logger.info("OpenAI usage unavailable for model=%s", settings.openai_model)
            return

        input_tokens = int(getattr(usage, "input_tokens", 0) or 0)
        output_tokens = int(getattr(usage, "output_tokens", 0) or 0)
        total_tokens = int(getattr(usage, "total_tokens", input_tokens + output_tokens) or 0)
        estimated_cost = self._estimate_cost_usd(input_tokens, output_tokens)

        if estimated_cost is None:
            logger.info(
                "OpenAI usage model=%s input_tokens=%s output_tokens=%s total_tokens=%s estimated_cost_usd=n/a",
                settings.openai_model,
                input_tokens,
                output_tokens,
                total_tokens,
            )
            return

        logger.info(
            "OpenAI usage model=%s input_tokens=%s output_tokens=%s total_tokens=%s estimated_cost_usd=%.6f",
            settings.openai_model,
            input_tokens,
            output_tokens,
            total_tokens,
            estimated_cost,
        )

    def _estimate_cost_usd(self, input_tokens: int, output_tokens: int) -> float | None:
        pricing = MODEL_PRICING_USD_PER_1M_TOKENS.get(settings.openai_model.strip())
        if pricing is None:
            return None

        input_rate, output_rate = pricing
        return (input_tokens / 1_000_000) * input_rate + (output_tokens / 1_000_000) * output_rate
