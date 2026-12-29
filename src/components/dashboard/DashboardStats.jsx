import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export default function DashboardStats() {
  const { data } = useQuery({
    queryKey: ['books', 'counts'],
    queryFn: () => Promise.all([
      base44.entities.Book.count({}),
      base44.entities.Book.count({ status: { $nin: ['published', 'draft'] } }),
      base44.entities.Book.count({ status: 'published' }),
    ]),
  });
  const labels = ['Books', 'In progress', 'Published'];

  return (
    <dl className="grid grid-cols-3 divide-x divide-white/10 border-y border-white/10 py-4">
      {labels.map((label, i) => (
        <div key={label} className="flex flex-col-reverse items-center">
          <dt className="text-[11px] uppercase tracking-widest text-white/40">{label}</dt>
          <dd className="font-serif text-3xl text-white">{data ? data[i] : '–'}</dd>
        </div>
      ))}
    </dl>
  );
}