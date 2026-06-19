"""Application configuration loaded from environment variables."""
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

# --- LLM / Provider settings ---
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_BASE_URL = os.getenv("OPENAI_BASE_URL", "https://api.cosmoshub.tech/v1")
LLM_MODEL = os.getenv("LLM_MODEL", "kr/claude-opus-4.8")
LLM_TEMPERATURE = float(os.getenv("LLM_TEMPERATURE", "0.3"))

# Available models user can pick. Comma-separated in env; first is default.
LLM_MODELS = [
    m.strip() for m in os.getenv("LLM_MODELS", LLM_MODEL).split(",") if m.strip()
]
if LLM_MODEL not in LLM_MODELS:
    LLM_MODELS.insert(0, LLM_MODEL)

# --- Embeddings ---
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")

# --- Web search ---
# Optional. If set, Tavily is used; otherwise DuckDuckGo (no key required).
TAVILY_API_KEY = os.getenv("TAVILY_API_KEY", "")

# --- Storage paths ---
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.getenv("DATA_DIR", BASE_DIR / "data"))
UPLOAD_DIR = DATA_DIR / "uploads"
CHROMA_DIR = DATA_DIR / "chroma"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
CHROMA_DIR.mkdir(parents=True, exist_ok=True)

# --- Chunking ---
CHUNK_SIZE = int(os.getenv("CHUNK_SIZE", "1000"))
CHUNK_OVERLAP = int(os.getenv("CHUNK_OVERLAP", "200"))
RETRIEVER_K = int(os.getenv("RETRIEVER_K", "4"))

# --- CORS ---
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")

# --- Collections ---
DEFAULT_COLLECTION = "default"
