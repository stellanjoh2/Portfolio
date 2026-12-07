import { StatementSection } from "./StatementSection.jsx";

const ALIVE_PARAGRAPHS = [
  <>
    I build brands that go beyond the logotype. Combining design, code and animation, I
    create <mark className="services__mark">expressive visual worlds</mark> that can move,
    adapt, evolve and interact.
  </>,
  <>
    Each brand sprint combines creative direction, visual identity development and flexible
    identity systems with custom-built procedural tools. Interactive web prototypes showcase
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

const INTRO_PARAGRAPHS = [
  <>
    I'm Stellan Johansson, an independent Creative Director and Brand Designer offering a{" "}
    <mark className="services__mark">next-generation approach to branding</mark>. I combine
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
      title="Let's work together"
      paragraphs={WORK_PARAGRAPHS}
    />
  );
}
