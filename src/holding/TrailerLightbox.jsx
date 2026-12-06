import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";

// Motion ported from Orby's marketing trailer lightbox (orbyMarketingPlayVideo.js).
const OPEN_S = 0.38;
const CLOSE_S = 0.28;
const BACKDROP_BLUR = "18px";
const OPEN_CLASS = "trailer-open";

// Framerate starts playback with `autoplay=1`; the volume fade-in needs the click that opened us.
function withAutoplay(src) {
  const url = new URL(src);
  url.searchParams.set("autoplay", "1");
  url.searchParams.set("autoplay_volume_fadein", "1");
  return url.href;
}

const CLOSE_ICON = (
  <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

export function TrailerLightbox({ trailer, onClosed }) {
  const rootRef = useRef(null);
  const frameRef = useRef(null);
  const closeRef = useRef(null);
  const closingRef = useRef(false);
  const [loading, setLoading] = useState(true);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const frame = frameRef.current;
    document.documentElement.classList.add(OPEN_CLASS);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(root, { opacity: 1, "--lightbox-blur": BACKDROP_BLUR });
    } else {
      gsap.set(root, { opacity: 0, "--lightbox-blur": "0px" });
      gsap.set(frame, { opacity: 0, scale: 0.94, y: 28 });
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .to(root, { opacity: 1, "--lightbox-blur": BACKDROP_BLUR, duration: OPEN_S * 0.85 }, 0)
        .to(frame, { opacity: 1, scale: 1, y: 0, duration: OPEN_S }, 0.04);
    }
    closeRef.current.focus({ preventScroll: true });

    return () => {
      gsap.killTweensOf([root, frame]);
      document.documentElement.classList.remove(OPEN_CLASS);
    };
  }, []);

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onClosed();
      return;
    }
    gsap
      .timeline({ defaults: { ease: "power3.in" }, onComplete: onClosed })
      .to(frameRef.current, { opacity: 0, scale: 0.96, y: 18, duration: CLOSE_S }, 0)
      .to(rootRef.current, { opacity: 0, "--lightbox-blur": "0px", duration: CLOSE_S * 0.9 }, 0.04);
  }, [onClosed]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [close]);

  return createPortal(
    <div
      className="trailer-lightbox"
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${trailer.title} trailer`}
    >
      <button type="button" className="trailer-lightbox__scrim" tabIndex={-1} aria-label="Close trailer" onClick={close} />
      <div className={loading ? "trailer-lightbox__frame is-loading" : "trailer-lightbox__frame"} ref={frameRef}>
        <button type="button" className="trailer-lightbox__close" ref={closeRef} aria-label="Close trailer" onClick={close}>
          {CLOSE_ICON}
        </button>
        <iframe
          className="trailer-lightbox__iframe"
          src={withAutoplay(trailer.embed)}
          title={`${trailer.title} trailer`}
          allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          onLoad={() => setLoading(false)}
        />
      </div>
    </div>,
    document.body
  );
}
