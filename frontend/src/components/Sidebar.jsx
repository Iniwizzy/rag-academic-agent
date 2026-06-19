import { useState } from 'react';
import {
  BookOpen,
  Plus,
  Trash2,
  PanelLeftClose,
  PanelLeft,
  FileText,
  MessageSquare,
  Pencil,
  Check,
  X,
} from 'lucide-react';

export default function Sidebar({
  collections,
  active,
  onSelect,
  onCreate,
  onDelete,
  collapsed,
  onToggle,
  conversations,
  activeConversationId,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
}) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');

  const submitCreate = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed);
    setName('');
    setCreating(false);
  };

  const submitRename = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    const trimmed = editTitle.trim();
    if (trimmed) onRenameConversation(id, trimmed);
    setEditingId(null);
    setEditTitle('');
  };

  if (collapsed) {
    return (
      <div className="flex flex-col items-center w-14 bg-claude-panel border-r border-claude-border py-3 gap-3">
        <button
          onClick={onToggle}
          className="p-2 rounded-md hover:bg-claude-border text-claude-muted hover:text-claude-text"
          title="Open sidebar"
        >
          <PanelLeft size={18} />
        </button>
        <button
          onClick={onNewChat}
          className="p-2 rounded-md hover:bg-claude-border text-claude-muted hover:text-claude-text"
          title="New chat"
        >
          <MessageSquare size={18} />
        </button>
        <button
          onClick={() => {
            onToggle();
            setCreating(true);
          }}
          className="p-2 rounded-md hover:bg-claude-border text-claude-muted hover:text-claude-text"
          title="New collection"
        >
          <Plus size={18} />
        </button>
      </div>
    );
  }

  return (
    <aside className="flex flex-col w-72 bg-claude-panel border-r border-claude-border">
      <div className="flex items-center justify-between px-4 py-3 border-b border-claude-border">
        <div className="flex items-center gap-2">
          <BookOpen size={18} className="text-claude-accent" />
          <span className="font-semibold text-sm">Academic RAG</span>
        </div>
        <button
          onClick={onToggle}
          className="p-1.5 rounded-md hover:bg-claude-border text-claude-muted hover:text-claude-text"
          title="Collapse"
        >
          <PanelLeftClose size={16} />
        </button>
      </div>

      {/* New chat */}
      <div className="px-3 py-2">
        <button
          onClick={onNewChat}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md bg-claude-accent hover:bg-claude-accentHover text-white"
        >
          <MessageSquare size={14} /> New chat
        </button>
      </div>

      {/* Chat history */}
      <div className="flex-1 overflow-y-auto px-2 pb-2 min-h-0">
        <p className="px-3 pt-2 pb-1 text-[10px] uppercase tracking-wide text-claude-muted">
          Chat history
        </p>
        {conversations.length === 0 ? (
          <p className="px-3 py-1 text-xs text-claude-muted">No conversations yet.</p>
        ) : (
          conversations.map((c) => (
            <div
              key={c.id}
              className={`group flex items-center justify-between px-3 py-2 rounded-md cursor-pointer mb-0.5 ${
                c.id === activeConversationId
                  ? 'bg-claude-border text-claude-text'
                  : 'hover:bg-claude-border/60 text-claude-muted'
              }`}
              onClick={() => editingId !== c.id && onSelectConversation(c.id)}
            >
              {editingId === c.id ? (
                <form onSubmit={(e) => submitRename(e, c.id)} className="flex items-center gap-1 w-full">
                  <input
                    autoFocus
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    className="flex-1 min-w-0 bg-claude-bg border border-claude-border rounded px-1.5 py-0.5 text-xs focus:outline-none focus:border-claude-accent"
                  />
                  <button type="submit" className="text-claude-muted hover:text-green-400" title="Save">
                    <Check size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingId(null);
                    }}
                    className="text-claude-muted hover:text-red-400"
                    title="Cancel"
                  >
                    <X size={13} />
                  </button>
                </form>
              ) : (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    <MessageSquare size={13} className="shrink-0" />
                    <span className="truncate text-sm">{c.title}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(c.id);
                        setEditTitle(c.title);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-claude-muted hover:text-claude-text"
                      title="Rename"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Delete chat "${c.title}"?`)) onDeleteConversation(c.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-claude-muted hover:text-red-400"
                      title="Delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))
        )}
      </div>

      {/* Collections */}
      <div className="border-t border-claude-border">
        <div className="flex items-center justify-between px-4 py-2">
          <span className="text-[10px] uppercase tracking-wide text-claude-muted">
            Document collections
          </span>
          {!creating && (
            <button
              onClick={() => setCreating(true)}
              className="text-claude-muted hover:text-claude-text"
              title="New collection"
            >
              <Plus size={14} />
            </button>
          )}
        </div>

        {creating && (
          <form onSubmit={submitCreate} className="flex gap-2 px-3 pb-2">
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Collection name"
              className="flex-1 min-w-0 bg-claude-bg border border-claude-border rounded-md px-2 py-1.5 text-sm focus:outline-none focus:border-claude-accent"
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-claude-accent hover:bg-claude-accentHover text-white text-sm rounded-md"
            >
              Add
            </button>
          </form>
        )}

        <div className="max-h-44 overflow-y-auto px-2 pb-3">
          {collections.length === 0 ? (
            <p className="px-3 py-1 text-xs text-claude-muted">
              No collections. Upload PDF/DOCX to begin.
            </p>
          ) : (
            collections.map((c) => (
              <div
                key={c.name}
                className={`group flex items-center justify-between px-3 py-2 rounded-md cursor-pointer mb-1 ${
                  c.name === active
                    ? 'bg-claude-border text-claude-text'
                    : 'hover:bg-claude-border/60 text-claude-muted'
                }`}
                onClick={() => onSelect(c.name)}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText size={14} className="shrink-0" />
                  <span className="truncate text-sm">{c.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-claude-muted">{c.count}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`Delete collection "${c.name}"?`)) onDelete(c.name);
                    }}
                    className="opacity-0 group-hover:opacity-100 text-claude-muted hover:text-red-400"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
