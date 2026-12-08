import psycopg
from pgvector.psycopg import register_vector
from connection import get_connection
from dotenv import load_dotenv
import os

conn = get_connection()

conn.execute("""
CREATE TABLE IF NOT EXISTS videos (
    id UUID PRIMARY KEY,
    filename TEXT NOT NULL,
    filepath TEXT NOT NULL,
    duration DOUBLE PRECISION ,
    status TEXT NOT NULL,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL,
    )
""")

conn.execute("""
    CREATE TABLE IF NOT EXISTs frame_embeddings(
    id BIGSERIAL PRIMARY KEY,
    video_id UUID NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    timestamp DOUBLE PRECISION NOT NULL,
    thumbnail TEXT NOT NULL,
    embedding VECTOR(768) NOT NULL,
    )
""")

conn.execute("""
CREATE TABLE IF NOT EXISTS transcript_embeddings(
    id BIGSERIAL PRIMARY KEY,
    video_id UUID NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    start_sec DOUBLE PRECISION NOT NULL,
    end_sec DOUBLE PRECISION NOT NULL,
    text TEXT NOT NULL,
    embedding VECTOR(384) NOT NULL,
    )
""")

conn.commit()

conn.close()