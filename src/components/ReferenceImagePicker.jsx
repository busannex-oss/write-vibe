import React, { useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { base44 } from "@/api/base44Client";

const MAX_REFERENCES = 4;

export function useReferenceImages() {
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const add = async (files) => {
    setUploading(true);
    setError("");
    try {
      for (const file of files.slice(0, MAX_REFERENCES - images.length)) {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        setImages((prev) => [...prev, { uri: file_uri, preview: URL.createObjectURL(file) }]);
      }
    } catch {
      setError("Couldn't upload that image. Try again.");
    }
    setUploading(false);
  };

  const remove = (uri) => setImages((prev) => prev.filter((i) => i.uri !== uri));

  // Temporary links so the image generator can read the private files.
  const getUrls = () => Promise.all(images.map(async ({ uri }) =>
    (await base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri, expires_in: 3600 })).signed_url));

  return { images, uploading, error, add, remove, getUrls };
}

export default function ReferenceImagePicker({ references }) {
  const { images, uploading, error, add, remove } = references;
  return (
    <div className="space-y-2">
      <p className="text-xs text-white/60">Reference images (optional, up to {MAX_REFERENCES})</p>
      <div className="flex flex-wrap gap-2">
        {images.map((image) => (
          <div key={image.uri} className="relative h-16 w-16 overflow-hidden rounded-lg border border-white/20">
            <img src={image.preview} alt="Reference" className="h-full w-full object-cover" />
            <button type="button" aria-label="Remove reference image" onClick={() => remove(image.uri)}
              className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white">
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        {images.length < MAX_REFERENCES && (
          <label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-white/20 text-white/60 hover:border-white/40">
            {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
            <input type="file" multiple accept="image/png,image/jpeg,image/webp" className="hidden" disabled={uploading}
              aria-label="Add reference images"
              onChange={(e) => { const files = Array.from(e.target.files || []); e.target.value = ""; add(files); }} />
          </label>
        )}
      </div>
      {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
    </div>
  );
}