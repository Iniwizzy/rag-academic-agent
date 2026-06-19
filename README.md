# Academic RAG Assistant

Production-ready Retrieval-Augmented Generation web app for academic writing
(papers, theses, patents). FastAPI + LangChain agent backend, React + Tailwind
frontend with a Claude-style UI.

## Features

- 📎 Upload multiple **PDF / DOCX** files; chunked + embedded into local **ChromaDB**
- 🧠 LangChain **tool-calling agent** with two tools:
  - `document_retriever` — searches your uploaded documents
  - `web_search` — DuckDuckGo (default) or Tavily (if `TAVILY_API_KEY` set)
- 🗂️ Multiple **document collections** (sidebar)
- 💬 Claude-style chat UI with markdown rendering
- 🔌 OpenAI-compatible LLM (`https://api.cosmoshub.tech/v1`, model `kr/claude-opus-4.8`)

## Project layout

```
chatbot/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── config.py        # env vars + paths
│   │   ├── vectorstore.py   # Chroma + embeddings
│   │   ├── ingest.py        # upload + split + embed
│   │   ├── agent.py         # LLM + RAG/web tools
│   │   ├── schemas.py       # pydantic models
│   │   └── main.py          # FastAPI app
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Sidebar.jsx
    │   │   ├── Message.jsx
    │   │   └── ChatInput.jsx
    │   ├── api.js
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── postcss.config.js
```

## Backend setup

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt

# Configure environment
copy .env.example .env
# then edit .env and set OPENAI_API_KEY

# Run dev server
uvicorn app.main:app --reload --port 8000
```

Health check: <http://localhost:8000/health>
Interactive docs: <http://localhost:8000/docs>

> First run downloads the `all-MiniLM-L6-v2` embedding model (~90 MB).

### Environment variables (`backend/.env`)

| Var | Required | Default | Notes |
|---|---|---|---|
| `OPENAI_API_KEY` | ✅ | — | Cosmoshub or any OpenAI-compatible key |
| `OPENAI_BASE_URL` | | `https://api.cosmoshub.tech/v1` | |
| `LLM_MODEL` | | `kr/claude-opus-4.8` | |
| `LLM_TEMPERATURE` | | `0.3` | |
| `EMBEDDING_MODEL` | | `all-MiniLM-L6-v2` | HF model name |
| `TAVILY_API_KEY` | | empty | If empty, uses DuckDuckGo |
| `CHUNK_SIZE` / `CHUNK_OVERLAP` | | `1000` / `200` | |
| `RETRIEVER_K` | | `4` | top-k chunks per query |
| `CORS_ORIGINS` | | `http://localhost:5173` | comma-separated |

## Frontend setup

```powershell
cd frontend
npm install
npm run dev
```

Opens at <http://localhost:5173>. Requests to `/api/*` are proxied to the
backend on port 8000 (see `vite.config.js`).

## API reference

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | sanity check |
| GET | `/collections` | list collections + counts |
| DELETE | `/collections/{name}` | drop a collection |
| POST | `/upload` | multipart: `files[]`, `collection` |
| POST | `/chat` | `{ message, collection, history }` |

## Notes

- The agent auto-decides when to call RAG vs web search based on the user's
  question. Ask "find recent journals on X" to trigger web search; ask
  "summarize my paper" to trigger RAG.
- Vector data persists at `backend/data/chroma/`. Delete the folder to wipe.
- Uploaded files are kept at `backend/data/uploads/` for re-ingestion.
- For production: build the frontend with `npm run build` and serve `dist/`
  behind a reverse proxy; set `CORS_ORIGINS` accordingly.

## Troubleshooting

**`ModuleNotFoundError: langchain.chains`** — versions mixed. Stay on the
0.3.x line pinned in `requirements.txt`.

**`ImportError: cannot import name 'ModelProfile'`** — `langchain-huggingface`
or `langchain-openai` was upgraded to 1.x while core stayed on 0.3.x. Reinstall
from `requirements.txt`.

**Slow first response** — embedding model + Chroma cold start. Subsequent
queries are fast.
