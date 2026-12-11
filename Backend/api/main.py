import shutil
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

from fastapi import BackgroundTasks, FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from Backend.db.connection import get_connection
from Backend.db.repository import create_video, get_video, list_videos
from Backend.search.engine import SearchEngine

STORAGE_DIR = Path("storage")
VIDEOS_DIR = STORAGE_DIR / "videos"
VIDEOS_DIR.mkdir(parents=True, exist_ok=True)

search_engine: SearchEngine | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global search_engine
    search_engine = SearchEngine(device="cpu")
    yield
    search_engine = None


app = FastAPI(title="Heimdall Video Search API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serves thumbnails and videos directly at /storage/...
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
            raise HTTPException(status_code=400, detail=f"Video status is '{video['status']}'")

        results = search_engine.search(
            conn=conn,
            video_id=video_id,
            query=q,
            mode=mode,
            top_k=top_k,
        )

    return {"video_id": video_id, "query": q, "mode": mode, "results": results}


@app.post("/videos/upload", status_code=202)
async def api_upload_video(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
):
    if not file.filename or not file.filename.lower().endswith((".mp4", ".mov", ".mkv", ".webm")):
        raise HTTPException(status_code=400, detail="Unsupported video format")

    with get_connection() as conn:
        # Save temporarily with original name, then rename or store by video_id
        temp_path = VIDEOS_DIR / file.filename
        video_id = create_video(conn, file.filename, temp_path.as_posix())

    final_path = VIDEOS_DIR / f"{video_id}{Path(file.filename).suffix}"
    with final_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Next step: replace this with an ARQ/Redis job enqueue
    # background_tasks.add_task(run_ingestion_job, video_id, final_path)

    return {"video_id": video_id, "status": "pending", "file_path": final_path.as_posix()}