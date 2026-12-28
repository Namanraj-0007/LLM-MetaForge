from __future__ import annotations

import json
import re
from typing import Any

_CODE_FENCE_RE = re.compile(r"```(?:json)?\s*([\s\S]*?)\s*```", re.IGNORECASE)


def parse_json_object(raw: str) -> dict[str, Any]:
    """Safely parse a JSON object from an LLM response.

    Handles raw JSON, markdown-fenced JSON, and leading/trailing prose around a
    JSON object. Raises ValueError if no valid JSON object can be extracted.
    """
    if not raw or not raw.strip():
        raise ValueError("Empty LLM response.")

    text = raw.strip()

    # 1. Direct parse
    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    # 2. Markdown code fence
    fence_match = _CODE_FENCE_RE.search(text)
    if fence_match:
        try:
            parsed = json.loads(fence_match.group(1).strip())
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass

    # 3. First balanced JSON object substring
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end > start:
        try:
            parsed = json.loads(text[start : end + 1])
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass

    raise ValueError("Could not parse a valid JSON object from LLM response.")


def clamp_float(value: Any, low: float, high: float, default: float | None = None) -> float:
    try:
        num = float(value)
    except (TypeError, ValueError):
        if default is not None:
            return default
        raise ValueError(f"Expected numeric value, got {value!r}")
    if num != num:  # NaN check
        if default is not None:
            return default
        raise ValueError("Numeric value cannot be NaN")
    return max(low, min(high, num))


def neutralize_delimiters(text: str) -> str:
    """Neutralize XML-style delimiter tags in untrusted user input."""
    if not text:
        return ""
    return re.sub(
        r"</?\s*(user_task|user_context|user_constraints|system_instructions|original_prompt|optimized_prompt)\s*>",
        lambda m: m.group(0).replace("<", "&lt;").replace(">", "&gt;"),
        text,
        flags=re.IGNORECASE,
    )
