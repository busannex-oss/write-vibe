import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import WorkflowMasterPanel from '@/components/workflowmaster/WorkflowMaster';

export default function WorkflowMaster() {
  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
    staleTime: 60000,
    retry: false,
  });

  if (user?.role !== 'admin') return null;

  return <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
    <WorkflowMasterPanel userId={user.id} />
  </div>;
}