"""
GET /api/v1/verification/{id}
"""
from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.schemas.schemas import VerificationResult

router = APIRouter(prefix="/verification", tags=["verification"])

_verification_cache: dict[str, VerificationResult] = {}


def cache_verification(result: VerificationResult) -> None:
    _verification_cache[result.verification_id] = result


@router.get("/{verification_id}", response_model=VerificationResult)
async def get_verification(verification_id: str):
    result = _verification_cache.get(verification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Verification result not found")
    return result
