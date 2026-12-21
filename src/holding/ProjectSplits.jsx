import { useCallback, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { PROJECTS } from "./projects.js";
import { TrailerLightbox } from "./TrailerLightbox.jsx";
import { GallerySlideshow } from "./GallerySlideshow.jsx";
import { GLOW_CW, GLOW_CH, GLOW_FADE_MS, paintVideoGlow } from "./videoGlow.js";
import { onMediaUnlock, pauseInline, playInline, prepareInlineVideo, watchInView } from "./media.js";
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
// Fetch/play only when near the viewport — not a full screen early.
const PLAY_IO = { rootMargin: "12% 0px", threshold: 0 };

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
  const featured = project.layout === "featured";

  // Featured centerpiece: same stack as In progress (full 16:9 → centred copy).
  if (featured) {
    return (
      <section
        className="project project--featured"
        id={`project-${project.id}`}
        aria-labelledby={`project-${project.id}-title`}
      >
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
              <span className={hasSite ? "project__open" : "project__open project__open--play"} aria-hidden="true" />
            </a>
          </figure>
        </div>
        <div className="project__info">
          <h2 className="project__title" id={`project-${project.id}-title`}>
            {project.title}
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
      </section>
    );
  }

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
              <span className={hasSite ? "project__open" : "project__open project__open--play"} aria-hidden="true" />
            </a>
          </figure>
        </div>
      </div>
    </section>
  );
}

function loadVideo(video) {
  prepareInlineVideo(video);
  if (video.src) return;
  video.src = video.dataset.src;
  video.load();
}

function playVideo(video) {
  loadVideo(video);
  playInline(video);
}

