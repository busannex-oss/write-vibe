import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import PlacementControls from "@/components/branding/PlacementControls";
import { saveLogoDisplay, useBrandAsset } from "@/lib/brandLogo";
import { LOGO_PLACEMENTS } from "@/lib/logoDisplay";

export default function LogoDisplaySettings({ name }) {
  const queryClient = useQueryClient();
  const { data: asset, isSuccess } = useBrandAsset();
  const [draft, setDraft] = useState(null);
  const display = draft ?? asset?.display ?? {};

  const save = useMutation({
    mutationFn: saveLogoDisplay,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["brand-logo"] });
      setDraft(null);
    },
  });

  const change = (key, settings) => {
    save.reset();
    setDraft({ ...display, [key]: settings });
  };

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <CardTitle className="text-white">Logo Display</CardTitle>
        <CardDescription className="text-white/50">
          Set size, alignment and visibility for each place the logo appears. Saved changes apply to everyone.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isSuccess ? (
          <p className="text-sm text-white/50">Loading logo settings…</p>
        ) : (
          <>
            {LOGO_PLACEMENTS.map((placement) => (
              <PlacementControls
                key={placement.key}
                placement={placement}
                display={display}
                logo={asset?.url}
                name={name}
                onChange={change}
              />
            ))}
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => save.mutate(display)} disabled={!draft || save.isPending}>
                {save.isPending ? "Saving…" : "Save display settings"}
              </Button>
              <Button variant="outline" onClick={() => { save.reset(); setDraft({}); }} disabled={save.isPending}>
                Reset to defaults
              </Button>
              {save.isSuccess && <span className="text-sm text-white/60">Saved</span>}
              {save.isError && <span role="alert" className="text-sm text-red-400">Could not save. Please try again.</span>}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}