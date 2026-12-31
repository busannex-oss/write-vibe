// Where the website logo appears, with the defaults for each location.
// `stretch` lets the lockup take the free space so centre/right alignment has room to work.
export const LOGO_PLACEMENTS = [
  { key: "header", label: "Home page header", size: 36, max: 52, stretch: "grow" },
  { key: "footer", label: "Home page footer", size: 32, max: 80, stretch: "w-full" },
  { key: "sidebar", label: "App sidebar (desktop)", size: 40, max: 72, stretch: "w-full" },
  { key: "mobile", label: "App header (phones and tablets)", size: 32, max: 52, stretch: "grow" },
];

export const LOGO_ALIGNMENTS = [
  { value: "left", label: "Left", className: "justify-start" },
  { value: "center", label: "Center", className: "justify-center" },
  { value: "right", label: "Right", className: "justify-end" },
];

export const LOGO_MODES = [
  { value: "both", label: "Logo and name" },
  { value: "logo", label: "Logo only" },
  { value: "name", label: "Name only" },
  { value: "hidden", label: "Hidden" },
];

export function placementSettings(display, key) {
  const { size } = LOGO_PLACEMENTS.find((p) => p.key === key);
  return { size, align: "left", mode: "both", ...display?.[key] };
}