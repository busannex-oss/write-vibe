import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, RotateCcw } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { LOGO_DEFAULTS, LOGO_SIZE, adjustImage, drawLogo } from "@/lib/logoCanvas";
import LogoControls from "./LogoControls";

const CHECKERBOARD = { backgroundImage: "repeating-conic-gradient(#cbd5e1 0% 25%, #ffffff 0% 50%)", backgroundSize: "20px 20px" };

export default function LogoStudio({ image, initialSettings, onSave, onBack }) {
  const start = { ...LOGO_DEFAULTS, ...initialSettings };
  const [s, setSettings] = useState(start);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const canvasRef = useRef(null);
  const set = (key) => (value) => setSettings((prev) => ({ ...prev, [key]: value }));

  const adjusted = useMemo(
    () => image && adjustImage(image, s),
    [image, s.removeBg, s.tolerance, s.tint, s.tintColor, s.brightness, s.contrast, s.saturation]
  );
  useEffect(() => drawLogo(canvasRef.current, adjusted, s), [adjusted, s]);

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const blob = await new Promise((resolve) => canvasRef.current.toBlob(resolve, "image/png"));
      const file = new File([blob], "logo.png", { type: "image/png" });
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      await onSave(file_url);
    } catch {
      setError("Couldn't save the logo. Try again.");
      setSaving(false);
    }
  };

  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <div className="space-y-3 md:sticky md:top-16">
        <div className="mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-lg border border-white/20" style={CHECKERBOARD}>
          <canvas ref={canvasRef} width={LOGO_SIZE} height={LOGO_SIZE} className="h-full w-full" />
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={save} disabled={saving || (!image && !s.text.trim())}>
            {saving ? <Loader2 className="animate-spin" /> : <Check />}Save logo
          </Button>
          <Button variant="outline" onClick={() => setSettings(start)} disabled={saving}><RotateCcw />Reset</Button>
          <Button variant="ghost" onClick={onBack} disabled={saving}>Back</Button>
        </div>
        {error && <p role="alert" className="text-center text-sm text-red-300">{error}</p>}
      </div>
      <LogoControls settings={s} hasImage={!!image} set={set} />
    </div>
  );
}