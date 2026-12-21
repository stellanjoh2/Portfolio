// iOS / in-app browsers often ignore muted inline playback unless the element
// is in the document and the muted + playsinline attributes are actually present.

export function prepareInlineVideo(video) {
  if (!video) return video;
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  return video;
}

const WANT_PLAY = "inlinePlay";

function hookPlayRetry(video) {
  if (video.dataset.playHook === "1") return;
  video.dataset.playHook = "1";
  const resume = () => {
    if (video.dataset[WANT_PLAY] !== "1" || !video.paused) return;
    video.play().catch(() => {});
  };
  video.addEventListener("loadeddata", resume);
  video.addEventListener("canplay", resume);
}

export function playInline(video) {
  if (!video) return Promise.resolve();
  prepareInlineVideo(video);
  video.dataset[WANT_PLAY] = "1";
  hookPlayRetry(video);
  return video.play().catch(() => {});
}

export function pauseInline(video) {
  if (!video) return;
  video.dataset[WANT_PLAY] = "0";
  video.pause();
}

const unlockFns = new Set();
let unlockBound = false;

function runUnlock() {
  for (const fn of unlockFns) fn();
}

function bindUnlock() {
  if (unlockBound || typeof window === "undefined") return;
  unlockBound = true;
  const opts = { passive: true };
  window.addEventListener("pointerdown", runUnlock, opts);
  window.addEventListener("touchstart", runUnlock, opts);
  window.addEventListener("scroll", runUnlock, opts);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") runUnlock();
  });
}

/** Retry playback after the first tap, scroll, or foregrounding — needed in LinkedIn's WebView. */
export function onMediaUnlock(fn) {
  bindUnlock();
  unlockFns.add(fn);
  return () => unlockFns.delete(fn);
}

function parseMargin(token, size) {
  if (!token) return 0;
  if (token.endsWith("%")) return (parseFloat(token) / 100) * size;
  return parseFloat(token) || 0;
}

function marginsFromRoot(rootMargin, vw, vh) {
  const parts = String(rootMargin || "0px").trim().split(/\s+/);
  const top = parts[0] || "0px";
  const right = parts[1] || top;
  const bottom = parts[2] || top;
  const left = parts[3] || right;
  return {
    top: parseMargin(top, vh),
    right: parseMargin(right, vw),
    bottom: parseMargin(bottom, vh),
    left: parseMargin(left, vw),
  };
}

function nearViewport(el, rootMargin) {
  const r = el.getBoundingClientRect();
  if (!r.width && !r.height) return false;
  const vw = window.innerWidth || 0;
  const vh = window.innerHeight || 0;
  const m = marginsFromRoot(rootMargin, vw, vh);
  return r.bottom >= -m.top && r.top <= vh + m.bottom && r.right >= -m.left && r.left <= vw + m.right;
}

/**
 * IntersectionObserver plus a getBoundingClientRect fallback.
 * LinkedIn's mobile WebView often skips observer callbacks until — or even after — scroll.
 */
export function watchInView(callback, options = {}) {
  const observed = new Set();
  const last = new Map();
  const rootMargin = options.rootMargin || "0px";

  const emit = (entries) => {
    const changed = [];
    for (const entry of entries) {
      if (last.get(entry.target) === entry.isIntersecting) continue;
      last.set(entry.target, entry.isIntersecting);
      changed.push(entry);
    }
    if (changed.length) callback(changed);
  };

  const io = new IntersectionObserver((entries) => emit(entries), options);

  const fallback = () => {
    const entries = [];
    for (const el of observed) {
      entries.push({ target: el, isIntersecting: nearViewport(el, rootMargin) });
    }
    emit(entries);
  };

  const timers = [0, 250, 800, 1600, 3000].map((ms) => window.setTimeout(fallback, ms));
  window.addEventListener("scroll", fallback, { passive: true });
  window.addEventListener("resize", fallback);

  return {
    observe(el) {
      if (!el) return;
      observed.add(el);
      io.observe(el);
      fallback();
    },
    unobserve(el) {
      observed.delete(el);
      last.delete(el);
      io.unobserve(el);
    },
    disconnect() {
      observed.clear();
      last.clear();
      io.disconnect();
      for (const id of timers) window.clearTimeout(id);
      window.removeEventListener("scroll", fallback);
      window.removeEventListener("resize", fallback);
    },
  };
}
