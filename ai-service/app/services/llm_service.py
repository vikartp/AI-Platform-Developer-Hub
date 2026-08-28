import time
import logging
from openai import OpenAI
from app.config import get_settings

logger = logging.getLogger(__name__)


class LLMService:
    """Service for interacting with OpenAI-compatible LLM APIs."""

    def __init__(self):
        settings = get_settings()
        self.client = OpenAI(
            api_key=settings.llm_api_key,
            base_url=settings.llm_base_url,
        )
        self.default_model = settings.llm_default_model

    async def execute(
        self,
        user_prompt: str,
        system_prompt: str | None = None,
        model: str | None = None,
        temperature: float = 0.7,
        max_tokens: int = 1024,
    ) -> dict:
        """
        Execute a prompt against the configured LLM.

        Returns a dict with:
        - response: the generated text
        - latency_ms: round-trip time in milliseconds
        - prompt_tokens, completion_tokens, total_tokens
        - model: the model used
        - status: 'success' or 'error'
        - error_message: error details if status is 'error'
        """
        target_model = model or self.default_model

        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": user_prompt})

        start_time = time.time()

        try:
            completion = self.client.chat.completions.create(
                model=target_model,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
            )

            latency_ms = (time.time() - start_time) * 1000

            usage = completion.usage
            response_text = completion.choices[0].message.content if completion.choices else ""

            return {
                "response": response_text,
                "latency_ms": round(latency_ms, 2),
                "prompt_tokens": usage.prompt_tokens if usage else 0,
                "completion_tokens": usage.completion_tokens if usage else 0,
                "total_tokens": usage.total_tokens if usage else 0,
                "model": target_model,
                "status": "success",
                "error_message": None,
            }

        except Exception as e:
            latency_ms = (time.time() - start_time) * 1000
            logger.error(f"LLM execution failed: {e}")
            return {
                "response": None,
                "latency_ms": round(latency_ms, 2),
                "prompt_tokens": 0,
                "completion_tokens": 0,
                "total_tokens": 0,
                "model": target_model,
                "status": "error",
                "error_message": str(e),
            }


# Singleton instance
llm_service = LLMService()
