import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { IN_PROGRESS } from "./projects.js";
import { GLOW_CW, GLOW_CH, GLOW_FADE_MS, paintVideoGlow } from "./videoGlow.js";
import { onMediaUnlock, pauseInline, playInline, prepareInlineVideo, watchInView } from "./media.js";
import "./projects.css";
import "./in-progress.css";

// Same reveal rhythm as the project splits (ProjectSplits.jsx).
const PACE = 0.72;
const BLOCK_DUR = 0.45 * PACE;
const BLOCK_OVERLAP = 0.22 * PACE;
const BLOCK_LIFT = 10;
const MEDIA_DUR = 0.88;
const REVEAL_IO = { rootMargin: "0px 0px -10% 0px", threshold: 0.08 };
const PLAY_IO = { rootMargin: "12% 0px", threshold: 0 };

function loadVideo(video) {
  prepareInlineVideo(video);
  if (video.src) return;
  video.src = video.dataset.src;
  video.load();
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

export function InProgress() {
  const rootRef = useRef(null);
  const { eyebrow, title, lede, videoSrc } = IN_PROGRESS;

  useLayoutEffect(() => {
    const root = rootRef.current;
    const stage = root.querySelector(".in-progress__stage");
    const glow = root.querySelector(".in-progress__glow");
    const video = root.querySelector(".in-progress__video");
    const placeholder = root.querySelector(".in-progress__ph");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Ambilight stays lit whenever the clip is on screen (same paint path as project hover).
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

    // Only fetch + decode while near the viewport.
    prepareInlineVideo(video);
    const playback = watchInView(([entry]) => {
      if (entry.isIntersecting) {
        loadVideo(video);
        playInline(video);
        startGlow();
      } else {
        pauseInline(video);
        stopGlow();
      }
    }, PLAY_IO);
    playback.observe(video);
    const unbindUnlock = onMediaUnlock(() => {
      const r = video.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) {
        loadVideo(video);
        playInline(video);
      }
    });

    if (reduceMotion) {
      root.classList.add("is-static");
      return () => {
        cancelAnimationFrame(raf);
        playback.disconnect();
        unbindUnlock();
      };
    }

    const copy = root.querySelectorAll(".in-progress__title, .in-progress__lede");
    const ctx = gsap.context(() => {
      gsap.set([...root.querySelectorAll(".in-progress__eyebrow"), ...copy], {
        opacity: 0,
        y: BLOCK_LIFT,
      });
      gsap.set(video, { opacity: 0.01 });
    }, root);

    const revealer = watchInView(([entry]) => {
      if (!entry.isIntersecting) return;
      revealer.disconnect();
      ctx.add(() => {
        gsap
          .timeline({ defaults: { ease: "power2.out" } })
          .to(root.querySelector(".in-progress__eyebrow"), { opacity: 1, y: 0, duration: BLOCK_DUR })
          .to(video, {
            opacity: 1,
            duration: MEDIA_DUR,
            ease: "power3.out",
            onComplete: () => {
              loadVideo(video);
              playInline(video);
            },
          }, `>-=${BLOCK_OVERLAP}`)
          .to(placeholder, { opacity: 0, duration: MEDIA_DUR, ease: "power3.out" }, "<")
          .to(copy, { opacity: 1, y: 0, duration: BLOCK_DUR, stagger: BLOCK_OVERLAP }, "<0.2");
      });
    }, REVEAL_IO);
    revealer.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      revealer.disconnect();
      playback.disconnect();
      unbindUnlock();
      ctx.revert();
    };
  }, []);

  return (
    <section className="in-progress" id="in-progress" ref={rootRef} aria-labelledby="in-progress-label">
      <h2 className="in-progress__eyebrow" id="in-progress-label">
        {eyebrow}
      </h2>
      <div className="in-progress__stage">
        <canvas className="in-progress__glow" width={GLOW_CW} height={GLOW_CH} aria-hidden="true" />
        <figure className="in-progress__figure">
          <span className="in-progress__ph" aria-hidden="true" />
          <video
            className="in-progress__video"
            data-src={videoSrc}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
          />
        </figure>
      </div>
      <div className="in-progress__info">
        <h3 className="in-progress__title">{title}</h3>
        <p className="in-progress__lede">
          <Lede lede={lede} />
        </p>
      </div>
    </section>
  );
}
