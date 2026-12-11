import uuid

import psycopg

def create_video(conn,filename: str, filepath: str):

    video_id = str(uuid.uuid4())

    with conn.cursor() as cur:

        cur.execute(
            """
            INSERT INTO videos (id, filename, filepath,status)
            VALUES (%s, %s, %s ,'pending')
            RETURNING id
            """,
            (video_id, filename, filepath)
        )

        new_video_id = cur.fetchone()[0]
    conn.commit()
    return new_video_id

def update_video_status(conn, video_id, status: str ,duration = None,error_message = None):

    with conn.cursor() as cur:
        cur.execute(
            """
            UPDATE videos
            SET status = %s, 
                duration = COALESCE(%s, duration), 
                error_message = %s
            WHERE id = %s
            """
        , (status, duration, error_message, video_id))

    conn.commit()

def bulk_insert_frames(conn, rows):
    if not rows:
        return  # Skip if the list is empty

    query = """
        INSERT INTO frame_embeddings (video_id, timestamp, thumbnail, embedding)
        VALUES (%s, %s, %s, %s);
    """

    with conn.cursor() as cur:
        cur.executemany(query, rows)
    conn.commit()

def bulk_insert_transcripts(conn, rows):
    if not rows:
        return  # Skip if the list is empty

    query = """
        INSERT INTO transcript_embeddings (video_id,start_sec,end_sec, text,embedding)
        VALUES (%s, %s, %s, %s, %s);
    """

    with conn.cursor() as cur:
        cur.executemany(query, rows)
    conn.commit()

def search_frames(conn : psycopg.Connection,
                  video_id,
                  query_embedding,
                  limit: int = 5):

    query = """
        SELECT
          timestamp,
          thumbnail, 
          embedding <=> %s AS distance
        FROM frame_embeddings
        WHERE video_id = %s
        ORDER BY embedding <=> %s
        LIMIT %s;
            """

    with conn.cursor() as cur:
        cur.execute(query, (query_embedding, video_id, query_embedding, limit))
        results = cur.fetchall()


    return results


def search_transcripts(conn : psycopg.Connection,
                       video_id,
                       query_embedding,
                       limit: int = 5):

    query = """
        SELECT
          start_sec,
          end_sec,
          text, 
          embedding <=> %s AS distance
        FROM transcript_embeddings
        WHERE video_id = %s
        ORDER BY embedding <=> %s
        LIMIT %s;
            """

    with conn.cursor() as cur:
        cur.execute(query, (query_embedding, video_id, query_embedding, limit))
        results = cur.fetchall()


    return results

def list_videos(conn : psycopg.Connection) -> list[dict]:
    query = """
        SELECT id, filename, filepath, status, duration, error_message,created_at
        FROM videos
        ORDER BY created_at DESC;
    """

    with conn.cursor() as cur:
        cur.execute(query)
        results = cur.fetchall()

    return [
        {
            "id": row[0],
            "filename": row[1],
            "filepath": row[2],
            "status": row[3],
            "duration": row[4],
            "error_message": row[5],
            "created_at": row[6]
        }
        for row in results
    ]


def get_video(conn: psycopg.Connection, video_id: str) -> dict | None:
    query = """
        SELECT id, filename, filepath, status, duration, error_message, created_at
        FROM videos
        WHERE id = %s;
    """

    with conn.cursor() as cur:
        cur.execute(query, (video_id,))
        result = cur.fetchone()

    if result is None:
        return None

    return {
        "id": result[0],
        "filename": result[1],
        "filepath": result[2],
        "status": result[3],
        "duration": result[4],
        "error_message": result[5],
        "created_at": result[6].isoformat() if result[6] else None
    }


def search_all_frames(
    conn: psycopg.Connection,
    query_embedding,
    limit: int = 30,
):
    query = """
        SELECT
            f.video_id::text,
            v.filename,
            f.timestamp,
            f.thumbnail,
            f.embedding <=> %s AS distance
        FROM frame_embeddings f
        JOIN videos v ON v.id = f.video_id
        WHERE v.status = 'ready'
        ORDER BY f.embedding <=> %s
        LIMIT %s;
    """
    with conn.cursor() as cur:
        cur.execute(query, (query_embedding, query_embedding, limit))
        return cur.fetchall()


