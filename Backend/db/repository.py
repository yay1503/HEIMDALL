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