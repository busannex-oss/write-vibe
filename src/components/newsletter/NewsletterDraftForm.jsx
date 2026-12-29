import React, { useState } from "react";
import { CheckCircle2, Copy, Loader2, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";

export default function NewsletterDraftForm({ draft, onSave, onDelete, saving, deleting }) {
  const [form, setForm] = useState({
    subject: draft.subject || "",
    preview_text: draft.preview_text || "",
    body: draft.body || "",
  });
  const { toast } = useToast();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const copy = async () => {
    await navigator.clipboard.writeText(`${form.subject}\n\n${form.body}`);
    toast({ title: "Newsletter copied" });
  };

  return (
    <div className="space-y-3">
      <Input aria-label="Subject" placeholder="Subject" value={form.subject} onChange={set("subject")} />
      <Input aria-label="Preview text" placeholder="Inbox preview line" value={form.preview_text} onChange={set("preview_text")} />
      <Textarea aria-label="Newsletter text" className="min-h-[20rem] leading-7" value={form.body} onChange={set("body")} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => onSave(form)} disabled={saving || !form.subject.trim()}>
          {saving ? <Loader2 className="animate-spin" /> : <Save />}Save changes
        </Button>
        <Button variant="outline" onClick={copy}><Copy />Copy</Button>
        {draft.status !== "sent" && (
          <Button variant="outline" disabled={saving || !form.subject.trim()}
            onClick={() => window.confirm("Mark this newsletter as sent?") && onSave({ ...form, status: "sent" })}>
            <CheckCircle2 />Mark as sent
          </Button>
        )}
        <Button variant="ghost" className="ml-auto" disabled={deleting}
          onClick={() => window.confirm("Delete this newsletter?") && onDelete()}>
          <Trash2 />Delete
        </Button>
      </div>
    </div>
  );
}