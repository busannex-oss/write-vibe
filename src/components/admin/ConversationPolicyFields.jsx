import React from 'react';

const options = [
  ['support_enabled', 'AI support', 'Turns signed-in AI replies on or off. The contact form stays available.', [[true, 'Enabled'], [false, 'Paused']]],
  ['detail', 'Reply detail', 'Sets the default length of support answers.', [['concise', 'Concise'], ['standard', 'Standard']]],
  ['context_turns', 'Recent messages', 'Limits how many messages from the current conversation can guide each reply.', Array.from({ length: 10 }, (_, i) => [i + 1, String(i + 1)])],
  ['local_playback', 'Read replies aloud', 'Allows optional playback with an on-device voice. Text always remains available.', [[true, 'Allowed'], [false, 'Off']]],
];

export default function ConversationPolicyFields({ values, defaults, active, onChange, disabled }) {
  return <fieldset disabled={disabled} className="grid gap-4 sm:grid-cols-2">
    {options.map(([key, title, help, choices]) => <label key={key} className="block space-y-1 text-sm">
      <span className="block font-medium">{title}</span>
      <select value={String(values[key])} aria-describedby={`conversation-${key}-help`} className="w-full rounded-md border p-2" onChange={e => onChange({ ...values, [key]: choices.find(([value]) => String(value) === e.target.value)[0] })}>
        {choices.map(([value, label]) => <option key={String(value)} value={String(value)}>{label}</option>)}
      </select>
      <span id={`conversation-${key}-help`} className="block text-xs text-white/70">{help} Active: {choices.find(([value]) => value === active[key])?.[1]}. {active[key] === defaults[key] ? 'Matches default.' : `Override (default: ${choices.find(([value]) => value === defaults[key])?.[1]}).`}</span>
    </label>)}
  </fieldset>;
}