def search_all_transcripts(
    conn: psycopg.Connection,
    query_embedding,
    limit: int = 30,
):
    query = """
        SELECT
            t.video_id::text,
            v.filename,
            t.start_sec,
            t.end_sec,
            t.text,
            t.embedding <=> %s AS distance
        FROM transcript_embeddings t
        JOIN videos v ON v.id = t.video_id
        WHERE v.status = 'ready'
        ORDER BY t.embedding <=> %s
        LIMIT %s;
    """
    with conn.cursor() as cur:
        cur.execute(query, (query_embedding, query_embedding, limit))
        return cur.fetchall()


def list_videos(conn: psycopg.Connection) -> list[dict]:
    query = """
        SELECT
            v.id,
            v.filename,
            v.filepath,
            v.duration,
            v.status,
            v.error_message,
            v.created_at,
            COALESCE(p.previews, ARRAY[]::text[]) AS preview_thumbnails,
            COALESCE(p.frame_count, 0) AS frame_count
        FROM videos v
        LEFT JOIN LATERAL (
            WITH ordered AS (
                SELECT
                    thumbnail,
                    ROW_NUMBER() OVER (ORDER BY timestamp ASC) AS rn,
                    COUNT(*) OVER () AS cnt
                FROM frame_embeddings
                WHERE video_id = v.id
            )
            SELECT
                ARRAY(
                    SELECT thumbnail
                    FROM ordered
                    WHERE cnt <= 6 OR rn IN (
                        GREATEST(1, FLOOR(cnt * 0.15)),
                        GREATEST(1, FLOOR(cnt * 0.30)),
                        GREATEST(1, FLOOR(cnt * 0.45)),
                        GREATEST(1, FLOOR(cnt * 0.60)),
                        GREATEST(1, FLOOR(cnt * 0.75)),
                        GREATEST(1, FLOOR(cnt * 0.88))
                    )
                    ORDER BY rn ASC
                ) AS previews,
                (SELECT MAX(cnt) FROM ordered) AS frame_count
        ) p ON TRUE
        ORDER BY v.created_at DESC;
    """
    with conn.cursor() as cur:
        cur.execute(query)
        rows = cur.fetchall()
    return [
        {
            "id": str(r[0]),
            "filename": r[1],
            "filepath": r[2],
            "duration": r[3],
            "status": r[4],
            "error_message": r[5],
            "created_at": r[6].isoformat() if r[6] else None,
            "preview_thumbnails": r[7],
            "frame_count": r[8],
        }
        for r in rows
    ]


def get_video_transcript(conn: psycopg.Connection, video_id: str) -> list[dict]:
    query = """
        SELECT start_sec, end_sec, text
        FROM transcript_embeddings
        WHERE video_id = %s
        ORDER BY start_sec ASC;
    """
    with conn.cursor() as cur:
        cur.execute(query, (video_id,))
        rows = cur.fetchall()
    return [
        {
            "start_sec": r[0],
            "end_sec": r[1],
            "text": r[2],
        }
        for r in rows
    ]


def get_video_frames(conn: psycopg.Connection, video_id: str) -> list[dict]:
    query = """
        SELECT timestamp, thumbnail
        FROM frame_embeddings
        WHERE video_id = %s
        ORDER BY timestamp ASC;
    """
    with conn.cursor() as cur:
        cur.execute(query, (video_id,))
        rows = cur.fetchall()
    return [
        {
            "timestamp_sec": r[0],
            "thumbnail_path": r[1],
        }
        for r in rows
    ]


def delete_video(conn: psycopg.Connection, video_id: str) -> dict | None:
    query = """
        DELETE FROM videos
        WHERE id = %s
        RETURNING id::text, filepath;
    """
    with conn.cursor() as cur:
        cur.execute(query, (video_id,))
        row = cur.fetchone()
    conn.commit()
    if row is None:
        return None
    return {
        "id": row[0],
        "filepath": row[1],
    }