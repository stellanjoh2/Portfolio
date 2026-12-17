import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { GALLERY } from "./projects.js";
import { GLOW_CW, GLOW_CH, paintVideoGlow } from "./videoGlow.js";
import { pixelReveal } from "./pixelReveal.js";

// Same reveal rhythm as the featured project (ProjectSplits.jsx).
const PACE = 0.72;
const BLOCK_DUR = 0.45 * PACE;
const BLOCK_OVERLAP = 0.22 * PACE;
const BLOCK_LIFT = 10;
const MEDIA_DUR = 0.88;
const REVEAL_IO = { rootMargin: "0px 0px -10% 0px", threshold: 0.08 };
// Sit time between swaps.
const SLIDE_MS = 1000;
const FADE_DUR = 0.35;
const PUNCH_SCALE = 1.07;
// Punch keeps drifting through the fade + sit until the next swap.
const PUNCH_DUR = FADE_DUR + SLIDE_MS / 1000;
// cubic-bezier(0, 1.017, 0.194, 0.989) — snappy settle with a long soft tail.
const PUNCH_EASE = cubicBezier(0, 1.017, 0.194, 0.989);

function cubicBezier(x1, y1, x2, y2) {
  const sample = (a, b, t) => {
    const u = 1 - t;
    return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t;
  };
  const sampleDx = (a, b, t) => {
    const u = 1 - t;
    return 3 * u * u * a + 6 * u * t * (b - a) + 3 * t * t * (1 - b);
  };
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let s = t;
    for (let i = 0; i < 8; i++) {
      const x = sample(x1, x2, s) - t;
      const dx = sampleDx(x1, x2, s);
      if (Math.abs(dx) < 1e-6) break;
      s = Math.max(0, Math.min(1, s - x / dx));
    }
    return sample(y1, y2, s);
  };
}

// Hidden slides (visibility:hidden) often stay undecoded after a hard reload — wait before crossfading.
function whenDecoded(img) {
  if (!img) return Promise.resolve();
  const settle = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve());
  if (img.complete && img.naturalWidth) return settle();
  return new Promise((resolve) => {
    const done = () => {
      img.removeEventListener("load", done);
      img.removeEventListener("error", done);
      settle().then(resolve);
    };
    img.addEventListener("load", done);
    img.addEventListener("error", done);
  });
}

