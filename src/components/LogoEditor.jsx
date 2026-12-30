import React, { useState } from "react";
import { Loader2, Pencil, Type, Upload, Wand2 } from "lucide-react";
import { ai } from "@/lib/ai";
import { Button } from "@/components/ui/button";
import { loadImage, readAsDataUrl } from "@/lib/logoCanvas";
import LogoStudio from "./branding/LogoStudio";
import ReferenceImagePicker, { useReferenceImages } from "./ReferenceImagePicker";

export default function LogoEditor({ onSave, onCancel, currentLogoUrl, websiteTitle }) {
  const [source, setSource] = useState(null); // { image, initialSettings }
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const references = useReferenceImages();

  const open = async (label, getSource) => {
    setBusy(label);
    setError("");
    try {
      setSource(await getSource());
    } catch {
      setError("Couldn't open that image. Try again or upload a file.");
    }
    setBusy("");
  };

  // Loading through a data URL keeps the canvas exportable.
  const fromUrl = async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Image unavailable");
    return { image: await loadImage(await readAsDataUrl(await response.blob())) };
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) open("upload", async () => ({ image: await loadImage(await readAsDataUrl(file)) }));
  };

  const generate = () => open("ai", async () => {
    const urls = await references.getUrls();
    const guidance = urls.length ? " Use the attached reference images as visual guidance." : "";
    const { url } = await ai.GenerateImage({
      prompt: `Generate a professional, modern logo icon for "${websiteTitle}", a book publishing platform. Clean, memorable, works at any size, plain white background. No text, captions, or labels.${guidance}`,
      existing_image_urls: urls.length ? urls : currentLogoUrl ? [currentLogoUrl] : undefined,
    });
    return fromUrl(url);
  });

  if (source) return <LogoStudio {...source} onSave={onSave} onBack={() => setSource(null)} />;

  const icon = (key, Icon) => busy === key ? <Loader2 className="animate-spin" /> : <Icon />;

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {currentLogoUrl && (
          <Button variant="outline" disabled={!!busy} onClick={() => open("current", () => fromUrl(currentLogoUrl))}>
            {icon("current", Pencil)}Edit current logo
          </Button>
        )}
        <Button variant="outline" disabled={!!busy} asChild>
          <label className="cursor-pointer">
            {icon("upload", Upload)}Upload image
            <input type="file" accept="image/*" className="hidden" disabled={!!busy} onChange={handleFile} />
          </label>
        </Button>
        <Button variant="outline" disabled={!!busy} onClick={() => setSource({ image: null, initialSettings: { text: websiteTitle || "", textY: 50 } })}>
          <Type />Make a text logo
        </Button>
        <Button variant="outline" disabled={!!busy || references.uploading} onClick={generate}>
          {icon("ai", Wand2)}Generate with AI
        </Button>
      </div>
      <ReferenceImagePicker references={references} />
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <Button variant="ghost" onClick={onCancel} disabled={!!busy}>Cancel</Button>
    </div>
  );
}