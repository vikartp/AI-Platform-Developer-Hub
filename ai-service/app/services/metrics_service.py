import logging
import httpx
from app.config import get_settings

logger = logging.getLogger(__name__)


class MetricsService:
    """Pushes execution metrics and logs to the Observability Service."""

    def __init__(self):
        settings = get_settings()
        self.base_url = settings.observability_service_url

    async def push_metric(self, metric_data: dict) -> bool:
        """Send a metric payload to the observability service."""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.post(
                    f"{self.base_url}/api/metrics",
                    json=metric_data,
                )
                resp.raise_for_status()
                logger.info(f"Metric pushed successfully: {metric_data.get('execution_id')}")
                return True
        except Exception as e:
            logger.warning(f"Failed to push metric: {e}")
            return False

    async def push_log(self, log_data: dict) -> bool:
        """Send a log entry to the observability service."""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.post(
                    f"{self.base_url}/api/logs",
                    json=log_data,
                )
                resp.raise_for_status()
                return True
        except Exception as e:
            logger.warning(f"Failed to push log: {e}")
            return False


# Singleton instance
metrics_service = MetricsService()
