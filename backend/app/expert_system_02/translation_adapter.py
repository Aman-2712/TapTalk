"""
ES-02 Translation adapter.
Calls the AI provider registry to generate a sentence from the ILR.
The LLM is the sentence generator — not the final authority.
All output passes through the safety engine before reaching the user.
"""
from __future__ import annotations

from app.core.logging_config import get_logger
from app.providers.provider_registry import get_provider_registry
from app.schemas.schemas import IntermediateLinguisticRepresentation, ProviderName

logger = get_logger(__name__)

TRANSLATION_SYSTEM_PROMPT = """You are a linguistic translator for an Indian Sign Language (ISL) assistive communication system.

You will receive:
- An Intermediate Linguistic Representation (ILR) derived from ISL sign recognition
- The target language (en-IN, te-IN, or hi-IN)
- Optional regional vocabulary context (only when user consent was given)

Your task:
1. Reconstruct a natural, grammatically correct sentence in the target language
2. Respect the ISL SOV (Subject-Object-Verb) word order and semantic structure in the ILR
3. Do NOT invent information not present in the ILR
4. If the ILR is incomplete or ambiguous, say so explicitly rather than guessing
5. Output ONLY the translated sentence and a confidence estimate (0-1)

Output format (JSON):
{
  "translated_text": "...",
  "confidence": 0.0,
  "notes": "..."
}"""


async def generate_translation(
    ilr: IntermediateLinguisticRepresentation,
    target_language: str,
    locality_hint: str | None,
    session_id: str,
) -> tuple[str | None, float, ProviderName]:
    """
    Returns (raw_translated_text, confidence, provider_used).
    Returns (None, 0.0, NONE) if all providers are unavailable.
    """
    registry = get_provider_registry()

    sign_labels = ilr.context_notes or " ".join(ilr.sign_sequence)
    user_prompt = f"""ILR:
- Sign sequence: {ilr.sign_sequence}
- Semantic context: {sign_labels}
- Tense: {ilr.tense or 'unknown'}
- Polarity: {ilr.polarity or 'affirmative'}
- Modality: {ilr.modality or 'factual'}
- Source confidence: {ilr.source_confidence:.2f}

Target language: {target_language}
{f"Regional context: {locality_hint}" if locality_hint else ""}

Please translate this ISL sign sequence into {target_language}."""

    result = await registry.complete(
        system_prompt=TRANSLATION_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        session_id=session_id,
        expect_json=True,
    )

    if result is None:
        logger.warning("all_providers_unavailable", session_id=session_id)
        return None, 0.0, ProviderName.NONE

    text = result.content.get("translated_text") if isinstance(result.content, dict) else result.content
    confidence = float(result.content.get("confidence", 0.5)) if isinstance(result.content, dict) else 0.5

    logger.info("translation_generated", provider=result.provider, language=target_language)
    return text, confidence, ProviderName(result.provider)
