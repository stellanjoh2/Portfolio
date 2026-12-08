import { useCallback, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { PROJECTS } from "./projects.js";
import { TrailerLightbox } from "./TrailerLightbox.jsx";
import "./projects.css";

// Reveal timings ported from Orby's marketing split sections (orbyMarketingReveals.js).
const PACE = 0.72;
const BLOCK_DUR = 0.45 * PACE;
const BLOCK_OVERLAP = 0.22 * PACE;
const BLOCK_LIFT = 10;
const WORD_DUR = 0.42 * PACE;
const WORD_STAGGER = 0.035 * PACE;
const WORD_LIFT = 14;
const CTA_DUR = 0.38 * PACE;
const MEDIA_DUR = 0.88;
const REVEAL_IO = { rootMargin: "0px 0px -10% 0px", threshold: 0.08 };
// Start fetching a clip about a screen before it scrolls in.
const PRELOAD_IO = { rootMargin: "100% 0px 100% 0px" };
// Ambilight: the hovered clip is copied into a tiny canvas, blurred there, and scaled up by CSS.
// GLOW_PAD is the transparent margin the blur spreads into; projects.css insets depend on it.
const GLOW_W = 64;
const GLOW_H = 36;
const GLOW_PAD = 12;
const GLOW_CW = GLOW_W + GLOW_PAD * 2;
const GLOW_CH = GLOW_H + GLOW_PAD * 2;
const GLOW_RADIUS = 3;
const GLOW_PASSES = 3;
const GLOW_SATURATE = 1.5;
// Keep copying frames while the glow fades out (matches the CSS opacity transition).
const GLOW_FADE_MS = 700;

// Phosphor arrow-circle-right / arrow-circle-up-right (fill), cropped to the circle so it can sit
// concentric with the pill's end cap.
const ARROW = (
  <svg viewBox="24 24 208 208" fill="currentColor" aria-hidden="true">
    <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,109.66-32,32a8,8,0,0,1-11.32-11.32L148.69,136H88a8,8,0,0,1,0-16h60.69l-18.35-18.34a8,8,0,0,1,11.32-11.32l32,32A8,8,0,0,1,173.66,133.66Z" />
  </svg>
);
const ARROW_OUT = (
  <svg viewBox="24 24 208 208" fill="currentColor" aria-hidden="true">
    <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm40,120a8,8,0,0,1-16,0V115.31l-50.34,50.35a8,8,0,0,1-11.32-11.32L140.69,104H112a8,8,0,0,1,0-16h48a8,8,0,0,1,8,8Z" />
  </svg>
);

function TitleWords({ text }) {
  return text.split(/(\s+)/).map((part, i) =>
    /^\s+$/.test(part) ? (
      part
    ) : (
      <span key={i} className="project__word">
        {part}
      </span>
    )
  );
}

function Lede({ lede }) {
  if (!Array.isArray(lede)) return lede;
  return lede.map((part, i) =>
    typeof part === "string" ? (
      part
    ) : (
      <a key={i} className="project__lede-link" href={part.href} target="_blank" rel="noopener noreferrer">
        {part.label}
      </a>
    )
  );
}

function ProjectBtn({ label, href, onClick, opensSite = false }) {
  const external = /^https?:\/\//i.test(href);
  return (
    <a
      className="project-btn"
      href={href}
      onClick={onClick}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      <span className="project-btn__fill" aria-hidden="true" />
      <span className="project-btn__inner">
        <span className="project-btn__label">{label}</span>
        <span className="project-btn__arrow">{opensSite ? ARROW_OUT : ARROW}</span>
      </span>
    </a>
  );
}

function Project({ project, onTrailer }) {
  const hasSite = Boolean(project.ctaLabel && project.ctaHref);
  const hasTrailer = Boolean(project.trailerLabel && project.trailerHref);
  // Reel-only cards (no site) send the clip itself to the trailer.
  const maskHref = hasSite ? project.ctaHref : project.trailerHref;
  const maskLabel = hasSite ? project.ctaLabel : project.trailerLabel;
  const external = /^https?:\/\//i.test(maskHref);
  // Plain clicks open the lightbox; modified clicks keep the browser's new-tab behaviour.
  const openTrailer = (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onTrailer(project, e.currentTarget);
  };
  const trailerClick = project.trailerEmbed ? openTrailer : undefined;
  return (
    <section
      className={`project project--${project.layout}`}
      id={`project-${project.id}`}
      aria-labelledby={`project-${project.id}-title`}
    >
      <div className="project__copy">
        <div className="project__copy-inner">
          <p className="project__eyebrow">{project.eyebrow}</p>
          <h2 className="project__title" id={`project-${project.id}-title`}>
            <TitleWords text={project.title} />
          </h2>
          <p className="project__lede">
            <Lede lede={project.lede} />
          </p>
          {hasSite || hasTrailer ? (
            <div className="project__cta">
              {hasSite ? <ProjectBtn label={project.ctaLabel} href={project.ctaHref} opensSite /> : null}
              {hasTrailer ? (
                <ProjectBtn label={project.trailerLabel} href={project.trailerHref} onClick={trailerClick} />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      <div className="project__media">
        <div className="project__stage">
          <canvas className="project__glow" width={GLOW_CW} height={GLOW_CH} aria-hidden="true" />
          <figure className="project__figure">
            <a
              className="project__mask"
              href={maskHref}
              onClick={hasSite ? undefined : trailerClick}
              aria-label={`${maskLabel}: ${project.title}`}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              <span className="project__ph" aria-hidden="true" />
              <video
                className="project__video"
                data-src={project.videoSrc}
                muted
                loop
                playsInline
                preload="none"
                aria-hidden="true"
              />
              <span className={hasSite ? "project__open" : "project__open project__open--in-page"} aria-hidden="true" />
            </a>
          </figure>
        </div>
      </div>
    </section>
  );
}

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

function loadVideo(video) {
  if (video.src) return;
  video.src = video.dataset.src;
  video.load();
}

function playVideo(video) {
  loadVideo(video);
  video.play().catch(() => {});
}

export function ProjectSplits() {
  const rootRef = useRef(null);
  const [trailer, setTrailer] = useState(null);
  const trailerReturnRef = useRef(null);

  const openTrailer = useCallback((project, trigger) => {
    const preview = trigger.closest(".project")?.querySelector(".project__video");
    const wasPlaying = preview && !preview.paused;
    if (wasPlaying) preview.pause();
    trailerReturnRef.current = { trigger, preview: wasPlaying ? preview : null };
    setTrailer({ title: project.title.split(/\s*[—:]\s*/)[0], embed: project.trailerEmbed });
  }, []);

  const closeTrailer = useCallback(() => {
    const { trigger, preview } = trailerReturnRef.current ?? {};
    trailerReturnRef.current = null;
    setTrailer(null);
    preview?.play().catch(() => {});
    trigger?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const sections = [...root.querySelectorAll(".project")];
    const videos = [...root.querySelectorAll(".project__video")];
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Clips only decode while on screen; WebGL hero plus five videos is a lot for laptops.
    const playback = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) playVideo(target);
        else target.pause();
      }
    });
    const preload = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        loadVideo(target);
        preload.unobserve(target);
      }
    }, PRELOAD_IO);
    for (const video of videos) {
      playback.observe(video);
      preload.observe(video);
    }

    // The "open" icon stands in for the cursor over each card.
    let pointer = null;
    const trackIcon = () => {
      if (!pointer) return;
      const mask = document.elementFromPoint(pointer.x, pointer.y)?.closest(".project__mask");
      if (!mask) return;
      const r = mask.getBoundingClientRect();
      mask.style.setProperty("--dx", `${pointer.x - r.left - r.width / 2}px`);
      mask.style.setProperty("--dy", `${pointer.y - r.top - r.height / 2}px`);
    };
    const onPointerMove = (e) => {
      if (e.pointerType !== "mouse") return;
      pointer = { x: e.clientX, y: e.clientY };
      trackIcon();
    };
    root.addEventListener("pointermove", onPointerMove);
    window.addEventListener("scroll", trackIcon, { passive: true });

    // Card + its CTAs share one glow — hovering either lights the clip.
    const glowCleanups = [...root.querySelectorAll(".project")].map((section) => {
      const stage = section.querySelector(".project__stage");
      const video = section.querySelector(".project__video");
      const glow = section.querySelector(".project__glow");
      const hotspots = [
        section.querySelector(".project__mask"),
        ...section.querySelectorAll(".project-btn"),
      ].filter(Boolean);
      const ctx2d = glow.getContext("2d", { willReadFrequently: true });
      const bufA = new Float32Array(GLOW_CW * GLOW_CH * 4);
      const bufB = new Float32Array(GLOW_CW * GLOW_CH * 4);
      let raf = 0;
      let stopAt = Infinity;
      const stillOnHotspot = (node) =>
        node instanceof Element && hotspots.some((h) => h === node || h.contains(node));
      const draw = (now) => {
        if (video.readyState >= 2) {
          ctx2d.clearRect(0, 0, GLOW_CW, GLOW_CH);
          ctx2d.drawImage(video, GLOW_PAD, GLOW_PAD, GLOW_W, GLOW_H);
          const frame = ctx2d.getImageData(0, 0, GLOW_CW, GLOW_CH);
          blurGlow(frame.data, bufA, bufB);
          ctx2d.putImageData(frame, 0, 0);
        }
        raf = now < stopAt ? requestAnimationFrame(draw) : 0;
      };
      const onEnter = (e) => {
        if (e.pointerType !== "mouse") return;
        stopAt = Infinity;
        stage.classList.add("is-lit");
        if (!raf) raf = requestAnimationFrame(draw);
      };
      // Ignore leave when the pointer is just moving between the card and a CTA.
      const onLeave = (e) => {
        if (stillOnHotspot(e.relatedTarget)) return;
        stage.classList.remove("is-lit");
        stopAt = performance.now() + GLOW_FADE_MS;
      };
      for (const el of hotspots) {
        el.addEventListener("pointerenter", onEnter);
        el.addEventListener("pointerleave", onLeave);
      }
      return () => {
        cancelAnimationFrame(raf);
        for (const el of hotspots) {
          el.removeEventListener("pointerenter", onEnter);
          el.removeEventListener("pointerleave", onLeave);
        }
      };
    });

    const stopHoverEffects = () => {
      root.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", trackIcon);
      for (const cleanup of glowCleanups) cleanup();
    };

    if (reduceMotion) {
      root.classList.add("is-static");
      return () => {
        playback.disconnect();
        preload.disconnect();
        stopHoverEffects();
      };
    }

    const ctx = gsap.context(() => {
      for (const section of sections) {
        gsap.set(section.querySelectorAll(".project__eyebrow, .project__lede"), {
          opacity: 0,
          y: BLOCK_LIFT,
        });
        gsap.set(section.querySelectorAll(".project__word"), { opacity: 0, y: WORD_LIFT });
        gsap.set(section.querySelectorAll(".project-btn"), { opacity: 0, y: 12 });
        gsap.set(section.querySelectorAll(".project__video"), { opacity: 0 });
      }
    }, root);

    const reveal = (section) => {
      const video = section.querySelector(".project__video");
      const placeholder = section.querySelector(".project__ph");
      ctx.add(() => {
        gsap
          .timeline({ defaults: { ease: "power2.out" } })
          .to(section.querySelector(".project__eyebrow"), { opacity: 1, y: 0, duration: BLOCK_DUR })
          .to(
            section.querySelectorAll(".project__word"),
            { opacity: 1, y: 0, duration: WORD_DUR, stagger: WORD_STAGGER },
            `>-=${BLOCK_OVERLAP}`
          )
          .to(section.querySelector(".project__lede"), { opacity: 1, y: 0, duration: BLOCK_DUR }, `>-=${BLOCK_OVERLAP}`)
          .to(
            section.querySelectorAll(".project-btn"),
            { opacity: 1, y: 0, duration: CTA_DUR, ease: "power3.out" },
            `>-=${BLOCK_OVERLAP}`
          )
          .add(() => playVideo(video), "-=0.35")
          .to([video], { opacity: 1, duration: MEDIA_DUR, ease: "power3.out" }, "<")
          .to(placeholder, { opacity: 0, duration: MEDIA_DUR, ease: "power3.out" }, "<");
      });
    };

    const revealer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        revealer.unobserve(target);
        reveal(target);
      }
    }, REVEAL_IO);
    for (const section of sections) revealer.observe(section);

    return () => {
      revealer.disconnect();
      playback.disconnect();
      preload.disconnect();
      stopHoverEffects();
      ctx.revert();
    };
  }, []);

  return (
    <div className="projects" id="projects" ref={rootRef} role="region" aria-label="Projects">
      {PROJECTS.map((project) => (
        <Project key={project.id} project={project} onTrailer={openTrailer} />
      ))}
      {trailer ? <TrailerLightbox trailer={trailer} onClosed={closeTrailer} /> : null}
    </div>
  );
}
