"""Communication expert and deterministic fallback API."""
from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.orm import CommunicationVocabulary, SavedCommunicationPhrase
from app.providers.provider_registry import get_provider_registry
from app.schemas.schemas import CommunicationRequest, CommunicationResult

router = APIRouter(prefix="/communication", tags=["communication"])

DETERMINISTIC_LABELS = {
    "I": "I",
    "YOU": "you",
    "NEED": "need",
    "WANT": "want",
    "WATER": "water",
    "FOOD": "food",
    "HELP": "help",
    "PAIN": "pain",
    "MEDICINE": "medicine",
    "HOME": "home",
    "HOSPITAL": "hospital",
    "YES": "yes",
    "NO": "no",
}


@router.post("/construct", response_model=CommunicationResult)
async def construct_message(body: CommunicationRequest, db: AsyncSession = Depends(get_db)):
    words = [
        DETERMINISTIC_LABELS.get(selection.strip().upper(), selection.strip())
        for selection in body.selections
        if selection.strip()
    ]
    message = " ".join(words).strip()
    message = message[:1].upper() + message[1:] + ("." if message and not message.endswith((".", "!", "?")) else "")

    suggestions: list[str] = []
    if body.allow_ai_suggestions:
        registry = get_provider_registry()
        provider_result = await registry.complete(
            system_prompt="Suggest only short assistive communication phrases. Never invent a user's intention.",
            user_prompt=f"Selections: {body.selections}. Target language: {body.target_language}.",
            expect_json=True,
        )
        if provider_result:
            content = provider_result.content
            if isinstance(content, dict):
                raw = content.get("suggestions", [])
                suggestions = [str(item) for item in raw if isinstance(item, str)]

    return CommunicationResult(
        message=message,
        source="deterministic",
        status="pending_confirmation",
        suggestions=suggestions,
    )


@router.get("/vocabulary")
async def get_vocabulary(
    language_code: str = "en-IN",
    user_id: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(CommunicationVocabulary).where(
        CommunicationVocabulary.language_code == language_code,
        CommunicationVocabulary.is_active == True,
    )
    if user_id:
        query = query.where(
            (CommunicationVocabulary.owner_user_id == None)
            | (CommunicationVocabulary.owner_user_id == user_id)
        )
    else:
        query = query.where(CommunicationVocabulary.owner_user_id == None)
    result = await db.execute(query)
    records = result.scalars().all()
    return [
        {
            "id": record.id,
            "label": record.label,
            "words": record.words,
            "category": record.category,
            "isEmergency": record.is_emergency,
            "isCustom": record.is_custom,
        }
        for record in records
    ]


@router.post("/phrases")
async def save_phrase(
    text: str,
    language_code: str = "en-IN",
    user_id: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    record = SavedCommunicationPhrase(
        id=str(uuid.uuid4()),
        user_id=user_id,
        language_code=language_code,
        text=text,
    )
    db.add(record)
    await db.commit()
    return {"id": record.id, "status": "saved"}
