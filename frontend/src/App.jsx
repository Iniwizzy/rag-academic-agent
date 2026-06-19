import { useEffect, useRef, useState } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import Sidebar from './components/Sidebar.jsx';
import Message from './components/Message.jsx';
import ChatInput from './components/ChatInput.jsx';
import {
  listCollections,
  deleteCollection,
  uploadFiles,
  sendChat,
  listConversations,
  getConversation,
  renameConversation,
  deleteConversation,
  listModels,
} from './api.js';

const STARTER_PROMPTS = [
  'Summarize the research problem and methodology of my uploaded paper for Chapter 1.',
  'Find recent journal references on personal data protection compliance from the web.',
  'Compare findings in my documents with current literature and suggest research gaps.',
];

export default function App() {
  const [collections, setCollections] = useState([]);
  const [activeCollection, setActiveCollection] = useState('default');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [error, setError] = useState('');
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [models, setModels] = useState([]);
  const [activeModel, setActiveModel] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    refreshCollections();
    refreshConversations();
    refreshModels();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, loading]);

  const refreshCollections = async () => {
    try {
      const data = await listCollections();
      setCollections(data);
      if (data.length && !data.find((c) => c.name === activeCollection)) {
        setActiveCollection(data[0].name);
      }
    } catch (e) {
      setError(e.message);
    }
  };

  const refreshConversations = async () => {
    try {
      setConversations(await listConversations());
    } catch (e) {
      setError(e.message);
    }
  };

  const refreshModels = async () => {
    try {
      const data = await listModels();
      setModels(data.models || []);
      setActiveModel(data.default || data.models?.[0] || '');
    } catch (e) {
      setError(e.message);
    }
  };

  const newChat = () => {
    setConversationId(null);
    setMessages([]);
    setError('');
  };

  const openConversation = async (id) => {
    try {
      const conv = await getConversation(id);
      setConversationId(conv.id);
      setActiveCollection(conv.collection);
      setMessages(conv.messages.map((m) => ({ role: m.role, content: m.content })));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  };

  const handleRenameConversation = async (id, title) => {
    try {
      await renameConversation(id, title);
      await refreshConversations();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleDeleteConversation = async (id) => {
    try {
      await deleteConversation(id);
      if (id === conversationId) newChat();
      await refreshConversations();
    } catch (e) {
      setError(e.message);
    }
  };

  const createCollection = (name) => {
    if (!collections.find((c) => c.name === name)) {
      setCollections((prev) => [...prev, { name, count: 0 }]);
    }
    setActiveCollection(name);
  };

  const removeCollection = async (name) => {
    try {
      await deleteCollection(name);
      const remaining = collections.filter((c) => c.name !== name);
      setCollections(remaining);
      if (activeCollection === name) {
        setActiveCollection(remaining[0]?.name || 'default');
      }
    } catch (e) {
      setError(e.message);
    }
  };

  const handleUpload = async (files) => {
    setUploading(true);
    setError('');
    try {
      const result = await uploadFiles(files, activeCollection);
      const summary = result.files
        .map((f) => `\`${f.filename}\` (${f.chunks} chunks)`)
        .join(', ');
      const rejected = (result.rejected || [])
        .map((r) => `\`${r.filename}\` (${r.reason})`)
        .join(', ');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            `📎 Indexed into **${activeCollection}**: ${summary || 'none'}` +
            (rejected ? `\n\nRejected: ${rejected}` : ''),
        },
      ]);
      await refreshCollections();
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSend = async (text) => {
    const userMsg = { role: 'user', content: text };
    const next = [...messages, userMsg];
    setMessages(next);
    setLoading(true);
    setError('');
    try {
      const res = await sendChat({
        message: text,
        collection: activeCollection,
        history: next.slice(-12),
        conversationId,
        model: activeModel,
      });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.answer },
      ]);
      if (res.conversation_id && res.conversation_id !== conversationId) {
        setConversationId(res.conversation_id);
      }
      refreshConversations();
    } catch (e) {
      setError(e.message);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `⚠️ Error: ${e.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const isEmpty = messages.length === 0;

  return (
    <div className="h-full flex bg-claude-bg text-claude-text">
      <Sidebar
        collections={collections}
        active={activeCollection}
        onSelect={(n) => setActiveCollection(n)}
        onCreate={createCollection}
        onDelete={removeCollection}
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        conversations={conversations}
        activeConversationId={conversationId}
        onNewChat={newChat}
        onSelectConversation={openConversation}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
      />

      <main className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center justify-between px-6 py-3 border-b border-claude-border">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-claude-accent" />
            <h1 className="font-semibold">Academic RAG Assistant</h1>
          </div>
          <div className="flex items-center gap-3 text-xs text-claude-muted">
            {models.length > 0 && (
              <select
                value={activeModel}
                onChange={(e) => setActiveModel(e.target.value)}
                className="bg-claude-bg border border-claude-border rounded-md px-2 py-1 text-xs text-claude-text focus:outline-none focus:border-claude-accent cursor-pointer"
                title="Select model"
              >
                {models.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            )}
            <div className="flex items-center gap-2">
              <BookOpen size={14} />
              <span>
                Collection: <strong className="text-claude-text">{activeCollection}</strong>
              </span>
            </div>
          </div>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          {isEmpty ? (
            <div className="h-full flex flex-col items-center justify-center px-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-claude-accent/20 flex items-center justify-center mb-4">
                <Sparkles className="text-claude-accent" size={22} />
              </div>
              <h2 className="text-2xl font-semibold mb-2">
                Write papers, theses, and patents with grounded AI.
              </h2>
              <p className="text-claude-muted max-w-xl mb-8">
                Attach PDF or DOCX references, then ask anything. The agent searches
                your documents first and can pull recent web sources when needed.
              </p>
              <div className="grid sm:grid-cols-3 gap-3 w-full max-w-3xl">
                {STARTER_PROMPTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => handleSend(p)}
                    className="text-left text-sm px-4 py-3 border border-claude-border rounded-lg hover:bg-claude-panel text-claude-muted hover:text-claude-text"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto py-4">
              {messages.map((m, i) => (
                <Message key={i} role={m.role} content={m.content} />
              ))}
              {loading && (
                <div className="px-4 py-5 bg-claude-panel/40 flex gap-3">
                  <div className="w-8 h-8 rounded-md bg-claude-accent flex items-center justify-center">
                    <Sparkles size={14} className="text-white" />
                  </div>
                  <div className="flex items-center gap-1 pt-3 text-claude-muted">
                    <span className="dot w-1.5 h-1.5 rounded-full bg-claude-muted inline-block" />
                    <span className="dot w-1.5 h-1.5 rounded-full bg-claude-muted inline-block" />
                    <span className="dot w-1.5 h-1.5 rounded-full bg-claude-muted inline-block" />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-4 pb-4 pt-2">
          <div className="max-w-3xl mx-auto">
            {error && (
              <div className="mb-2 text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-md px-3 py-2">
                {error}
              </div>
            )}
            <ChatInput
              onSend={handleSend}
              onUpload={handleUpload}
              disabled={loading}
              uploading={uploading}
            />
            <p className="text-[11px] text-claude-muted mt-2 text-center">
              Files are embedded locally in ChromaDB. The agent decides between RAG and web search.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
