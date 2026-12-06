import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { PROJECTS } from "./projects.js";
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

const ARROW = (
  <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M3.5 8h9M9 4.5L12.5 8 9 11.5"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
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

function ProjectBtn({ label, href }) {
  const external = /^https?:\/\//i.test(href);
  return (
    <a
      className="project-btn"
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      <span className="project-btn__fill" aria-hidden="true" />
      <span className="project-btn__inner">
        <span className="project-btn__label">{label}</span>
        <span className="project-btn__arrow">{ARROW}</span>
      </span>
    </a>
  );
}

function Project({ project }) {
  const external = /^https?:\/\//i.test(project.ctaHref);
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
          <p className="project__lede">{project.lede}</p>
          {project.ctaLabel && project.ctaHref ? (
            <div className="project__cta">
              <ProjectBtn label={project.ctaLabel} href={project.ctaHref} />
              {project.trailerLabel && project.trailerHref ? (
                <ProjectBtn label={project.trailerLabel} href={project.trailerHref} />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      <div className="project__media">
        <figure className="project__figure">
          <a
            className="project__mask"
            href={project.ctaHref}
            aria-label={`${project.ctaLabel}: ${project.title}`}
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
            <span className="project__open" aria-hidden="true" />
          </a>
        </figure>
      </div>
    </section>
  );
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
    const stopIconTracking = () => {
      root.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", trackIcon);
    };

    if (reduceMotion) {
      root.classList.add("is-static");
      return () => {
        playback.disconnect();
        preload.disconnect();
        stopIconTracking();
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
      stopIconTracking();
      ctx.revert();
    };
  }, []);

  return (
    <div className="projects" id="projects" ref={rootRef} role="region" aria-label="Projects">
      {PROJECTS.map((project) => (
        <Project key={project.id} project={project} />
      ))}
    </div>
  );
}
