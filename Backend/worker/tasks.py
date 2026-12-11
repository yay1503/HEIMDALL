import asyncio
import gc
import os
from pathlib import Path

import torch
from arq.connections import RedisSettings

from Backend.db.connection import get_connection
from Backend.db.repository import (
    bulk_insert_frames,
    bulk_insert_transcripts,
    update_video_status,
)
from Backend.ml.audio import AudioPipeline
from Backend.ml.media import extract_audio, extract_keyframes, get_video_duration
from Backend.ml.vision import VisualEmbedder

REDIS_SETTINGS = RedisSettings.from_dsn(
    os.getenv("REDIS_URL", "redis://localhost:6379")
)


def _encode_frames_sync(frames: list[tuple[float, str]]):
    vision = VisualEmbedder()
    try:
        return vision.encode_frames(frames)
    finally:
        del vision
        gc.collect()
        if torch.cuda.is_available():
            torch.cuda.empty_cache()


def _process_audio_sync(audio_path: str):
    audio = AudioPipeline()
    try:
        return audio.process_audio(audio_path)
    finally:
        del audio
        gc.collect()
        if torch.cuda.is_available():
            torch.cuda.empty_cache()


async def process_video_task(ctx: dict, video_id: str, file_path: str) -> str:
    redis = ctx["redis"]
    progress_key = f"progress:{video_id}"
    path = Path(file_path).resolve()
    audio_path: Path | None = None

    async def set_progress(stage: str):
        await redis.set(progress_key, stage, ex=3600)

    with get_connection() as conn:
        try:
            await set_progress("Extracting keyframes and audio...")
            duration = await asyncio.to_thread(get_video_duration, path)
            update_video_status(conn, video_id, "processing", duration=duration)

            frames = await asyncio.to_thread(extract_keyframes, path, video_id)
            audio_path = Path(await asyncio.to_thread(extract_audio, path, video_id))

            await set_progress(f"Encoding {len(frames)} frames...")
            encoded_frames = await asyncio.to_thread(_encode_frames_sync, frames)
            frame_rows = [
                (video_id, ts, thumb_path, emb)
                for ts, thumb_path, emb in encoded_frames
            ]
            bulk_insert_frames(conn, frame_rows)

            await set_progress("Transcribing and embedding audio...")
            encoded_transcripts = await asyncio.to_thread(
                _process_audio_sync, audio_path.as_posix()
            )
            transcript_rows = [
                (video_id, start, end, text, emb)
                for start, end, text, emb in encoded_transcripts
            ]
            bulk_insert_transcripts(conn, transcript_rows)

            update_video_status(conn, video_id, "ready")
            await set_progress("Ready")
            return video_id

        except Exception as exc:
            update_video_status(conn, video_id, "failed", error_message=str(exc))
            await set_progress(f"Failed: {exc}")
            raise

        finally:
            if audio_path and audio_path.exists():
                audio_path.unlink()


class WorkerSettings:
    functions = [process_video_task]
    redis_settings = REDIS_SETTINGS
    max_jobs = 1
    job_timeout = 3600