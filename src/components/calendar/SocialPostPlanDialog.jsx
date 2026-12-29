import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { calendarEventsKey } from '@/components/calendar/useCalendarEvents';

const channels = ['Facebook', 'Instagram', 'LinkedIn', 'X', 'Google Business Profile', 'Other'];

export default function SocialPostPlanDialog({ plan, selectedDay, onClose, onSaved }) {
  const [date, setDate] = useState(plan?.planned_date ?? selectedDay);
  const [channel, setChannel] = useState(plan?.channel ?? channels[0]);
  const [caption, setCaption] = useState(plan?.caption ?? '');
  const [removing, setRemoving] = useState(false);
  const client = useQueryClient();
  const isNewsletter = plan?.channel === 'Newsletter';
  const noun = isNewsletter ? 'newsletter' : 'post';
  const mutation = useMutation({
    mutationFn: (remove) => {
      const entity = base44.entities.SocialPostPlan;
      const values = { planned_date: date, channel, caption: caption.trim() };
      if (remove) return entity.delete(plan.id);
      return plan ? entity.update(plan.id, values) : entity.create(values);
    },
    onSuccess: async (_, remove) => {
      await client.invalidateQueries({ queryKey: calendarEventsKey });
      if (!remove) onSaved(date);
      onClose();
    },
  });

  return <Dialog open onOpenChange={open => { if (!open && !mutation.isPending) onClose(); }}>
    <DialogContent className="border-white/10 bg-slate-900 text-white">
      <DialogHeader><DialogTitle>{plan ? `Edit planned ${noun}` : 'Plan a social post'}</DialogTitle>
        <DialogDescription>This date is for planning only. It won’t {isNewsletter ? 'send the newsletter' : 'publish the post'}.</DialogDescription></DialogHeader>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); if (caption.trim() && !removing && !mutation.isPending) mutation.mutate(false); }}>
        <label className="block space-y-1 text-sm"><span>{isNewsletter ? 'Send date' : 'Post date'}</span><Input type="date" value={date} onChange={e => setDate(e.target.value)} required /></label>
        {!isNewsletter && <label className="block space-y-1 text-sm"><span>Platform</span><select className="block w-full rounded-md border px-3 py-2" value={channel} onChange={e => setChannel(e.target.value)}>{channels.map(item => <option key={item}>{item}</option>)}</select></label>}
        <label className="block space-y-1 text-sm"><span>{isNewsletter ? 'Subject' : 'Caption or post idea'}</span><Textarea value={caption} onChange={e => setCaption(e.target.value)} maxLength={2000} required /></label>
        {mutation.isError && <p role="alert" className="text-sm text-red-300">Couldn’t {mutation.variables ? 'remove' : 'save'} the {noun}. Try again.</p>}
        {removing && <p className="text-sm">Remove this {noun} from the calendar?</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" disabled={mutation.isPending} onClick={() => removing ? setRemoving(false) : onClose()}>Cancel</Button>
          {plan && <Button type="button" variant="outline" disabled={mutation.isPending} onClick={() => removing ? mutation.mutate(true) : setRemoving(true)}>{removing ? 'Confirm removal' : 'Remove'}</Button>}
          {!removing && <Button type="submit" disabled={mutation.isPending || !caption.trim()}>{mutation.isPending ? 'Saving…' : `Save ${noun}`}</Button>}
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}