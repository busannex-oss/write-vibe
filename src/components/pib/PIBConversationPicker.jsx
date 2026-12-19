import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { chatMessages, readChatExport } from '@/components/pib/chatExport';

export default function PIBConversationPicker({ onExcerpt, disabled }) {
  const [chats, setChats] = useState([]);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(20);
  const messages = useMemo(() => chatMessages(chats[selected]), [chats, selected]);

  async function openFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setLoading(true);
    setError('');
    setSelected(0);
    setVisible(20);
    try { setChats(await readChatExport(file)); }
    catch (err) { setChats([]); setError(err.message); }
    finally { setLoading(false); }
  }

  return <div className="space-y-3">
    <p className="text-sm text-white/70"><a href="https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data" target="_blank" rel="noreferrer" className="underline">Export your ChatGPT data</a>, unzip it, then open a conversations JSON file. The file stays in this browser.</p>
    <label className="block space-y-1 text-sm">
      <span>Conversations JSON file</span>
      <input className="block w-full rounded-md border p-2" type="file" accept=".json,application/json" onChange={openFile} disabled={disabled || loading} />
    </label>
    {loading && <p role="status">Reading conversations…</p>}
    {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
    {!!chats.length && <>
      <label className="block space-y-1 text-sm"><span>Conversation ({chats.length})</span>
        <select className="block w-full rounded-md border p-2" value={selected} disabled={disabled || loading} onChange={e => { setSelected(Number(e.target.value)); setVisible(20); }}>
          {chats.map((chat, index) => <option key={index} value={index}>{index + 1}. {typeof chat.title === 'string' && chat.title.trim() ? chat.title : 'Untitled conversation'}</option>)}
        </select>
      </label>
      <div className="max-h-72 space-y-3 overflow-auto rounded-md border border-white/15 p-3">
        {!messages.length && <p className="text-sm text-white/70">No text messages in this conversation.</p>}
        {messages.slice(0, visible).map(({ role, text }, i) => <div key={`${selected}-${i}`} className="space-y-1 border-b border-white/10 pb-2">
          <p className="text-sm font-medium">{role}</p><p className="max-h-36 overflow-auto whitespace-pre-wrap break-words text-sm text-white/70">{text}</p>
          <Button type="button" size="sm" variant="outline" disabled={disabled || loading} onClick={() => onExcerpt(`${role}: ${text}`)}>Add message to excerpts</Button>
        </div>)}
        {messages.length > visible && <Button type="button" variant="outline" size="sm" onClick={() => setVisible(count => count + 20)}>Show more messages</Button>}
      </div>
    </>}
  </div>;
}