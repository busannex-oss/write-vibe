const FILE_LIMIT = 50 * 1024 * 1024;

export async function readChatExport(file) {
  if (file.size > FILE_LIMIT) throw new Error('This file is over 50 MB. Use a smaller numbered export file or paste excerpts instead.');
  let data;
  try { data = JSON.parse((await file.text()).replace(/^\uFEFF/, '')); }
  catch { throw new Error('Choose a conversations JSON file from the unzipped ChatGPT export.'); }
  const chats = Array.isArray(data) ? data.filter(chat => chat?.mapping && typeof chat.mapping === 'object') : [];
  if (!chats.length) throw new Error('No conversations found. Choose conversations.json or a numbered conversations JSON file.');
  return chats;
}

export function chatMessages(chat) {
  if (!chat) return [];
  const nodes = chat.mapping;
  const visited = new Set();
  const path = [];
  let id = chat.current_node;
  while (typeof id === 'string' && Object.hasOwn(nodes, id) && !visited.has(id)) {
    visited.add(id);
    const node = nodes[id];
    path.push(node);
    id = node?.parent;
  }
  const ordered = path.length ? path.reverse() : Object.values(nodes).sort((a, b) => (a?.message?.create_time || 0) - (b?.message?.create_time || 0));
  return ordered.flatMap(node => {
    const message = node?.message;
    const role = message?.author?.role;
    if (!['user', 'assistant'].includes(role) || message.metadata?.is_visually_hidden_from_conversation) return [];
    const parts = message.content?.parts;
    const text = Array.isArray(parts) ? parts.filter(part => typeof part === 'string').join('\n').trim() : '';
    return text ? [{ role: role === 'user' ? 'You' : 'ChatGPT', text }] : [];
  });
}