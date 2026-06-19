"""Pydantic request/response schemas."""
from pydantic import BaseModel


class ChatMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    collection: str = "default"
    history: list[ChatMessage] = []
    conversation_id: str | None = None
    model: str | None = None


class ChatResponse(BaseModel):
    answer: str
    collection: str
    conversation_id: str
    model: str


class ModelsResponse(BaseModel):
    models: list[str]
    default: str


class CollectionInfo(BaseModel):
    name: str
    count: int


class ConversationInfo(BaseModel):
    id: str
    title: str
    collection: str
    created_at: float
    updated_at: float


class StoredMessage(BaseModel):
    role: str
    content: str
    created_at: float


class ConversationDetail(ConversationInfo):
    messages: list[StoredMessage] = []


class RenameRequest(BaseModel):
    title: str
