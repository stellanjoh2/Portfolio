import gsap from "gsap";

// Coarse → fine block sizes (CSS px). Final step drops the canvas for the real media.
const STEPS = [90, 45, 23, 12, 4];

function sourceSize(media) {
  if (media.tagName === "VIDEO") return { w: media.videoWidth, h: media.videoHeight };
  return { w: media.naturalWidth, h: media.naturalHeight };
}

function whenReady(media) {
  const { w, h } = sourceSize(media);
  if (w > 0 && h > 0) return Promise.resolve();

  return new Promise((resolve) => {
    const done = () => {
      const size = sourceSize(media);
      if (size.w <= 0 || size.h <= 0) return;
      media.removeEventListener("loadeddata", done);
      media.removeEventListener("playing", done);
      media.removeEventListener("load", done);
      resolve();
    };
    media.addEventListener("loadeddata", done);
    media.addEventListener("playing", done);
    media.addEventListener("load", done);
  });
}

function posFrac(token) {
  if (token === "left" || token === "top") return 0;
  if (token === "right" || token === "bottom") return 1;
  if (token === "center") return 0.5;
  if (typeof token === "string" && token.endsWith("%")) return parseFloat(token) / 100;
  return 0.5;
}

function objectPosition(media) {
  const parts = getComputedStyle(media).objectPosition.trim().split(/\s+/);
  return [posFrac(parts[0]), posFrac(parts[1] || "center")];
}

function drawCover(ctx, media, dw, dh) {
  const { w: sw, h: sh } = sourceSize(media);
  if (!sw || !sh) return;
  const scale = Math.max(dw / sw, dh / sh);
  const tw = sw * scale;
  const th = sh * scale;
  const [px, py] = objectPosition(media);
  ctx.drawImage(media, (dw - tw) * px, (dh - th) * py, tw, th);
}

/**
 * Replace a media opacity fade with a stepped pixel reveal (Olivier Larose style).
 * Keeps `media` at opacity 0 until the last step, then shows it and removes the canvas.
 */
export function pixelReveal(media, { placeholder, duration = 0.88 } = {}) {
  if (!media?.parentElement) return gsap.timeline();

  const parent = media.parentElement;
  const canvas = document.createElement("canvas");
  canvas.className = "pixel-reveal";
  canvas.setAttribute("aria-hidden", "true");
  parent.appendChild(canvas);

  const off = document.createElement("canvas");
  const state = { size: STEPS[0] };
  let raf = 0;
  let killed = false;

  const resize = () => {
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
  };

  const paint = (blockCss) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h) return;

    const block = Math.max(1, Math.round(blockCss * dpr));
    const sw = Math.max(1, Math.round(w / block));
    const sh = Math.max(1, Math.round(h / block));
    off.width = sw;
    off.height = sh;
    const octx = off.getContext("2d");
    octx.clearRect(0, 0, sw, sh);
    drawCover(octx, media, sw, sh);

    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(off, 0, 0, w, h);
  };

  const stopLoop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const finish = () => {
    stopLoop();
    gsap.set(media, { opacity: 1 });
    if (placeholder) gsap.set(placeholder, { opacity: 0 });
    canvas.remove();
  };

  const kill = () => {
    killed = true;
    stopLoop();
    gsap.killTweensOf(state);
    if (placeholder) gsap.killTweensOf(placeholder);
    canvas.remove();
  };

  const tl = gsap.timeline({
    paused: true,
    onComplete: finish,
  });

  const stepDur = duration / (STEPS.length + 1);
  for (const size of STEPS) {
    tl.call(() => {
      state.size = size;
    });
    tl.to({}, { duration: stepDur });
  }
  // Hold one beat on the finest mosaic before handing off to real media.
  tl.to({}, { duration: stepDur });

  whenReady(media).then(() => {
    if (killed) return;
    resize();
    paint(STEPS[0]);
    const loop = () => {
      paint(state.size);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    if (placeholder) {
      gsap.to(placeholder, { opacity: 0, duration: duration * 0.45, ease: "power2.out" });
    }
    tl.play(0);
  });

  // Context revert / timeline.kill should tear down the overlay + rAF.
  const onInterrupt = () => kill();
  tl.eventCallback("onInterrupt", onInterrupt);
  const prevKill = tl.kill.bind(tl);
  tl.kill = (...args) => {
    kill();
    return prevKill(...args);
  };

  return tl;
}
