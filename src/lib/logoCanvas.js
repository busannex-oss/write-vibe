export const LOGO_SIZE = 512;

export const LOGO_DEFAULTS = {
  zoom: 100, x: 0, y: 0, rotate: 0, flipX: false, flipY: false, padding: 8, opacity: 100,
  brightness: 0, contrast: 0, saturation: 100, tint: false, tintColor: "#f59e0b",
  removeBg: false, tolerance: 40,
  shape: "square", transparent: true, bgColor: "#ffffff", borderWidth: 0, borderColor: "#f59e0b",
  text: "", font: "Arial, sans-serif", bold: true, textSize: 64, textColor: "#0f172a", textY: 85,
};

export const loadImage = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error("Could not read that image."));
  img.src = src;
});

export const readAsDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(blob);
});

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// Clears the background by flood filling inward from the edges, so matching colors inside the logo stay.
function clearBackground(data, w, h, tolerance) {
  const base = [data[0], data[1], data[2]];
  const seen = new Uint8Array(w * h);
  const stack = [];
  const visit = (p) => {
    if (seen[p]) return;
    seen[p] = 1;
    const i = p * 4;
    const distance = Math.hypot(data[i] - base[0], data[i + 1] - base[1], data[i + 2] - base[2]);
    if (data[i + 3] === 0 || distance <= tolerance) {
      data[i + 3] = 0;
      stack.push(p);
    }
  };
  for (let x = 0; x < w; x++) { visit(x); visit((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { visit(y * w); visit(y * w + w - 1); }
  while (stack.length) {
    const p = stack.pop();
    const x = p % w;
    if (x > 0) visit(p - 1);
    if (x < w - 1) visit(p + 1);
    if (p >= w) visit(p - w);
    if (p < w * (h - 1)) visit(p + w);
  }
}

// Pixel adjustments are done by hand because canvas filters don't work in every browser.
export function adjustImage(img, s) {
  const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = pixels.data;
  if (s.removeBg) clearBackground(data, canvas.width, canvas.height, s.tolerance);
  const tint = s.tint ? hexToRgb(s.tintColor) : null;
  const contrast = 1 + s.contrast / 100;
  const saturation = s.saturation / 100;
  for (let i = 0; i < data.length; i += 4) {
    const rgb = tint || [data[i], data[i + 1], data[i + 2]];
    const gray = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
    for (let c = 0; c < 3; c++) {
      const saturated = gray + (rgb[c] - gray) * saturation;
      data[i + c] = (saturated - 128) * contrast + 128 + s.brightness * 1.28;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

function shapePath(ctx, shape, inset) {
  const size = LOGO_SIZE - inset * 2;
  ctx.beginPath();
  if (shape === "circle") ctx.arc(LOGO_SIZE / 2, LOGO_SIZE / 2, size / 2, 0, Math.PI * 2);
  else if (shape === "rounded") {
    const r = 96 - inset;
    const end = inset + size;
    ctx.moveTo(inset + r, inset);
    ctx.arcTo(end, inset, end, end, r);
    ctx.arcTo(end, end, inset, end, r);
    ctx.arcTo(inset, end, inset, inset, r);
    ctx.arcTo(inset, inset, end, inset, r);
    ctx.closePath();
  } else ctx.rect(inset, inset, size, size);
}

export function drawLogo(canvas, image, s) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, LOGO_SIZE, LOGO_SIZE);
  ctx.save();
  shapePath(ctx, s.shape, 0);
  ctx.clip();
  if (!s.transparent) {
    ctx.fillStyle = s.bgColor;
    ctx.fillRect(0, 0, LOGO_SIZE, LOGO_SIZE);
  }
  if (image) {
    const box = LOGO_SIZE * (1 - (s.padding * 2) / 100);
    const fit = (box / Math.max(image.width, image.height)) * (s.zoom / 100);
    ctx.save();
    ctx.globalAlpha = s.opacity / 100;
    ctx.translate(LOGO_SIZE * (0.5 + s.x / 100), LOGO_SIZE * (0.5 + s.y / 100));
    ctx.rotate((s.rotate * Math.PI) / 180);
    ctx.scale(s.flipX ? -1 : 1, s.flipY ? -1 : 1);
    ctx.drawImage(image, (-image.width * fit) / 2, (-image.height * fit) / 2, image.width * fit, image.height * fit);
    ctx.restore();
  }
  if (s.text.trim()) {
    ctx.fillStyle = s.textColor;
    ctx.font = `${s.bold ? "bold " : ""}${s.textSize}px ${s.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(s.text, LOGO_SIZE / 2, (LOGO_SIZE * s.textY) / 100, LOGO_SIZE * 0.9);
  }
  if (s.borderWidth > 0) {
    shapePath(ctx, s.shape, s.borderWidth / 2);
    ctx.strokeStyle = s.borderColor;
    ctx.lineWidth = s.borderWidth;
    ctx.stroke();
  }
  ctx.restore();
}