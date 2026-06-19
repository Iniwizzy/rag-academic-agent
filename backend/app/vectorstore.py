"""Embeddings and ChromaDB vector store management (per-collection)."""
from functools import lru_cache

from langchain_chroma import Chroma
from langchain_huggingface import HuggingFaceEmbeddings

from . import config


@lru_cache(maxsize=1)
def get_embeddings() -> HuggingFaceEmbeddings:
    """Load the HuggingFace embedding model once and reuse it."""
    return HuggingFaceEmbeddings(model_name=config.EMBEDDING_MODEL)


def get_vectorstore(collection: str = config.DEFAULT_COLLECTION) -> Chroma:
    """Return a persistent Chroma vector store for the given collection."""
    return Chroma(
        collection_name=collection,
        embedding_function=get_embeddings(),
        persist_directory=str(config.CHROMA_DIR),
    )


def list_collections() -> list[dict]:
    """List all Chroma collections with their document counts."""
    import chromadb

    client = chromadb.PersistentClient(path=str(config.CHROMA_DIR))
    result = []
    for col in client.list_collections():
        try:
            count = client.get_collection(col.name).count()
        except Exception:
            count = 0
        result.append({"name": col.name, "count": count})
    return result


def delete_collection(collection: str) -> None:
    """Delete an entire Chroma collection."""
    import chromadb

    client = chromadb.PersistentClient(path=str(config.CHROMA_DIR))
    try:
        client.delete_collection(collection)
    except Exception:
        pass
