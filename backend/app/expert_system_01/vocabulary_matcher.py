"""
ES-01 Vocabulary matcher.
Maps recognised sign IDs to ISL dictionary entries.
Does NOT invent meanings for unrecognised signs.
"""
from __future__ import annotations

from dataclasses import dataclass

from app.core.logging_config import get_logger
from app.knowledge.isl_vocabulary import get_isl_vocabulary

logger = get_logger(__name__)


@dataclass
class VocabularyMatch:
    sign_id: str
    label_en: str
    label_hi: str | None
    label_te: str | None
    category: str | None
    matched: bool


def match_sequence_to_vocabulary(sign_ids: list[str]) -> list[VocabularyMatch]:
    """
    Look up each sign_id in the ISL vocabulary.
    Unmatched signs are returned with matched=False and no label — not fabricated.
    """
    vocab = get_isl_vocabulary()
    results: list[VocabularyMatch] = []

    for sign_id in sign_ids:
        if sign_id == "UNCERTAIN":
            results.append(VocabularyMatch(
                sign_id="UNCERTAIN",
                label_en="[uncertain]",
                label_hi=None,
                label_te=None,
                category=None,
                matched=False,
            ))
            continue

        entry = vocab.get(sign_id)
        if entry:
            results.append(VocabularyMatch(
                sign_id=sign_id,
                label_en=entry["label_en"],
                label_hi=entry.get("label_hi"),
                label_te=entry.get("label_te"),
                category=entry.get("category"),
                matched=True,
            ))
        else:
            logger.warning("sign_not_in_vocabulary", sign_id=sign_id)
            results.append(VocabularyMatch(
                sign_id=sign_id,
                label_en="[unknown]",
                label_hi=None,
                label_te=None,
                category=None,
                matched=False,
            ))

    return results
