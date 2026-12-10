import psycopg
from Backend.db.repository import search_frames, search_transcripts
from Backend.ml.audio import AudioPipeline
from Backend.ml.vision import VisualEmbedder


class SearchEngine:

    def __init__(self,device : str = "cpu"):

        self.vision = VisualEmbedder(device=device)
        self.audio = AudioPipeline(device=device)

    def search(self, 
               conn: psycopg.Connection, 
               video_id: str,
               query: str,
               mode: str = "both",
               top_k: int = 5,
               limit: int = 5,
               k : int = 60, 
               align_padding_sec : float = 2.0, 
               dedup_window_sec : float = 5.0)  -> list[dict]:

        frame_hits = []
        transcript_hits = []

        if mode in ("hybrid", "visual"):
            visual_vec = self.vision.encode_text(query)
            frame_hits = search_frames(conn, video_id, visual_vec, limit=limit)

        if mode in ("hybrid", "audio"):
            audio_vec = self.audio.encode_text(query)
            transcript_hits = search_transcripts(conn, video_id, audio_vec, limit=limit)

        candidates =[]
        matched_audio = set()

        for v_rank, (ts , thumb_path, _v_dist) in enumerate(frame_hits, start=1):

            v_score = 1.0 / v_rank

            best_audio_match = None

            for a_idx, (start_sec, end_sec, text, _a_dist) in enumerate(transcript_hits):

                if(start_sec - align_padding_sec <= ts <= end_sec + align_padding_sec ):
                    best_audio_match = (start_sec, end_sec, text)
                    break

            if best_audio_match is not None:
                a_idx, start_sec, end_sec, text = best_audio_match
                a_rank = a_idx + 1
                matched_audio.add(a_idx)

                candidates.append({
                    "timestamp" : ts,
                    "start_sec" : start_sec,
                    "end_sec" : end_sec,
                    "thumbnail_path" : thumb_path,
                    "text" : text,
                    "score" : v_score + (1.0 / (k + a_rank)),
                    "match_type" : "both",
                })

            else:
                candidates.append({
                    "timestamp" : ts,
                    "start_sec" : ts,
                    "end_sec" : ts,
                    "thumbnail_path" : thumb_path,
                    "text" : None,
                    "score" : v_score,
                    "match_type" : "visual",
                })

        for a_idx, (start_sec, end_sec, text, _a_dist) in enumerate(transcript_hits):
                if a_idx not in matched_audio:
                    a_rank = a_idx + 1
                    candidates.append({
                        "timestamp_sec": start_sec,
                        "start_sec": start_sec,
                        "end_sec": end_sec,
                        "thumbnail_path": None,
                        "text": text,
                        "score": 1.0 / (k + a_rank),
                        "match_type": "audio",
                    })

        candidates.sort(key=lambda x: x["score"], reverse=True)
        accepted = []

        for cand in candidates:
            merged = False
            for acc in accepted:
                if abs(cand["timestamp_sec"] - acc["timestamp_sec"]) <= dedup_window_sec:
                    if acc["thumbnail_path"] is None and cand["thumbnail_path"] is not None:
                        acc["thumbnail_path"] = cand["thumbnail_path"]
                    if acc["text"] is None and cand["text"] is not None:
                        acc["text"] = cand["text"]
                    merged = True
                    break

            if not merged:
                accepted.append(cand)
                if len(accepted) >= top_k:
                    break

        return accepted