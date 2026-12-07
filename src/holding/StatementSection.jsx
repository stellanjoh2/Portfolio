import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import "./services.css";

gsap.registerPlugin(SplitText);

const REVEAL_IO = { rootMargin: "0px 0px -10% 0px", threshold: 0.08 };

export function StatementSection({ id, sectionId, title, paragraphs }) {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const root = rootRef.current;
    const titleEl = root.querySelector(".services__title");
    const paras = root.querySelectorAll(".services__body p");
    const icons = [...root.querySelectorAll(".services__icon")];
    let revealed = false;
    let split = null;
    let revealer = null;
    let cancelled = false;
    const ctx = gsap.context(() => {
      gsap.set(titleEl, { autoAlpha: 0, y: 10 });
    }, root);

    document.fonts.ready.then(() => {
      if (cancelled) return;

      split = SplitText.create(paras, {
        type: "words",
        wordsClass: "services__word",
        autoSplit: true,
        onSplit(self) {
          if (revealed) {
            gsap.set([...self.words, ...icons], { autoAlpha: 1, y: 0 });
            return;
          }
          gsap.set([...self.words, ...icons], { autoAlpha: 0, y: 28 });
        },
      });

      revealer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting || revealed || !split) return;
        revealed = true;
        revealer.disconnect();
        ctx.add(() => {
          gsap
            .timeline()
            .to(titleEl, { autoAlpha: 1, y: 0, duration: 0.33, ease: "power2.out" })
            .to(
              [...split.words, ...icons].sort((a, b) =>
                a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
              ),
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
    <section className="services" id={sectionId} ref={rootRef} aria-labelledby={id}>
      <h2 className="services__title" id={id}>
        {title}
      </h2>
      <div className="services__body">
        {paragraphs.map((text, i) => (
          <p key={i}>{text}</p>
        ))}
      </div>
    </section>
  );
}
