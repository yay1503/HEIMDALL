import os
import shutil
import uuid
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

from arq import create_pool
from arq.connections import ArqRedis, RedisSettings
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from Backend.db.connection import get_connection
# from Backend.db.repository import create_video, get_video, list_videos
from Backend.search.engine import SearchEngine

from Backend.db.repository import (
    create_video,
    delete_video,
    get_video,
    get_video_frames,
    get_video_transcript,
    list_videos,
)

STORAGE_DIR = Path("storage")
VIDEOS_DIR = STORAGE_DIR / "videos"
VIDEOS_DIR.mkdir(parents=True, exist_ok=True)

REDIS_SETTINGS = RedisSettings.from_dsn(
    os.getenv("REDIS_URL", "redis://localhost:6379")
)

search_engine: SearchEngine | None = None
arq_pool: ArqRedis | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global search_engine, arq_pool
    search_engine = SearchEngine(device="cpu")
    arq_pool = await create_pool(REDIS_SETTINGS)
    yield
    await arq_pool.close()
    search_engine = None


app = FastAPI(title="Heimdall Video Search API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/storage", StaticFiles(directory=str(STORAGE_DIR)), name="storage")


@app.get("/videos")
def api_list_videos():
    with get_connection() as conn:
        return list_videos(conn)


@app.get("/videos/{video_id}")
def api_get_video(video_id: str):
    with get_connection() as conn:
        video = get_video(conn, video_id)
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    return video


@app.get("/videos/{video_id}/status")
async def api_video_status(video_id: str):
    with get_connection() as conn:
        video = get_video(conn, video_id)
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")

    raw_progress = await arq_pool.get(f"progress:{video_id}")
    progress = raw_progress.decode("utf-8") if raw_progress else video["status"]

    return {
        "video_id": video_id,
        "status": video["status"],
        "progress": progress,
        "error_message": video["error_message"],
    }


@app.get("/videos/{video_id}/search")
def api_search_video(
    video_id: str,
    q: str = Query(..., min_length=1),
    mode: Literal["hybrid", "visual", "audio"] = "hybrid",
    top_k: int = Query(5, ge=1, le=20),
):
    with get_connection() as conn:
        video = get_video(conn, video_id)
        if not video:
            raise HTTPException(status_code=404, detail="Video not found")
        if video["status"] != "ready":
            raise HTTPException(
                status_code=400, detail=f"Video status is '{video['status']}'"
            )

        results = search_engine.search(
            conn=conn,
            video_id=video_id,
            query=q,
            mode=mode,
            top_k=top_k,
        )

    return {"video_id": video_id, "query": q, "mode": mode, "results": results}


@app.post("/videos/upload", status_code=202)
async def api_upload_video(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(
        (".mp4", ".mov", ".mkv", ".webm")
    ):
        raise HTTPException(status_code=400, detail="Unsupported video format")

    suffix = Path(file.filename).suffix.lower()
    final_path = VIDEOS_DIR / f"{uuid.uuid4().hex}{suffix}"

    with final_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    with get_connection() as conn:
        video_id = create_video(conn, file.filename, final_path.as_posix())

    await arq_pool.set(f"progress:{video_id}", "Queued", ex=3600)
    await arq_pool.enqueue_job("process_video_task", video_id, final_path.as_posix())

    return {
        "video_id": video_id,
        "status": "pending",
        "filepath": final_path.as_posix(),
    }

@app.get("/search")
def api_search_all(
    q: str = Query(..., min_length=1),
    mode: Literal["hybrid", "visual", "audio"] = "hybrid",
    top_k: int = Query(10, ge=1, le=30),
):
    with get_connection() as conn:
        results = search_engine.search_all(
            conn=conn,
            query=q,
            mode=mode,
            top_k=top_k,
        )
    return {"query": q, "mode": mode, "results": results}

@app.get("/videos/{video_id}/transcript")
def api_video_transcript(video_id: str):
    with get_connection() as conn:
        video = get_video(conn, video_id)
        if not video:
            raise HTTPException(status_code=404, detail="Video not found")
        segments = get_video_transcript(conn, video_id)
    return {"video_id": video_id, "segments": segments}


@app.get("/videos/{video_id}/frames")
def api_video_frames(video_id: str):
    with get_connection() as conn:
        video = get_video(conn, video_id)
        if not video:
            raise HTTPException(status_code=404, detail="Video not found")
        frames = get_video_frames(conn, video_id)
    return {"video_id": video_id, "frames": frames}


@app.delete("/videos/{video_id}")
async def api_delete_video(video_id: str):
    with get_connection() as conn:
        deleted = delete_video(conn, video_id)
    if deleted is None:
        raise HTTPException(status_code=404, detail="Video not found")

    raw_filepath = deleted.get("filepath")
    if raw_filepath:
        try:
            videos_root = VIDEOS_DIR.resolve()
            candidate = Path(raw_filepath).resolve()
            if candidate.is_relative_to(videos_root) and candidate.is_file():
                candidate.unlink(missing_ok=True)
        except OSError:
            pass

    thumbs_root = (STORAGE_DIR / "thumbnails").resolve()
    thumb_dir = (thumbs_root / video_id).resolve()
    if thumb_dir.is_relative_to(thumbs_root) and thumb_dir.exists():
        shutil.rmtree(thumb_dir, ignore_errors=True)

    if arq_pool is not None:
        await arq_pool.delete(f"progress:{video_id}")

    return {"deleted": True, "video_id": video_id}