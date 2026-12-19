import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function WorkflowStepEditor({ steps, onChange }) {
  function move(index, target) {
    const next = [...steps];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }
  return <fieldset className="space-y-2 rounded border border-border p-3"><legend className="px-1">Ordered steps</legend>
    <ol className="space-y-2">{steps.map((step, index) => <li className="flex flex-wrap items-end gap-2" key={step.id || step.key}>
      <label className="min-w-40 flex-1">Step {index + 1}<Input maxLength={240} value={step.label} onChange={e => onChange(steps.map((item, i) => i === index ? { ...item, label: e.target.value } : item))} /></label>
      <Button type="button" variant="outline" size="sm" disabled={!index} aria-label={`Move step ${index + 1} up`} onClick={() => move(index, index - 1)}>Up</Button>
      <Button type="button" variant="outline" size="sm" disabled={index === steps.length - 1} aria-label={`Move step ${index + 1} down`} onClick={() => move(index, index + 1)}>Down</Button>
      <Button type="button" variant="outline" size="sm" disabled={steps.length === 1} aria-label={`Remove step ${index + 1}`} onClick={() => onChange(steps.filter((_, i) => i !== index))}>Remove</Button>
    </li>)}</ol>
    <Button type="button" variant="outline" disabled={steps.length >= 12} onClick={() => onChange([...steps, { key: crypto.randomUUID(), label: '' }])}>Add step</Button>
  </fieldset>;
}