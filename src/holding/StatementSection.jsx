import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { watchInView } from "./media.js";
import "./services.css";

gsap.registerPlugin(SplitText);

const REVEAL_IO = { rootMargin: "0px 0px -10% 0px", threshold: 0.08 };

/** SplitText makes each word inline-block, so "I" / "a" can sit alone on a line.
 *  Wrap each solo letter with the following word in a nowrap span. */
function glueSoloLetters(words) {
  for (let i = 0; i < words.length - 1; i++) {
    const word = words[i];
    const letter = word.textContent.trim();
    if (letter.length !== 1 || !/[A-Za-z]/.test(letter)) continue;
    const next = words[i + 1];
    if (!next || word.parentNode !== next.parentNode) continue;
    const keep = document.createElement("span");
    keep.className = "services__keep";
    word.parentNode.insertBefore(keep, word);
    keep.appendChild(word);
    while (keep.nextSibling && keep.nextSibling !== next) {
      keep.appendChild(keep.nextSibling);
    }
    keep.appendChild(next);
    i += 1;
  }
}

export function StatementSection({ id, sectionId, title, paragraphs }) {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const root = rootRef.current;
    const titleEl = root.querySelector(".services__title");
    // Keep contact links intact so mobile icon-row flex isn't shredded by word splits.
    const paras = [...root.querySelectorAll(".services__body p")].filter(
      (p) => !p.querySelector(".services__contacts")
    );
    const contacts = [...root.querySelectorAll(".services__contact")];
    let revealed = false;
    let split = null;
    let revealer = null;
    let cancelled = false;
    const ctx = gsap.context(() => {
      gsap.set(titleEl, { autoAlpha: 0, y: 10 });
      if (contacts.length) gsap.set(contacts, { autoAlpha: 0, y: 28 });
    }, root);

    document.fonts.ready.then(() => {
      if (cancelled) return;

      split = SplitText.create(paras, {
        type: "words",
        wordsClass: "services__word",
        autoSplit: true,
        onSplit(self) {
          glueSoloLetters(self.words);
          if (revealed) {
            gsap.set([...self.words, ...contacts], { autoAlpha: 1, y: 0 });
            return;
          }
          gsap.set([...self.words, ...contacts], { autoAlpha: 0, y: 28 });
        },
      });

      revealer = watchInView(([entry]) => {
        if (!entry.isIntersecting || revealed || !split) return;
        revealed = true;
        revealer.disconnect();
        ctx.add(() => {
          gsap
            .timeline()
            .to(titleEl, { autoAlpha: 1, y: 0, duration: 0.33, ease: "power2.out" })
            .to(
              [...split.words, ...contacts].sort((a, b) =>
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
