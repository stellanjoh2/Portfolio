import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import logoUrl from "../assets/s-logo.svg?url";
import { mountHoldingScene } from "./scene.js";
import { markImagesReady, paintUiMask } from "./uiMask.js";
import { ProjectSplits } from "./ProjectSplits.jsx";
import { InProgress } from "./InProgress.jsx";
import { Playground } from "./Playground.jsx";
import { AliveBrands, Intro, Services } from "./Services.jsx";
import { ClientLogos } from "./ClientLogos.jsx";
import { AdditionalLinks } from "./AdditionalLinks.jsx";
import { TrailerLightbox } from "./TrailerLightbox.jsx";
import { TypePanel } from "./TypePanel.jsx";
import { typeColour } from "./typeSettings.js";
import { MAIN_REEL } from "./projects.js";
import { pauseInline, playInline } from "./media.js";

// `href` stays as the open-in-new-tab fallback for modified clicks.
const REELS = [MAIN_REEL];
// Matches Orby's marketing hero: the cue fades once the page has scrolled this far.
const SCROLL_CUE_FADE_PX = 48;
const MODEL_URL = `${import.meta.env.BASE_URL}excavator.glb`;
const VIDEO_URL = `${import.meta.env.BASE_URL}microreel.mp4`;
const INK = "#ffffff";
const HERO_DIM_MAX = 0.85;
const TITLE_WORDS = ["This", "website", "is", "under", "construction"];

function TitleWord({ word }) {
  return <span className="holding-word">{word}</span>;
}

function TitleWords({ words }) {
  return words.map((word, i) => {
    if (word === "under") {
      return (
        <span key="under-construction" className="holding-keep">
          {i > 0 ? " " : null}
          {/* Desktop: "This website is" / "under construction". Hidden below desktop so both words share a line. */}
          <br className="holding-title-break" />
          <TitleWord word="under" />{" "}
          <TitleWord word="construction" />
        </span>
      );
    }
    if (word === "construction") return null;
    return (
      <span key={`${word}-${i}`}>
        {i > 0 ? " " : null}
        <TitleWord word={word} />
      </span>
    );
  });
}

