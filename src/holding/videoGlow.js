// Ambilight: a tiny copy of a clip, blurred in JS, then scaled up by CSS.
// GLOW_PAD is the transparent margin the blur spreads into; CSS insets depend on it.
export const GLOW_W = 64;
export const GLOW_H = 36;
export const GLOW_PAD = 12;
export const GLOW_CW = GLOW_W + GLOW_PAD * 2;
export const GLOW_CH = GLOW_H + GLOW_PAD * 2;
export const GLOW_RADIUS = 3;
export const GLOW_PASSES = 3;
export const GLOW_SATURATE = 1.5;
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

// Saturate, then approximate a Gaussian with repeated box blurs. The frame is opaque and the
// margin is 0,0,0,0, so the pixels are already premultiplied and are un-premultiplied on the way out.
function blurGlow(data, a, b) {
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    a[i] = gray + (data[i] - gray) * GLOW_SATURATE;
    a[i + 1] = gray + (data[i + 1] - gray) * GLOW_SATURATE;
    a[i + 2] = gray + (data[i + 2] - gray) * GLOW_SATURATE;
    a[i + 3] = data[i + 3];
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

/** Draw one ambilight frame from `video` into `canvas`. */
export function paintVideoGlow(canvas, video, bufA, bufB) {
  if (video.readyState < 2) return;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.clearRect(0, 0, GLOW_CW, GLOW_CH);
  ctx.drawImage(video, GLOW_PAD, GLOW_PAD, GLOW_W, GLOW_H);
  const frame = ctx.getImageData(0, 0, GLOW_CW, GLOW_CH);
  blurGlow(frame.data, bufA, bufB);
  ctx.putImageData(frame, 0, 0);
}
