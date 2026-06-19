"""LangChain agent wiring: LLM + RAG retriever tool + web search tool."""
from langchain.agents import AgentExecutor, create_tool_calling_agent
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.tools import Tool
from langchain_openai import ChatOpenAI

from . import config
from .vectorstore import get_vectorstore

SYSTEM_PROMPT = (
    "You are an expert academic research assistant that helps users write "
    "papers, theses, and patents. You are precise, factual, and cite sources.\n\n"
    "You have two tools:\n"
    "1. `document_retriever` - search the user's UPLOADED documents (local "
    "knowledge base). Use this FIRST whenever the question could be answered "
    "from the user's own materials (their paper, references, drafts).\n"
    "2. `web_search` - search the public internet. Use this when the user asks "
    "for RECENT references, external papers, citations, or information that is "
    "clearly not in their uploaded documents.\n\n"
    "Decide intelligently which tool(s) to use. You may use both: retrieve from "
    "documents AND search the web when the user wants to enrich their work with "
    "external sources. When you cite uploaded documents, mention the source file "
    "name. When you cite web results, include the URL. If you don't know, say so. "
    "Always answer in the same language the user writes in (Indonesian or English)."
)


def _build_llm(model: str | None = None) -> ChatOpenAI:
    if not config.OPENAI_API_KEY:
        raise RuntimeError(
            "OPENAI_API_KEY is not set. Create backend/.env from .env.example."
        )
    chosen = model or config.LLM_MODEL
    if chosen not in config.LLM_MODELS:
        chosen = config.LLM_MODEL
    return ChatOpenAI(
        api_key=config.OPENAI_API_KEY,
        base_url=config.OPENAI_BASE_URL,
        model=chosen,
        temperature=config.LLM_TEMPERATURE,
    )


def _build_retriever_tool(collection: str) -> Tool:
    vectorstore = get_vectorstore(collection)
    retriever = vectorstore.as_retriever(search_kwargs={"k": config.RETRIEVER_K})

    def _retrieve(query: str) -> str:
        docs = retriever.invoke(query)
        if not docs:
            return "No relevant content found in the uploaded documents."
        parts = []
        for i, doc in enumerate(docs, 1):
            source = doc.metadata.get("source", "unknown")
            page = doc.metadata.get("page")
            loc = f"{source}" + (f", page {page + 1}" if page is not None else "")
            parts.append(f"[Doc {i} | {loc}]\n{doc.page_content.strip()}")
        return "\n\n".join(parts)

    return Tool(
        name="document_retriever",
        description=(
            "Search the user's uploaded documents (PDF/DOCX) stored in the local "
            "vector database. Input should be a focused search query. Returns "
            "relevant text chunks with their source file names."
        ),
        func=_retrieve,
    )


def _build_web_search_tool() -> Tool:
    """Return a web search tool. Uses Tavily if a key is set, else DuckDuckGo."""
    if config.TAVILY_API_KEY:
        from langchain_community.tools.tavily_search import TavilySearchResults

        search = TavilySearchResults(max_results=5, api_key=config.TAVILY_API_KEY)

        def _web(query: str) -> str:
            results = search.invoke(query)
            if isinstance(results, list):
                return "\n\n".join(
                    f"[{r.get('title', 'result')}] {r.get('url', '')}\n"
                    f"{r.get('content', '')}"
                    for r in results
                )
            return str(results)

        return Tool(
            name="web_search",
            description=(
                "Search the public internet for recent papers, journal "
                "references, and external information. Input is a search query."
            ),
            func=_web,
        )

    # Fallback: DuckDuckGo (no API key needed).
    from langchain_community.tools import DuckDuckGoSearchResults

    ddg = DuckDuckGoSearchResults(num_results=5)

    return Tool(
        name="web_search",
        description=(
            "Search the public internet for recent papers, journal references, "
            "and external information. Input is a search query."
        ),
        func=ddg.invoke,
    )


def build_agent(
    collection: str = config.DEFAULT_COLLECTION, model: str | None = None
) -> AgentExecutor:
    """Build a tool-calling agent bound to a specific document collection."""
    llm = _build_llm(model)
    tools = [_build_retriever_tool(collection), _build_web_search_tool()]

    prompt = ChatPromptTemplate.from_messages(
        [
            ("system", SYSTEM_PROMPT),
            MessagesPlaceholder("chat_history", optional=True),
            ("human", "{input}"),
            MessagesPlaceholder("agent_scratchpad"),
        ]
    )

    agent = create_tool_calling_agent(llm, tools, prompt)
    return AgentExecutor(
        agent=agent,
        tools=tools,
        verbose=True,
        handle_parsing_errors=True,
        max_iterations=6,
    )
