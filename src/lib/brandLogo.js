import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";

const findSiteLogo = async () => (await base44.entities.BrandAsset.filter({ key: "site_logo" }))[0] || null;

async function saveSiteLogo(changes) {
  const existing = await findSiteLogo();
  if (existing) return base44.entities.BrandAsset.update(existing.id, changes);
  return base44.entities.BrandAsset.create({ key: "site_logo", ...changes });
}

// The brand logo (set in Settings → Website Branding) is the single source of truth for the site logo.
export function useBrandAsset() {
  return useQuery({ queryKey: ["brand-logo"], queryFn: findSiteLogo, staleTime: 300000 });
}

// Called by admins when the brand logo changes, so public pages pick it up.
export const saveBrandLogo = (url) => saveSiteLogo({ url });

export const saveLogoDisplay = (display) => saveSiteLogo({ display });