import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Bot, User } from 'lucide-react';

export default function Message({ role, content }) {
  const isUser = role === 'user';
  return (
    <div className={`flex gap-3 px-4 py-5 ${isUser ? '' : 'bg-claude-panel/40'}`}>
      <div
        className={`shrink-0 w-8 h-8 rounded-md flex items-center justify-center ${
          isUser ? 'bg-claude-user' : 'bg-claude-accent'
        }`}
      >
        {isUser ? <User size={16} /> : <Bot size={16} className="text-white" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-claude-muted mb-1">
          {isUser ? 'You' : 'Assistant'}
        </div>
        {isUser ? (
          <p className="whitespace-pre-wrap leading-relaxed text-claude-text">
            {content}
          </p>
        ) : (
          <div className="markdown-body text-claude-text">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
