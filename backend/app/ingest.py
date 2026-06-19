"""Document ingestion: load PDF/DOCX, split, embed into Chroma."""
import shutil
from pathlib import Path

from fastapi import UploadFile
from langchain_community.document_loaders import Docx2txtLoader, PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter

from . import config
from .vectorstore import get_vectorstore

SUPPORTED_EXTENSIONS = {".pdf", ".docx"}


def _load_file(path: Path) -> list:
    """Load a single PDF or DOCX file into LangChain documents."""
    suffix = path.suffix.lower()
    if suffix == ".pdf":
        loader = PyPDFLoader(str(path))
    elif suffix == ".docx":
        loader = Docx2txtLoader(str(path))
    else:
        raise ValueError(f"Unsupported file type: {suffix}")
    return loader.load()


async def ingest_files(
    files: list[UploadFile], collection: str = config.DEFAULT_COLLECTION
) -> dict:
    """Save uploaded files, extract + chunk text, store embeddings in Chroma.

    Returns a summary dict with per-file chunk counts.
    """
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=config.CHUNK_SIZE,
        chunk_overlap=config.CHUNK_OVERLAP,
    )
    vectorstore = get_vectorstore(collection)

    results: list[dict] = []
    total_chunks = 0
    rejected: list[dict] = []

    for upload in files:
        filename = Path(upload.filename).name
        suffix = Path(filename).suffix.lower()

        if suffix not in SUPPORTED_EXTENSIONS:
            rejected.append({"filename": filename, "reason": "unsupported format"})
            await upload.close()
            continue

        dest = config.UPLOAD_DIR / f"{collection}__{filename}"
        with dest.open("wb") as buffer:
            shutil.copyfileobj(upload.file, buffer)
        await upload.close()

        try:
            docs = _load_file(dest)
        except Exception as exc:  # noqa: BLE001
            rejected.append({"filename": filename, "reason": str(exc)})
            continue

        chunks = splitter.split_documents(docs)
        # Tag each chunk with its source filename for citations.
        for chunk in chunks:
            chunk.metadata["source"] = filename
            chunk.metadata["collection"] = collection

        if chunks:
            vectorstore.add_documents(chunks)

        total_chunks += len(chunks)
        results.append({"filename": filename, "chunks": len(chunks)})

    return {
        "collection": collection,
        "files": results,
        "rejected": rejected,
        "total_chunks": total_chunks,
    }
