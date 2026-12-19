import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import PIBForm from "@/components/pib/PIBForm";
import PIBSummary from "@/components/pib/PIBSummary";

export default function PIBQuestionnaire({ user }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [source, setSource] = useState(null);

  const queryKey = ['pib', user?.id];
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey,
    queryFn: () => base44.entities.PIBQuestionnaire.filter({ created_by_id: user.id }, { sort: '-created_date', limit: 1 }),
    enabled: !!user?.id,
  });

  const existingPIB = data?.items?.[0];

  const closeEditor = () => { setSource(null); setEditing(false); };
  const handleSaved = (record) => {
    queryClient.setQueryData(queryKey, { items: [record] });
    closeEditor();
  };

  if (!user?.id) return <p className="text-sm text-white/70">Sign in to work on your Blueprint.</p>;
  if (isError && !data) return <p role="alert" className="text-sm text-white/80">Couldn’t load your Blueprint. <button type="button" className="underline" onClick={() => refetch()}>Try again</button></p>;

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!existingPIB || editing) {
    return <PIBForm key={user.id} user={user} existingPIB={existingPIB} onSaved={handleSaved} onCancel={closeEditor} initialSource={source?.userId === user.id ? source.text : ''} />;
  }

  return <PIBSummary pib={existingPIB} onEdit={() => setEditing(true)} onUpload={text => { setSource({ userId: user.id, text }); setEditing(true); }} />;
}