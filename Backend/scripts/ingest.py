import argparse
import gc
from pathlib import Path

import torch

from db.connection import get_connection
from db.repository import (
    bulk_insert_frames,
    bulk_insert_transcripts,
    create_video,
    update_video_status,
)
from ml.audio import AudioPipeline
from ml.media import extract_audio, extract_keyframes, get_video_duration
from ml.vision import VisualEmbedder


def ingest_video(video_path: str | Path) -> str:
    path = Path(video_path).resolve()
    if not path.is_file():
        raise FileNotFoundError(f"Video not found: {path}")

    audio_path: Path | None = None

    with get_connection() as conn:
        video_id = create_video(conn, path.name, path.as_posix())
        print(f"Created video record: {video_id}")

        try:
            duration = get_video_duration(path)
            update_video_status(conn, video_id, "processing", duration=duration)

            print("Extracting keyframes and audio...")
            frames = extract_keyframes(path, video_id)
            audio_path = Path(extract_audio(path, video_id))

            print(f"Encoding {len(frames)} frames...")
            vision = VisualEmbedder()
            encoded_frames = vision.encode_frames(frames)
            frame_rows = [
                (video_id, ts, thumb_path, emb)
                for ts, thumb_path, emb in encoded_frames
            ]
            bulk_insert_frames(conn, frame_rows)

            del vision
            gc.collect()
            if torch.cuda.is_available():
                torch.cuda.empty_cache()

            print("Transcribing and embedding audio...")
            audio = AudioPipeline()
            encoded_transcripts = audio.process_audio(audio_path.as_posix())
            transcript_rows = [
                (video_id, start, end, text, emb)
                for start, end, text, emb in encoded_transcripts
            ]
            bulk_insert_transcripts(conn, transcript_rows)

            update_video_status(conn, video_id, "ready")
            print(
                f"Done. Indexed {len(frame_rows)} frames and "
                f"{len(transcript_rows)} transcript chunks."
            )
            return video_id

        except Exception as exc:
            conn.rollback()
            update_video_status(conn, video_id, "failed", error_message=str(exc))
            raise

        finally:
            if audio_path and audio_path.exists():
                audio_path.unlink()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("video_path", type=str)
    args = parser.parse_args()
    ingest_video(args.video_path)