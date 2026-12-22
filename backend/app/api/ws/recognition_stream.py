"""
WebSocket endpoint for real-time recognition streaming.
ws://host/ws/recognition

Protocol:
  Client → Server: WSFrameMessage (JSON with base64 frame)
  Server → Client: WSRecognitionUpdate (JSON with partial/final recognition)
"""
from __future__ import annotations

import asyncio
import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.core.logging_config import get_logger
from app.expert_system_01.ingestion import ingest_frames
from app.expert_system_01.landmark_extractor import LandmarkExtractor, LandmarkExtractorError
from app.expert_system_01.pipeline import run_recognition_pipeline
from app.schemas.schemas import WSFrameMessage, WSRecognitionUpdate, RecognitionStatus

router = APIRouter(tags=["websocket"])
logger = get_logger(__name__)

FRAME_BUFFER_SIZE = 30     # Accumulate frames before running recognition
MAX_SESSION_FRAMES = 150


@router.websocket("/ws/recognition")
async def recognition_websocket(websocket: WebSocket):
    await websocket.accept()
    logger.info("ws_recognition_connected", client=str(websocket.client))

    frame_buffer: list[str] = []
    session_id = "ws-" + str(id(websocket))

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = WSFrameMessage(**json.loads(raw))
            except Exception:
                await websocket.send_text(json.dumps({"type": "error", "message": "Invalid frame message"}))
                continue

            frame_buffer.append(msg.frame_b64)

            # Send partial acknowledgment
            partial_update = WSRecognitionUpdate(
                type="recognition_update",
                recognition_id="",
                status=RecognitionStatus.MODEL_NOT_CONFIGURED,
                partial_candidates=[],
                confidence=0.0,
                is_final=False,
            )

            if len(frame_buffer) >= FRAME_BUFFER_SIZE or len(frame_buffer) >= MAX_SESSION_FRAMES:
                # Run recognition on buffered frames
                result = await run_recognition_pipeline(
                    frames_b64=frame_buffer[:],
                    session_id=msg.session_id,
                )
                frame_buffer.clear()

                update = WSRecognitionUpdate(
                    type="recognition_update",
                    recognition_id=result.recognition_id,
                    status=result.status,
                    partial_candidates=result.candidates[:3],
                    confidence=result.confidence,
                    is_final=True,
                )
                await websocket.send_text(update.model_dump_json())

    except WebSocketDisconnect:
        logger.info("ws_recognition_disconnected", session_id=session_id)
    except Exception as exc:
        logger.error("ws_recognition_error", error=str(exc), session_id=session_id)
        try:
            await websocket.send_text(json.dumps({"type": "error", "message": str(exc)}))
        except Exception:
            pass