export function ProjectSplits() {
  const rootRef = useRef(null);
  const [trailer, setTrailer] = useState(null);
  const trailerReturnRef = useRef(null);

  const openTrailer = useCallback((project, trigger) => {
    const preview = trigger.closest(".project")?.querySelector(".project__video");
    const wasPlaying = preview && !preview.paused;
    if (wasPlaying) pauseInline(preview);
    trailerReturnRef.current = { trigger, preview: wasPlaying ? preview : null };
    setTrailer({ title: project.title.split(/\s*[—:]\s*/)[0], embed: project.trailerEmbed });
  }, []);

  const closeTrailer = useCallback(() => {
    const { trigger, preview } = trailerReturnRef.current ?? {};
    trailerReturnRef.current = null;
    setTrailer(null);
    playInline(preview);
    trigger?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const sections = [...root.querySelectorAll(".project")];
    const videos = [...root.querySelectorAll(".project__video")];
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Clips only fetch + decode while near the viewport.
    const playback = watchInView((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) playVideo(target);
        else pauseInline(target);
      }
    }, PLAY_IO);
    for (const video of videos) {
      prepareInlineVideo(video);
      playback.observe(video);
    }
    const unbindUnlock = onMediaUnlock(() => {
      for (const video of videos) {
        if (!video.paused) continue;
        const r = video.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight) playVideo(video);
      }
    });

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

    // Featured: ambilight stays lit while on screen (same as In progress). Splits: hover.
    const glowCleanups = [...root.querySelectorAll(".project")].map((section) => {
      const stage = section.querySelector(".project__stage");
      const video = section.querySelector(".project__video");
      const glow = section.querySelector(".project__glow");
      const featured = section.classList.contains("project--featured");
      const bufA = new Float32Array(GLOW_CW * GLOW_CH * 4);
      const bufB = new Float32Array(GLOW_CW * GLOW_CH * 4);
      let raf = 0;
      let stopAt = Infinity;
      const draw = (now) => {
        paintVideoGlow(glow, video, bufA, bufB);
        raf = now < stopAt ? requestAnimationFrame(draw) : 0;
      };
      const startGlow = () => {
        stopAt = Infinity;
        stage.classList.add("is-lit");
        if (!raf) raf = requestAnimationFrame(draw);
      };
      const stopGlow = () => {
        stage.classList.remove("is-lit");
        stopAt = performance.now() + GLOW_FADE_MS;
      };

      if (featured) {
        const lit = watchInView(([entry]) => {
          if (entry.isIntersecting) startGlow();
          else stopGlow();
        });
        lit.observe(video);
        return () => {
          cancelAnimationFrame(raf);
          lit.disconnect();
        };
      }

      const hotspots = [
        section.querySelector(".project__mask"),
        ...section.querySelectorAll(".project-btn"),
      ].filter(Boolean);
      const stillOnHotspot = (node) =>
        node instanceof Element && hotspots.some((h) => h === node || h.contains(node));
      const onEnter = (e) => {
        if (e.pointerType !== "mouse") return;
        startGlow();
      };
      // Ignore leave when the pointer is just moving between the card and a CTA.
      const onLeave = (e) => {
        if (stillOnHotspot(e.relatedTarget)) return;
        stopGlow();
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
        unbindUnlock();
        stopHoverEffects();
      };
    }

    const ctx = gsap.context(() => {
      for (const section of sections) {
        if (section.classList.contains("project--featured")) {
          gsap.set(section.querySelectorAll(".project__title, .project__lede"), {
            opacity: 0,
            y: BLOCK_LIFT,
          });
          gsap.set(section.querySelectorAll(".project-btn"), { opacity: 0, y: 12 });
          gsap.set(section.querySelectorAll(".project__video"), { opacity: 0.01 });
          continue;
        }
        gsap.set(section.querySelectorAll(".project__eyebrow, .project__lede"), {
          opacity: 0,
          y: BLOCK_LIFT,
        });
        gsap.set(section.querySelectorAll(".project__word"), { opacity: 0, y: WORD_LIFT });
        gsap.set(section.querySelectorAll(".project-btn"), { opacity: 0, y: 12 });
        gsap.set(section.querySelectorAll(".project__video"), { opacity: 0.01 });
      }
    }, root);

    const reveal = (section) => {
      const video = section.querySelector(".project__video");
      const placeholder = section.querySelector(".project__ph");
      // Featured matches In progress: media → title/lede (+ CTA).
      if (section.classList.contains("project--featured")) {
        ctx.add(() => {
          gsap
            .timeline({ defaults: { ease: "power2.out" } })
            .add(() => playVideo(video))
            .to(video, {
              opacity: 1,
              duration: MEDIA_DUR,
              ease: "power3.out",
              onComplete: () => playVideo(video),
            }, "<")
            .to(placeholder, { opacity: 0, duration: MEDIA_DUR, ease: "power3.out" }, "<")
            .to(
              section.querySelectorAll(".project__title, .project__lede"),
              { opacity: 1, y: 0, duration: BLOCK_DUR, stagger: BLOCK_OVERLAP },
              "<0.2"
            )
            .to(
              section.querySelectorAll(".project-btn"),
              { opacity: 1, y: 0, duration: CTA_DUR, ease: "power3.out" },
              `>-=${BLOCK_OVERLAP}`
            );
        });
        return;
      }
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
          .to([video], {
            opacity: 1,
            duration: MEDIA_DUR,
            ease: "power3.out",
            onComplete: () => playVideo(video),
          }, "<")
          .to(placeholder, { opacity: 0, duration: MEDIA_DUR, ease: "power3.out" }, "<");
      });
    };

    const revealer = watchInView((entries) => {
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
      unbindUnlock();
      stopHoverEffects();
      ctx.revert();
    };
  }, []);

  return (
    <div className="projects" id="projects" ref={rootRef} role="region" aria-label="Projects">
      {PROJECTS.map((project) => (
        <Project key={project.id} project={project} onTrailer={openTrailer} />
      ))}
      <GallerySlideshow />
      {trailer ? <TrailerLightbox trailer={trailer} onClosed={closeTrailer} /> : null}
    </div>
  );
}
