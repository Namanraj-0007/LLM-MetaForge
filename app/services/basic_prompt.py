from __future__ import annotations


def generate_basic_prompt(
    description: str,
    *,
    context: str | None = None,
    constraints: str | None = None,
) -> str:
    """Build a fair, clean baseline prompt representing what a user would normally submit."""
    parts = [description.strip()]
    if context and context.strip():
        parts.append(f"Context: {context.strip()}")
    if constraints and constraints.strip():
        parts.append(f"Constraints: {constraints.strip()}")
    return "\n\n".join(parts)
