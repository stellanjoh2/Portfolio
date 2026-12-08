import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { IN_PROGRESS } from "./projects.js";
import { GLOW_CW, GLOW_CH, GLOW_FADE_MS, paintVideoGlow } from "./videoGlow.js";
import "./projects.css";
import "./in-progress.css";

// Same reveal rhythm as the project splits (ProjectSplits.jsx).
const PACE = 0.72;
const BLOCK_DUR = 0.45 * PACE;
const BLOCK_OVERLAP = 0.22 * PACE;
const BLOCK_LIFT = 10;
const MEDIA_DUR = 0.88;
const REVEAL_IO = { rootMargin: "0px 0px -10% 0px", threshold: 0.08 };
const PRELOAD_IO = { rootMargin: "100% 0px 100% 0px" };

function loadVideo(video) {
  if (video.src) return;
  video.src = video.dataset.src;
  video.load();
}

export function InProgress() {
  const rootRef = useRef(null);
  const { title, lede, videoSrc } = IN_PROGRESS;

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

    // Only decode while on screen, like the project clips.
    const playback = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        loadVideo(video);
        video.play().catch(() => {});
        startGlow();
      } else {
        video.pause();
        stopGlow();
      }
    });
    const preload = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      loadVideo(video);
      preload.disconnect();
    }, PRELOAD_IO);
    playback.observe(video);
    preload.observe(video);

    if (reduceMotion) {
      root.classList.add("is-static");
      return () => {
        cancelAnimationFrame(raf);
        playback.disconnect();
        preload.disconnect();
      };
    }

    const blocks = root.querySelectorAll(".in-progress__eyebrow, .in-progress__title, .in-progress__lede");
    const ctx = gsap.context(() => {
      gsap.set(blocks, { opacity: 0, y: BLOCK_LIFT });
      gsap.set(video, { opacity: 0 });
    }, root);

    const revealer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      revealer.disconnect();
      ctx.add(() => {
        gsap
          .timeline({ defaults: { ease: "power2.out" } })
          .to(root.querySelector(".in-progress__eyebrow"), { opacity: 1, y: 0, duration: BLOCK_DUR })
          .to(video, { opacity: 1, duration: MEDIA_DUR, ease: "power3.out" }, `>-=${BLOCK_OVERLAP}`)
          .to(placeholder, { opacity: 0, duration: MEDIA_DUR, ease: "power3.out" }, "<")
          .to(
            root.querySelectorAll(".in-progress__title, .in-progress__lede"),
            { opacity: 1, y: 0, duration: BLOCK_DUR, stagger: BLOCK_OVERLAP },
            "<0.2"
          );
      });
    }, REVEAL_IO);
    revealer.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      revealer.disconnect();
      playback.disconnect();
      preload.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <section className="in-progress" id="in-progress" ref={rootRef} aria-labelledby="in-progress-label">
      <h2 className="in-progress__eyebrow" id="in-progress-label">
        In progress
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
        <p className="in-progress__lede">{lede}</p>
      </div>
    </section>
  );
}
