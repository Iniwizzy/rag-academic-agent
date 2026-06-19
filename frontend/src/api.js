// Thin API wrapper. Vite proxies /api -> http://localhost:8000.
const BASE = '/api';

export async function listCollections() {
  const r = await fetch(`${BASE}/collections`);
  if (!r.ok) throw new Error('Failed to list collections');
  return r.json();
}

export async function listModels() {
  const r = await fetch(`${BASE}/models`);
  if (!r.ok) throw new Error('Failed to list models');
  return r.json();
}

export async function deleteCollection(name) {
  const r = await fetch(`${BASE}/collections/${encodeURIComponent(name)}`, {
    method: 'DELETE',
  });
  if (!r.ok) throw new Error('Failed to delete collection');
  return r.json();
}

export async function uploadFiles(files, collection = 'default') {
  const fd = new FormData();
  for (const f of files) fd.append('files', f);
  fd.append('collection', collection);
  const r = await fetch(`${BASE}/upload`, { method: 'POST', body: fd });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error(err.detail?.message || err.detail || 'Upload failed');
  }
  return r.json();
}

export async function sendChat({ message, collection, history, conversationId, model }) {
  const r = await fetch(`${BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      collection,
      history,
      conversation_id: conversationId ?? null,
      model: model ?? null,
    }),
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error(err.detail || 'Chat failed');
  }
  return r.json();
}

// --- Conversation history ---
export async function listConversations() {
  const r = await fetch(`${BASE}/conversations`);
  if (!r.ok) throw new Error('Failed to list conversations');
  return r.json();
}

export async function getConversation(id) {
  const r = await fetch(`${BASE}/conversations/${encodeURIComponent(id)}`);
  if (!r.ok) throw new Error('Failed to load conversation');
  return r.json();
}

export async function renameConversation(id, title) {
  const r = await fetch(`${BASE}/conversations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  if (!r.ok) throw new Error('Failed to rename conversation');
  return r.json();
}

export async function deleteConversation(id) {
  const r = await fetch(`${BASE}/conversations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!r.ok) throw new Error('Failed to delete conversation');
  return r.json();
}
