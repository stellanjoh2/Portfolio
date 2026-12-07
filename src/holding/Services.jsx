import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import "./services.css";

gsap.registerPlugin(SplitText);

const PARAGRAPHS = [
  <>
    I develop <mark className="services__mark">distinctive brands</mark> and{" "}
    <mark className="services__mark">flexible visual identity systems</mark>, whether
    building from scratch or reimagining existing brands through a rebrand.
  </>,
  <>
    I offer focused <mark className="services__mark">2-week design sprints</mark> as well as
    longer-term collaborations, with creative direction and hands-on execution in one.
  </>,
  <>
    For larger projects, I bring in trusted web developers, UI/UX and motion designers,
    illustrators and 3D artists, so you get the capabilities of a small studio with a{" "}
    <mark className="services__mark">single point of contact</mark>.
  </>,
  <>Based in Gothenburg, Sweden.</>,
  <>
    <a className="services__email" href="mailto:hello@stellanjohansson.com">
      hello@stellanjohansson.com
    </a>
  </>,
];
const REVEAL_IO = { rootMargin: "0px 0px -10% 0px", threshold: 0.08 };

export function Services() {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const root = rootRef.current;
    const title = root.querySelector(".services__title");
    const paras = root.querySelectorAll(".services__body p");
    let revealed = false;
    let split = null;
    let revealer = null;
    let cancelled = false;
    const ctx = gsap.context(() => {
      gsap.set(title, { autoAlpha: 0, y: 10 });
    }, root);

    document.fonts.ready.then(() => {
      if (cancelled) return;

      split = SplitText.create(paras, {
        type: "words",
        wordsClass: "services__word",
        autoSplit: true,
        onSplit(self) {
          if (revealed) {
            gsap.set(self.words, { autoAlpha: 1, y: 0 });
            return;
          }
          gsap.set(self.words, { autoAlpha: 0, y: 28 });
        },
      });

      revealer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting || revealed || !split) return;
        revealed = true;
        revealer.disconnect();
        ctx.add(() => {
          gsap
            .timeline()
            .to(title, { autoAlpha: 1, y: 0, duration: 0.33, ease: "power2.out" })
            .to(
              split.words,
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.7,
                stagger: 0.035,
                ease: "power3.out",
              },
              "-=0.1"
            );
        });
      }, REVEAL_IO);
      revealer.observe(root);
    });

    return () => {
      cancelled = true;
      revealer?.disconnect();
      split?.revert();
      ctx.revert();
    };
  }, []);

  return (
    <section className="services" ref={rootRef} aria-labelledby="services-title">
      <h2 className="services__title" id="services-title">
        Let's work together
      </h2>
      <div className="services__body">
        {PARAGRAPHS.map((text, i) => (
          <p key={i}>{text}</p>
        ))}
      </div>
    </section>
  );
}
