import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SOURCE_LIMIT } from '@/components/pib/blueprintSource';

export default function PIBUploadButton({ onRead, disabled }) {
  const input = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function readFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setLoading(true);
    try {
      if (!/\.(txt|md|json)$/i.test(file.name)) throw new Error('Choose a TXT, Markdown, or JSON Blueprint file.');
      if (file.size > SOURCE_LIMIT * 4 + 3) throw new Error('Choose a Blueprint file with up to 12,000 characters.');
      const text = (await file.text()).trim();
      if (!text || /\u0000/.test(text)) throw new Error('This file doesn’t contain readable Blueprint text.');
      if (text.length > SOURCE_LIMIT) throw new Error('Choose a Blueprint file with up to 12,000 characters.');
      onRead(text);
    } catch (err) {
      setError(err.message || 'Couldn’t read this file. Choose it again or paste the text.');
    } finally {
      setLoading(false);
    }
  }

  return <div>
    <input ref={input} hidden type="file" accept=".txt,.md,.json,text/plain,text/markdown,application/json" onChange={readFile} disabled={loading || disabled} />
    <Button type="button" variant="outline" size="sm" disabled={loading || disabled} onClick={() => input.current?.click()} title="Open a TXT, Markdown, or JSON Blueprint file">
      <Upload className="mr-2 h-4 w-4" />{loading ? 'Reading file…' : 'Upload Blueprint'}
    </Button>
    {error && <p role="alert" className="mt-1 text-sm text-red-300">{error}</p>}
  </div>;
}