export function HoldingPage() {
  const sceneRef = useRef(null);
  const layoutRef = useRef(null);
  const markRef = useRef(null);
  const titleRef = useRef(null);
  const navRef = useRef(null);
  const sceneApiRef = useRef(null);
  const dimRef = useRef(null);
  const cueRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [reel, setReel] = useState(null);
  const [typeOpen, setTypeOpen] = useState(false);
  const reelTriggerRef = useRef(null);
  const reelOpenRef = useRef(false);

  const onTypeChange = useCallback(() => {
    requestAnimationFrame(() => sceneApiRef.current?.repaintOverlay());
  }, []);

  // Plain clicks open the lightbox; modified clicks keep the browser's new-tab behaviour.
  const openReel = (e, item) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    reelTriggerRef.current = e.currentTarget;
    setReel(item);
  };

  const closeReel = useCallback(() => {
    setReel(null);
    reelTriggerRef.current?.focus({ preventScroll: true });
    reelTriggerRef.current = null;
  }, []);

  useEffect(() => {
    // The editor locks the document; the holding page scrolls into the project list.
    document.documentElement.classList.add("holding-page");
    return () => document.documentElement.classList.remove("holding-page");
  }, []);

  useEffect(() => {
    const nav = navRef.current;
    const links = [...nav.querySelectorAll("a")];
    const words = [...titleRef.current.querySelectorAll(".holding-word")];
    let hovered = null;
    const paintOverlay = (canvas, dpr) => {
      // Brand accent / inks are read live so Type panel colour tweaks repaint immediately.
      const HOVER = getComputedStyle(document.documentElement).getPropertyValue("--brand-accent").trim();
      const heroInk = typeColour("hero", INK);
      const navInk = typeColour("nav", INK);
      return paintUiMask(canvas, sceneRef.current, {
        dpr,
        texts: [
          { el: titleRef.current, color: heroInk },
          ...links.map((el) => ({ el, color: el === hovered ? HOVER : navInk })),
        ],
        marks: [{ el: markRef.current, color: hovered === markRef.current ? HOVER : INK, url: logoUrl }],
      });
    };

    const scene = mountHoldingScene(sceneRef.current, {
      modelUrl: MODEL_URL,
      videoUrl: VIDEO_URL,
      paintOverlay,
      onReady: () => setReady(true),
    });
    sceneApiRef.current = scene;

    // The sticky hero only animates at the top of the page. Once scrolling starts it freezes on
    // its last frame and dims as the project list slides over it.
    const onScroll = () => {
      const y = window.scrollY;
      scene.setActive(y <= 0 && !reelOpenRef.current);
      const progress = Math.min(1, Math.max(0, y / sceneRef.current.clientHeight));
      dimRef.current.style.opacity = String(progress * HERO_DIM_MAX);
      cueRef.current.classList.toggle("is-faded", y > SCROLL_CUE_FADE_PX);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    gsap.set([markRef.current, ...words, ...links], { autoAlpha: 0, y: 28 });
    // Intro drives the cue's children; the button's own opacity belongs to the scroll fade.
    gsap.set(cueRef.current.children, { autoAlpha: 0 });

    const repaint = () => scene.repaintOverlay();
    Promise.all([document.fonts.ready, markImagesReady([logoUrl])]).then(repaint);
    document.fonts.addEventListener("loadingdone", repaint);

    const hoverables = [...links, markRef.current];
    const onEnter = (e) => {
      hovered = e.currentTarget;
      repaint();
    };
    const onLeave = () => {
      hovered = null;
      repaint();
    };
    for (const el of hoverables) {
      el.addEventListener("pointerenter", onEnter);
      el.addEventListener("pointerleave", onLeave);
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      document.fonts.removeEventListener("loadingdone", repaint);
      for (const el of hoverables) {
        el.removeEventListener("pointerenter", onEnter);
        el.removeEventListener("pointerleave", onLeave);
      }
      sceneApiRef.current = null;
      scene.dispose();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;

    const api = sceneApiRef.current;
    if (!api) return;

    const links = [...navRef.current.querySelectorAll("a")];
    const words = [...titleRef.current.querySelectorAll(".holding-word")];
    const items = [markRef.current, ...words, ...links];
    const { videoMix, modelScale } = api.intro;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let failSafe = 0;
    const finishIntro = () => {
      gsap.set(videoMix, { value: 1 });
      gsap.set(modelScale, { x: 1, y: 1, z: 1 });
      gsap.set(items, { autoAlpha: 1, y: 0 });
      gsap.set(cueRef.current.children, { autoAlpha: 1 });
      api.repaintOverlay();
    };

    const ctx = gsap.context(() => {
      const repaint = () => api.repaintOverlay();

      if (reduceMotion) {
        finishIntro();
        return;
      }

      // video fade → truck scale → mark, per-word title, links, then the scroll cue
      gsap
        .timeline({ onComplete: () => window.clearTimeout(failSafe) })
        .to(videoMix, { value: 1, duration: 1.2, ease: "power2.out" })
        .to(modelScale, { x: 1, y: 1, z: 1, duration: 1, ease: "power4.out" })
        .to(items, {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.08,
          ease: "power3.out",
          onUpdate: repaint,
          onComplete: repaint,
        })
        .to(cueRef.current.children, { autoAlpha: 1, duration: 0.6, ease: "power2.out" }, "-=0.2");
    }, layoutRef);

    // LinkedIn's WebView can stall GSAP/rAF until the first scroll; don't leave the hero empty.
    failSafe = window.setTimeout(() => {
      if (Number(getComputedStyle(markRef.current).opacity) < 1) finishIntro();
    }, 3200);

    return () => {
      window.clearTimeout(failSafe);
      ctx.revert();
    };
  }, [ready]);

  // While a reel plays, freeze the WebGL hero and every page clip; resume them on close.
  useEffect(() => {
    if (!reel) return;
    reelOpenRef.current = true;
    sceneApiRef.current?.setActive(false);
    const playing = [...document.querySelectorAll("video")].filter((v) => !v.paused);
    for (const video of playing) pauseInline(video);

    return () => {
      reelOpenRef.current = false;
      sceneApiRef.current?.setActive(window.scrollY <= 0);
      for (const video of playing) playInline(video);
    };
  }, [reel]);

  useEffect(() => {
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "h" || e.key === "H") {
        e.preventDefault();
        setTypeOpen((open) => !open);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="shell">
      <div className={ready ? "hero hero--holding is-blended" : "hero hero--holding"}>
        <div className={ready ? "holding-scene is-ready" : "holding-scene"} ref={sceneRef} />
        <div className="hero-dim" ref={dimRef} aria-hidden="true" />
        <div className="holding-layout" ref={layoutRef}>
          <div className="site-mark" ref={markRef} aria-hidden="true" />
          <h1 className="holding-title" ref={titleRef}>
            <TitleWords words={TITLE_WORDS} />
          </h1>
          <nav className="site-nav" ref={navRef}>
            {REELS.map((item) => (
              <a
                key={item.href}
                className="site-contact"
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => openReel(e, item)}
              >
                {item.title}
              </a>
            ))}
          </nav>
        </div>
        <button
          type="button"
          className="scroll-cue"
          ref={cueRef}
          aria-label="Scroll down"
          onClick={() => document.getElementById("intro")?.scrollIntoView({ behavior: "smooth" })}
        >
          <span className="scroll-cue__label">Scroll down</span>
          <span className="scroll-cue__icon" aria-hidden="true" />
        </button>
      </div>
      <Intro />
      <ProjectSplits />
      <InProgress />
      <Playground />
      <AliveBrands />
      <Services />
      <ClientLogos />
      <AdditionalLinks />
      {reel ? <TrailerLightbox trailer={reel} onClosed={closeReel} /> : null}
      <TypePanel open={typeOpen} onClose={() => setTypeOpen(false)} onChange={onTypeChange} />
    </div>
  );
}
