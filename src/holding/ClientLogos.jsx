import { useEffect, useRef, useState } from "react";
import { watchInView } from "./media.js";
import "./clients.css";

// Pixels per second, so the loop keeps the same pace however wide the strip gets.
// Phones see the same px/s across a narrower viewport as much faster — half the rate.
const SPEED = 110;
const SPEED_MOBILE = 55;
const MOBILE_MQ = "(max-width: 899px)";
// Start fetching the marks about a screen before the strip scrolls in.
const LOAD_IO = { rootMargin: "100% 0px" };

const src = (file) => `${import.meta.env.BASE_URL}clients/${file}`;
// Optical sizing, as a fraction of the strip's max height: every mark gets roughly the same
// visual mass (area × ink). Height falls with the square root of the aspect ratio, so a 4:1
// wordmark sits at half the height of a square mark, and dense marks shrink a little further
// while airy ones grow. A square mark of average density lands at SQUARE_SCALE, leaving
// headroom for light marks; nothing exceeds the max height or drops below SCALE_MIN.
const SQUARE_SCALE = 0.85;
const INK_REF = 0.35;
const INK_WEIGHT = 0.3;
const SCALE_MIN = 0.3;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function heightScale({ w, h, ink, k }) {
  if (k != null) return k;
  const byAspect = Math.sqrt(h / w);
  const byInk = (INK_REF / ink) ** INK_WEIGHT;
  return clamp(SQUARE_SCALE * byAspect * byInk, SCALE_MIN, 1);
}

// White-on-transparent marks in public/clients/, in showreel end-card order. w/h are the
// file's intrinsic size (SVG viewBox or bitmap pixels), used for aspect ratio only. `ink` is
// the mean alpha over the trimmed box; re-measure it when a file is swapped. Optional `k`
// locks the height scale (Epic: natural scale × 1.1 to offset the dense shield).
const EPIC = { w: 376.35, h: 434.56, ink: 0.686 };
const LOGOS = [
  {
    name: "Epic Games",
    file: "epic-games.svg",
    ...EPIC,
    k: clamp(heightScale(EPIC) * 1.1, SCALE_MIN, 1),
  },
  { name: "Neon Giant", file: "neon-giant.webp", w: 815, h: 1000, ink: 0.565 },
  { name: "Shapefarm", file: "shapefarm.webp", w: 845, h: 720, ink: 0.161 },
  { name: "Fractal Design", file: "fractal-design.svg", w: 232.4, h: 71.4, ink: 0.248 },
  { name: "Quixel", file: "quixel.svg", w: 1120, h: 1280, ink: 0.562 },
  { name: "MachineGames", file: "machinegames.webp", w: 901, h: 373, ink: 0.324 },
  { name: "Really Interactive", file: "really-interactive.svg", w: 724, h: 212, ink: 0.207 },
  { name: "Fast Travel Games", file: "fast-travel-games.webp", w: 2000, h: 828, ink: 0.477 },
  { name: "Atari", file: "atari.svg", w: 134.56, h: 163.55, ink: 0.357 },
  { name: "Arrowhead Game Studios", file: "arrowhead.webp", w: 1193, h: 1000, ink: 0.348 },
  { name: "DICE", file: "dice.webp", w: 1995, h: 487, ink: 0.454 },
  { name: "Coffee Stain", file: "coffee-stain.svg", w: 433.17, h: 368.7, ink: 0.388 },
  { name: "Hazelight", file: "hazelight.svg", w: 858.4, h: 345.2, ink: 0.384 },
  { name: "Avalanche Studios Group", file: "ava.svg", w: 448, h: 366, ink: 0.164 },
  { name: "Paradox Interactive", file: "paradox.webp", w: 920, h: 1000, ink: 0.356 },
  { name: "Splash Damage", file: "splash-damage.svg", w: 1199.89, h: 1204.92, ink: 0.326 },
  { name: "People Can Fly", file: "people-can-fly.webp", w: 401, h: 386, ink: 0.255 },
];

function LogoGroup({ hidden, load }) {
  return (
    <ul className="clients__group" aria-hidden={hidden || undefined}>
      {LOGOS.map((logo) => (
        <li key={logo.file} className="clients__item" style={{ "--k": heightScale(logo) }}>
          <img
            className="clients__img"
            src={load ? src(logo.file) : undefined}
            width={logo.w}
            height={logo.h}
            alt={hidden ? "" : logo.name}
            decoding="async"
            draggable="false"
          />
        </li>
      ))}
    </ul>
  );
}

export function ClientLogos() {
  const rootRef = useRef(null);
  const trackRef = useRef(null);
  const [load, setLoad] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    const group = track.firstElementChild;

    const loader = watchInView(([entry]) => {
      if (!entry.isIntersecting) return;
      loader.disconnect();
      setLoad(true);
    }, LOAD_IO);
    loader.observe(root);

    // The loop only runs while the strip is on screen.
    const player = watchInView(([entry]) => {
      root.classList.toggle("is-playing", entry.isIntersecting);
    });
    player.observe(root);

    const syncDuration = () => {
      const speed = window.matchMedia(MOBILE_MQ).matches ? SPEED_MOBILE : SPEED;
      track.style.setProperty("--clients-duration", `${group.offsetWidth / speed}s`);
    };
    const sizer = new ResizeObserver(syncDuration);
    sizer.observe(group);
    const mq = window.matchMedia(MOBILE_MQ);
    mq.addEventListener("change", syncDuration);

    return () => {
      loader.disconnect();
      player.disconnect();
      sizer.disconnect();
      mq.removeEventListener("change", syncDuration);
    };
  }, []);

  return (
    <section className="clients" ref={rootRef} aria-labelledby="clients-title">
      <h2 className="clients__title" id="clients-title">
        Past clients and employers
      </h2>
      <div className="clients__viewport">
        {/* Two identical groups; the track slides one group-width left, then wraps. */}
        <div className="clients__track" ref={trackRef}>
          <LogoGroup load={load} />
          <LogoGroup load={load} hidden />
        </div>
      </div>
    </section>
  );
}
