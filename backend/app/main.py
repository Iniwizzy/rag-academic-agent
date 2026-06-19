"""FastAPI entrypoint: /upload, /chat, /collections endpoints."""
import logging
import traceback

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from langchain_core.messages import AIMessage, HumanMessage

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("rag")

from . import config
from .agent import build_agent
from .ingest import ingest_files
from .schemas import (
    ChatRequest,
    ChatResponse,
    CollectionInfo,
    ConversationDetail,
    ConversationInfo,
    ModelsResponse,
    RenameRequest,
)
from . import db
from .vectorstore import delete_collection, list_collections

app = FastAPI(title="Academic RAG Assistant", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup() -> None:
    db.init_db()


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "model": config.LLM_MODEL}

@app.get("/models", response_model=ModelsResponse)
def models() -> ModelsResponse:
    return ModelsResponse(models=config.LLM_MODELS, default=config.LLM_MODEL)


@app.get("/collections", response_model=list[CollectionInfo])
def collections() -> list[CollectionInfo]:
    return [CollectionInfo(**c) for c in list_collections()]


@app.delete("/collections/{name}")
def remove_collection(name: str) -> dict:
    delete_collection(name)
    return {"deleted": name}


@app.post("/upload")
async def upload(
    files: list[UploadFile] = File(...),
    collection: str = Form(config.DEFAULT_COLLECTION),
) -> dict:
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")

    collection = (collection or config.DEFAULT_COLLECTION).strip() or config.DEFAULT_COLLECTION
    summary = await ingest_files(files, collection=collection)
    if not summary["files"] and summary["rejected"]:
        raise HTTPException(
            status_code=400,
            detail={"message": "All files rejected", "rejected": summary["rejected"]},
        )
    return summary


@app.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest) -> ChatResponse:
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Empty message")

    collection = (req.collection or config.DEFAULT_COLLECTION).strip() or config.DEFAULT_COLLECTION

    # Resolve or create conversation
    conversation_id = req.conversation_id
    if conversation_id and db.get_conversation(conversation_id) is None:
        conversation_id = None
    if conversation_id is None:
        title = req.message.strip()[:60] or "New chat"
        conv = db.create_conversation(title=title, collection=collection)
        conversation_id = conv["id"]

    model = req.model if req.model in config.LLM_MODELS else config.LLM_MODEL
    agent = build_agent(collection, model)

    history = []
    for m in req.history[-12:]:  # cap context
        if m.role == "user":
            history.append(HumanMessage(content=m.content))
        elif m.role == "assistant":
            history.append(AIMessage(content=m.content))

    try:
        result = agent.invoke({"input": req.message, "chat_history": history})
    except Exception as exc:  # noqa: BLE001
        logger.error("Agent failure:\n%s", traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Agent error: {exc}") from exc

    answer = result.get("output") or result.get("answer") or ""
    if isinstance(answer, list):  # tool-calling agents may return list of blocks
        answer = "\n".join(
            b.get("text", "") if isinstance(b, dict) else str(b) for b in answer
        )

    # Persist turn
    db.add_message(conversation_id, "user", req.message)
    db.add_message(conversation_id, "assistant", answer)

    return ChatResponse(
        answer=answer,
        collection=collection,
        conversation_id=conversation_id,
        model=model,
    )


# --- Conversation history ---
@app.get("/conversations", response_model=list[ConversationInfo])
def conversations() -> list[ConversationInfo]:
    return [ConversationInfo(**c) for c in db.list_conversations()]


@app.get("/conversations/{cid}", response_model=ConversationDetail)
def conversation_detail(cid: str) -> ConversationDetail:
    conv = db.get_conversation(cid)
    if conv is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return ConversationDetail(**conv)


@app.patch("/conversations/{cid}")
def conversation_rename(cid: str, req: RenameRequest) -> dict:
    title = req.title.strip()
    if not title:
        raise HTTPException(status_code=400, detail="Empty title")
    if not db.rename_conversation(cid, title):
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"id": cid, "title": title}


@app.delete("/conversations/{cid}")
def conversation_delete(cid: str) -> dict:
    if not db.delete_conversation(cid):
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"deleted": cid}
