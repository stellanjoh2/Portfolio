import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { PLAYGROUND, PLAYGROUND_INTRO } from "./projects.js";
import "./projects.css";
import "./playground.css";

// Same reveal rhythm as the project splits / In progress.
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

function playVideo(video) {
  loadVideo(video);
  video.play().catch(() => {});
}

function Experiment({ item }) {
  const hasVideo = Boolean(item.videoSrc);

  return (
    <article className="playground__item" aria-labelledby={`playground-${item.id}-title`}>
      {hasVideo ? (
        <figure className="playground__figure">
          <span className="playground__ph" aria-hidden="true" />
          <video
            className="playground__video"
            data-src={item.videoSrc}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
          />
        </figure>
      ) : (
        <figure className="playground__figure playground__figure--soon" aria-label="Coming soon">
          <span className="playground__soon">Coming soon</span>
        </figure>
      )}
      <div className="playground__copy">
        <h3 className="playground__title" id={`playground-${item.id}-title`}>
          {item.title}
        </h3>
        <p className="playground__subtitle">{item.subtitle}</p>
      </div>
    </article>
  );
}

export function Playground() {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const items = [...root.querySelectorAll(".playground__item")];
    const videos = [...root.querySelectorAll(".playground__video")];
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

    if (reduceMotion) {
      root.classList.add("is-static");
      return () => {
        playback.disconnect();
        preload.disconnect();
      };
    }

    const ctx = gsap.context(() => {
      gsap.set(root.querySelectorAll(".playground__eyebrow, .playground__lede"), {
        opacity: 0,
        y: BLOCK_LIFT,
      });
      for (const item of items) {
        const video = item.querySelector(".playground__video");
        const soon = item.querySelector(".playground__figure--soon");
        if (video) gsap.set(video, { opacity: 0 });
        if (soon) gsap.set(soon, { opacity: 0 });
        gsap.set(item.querySelectorAll(".playground__title, .playground__subtitle"), {
          opacity: 0,
          y: BLOCK_LIFT,
        });
      }
    }, root);

    const revealItem = (item) => {
      const video = item.querySelector(".playground__video");
      const placeholder = item.querySelector(".playground__ph");
      const soon = item.querySelector(".playground__figure--soon");
      ctx.add(() => {
        const tl = gsap.timeline({ defaults: { ease: "power2.out" } });
        if (video) {
          tl.add(() => playVideo(video))
            .to(video, { opacity: 1, duration: MEDIA_DUR, ease: "power3.out" })
            .to(placeholder, { opacity: 0, duration: MEDIA_DUR, ease: "power3.out" }, "<");
        } else if (soon) {
          tl.to(soon, { opacity: 1, duration: MEDIA_DUR, ease: "power3.out" });
        }
        tl.to(
          item.querySelectorAll(".playground__title, .playground__subtitle"),
          { opacity: 1, y: 0, duration: BLOCK_DUR, stagger: BLOCK_OVERLAP },
          "<0.15"
        );
      });
    };

    const intro = root.querySelector(".playground__intro");
    const revealer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        revealer.unobserve(target);
        if (target === intro) {
          ctx.add(() => {
            gsap.to(root.querySelectorAll(".playground__eyebrow, .playground__lede"), {
              opacity: 1,
              y: 0,
              duration: BLOCK_DUR,
              stagger: BLOCK_OVERLAP,
              ease: "power2.out",
            });
          });
        } else {
          revealItem(target);
        }
      }
    }, REVEAL_IO);

    revealer.observe(intro);
    for (const item of items) revealer.observe(item);

    return () => {
      revealer.disconnect();
      playback.disconnect();
      preload.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <section className="playground" id="playground" ref={rootRef} aria-labelledby="playground-label">
      <header className="playground__intro">
        <h2 className="playground__eyebrow" id="playground-label">
          {PLAYGROUND_INTRO.title}
        </h2>
        <p className="playground__lede">{PLAYGROUND_INTRO.lede}</p>
      </header>
      <div className="playground__grid">
        {PLAYGROUND.map((item) => (
          <Experiment key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
