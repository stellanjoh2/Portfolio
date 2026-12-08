import { useId } from "react";
import { StatementSection } from "./StatementSection.jsx";

// Filled circle with a Phosphor glyph knocked out, matching the arrow-circle CTAs.
// `transform` fits the glyph to roughly the arrow's share of the circle.
function CircleIcon({ transform, d }) {
  const maskId = useId();
  return (
    <svg className="services__icon" viewBox="24 24 208 208" fill="currentColor" aria-hidden="true">
      <mask id={maskId}>
        <circle cx="128" cy="128" r="104" fill="#fff" />
        <path d={d} transform={transform} fill="#000" />
      </mask>
      <circle cx="128" cy="128" r="104" mask={`url(#${maskId})`} />
    </svg>
  );
}

// Phosphor envelope (fill).
const ENVELOPE = (
  <CircleIcon
    transform="translate(128 128) scale(0.5) translate(-128 -128)"
    d="M224,48H32a8,8,0,0,0-8,8V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A8,8,0,0,0,224,48ZM98.71,128,40,181.81V74.19Zm11.84,10.85,12,11.05a8,8,0,0,0,10.82,0l12-11.05,58,53.15H52.57ZM157.29,128,216,74.18V181.82Z"
  />
);

// Phosphor phone (fill).
const PHONE = (
  <CircleIcon
    transform="translate(128 128) scale(0.46) translate(-132 -124)"
    d="M231.88,175.08A56.26,56.26,0,0,1,176,224C96.6,224,32,159.4,32,80A56.26,56.26,0,0,1,80.92,24.12a16,16,0,0,1,16.62,9.52l21.12,47.15,0,.12A16,16,0,0,1,117.39,96c-.18.27-.37.52-.57.77L96,121.45c7.49,15.22,23.41,31,38.83,38.51l24.34-20.71a8.12,8.12,0,0,1,.75-.56,16,16,0,0,1,15.17-1.4l.13.06,47.11,21.11A16,16,0,0,1,231.88,175.08Z"
  />
);

const ALIVE_PARAGRAPHS = [
  <>
    I build brands that go beyond the logotype. Combining design, code and animation, I
    create <mark className="services__mark">expressive visual worlds</mark> that can move,
    adapt, evolve and interact.
  </>,
  <>
    Each brand sprint combines creative direction, visual identity development and{" "}
    <mark className="services__mark">flexible identity systems</mark> with procedural/parametric
    tools. Interactive web prototypes showcase
    the brand in action, with the final identity delivered through{" "}
    <mark className="services__mark">interactive, web-based guidelines</mark> rather than a
    static PDF.
  </>,
];

const WORK_PARAGRAPHS = [
  <>
    I offer focused <mark className="services__mark">2-week design sprints</mark> as well as
    longer-term collaborations, with creative direction and hands-on execution in one.
  </>,
  <>
    For larger projects, I can also bring in a network of trusted web developers, UI/UX and
    motion designers, illustrators and 3D artists, so you get the capabilities of a small
    studio with <mark className="services__mark">one dedicated contact</mark>.
  </>,
  <>Based in Gothenburg, Sweden.</>,
  <>
    <a className="services__contact" href="mailto:hello@stellanjohansson.com">
      {ENVELOPE}
      hello@stellanjohansson.com
    </a>
    <br />
    <a className="services__contact" href="tel:+46739921071">
      {PHONE}
      +46{"\u00A0"}73{"\u00A0"}992{"\u00A0"}10{"\u00A0"}71
    </a>
  </>,
];

const INTRO_PARAGRAPHS = [
  <>
    I'm Stellan Johansson, an independent Creative Director and Brand Designer building{" "}
    <mark className="services__mark">expressive brands</mark> for the games and tech industries. I
    combine
    creative direction, visual identity and emerging technology to bring ambitious brands to life
    in <mark className="services__mark">two-week brand{"\u00A0"}sprints</mark>.
  </>,
];

export function Intro() {
  return (
    <StatementSection
      id="intro-title"
      sectionId="intro"
      title={
        <>
          <mark className="services__mark">Expressive brands</mark> through design,
          <br />
          code and motion.
        </>
      }
      paragraphs={INTRO_PARAGRAPHS}
    />
  );
}

export function AliveBrands() {
  return (
    <StatementSection
      id="alive-brands-title"
      title="Brands that feel alive."
      paragraphs={ALIVE_PARAGRAPHS}
    />
  );
}

export function Services() {
  return (
    <StatementSection
      id="services-title"
      title="Let's work together."
      paragraphs={WORK_PARAGRAPHS}
    />
  );
}
