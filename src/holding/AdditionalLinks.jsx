import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { mountSpinningMark } from "./spinningMark.js";
import { watchInView } from "./media.js";
import "./links.css";

const LINKS = [
  { label: "FrameRate.tv", href: "https://framerate.tv/profile/stellan" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/stellanj" },
  { label: "MobyGames", href: "https://www.mobygames.com/person/289121/stellan-johansson/credits/" },
  { label: "Email me", href: "mailto:hello@stellanjohansson.com" },
];
const REVEAL_IO = { rootMargin: "0px 0px -10% 0px", threshold: 0.08 };

export function AdditionalLinks() {
  const rootRef = useRef(null);
  const openRef = useRef(null);
  const markRef = useRef(null);

  useLayoutEffect(() => {
    // The desktop panel is pinned to the viewport, so visibility comes from the in-flow section.
    const mark = mountSpinningMark(markRef.current, { visibilityTarget: rootRef.current });
    return () => mark.dispose();
  }, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const open = openRef.current;

    // The "open" icon stands in for the cursor over the links.
    const onPointerMove = (e) => {
      if (e.pointerType !== "mouse") return;
      open.style.setProperty("--x", `${e.clientX}px`);
      open.style.setProperty("--y", `${e.clientY}px`);
    };
    root.addEventListener("pointermove", onPointerMove);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return () => root.removeEventListener("pointermove", onPointerMove);
    }

    const title = root.querySelector(".links__title");
    const links = root.querySelectorAll(".links__link");
    const launch = root.querySelector(".links__launch");
    const ctx = gsap.context(() => {
      gsap.set(title, { autoAlpha: 0, y: 10 });
      gsap.set(links, { autoAlpha: 0, yPercent: 40 });
      gsap.set(launch, { autoAlpha: 0, y: 36, yPercent: -50 });
    }, root);

    const revealer = watchInView(([entry]) => {
      if (!entry.isIntersecting) return;
      revealer.disconnect();
      ctx.add(() => {
        gsap
          .timeline()
          .to(title, { autoAlpha: 1, y: 0, duration: 0.33, ease: "power2.out" })
          .to(
            links,
            { autoAlpha: 1, yPercent: 0, duration: 0.9, stagger: 0.09, ease: "power3.out" },
            "-=0.16"
          )
          // Final beat once the list has landed — vertical Q1 label slides up in the corner.
          .to(
            launch,
            { autoAlpha: 1, y: 0, yPercent: -50, duration: 0.7, ease: "power3.out" },
            "-=0.15"
          );
      });
    }, REVEAL_IO);
    revealer.observe(root);

    return () => {
      revealer.disconnect();
      root.removeEventListener("pointermove", onPointerMove);
      ctx.revert();
    };
  }, []);

  return (
    <section className="links" ref={rootRef} aria-labelledby="links-title">
      <div className="links__panel">
        <div className="links__mark" ref={markRef} aria-hidden="true" />
        <div className="links__frame">
          <h2 className="links__title" id="links-title">
            Additional links
          </h2>
          <ul className="links__list">
            {LINKS.map(({ label, href }) => (
              <li key={href}>
                <a
                  className="links__link"
                  href={href}
                  {...(href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                >
                  <span className="links__label" data-label={label}>
                    {label}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="links__launch">
          <span className="links__launch-text">Full site launching Q1 2027</span>
        </p>
        <span className="links__open" ref={openRef} aria-hidden="true" />
      </div>
    </section>
  );
}
