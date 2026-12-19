import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function settingsSelection(user, params) {
  const groups = [
    { label: 'Account', sections: [['profile', 'Profile & email'], ['pib', 'PIB questionnaire']] },
    { label: 'Website', sections: [['website', 'Website branding'], ['appearance', 'Hero image']] },
    { label: 'Billing', sections: [['billing', 'Billing']] },
  ];
  if (user?.subscription_tier === 'white_label') groups[1].sections.push(['branding', 'White label']);
  if (user?.role === 'admin') groups.push({ label: 'Admin', sections: [['workflow-master', 'Workflow Master'], ['conversation', 'Conversation Core']] });
  const requested = params.get('tab');
  const current = groups.find(group => group.sections.some(([id]) => id === requested));
  return { groups, group: current ?? groups[0], active: current ? requested : 'profile' };
}

export default function SettingsNavigation({ selection, params }) {
  const { groups, group, active } = selection;
  const linkTo = id => {
    const next = new URLSearchParams(params);
    if (id !== 'workflow-master' || active !== id) next.delete('workflow');
    if (id === 'profile') next.delete('tab');
    else next.set('tab', id);
    return { search: next.toString() };
  };
  const base = 'inline-flex min-h-10 items-center justify-center rounded-md px-3 py-2 text-center text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
  const selected = 'bg-amber-500/20 text-amber-300';
  const idle = 'text-white/70 hover:bg-white/10 hover:text-white';

  return <div className="mb-6 space-y-2">
    <nav aria-label="Settings categories" className="flex flex-wrap gap-1 rounded-lg border border-white/10 bg-white/5 p-1">
      {groups.map(item => <Link key={item.label} to={linkTo(item === group ? active : item.sections[0][0])}
        aria-current={item === group ? 'true' : undefined} className={cn(base, 'flex-1 sm:flex-none sm:px-5', item === group ? selected : idle)}>
        {item.label}
      </Link>)}
    </nav>
    {group.sections.length > 1 && <nav aria-label={`${group.label} settings`} className="flex flex-wrap gap-x-1 border-b border-white/10 pb-2">
      {group.sections.map(([id, label]) => <Link key={id} to={linkTo(id)} aria-current={id === active ? 'page' : undefined}
        className={cn(base, id === active ? 'font-semibold text-amber-300 underline underline-offset-4' : idle)}>
        {label}
      </Link>)}
    </nav>}
  </div>;
}