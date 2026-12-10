import argparse
from Backend.db.connection import get_connection
from Backend.search.engine import SearchEngine


def format_timestamp(seconds: float) -> str:
    mins, secs = divmod(int(seconds), 60)
    return f"{mins:02d}:{secs:02d}"


def main():
    parser = argparse.ArgumentParser(description="Search a video by visual, audio, or hybrid mode.")
    parser.add_argument("video_id", help="UUID of the video in PostgreSQL")
    parser.add_argument("query", help="Search query text")
    parser.add_argument(
        "--mode",
        choices=["hybrid", "visual", "audio"],
        default="hybrid",
        help="Search modality to test (default: hybrid)",
    )
    parser.add_argument("--top-k", type=int, default=5, help="Number of results to print (default: 5)")
    args = parser.parse_args()

    conn = get_connection()
    try:
        engine = SearchEngine(device="cpu")
        results = engine.search(
            conn=conn,
            video_id=args.video_id,
            query=args.query,
            mode=args.mode,
            top_k=args.top_k,
        )

        print(f'\nQuery: "{args.query}" | Mode: {args.mode} | Top {len(results)} results\n')
        if not results:
            print("No matches found.")
            return

        for idx, r in enumerate(results, start=1):
            ts = format_timestamp(r["timestamp_sec"])
            thumb = r["thumbnail_path"] or "N/A"
            snippet = r["text"] or "(no transcript match)"

            print(f"{idx}. [{ts}]  RRF Score: {r['score']:.4f}  ({r['match_type']})")
            print(f"   Thumbnail : {thumb}")
            print(f"   Transcript: {snippet}\n")
    finally:
        conn.close()


if __name__ == "__main__":
    main()