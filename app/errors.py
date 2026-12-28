from __future__ import annotations


class LLMError(Exception):
    """Base typed exception for LLM provider failures."""

    status_code: int = 502
    error_code: str = "llm_error"
    retryable: bool = False

    def __init__(self, message: str, *, detail: str | None = None):
        super().__init__(message)
        self.message = message
        self.detail = detail


class LLMConfigurationError(LLMError):
    status_code = 503
    error_code = "llm_not_configured"
    retryable = False


class LLMAuthenticationError(LLMError):
    status_code = 502
    error_code = "llm_auth_failed"
    retryable = False


class LLMRateLimitError(LLMError):
    status_code = 429
    error_code = "llm_rate_limited"
    retryable = True


class LLMTimeoutError(LLMError):
    status_code = 504
    error_code = "llm_timeout"
    retryable = True


class LLMModelUnavailableError(LLMError):
    status_code = 502
    error_code = "llm_model_unavailable"
    retryable = False


class LLMNetworkError(LLMError):
    status_code = 502
    error_code = "llm_network_error"
    retryable = True


class LLMResponseError(LLMError):
    status_code = 502
    error_code = "llm_invalid_response"
    retryable = False
