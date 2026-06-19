import { useRef, useState } from 'react';
import { Paperclip, Send, X, Loader2 } from 'lucide-react';

export default function ChatInput({ onSend, onUpload, disabled, uploading }) {
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const fileRef = useRef(null);
  const taRef = useRef(null);

  const pickFiles = (e) => {
    const picked = Array.from(e.target.files || []);
    const valid = picked.filter((f) =>
      /\.(pdf|docx)$/i.test(f.name)
    );
    setFiles((prev) => [...prev, ...valid]);
    e.target.value = '';
  };

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const submit = async (e) => {
    e?.preventDefault();
    if (disabled) return;

    if (files.length > 0) {
      await onUpload(files);
      setFiles([]);
    }

    const trimmed = text.trim();
    if (trimmed) {
      onSend(trimmed);
      setText('');
      if (taRef.current) taRef.current.style.height = 'auto';
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const autoGrow = (e) => {
    setText(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 240) + 'px';
  };

  return (
    <form
      onSubmit={submit}
      className="border border-claude-border bg-claude-panel rounded-2xl shadow-lg"
    >
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2 px-3 pt-3">
          {files.map((f, i) => (
            <div
              key={i}
              className="flex items-center gap-2 bg-claude-bg border border-claude-border rounded-md px-2 py-1 text-xs"
            >
              <span className="truncate max-w-[200px]">{f.name}</span>
              <button
                type="button"
                onClick={() => removeFile(i)}
                className="text-claude-muted hover:text-red-400"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      <textarea
        ref={taRef}
        rows={1}
        value={text}
        onChange={autoGrow}
        onKeyDown={onKeyDown}
        placeholder="Ask about your documents, or request external references..."
        className="w-full bg-transparent resize-none px-4 pt-3 pb-2 focus:outline-none text-claude-text placeholder:text-claude-muted"
      />

      <div className="flex items-center justify-between px-3 pb-3">
        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            multiple
            accept=".pdf,.docx"
            onChange={pickFiles}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="p-2 rounded-md text-claude-muted hover:text-claude-text hover:bg-claude-border"
            title="Attach PDF or DOCX"
          >
            <Paperclip size={18} />
          </button>
          {uploading && (
            <span className="text-xs text-claude-muted flex items-center gap-1">
              <Loader2 size={12} className="animate-spin" /> Indexing files...
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={disabled || (!text.trim() && files.length === 0)}
          className="flex items-center gap-2 bg-claude-accent hover:bg-claude-accentHover text-white text-sm font-medium px-4 py-2 rounded-md disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {disabled ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Send size={14} />
          )}
          Send
        </button>
      </div>
    </form>
  );
}
