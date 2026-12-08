import numpy as np
import torch
from faster_whisper import WhisperModel
from sentence_transformers import SentenceTransformer


class AudioPipeline:
    def __init__(
        self,
        whisper_model_size: str = "small",
        embed_model_id: str = "sentence-transformers/all-MiniLM-L6-v2",
        device: str | None = None,
    ):
        if device is None:
            self.device = "cuda" if torch.cuda.is_available() else "cpu"
        else:
            self.device = device

        # float16 is fast on GPU; int8 is fast on CPU
        compute_type = "float16" if self.device == "cuda" else "int8"

        self.whisper = WhisperModel(
            whisper_model_size,
            device=self.device,
            compute_type=compute_type,
        )
        self.embedder = SentenceTransformer(embed_model_id, device=self.device)

    def transcribe(self, audio_path: str) -> list[tuple[float, float, str]]:

        segments, _ = self.whisper.transcribe(audio_path, vad_filter=True, beam_size=5)

        raw_segments = []
        for seg in segments:
            text = seg.text.strip()
            if text:
                raw_segments.append((round(seg.start, 3), round(seg.end, 3), text))
        return raw_segments

    def window_segments(
        self,
        segments: list[tuple[float, float, str]],
        window_sec: float = 18.0,
        overlap_sec: float = 5.0,
    ) -> list[tuple[float, float, str]]:

        if not segments:
            return []

        chunks = []
        i = 0
        n = len(segments)

        while i < n:
            chunk_start = segments[i][0]
            chunk_end = segments[i][1]
            texts = [segments[i][2]]

            j = i + 1
            while j < n and (segments[j][1] - chunk_start) <= window_sec:
                texts.append(segments[j][2])
                chunk_end = segments[j][1]
                j += 1

            chunks.append((chunk_start, chunk_end, " ".join(texts)))

            if j >= n:
                break

            # Step forward so the next chunk overlaps by ~overlap_sec
            target_start = chunk_end - overlap_sec
            next_i = i + 1
            while next_i < j and segments[next_i][0] < target_start:
                next_i += 1
            i = next_i

        return chunks

    def embed_chunks(
        self,
        chunks: list[tuple[float, float, str]],
    ) -> list[tuple[float, float, str, np.ndarray]]:

        if not chunks:
            return []

        texts = [text for _, _, text in chunks]
        embeddings = self.embedder.encode(
            texts,
            normalize_embeddings=True,
            convert_to_numpy=True,
        )

        return [
            (start_sec, end_sec, text, emb)
            for (start_sec, end_sec, text), emb in zip(chunks, embeddings)
        ]

    def process_audio(self, audio_path: str) -> list[tuple[float, float, str, np.ndarray]]:
        """Runs all three steps in order."""
        raw = self.transcribe(audio_path)
        chunks = self.window_segments(raw)
        return self.embed_chunks(chunks)

    def encode_text(self, query: str) -> np.ndarray:
        """Encodes a single search query into a normalized 384-dim NumPy array."""
        return self.embedder.encode(
            query,
            normalize_embeddings=True,
            convert_to_numpy=True,
        )