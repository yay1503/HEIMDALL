import os
import psycopg
from dotenv import load_dotenv
from pgvector.psycopg import register_vector

load_dotenv()  # Reads your .env file

def get_connection():
    conn = psycopg.connect(os.getenv("DATABASE_URL"))
    conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
    conn.commit()
    register_vector(conn)
    return conn