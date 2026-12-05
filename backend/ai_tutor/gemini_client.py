"""Compatibility shim. All AI generation now uses the local Llama model."""

from .llama_client import (  # noqa: F401
    chat_with_ai,
    generate_contents,
    generate_quiz_questions,
    generate_revision_notes,
    generate_text,
    get_fallback_response,
    resolve_mcq_correct_answer,
)

generate_gemini_text = generate_text
generate_gemini_contents = generate_contents
