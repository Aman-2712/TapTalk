"""
ES-02 Intermediate Linguistic Representation builder.
Converts a sign sequence into a structured ILR before target-language generation.
ISL has SOV (Subject-Object-Verb) word order and no copula — the ILR preserves
this structure rather than immediately mapping to English/Telugu/Hindi word order.
"""
from __future__ import annotations

from app.knowledge.isl_vocabulary import get_isl_vocabulary
from app.schemas.schemas import IntermediateLinguisticRepresentation


def build_ilr(sign_ids: list[str], source_confidence: float) -> IntermediateLinguisticRepresentation:
    """
    Build an ILR from matched sign IDs.
    Preserves ISL semantic structure — no word-for-word substitution.
    """
    vocab = get_isl_vocabulary()
    labels: list[str] = []

    for sign_id in sign_ids:
        entry = vocab.get(sign_id)
        if entry:
            labels.append(entry["label_en"])
        else:
            labels.append(sign_id)

    # Simple heuristic ILR structure — a real system would use a trained ISL parser
    # For now we capture the sign sequence and basic semantic role guesses
    semantic_roles: dict[str, str] = {}
    tense: str | None = None
    polarity = "affirmative"
    modality: str | None = None

    # Detect tense markers in sign sequence
    tense_markers = {"PAST": "past", "FUTURE": "future", "NOW": "present"}
    for sign_id in sign_ids:
        if sign_id.upper() in tense_markers:
            tense = tense_markers[sign_id.upper()]

    # Detect question markers
    question_markers = {"WHAT", "WHO", "WHERE", "WHEN", "WHY", "HOW", "YES_NO_Q"}
    if any(s.upper() in question_markers for s in sign_ids):
        modality = "question"

    # Detect negation
    neg_markers = {"NOT", "NO", "NEVER", "DONT"}
    if any(s.upper() in neg_markers for s in sign_ids):
        polarity = "negative"

    return IntermediateLinguisticRepresentation(
        sign_sequence=sign_ids,
        semantic_roles=semantic_roles,
        tense=tense,
        polarity=polarity,
        modality=modality,
        context_notes=f"ISL SOV sequence: {' '.join(labels)}",
        source_confidence=source_confidence,
    )
