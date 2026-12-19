import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import PIBConversationPicker from '@/components/pib/PIBConversationPicker';
import PIBUploadButton from '@/components/pib/PIBUploadButton';
import { draftFromSource, SOURCE_LIMIT } from '@/components/pib/blueprintSource';

const modes = [['import', 'Import exported conversations'], ['paste', 'Paste a ChatGPT Blueprint'], ['excerpts', 'Generate from selected excerpts']];

export default function PIBImport({ onDraft, busy, disabled, onBusyChange, initialSource = '' }) {
  const [mode, setMode] = useState(initialSource ? 'paste' : '');
  const [pasted, setPasted] = useState(initialSource);
  const [excerpts, setExcerpts] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const text = mode === 'paste' ? pasted : excerpts;
  const blocked = busy || disabled;

  function appendExcerpt(message) {
    const next = excerpts ? `${excerpts}\n\n${message}` : message;
    if (next.length > SOURCE_LIMIT) { setError('That message would exceed 12,000 characters. Copy a shorter passage into the excerpts box.'); return; }
    setExcerpts(next);
    setError('');
  }

  async function prepare() {
    setError(''); setNotice(''); onBusyChange(true);
    try { onDraft(await draftFromSource(text, mode)); setNotice('Draft fields added below. Review and edit them before saving.'); }
    catch (err) { setError(err.message || 'Couldn’t prepare your draft. Please try again.'); }
    finally { onBusyChange(false); }
  }

  return <section className="space-y-3 rounded-lg border border-white/15 p-4 text-white" aria-label="Blueprint sources">
    <h3 className="font-semibold">Start with a file or ChatGPT content</h3>
    <p className="text-sm text-white/70">Open a TXT, Markdown, or JSON Blueprint file. The file stays in your browser.</p>
    <div className="flex flex-wrap gap-2">
      <PIBUploadButton disabled={blocked} onRead={source => { setPasted(source); setMode('paste'); setError(''); setNotice('File opened in this browser. Review the text, then prepare your draft.'); }} />
      {modes.map(([key, label]) => <Button key={key} type="button" size="sm" variant={mode === key ? 'default' : 'outline'} aria-pressed={mode === key} disabled={blocked} onClick={() => { setMode(key); setError(''); setNotice(''); }}>{label}</Button>)}
    </div>
    {mode === 'import' && <PIBConversationPicker onExcerpt={appendExcerpt} disabled={blocked} />}
    {mode && <>
      <label className="block space-y-1 text-sm"><span>{mode === 'paste' ? 'Blueprint text or JSON' : 'Excerpts to use'}</span>
        <Textarea rows={5} maxLength={SOURCE_LIMIT} value={text} disabled={blocked} onChange={e => { (mode === 'paste' ? setPasted : setExcerpts)(e.target.value); setError(''); setNotice(''); }} />
      </label>
      <p className="text-xs text-white/70">{mode === 'paste' ? 'Plain text may be sent to AI to map it to the form.' : 'Only the text in this box is sent to AI when you generate.'} Remove private details you don’t want to share. {text.length.toLocaleString()} / 12,000</p>
      <Button type="button" onClick={prepare} disabled={blocked || !text.trim()}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{busy ? 'Preparing draft…' : mode === 'paste' ? 'Prepare Blueprint draft' : 'Generate draft from excerpts'}</Button>
    </>}
    {error && <p role="alert" className="text-sm text-red-300">{error}</p>}{notice && <p role="status" className="text-sm text-white/80">{notice}</p>}
  </section>;
}