// Ambilight: a tiny copy of a clip, blurred in JS, then scaled up by CSS.
// GLOW_PAD is the transparent margin the blur spreads into; CSS insets depend on it.
export const GLOW_W = 64;
export const GLOW_H = 36;
export const GLOW_PAD = 15;
export const GLOW_CW = GLOW_W + GLOW_PAD * 2;
export const GLOW_CH = GLOW_H + GLOW_PAD * 2;
export const GLOW_RADIUS = 4;
export const GLOW_PASSES = 3;
export const GLOW_SATURATE = 1.5;
// Luma below this radiates nothing — true ambilight, not a dark muddy halo.
export const GLOW_LIFT = 32;
// Keep copying frames while the glow fades out (matches the CSS opacity transition).
export const GLOW_FADE_MS = 700;

// One box-blur pass along rows or columns; pixels past the edge count as transparent.
function boxPass(src, dst, w, h, r, horizontal) {
  const lines = horizontal ? h : w;
  const len = horizontal ? w : h;
  const step = horizontal ? 4 : w * 4;
  const norm = 1 / (2 * r + 1);
  for (let line = 0; line < lines; line++) {
    const base = horizontal ? line * w * 4 : line * 4;
    for (let c = 0; c < 4; c++) {
      let sum = 0;
      for (let i = 0; i <= r && i < len; i++) sum += src[base + i * step + c];
      for (let i = 0; i < len; i++) {
        dst[base + i * step + c] = sum * norm;
        if (i + r + 1 < len) sum += src[base + (i + r + 1) * step + c];
        if (i - r >= 0) sum -= src[base + (i - r) * step + c];
      }
    }
  }
}

// Saturate, weight alpha by luma (dark = no glow), blur premultiplied, then un-premultiply.
// Margin stays 0,0,0,0 so only bright light spreads into the pad — like a real ambilight.
function blurGlow(data, a, b) {
  const liftRange = 255 - GLOW_LIFT;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 0.5) {
      a[i] = a[i + 1] = a[i + 2] = a[i + 3] = 0;
      continue;
    }
    const gray = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    const t = gray <= GLOW_LIFT ? 0 : (gray - GLOW_LIFT) / liftRange;
    const alpha = t * t * 255;
    if (alpha < 0.5) {
      a[i] = a[i + 1] = a[i + 2] = a[i + 3] = 0;
      continue;
    }
    const r = gray + (data[i] - gray) * GLOW_SATURATE;
    const g = gray + (data[i + 1] - gray) * GLOW_SATURATE;
    const bl = gray + (data[i + 2] - gray) * GLOW_SATURATE;
    const k = alpha / 255;
    a[i] = r * k;
    a[i + 1] = g * k;
    a[i + 2] = bl * k;
    a[i + 3] = alpha;
  }
  for (let p = 0; p < GLOW_PASSES; p++) {
    boxPass(a, b, GLOW_CW, GLOW_CH, GLOW_RADIUS, true);
    boxPass(b, a, GLOW_CW, GLOW_CH, GLOW_RADIUS, false);
  }
  for (let i = 0; i < data.length; i += 4) {
    const alpha = a[i + 3];
    const k = alpha > 0.5 ? 255 / alpha : 0;
    data[i] = a[i] * k;
    data[i + 1] = a[i + 1] * k;
    data[i + 2] = a[i + 2] * k;
    data[i + 3] = alpha;
  }
}

function sourceReady(source) {
  if (source instanceof HTMLVideoElement) return source.readyState >= 2;
  if (source instanceof HTMLImageElement) return source.complete && source.naturalWidth > 0;
  return false;
}

/** Draw one ambilight frame from a video or image into `canvas`. */
export function paintVideoGlow(canvas, source, bufA, bufB) {
  if (!sourceReady(source)) return;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.clearRect(0, 0, GLOW_CW, GLOW_CH);
  ctx.drawImage(source, GLOW_PAD, GLOW_PAD, GLOW_W, GLOW_H);
  const frame = ctx.getImageData(0, 0, GLOW_CW, GLOW_CH);
  blurGlow(frame.data, bufA, bufB);
  ctx.putImageData(frame, 0, 0);
}