// Closing piece of the projects list: 16:9 slideshow → centred copy, like the featured block.
export function GallerySlideshow() {
  const rootRef = useRef(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const { title, lede, slides } = GALLERY;

  // Warm the cache via Image() so hidden slides aren't stuck undecoded after a hard reload.
  useEffect(() => {
    for (const slide of slides) {
      const warm = new Image();
      warm.src = slide.src;
      warm.decode?.().catch(() => {});
    }
  }, [slides]);

  // Only cycles while on screen, so it doesn't jump ahead unseen.
  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(rootRef.current.querySelector(".project-gallery__frame"));
    return () => io.disconnect();
  }, []);

  // Pin the active slide before paint — CSS defaults everything to hidden.
  useLayoutEffect(() => {
    const slideEls = rootRef.current.querySelectorAll(".project-gallery__slide");
    slideEls.forEach((el, i) => {
      gsap.set(el, {
        autoAlpha: i === activeRef.current ? 1 : 0,
        zIndex: i === activeRef.current ? 1 : 0,
      });
    });
  }, [slides.length]);

  // Quick crossfade + punch. Instant cut when reduced motion is on.
  useEffect(() => {
    if (!visible || slides.length < 2) return;
    const root = rootRef.current;
    const slideEls = [...root.querySelectorAll(".project-gallery__slide")];
    const imgs = slideEls.map((el) => el.querySelector(".project-gallery__img"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer = 0;
    let tl;
    let cancelled = false;

    const showOnly = (index) => {
      slideEls.forEach((el, i) => {
        gsap.set(el, {
          autoAlpha: i === index ? 1 : 0,
          zIndex: i === index ? 1 : 0,
        });
        gsap.set(el.querySelector(".project-gallery__img"), { scale: 1 });
      });
    };

    showOnly(activeRef.current);

    const goNext = async () => {
      const from = activeRef.current;
      const to = (from + 1) % slides.length;
      const prev = slideEls[from];
      const next = slideEls[to];
      const nextImg = imgs[to];

      await whenDecoded(nextImg);
      if (cancelled) return;

      activeRef.current = to;
      setActive(to);

      if (reduce) {
        showOnly(to);
        timer = window.setTimeout(goNext, SLIDE_MS);
        return;
      }

      gsap.killTweensOf(nextImg);
      gsap.set(next, { zIndex: 2, autoAlpha: 0 });
      gsap.set(prev, { zIndex: 1 });
      gsap.set(nextImg, { scale: PUNCH_SCALE });

      tl = gsap.timeline({
        onComplete: () => {
          gsap.set(prev, { autoAlpha: 0, zIndex: 0 });
          gsap.set(next, { zIndex: 1 });
          timer = window.setTimeout(goNext, SLIDE_MS);
        },
      });

      tl.to(next, { autoAlpha: 1, duration: FADE_DUR, ease: "power2.out" }, 0);
      tl.to(prev, { autoAlpha: 0, duration: FADE_DUR, ease: "power2.out" }, 0);
      gsap.to(nextImg, { scale: 1, duration: PUNCH_DUR, ease: PUNCH_EASE });
    };

    // Hold the first beat until the stack is decoded, then start the sit timer.
    Promise.all(imgs.map(whenDecoded)).then(() => {
      if (cancelled) return;
      timer = window.setTimeout(goNext, SLIDE_MS);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      tl?.kill();
      slideEls.forEach((el) => gsap.killTweensOf(el.querySelector(".project-gallery__img")));
      showOnly(activeRef.current);
    };
  }, [visible, slides.length]);

  // Ambilight from the active still — same paint path as project videos, lit while on screen.
  useEffect(() => {
    const root = rootRef.current;
    const stage = root.querySelector(".project__stage");
    const glow = root.querySelector(".project__glow");
    const bufA = new Float32Array(GLOW_CW * GLOW_CH * 4);
    const bufB = new Float32Array(GLOW_CW * GLOW_CH * 4);
    const img = root.querySelectorAll(".project-gallery__img")[active];

    const paint = () => {
      if (!img) return;
      paintVideoGlow(glow, img, bufA, bufB);
    };

    if (!visible) {
      // Leave the last frame in place so the CSS opacity fade still has something to show.
      stage.classList.remove("is-lit");
      return;
    }

    stage.classList.add("is-lit");
    if (!img) return;
    if (img.complete && img.naturalWidth) {
      paint();
    }
    img.addEventListener("load", paint);
    return () => img.removeEventListener("load", paint);
  }, [visible, active]);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = rootRef.current;
    const show = root.querySelector(".project-gallery__slides");
    const ctx = gsap.context(() => {
      gsap.set(root.querySelectorAll(".project__title, .project__lede"), {
        opacity: 0,
        y: BLOCK_LIFT,
      });
      gsap.set(show, { opacity: 0 });
    }, root);

    const revealer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      revealer.disconnect();
      const first = root.querySelector(".project-gallery__img");
      const placeholder = root.querySelector(".project__ph");
      gsap.set(show, { opacity: 1 });
      if (first) gsap.set(first, { opacity: 0 });
      ctx.add(() => {
        gsap
          .timeline({ defaults: { ease: "power2.out" } })
          .add(() => {
            if (first) ctx.add(pixelReveal(first, { placeholder, duration: MEDIA_DUR }));
          })
          .to(
            root.querySelectorAll(".project__title, .project__lede"),
            { opacity: 1, y: 0, duration: BLOCK_DUR, stagger: BLOCK_OVERLAP },
            "<0.2"
          );
      });
    }, REVEAL_IO);
    revealer.observe(root);

    return () => {
      revealer.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <section className="project-gallery" id="gallery" ref={rootRef} aria-labelledby="gallery-title">
      <div className="project__stage">
        <canvas className="project__glow" width={GLOW_CW} height={GLOW_CH} aria-hidden="true" />
        <figure className="project__figure">
          <div className="project-gallery__frame">
            <span className="project__ph" aria-hidden="true" />
            <div className="project-gallery__slides">
              {slides.map((slide, i) => (
                <div
                  key={slide.src}
                  className={i === active ? "project-gallery__slide is-active" : "project-gallery__slide"}
                  aria-hidden={i !== active}
                >
                  <img
                    className="project-gallery__img"
                    src={slide.src}
                    alt={slide.title}
                    loading="eager"
                    decoding="async"
                    fetchPriority={i === 0 ? "high" : "low"}
                  />
                </div>
              ))}
            </div>
            <p className="project-gallery__lower-third">
              <span className="project-gallery__meta">
                <span className="project-gallery__name">{slides[active].title}</span>
                <span className="project-gallery__credit">{slides[active].credit}</span>
              </span>
              <span className="project-gallery__rights">© Epic Games, Inc.</span>
            </p>
          </div>
        </figure>
      </div>
      <div className="project__info">
        <h2 className="project__title" id="gallery-title">
          {title}
        </h2>
        <p className="project__lede">{lede}</p>
      </div>
    </section>
  );
}
