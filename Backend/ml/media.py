import subprocess
from pathlib import Path


def get_video_duration(video_path: str | Path) -> float:
    cmd = [
        "ffprobe",
        "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(video_path),
    ]
    result = subprocess.run(cmd, check=True, capture_output=True, text=True)
    return float(result.stdout.strip())


def extract_keyframes(
    video_path: str | Path,
    video_id: str,
    output_base: str | Path = "storage/thumbnails",
    fps: float = 0.5,
    scale_width: int = 640,
) -> list[tuple[float, str]]:
    output_dir = Path(output_base) / str(video_id)
    output_dir.mkdir(parents=True, exist_ok=True)
    output_pattern = str(output_dir / "frame_%04d.jpg")

    vf_filter = f"fps={fps},scale={scale_width}:-2" if scale_width else f"fps={fps}"
    cmd = [
        "ffmpeg",
        "-y",
        "-v", "error",
        "-i", str(video_path),
        "-vf", vf_filter,
        "-q:v", "3",
        output_pattern,
    ]
    subprocess.run(cmd, check=True, capture_output=True, text=True)

    frames = sorted(output_dir.glob("frame_*.jpg"))
    return [
        (round(idx / fps, 3), frame.as_posix())
        for idx, frame in enumerate(frames)
    ]


def extract_audio(
    video_path: str | Path,
    video_id: str,
    output_dir: str | Path = "storage/temp",
) -> str:
    temp_dir = Path(output_dir)
    temp_dir.mkdir(parents=True, exist_ok=True)
    output_path = temp_dir / f"{video_id}.wav"

    cmd = [
        "ffmpeg",
        "-y",
        "-v", "error",
        "-i", str(video_path),
        "-vn",
        "-ac", "1",
        "-ar", "16000",
        "-c:a", "pcm_s16le",
        str(output_path),
    ]
    subprocess.run(cmd, check=True, capture_output=True, text=True)
    return output_path.as_posix()