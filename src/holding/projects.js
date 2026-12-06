// Mini-portfolio below the hero — same entries as Orby's marketing "Other projects" panel.
// `eyebrow` is the category preheader (Personal Project, Showreel, …).
// `lede` is a string, or an array of strings and { label, href } inline links.

const media = (file) => `${import.meta.env.BASE_URL}projects/${file}`;
// Framerate player in the minimal white theme; `trailerHref` stays as the open-in-new-tab fallback.
export const framerateEmbed = (id) =>
  `https://framerate.tv/embed/${id}?primary_color=%23ffffff&track_color=%23ffffff&theme=minimal`;

// Shared by the hero link and its project card.
export const MAIN_REEL = {
  title: "2020–2026 Showreel",
  href: "https://framerate.tv/watch/4Msh9IGs",
  embed: framerateEmbed("6fb755f0-af82-4744-9eef-40e383b78abd"),
};

export const PROJECTS = [
  {
    id: "main-reel",
    eyebrow: "Showreel",
    title: "Selected work from 2020–2026",
    lede:
      "A selection of some of my favourite projects from my time at Epic Games (2020–2026), spanning brand identity, creative direction, art direction, motion design and 3D visuals, created alongside some incredibly talented teams and collaborators. The second part of the reel features my independent creative work, including interactive experiences, real-time 3D projects and tool development.",
    layout: "media-right",
    // Same clip as the hero background, so it is usually already cached.
    videoSrc: `${import.meta.env.BASE_URL}microreel.mp4`,
    imageAlt: "2020–2026 showreel",
    trailerLabel: "Watch Showreel",
    trailerHref: MAIN_REEL.href,
    trailerEmbed: MAIN_REEL.embed,
  },
  {
    id: "pre-epic",
    eyebrow: "Showreel",
    title: "Selected work done at co-founded agencies 1910 and Ritual",
    lede: [
      "Logotypes, Websites and Motion Graphics done before Epic Games, during my time at both ",
      { label: "1910", href: "https://weare1910.com/" },
      " and ",
      { label: "Ritual Design & Development", href: "https://madebyritual.com/" },
      ". Game cinematics and gameplay footage included for context.",
    ],
    layout: "media-left",
    videoSrc: media("pre-epic-promo.mp4"),
    imageAlt: "Pre-Epic Works showreel",
    // No site to launch: the reel itself is the primary action.
    trailerLabel: "Watch Showreel",
    trailerHref: "https://framerate.tv/watch/gUFI1zZQ",
    trailerEmbed: framerateEmbed("7bdeaafa-b335-4a94-b39c-995ad0c02a79"),
  },
  {
    id: "orby",
    eyebrow: "Personal Project",
    title: "Orby — Your virtual studio, in the browser",
    lede:
      "Orby™ is more than a 3D viewer — set the stage on any model, in the browser. Go photoreal for portfolios and client decks, or push into expressive stylized territory for your designs and animations. Light, grade, and export stills or video without leaving the tab.",
    layout: "media-right",
    videoSrc: media("orby-promo.mp4"),
    imageAlt: "Orby virtual studio — lighting and grading a 3D model in the browser",
    ctaLabel: "Launch website",
    ctaHref: "https://orby.studio",
    trailerLabel: "Watch Trailer",
    trailerHref: "https://framerate.tv/watch/BHQ85gUH",
    trailerEmbed: framerateEmbed("b1692800-11a5-432c-bbd4-4f76e3746f4c"),
  },
  {
    id: "ultrapilled",
    eyebrow: "Personal Project",
    title: "Ultrapilled — Physics-driven layouts",
    lede:
      "Ultrapilled™ is a free browser physics playground that makes your designs move. Drop in text pills, icons, images, GIFs, and video clips, then watch it all bounce, stack, and pile up. Restyle with palettes and look FX, then export stills, GIF, MP4, ProRes MOV, or a temporary share link with your friends.",
    layout: "media-left",
    videoSrc: media("ultrapilled-promo.mp4"),
    imageAlt: "Ultrapilled physics playground — text pills and media in motion",
    ctaLabel: "Launch website",
    ctaHref: "https://ultrapilled.com",
  },
  {
    id: "mozayk",
    eyebrow: "Personal Project",
    title: "Mozayk — Complex visuals, made easy",
    lede:
      "Mozayk™ is a free mosaic generator for random abstract visuals — start on a blank canvas, generate a clean layout, or import a photo or video. Scramble, restyle, and export. Shape palettes, colour, overlays, and a timeline, then ship stills or a short animation.",
    layout: "media-right",
    videoSrc: media("mozayk-promo.mp4"),
    imageAlt: "Mozayk mosaic generator — abstract grid mosaics",
    ctaLabel: "Launch website",
    ctaHref: "https://mozayk.design/",
  },
  {
    id: "lx01",
    eyebrow: "Personal Project",
    title: "LX01 — Text in, cyborg out",
    lede:
      "LX01™ is a free browser speech synthesizer for robotic voices — type a line, pick from four voice engines, or dial in a classic reciter preset. Vocode, crush, and reshape. Tune formants, EQ, and pronunciation, then ship synthetic speech or a fully vocoded take.",
    layout: "media-left",
    videoSrc: media("lx01-promo.mp4"),
    imageAlt: "LX01 speech synthesizer — robotic voice vocoder",
    ctaLabel: "Launch website",
    ctaHref: "https://stellanjoh2.github.io/Cyborg/",
    trailerLabel: "Watch Trailer",
    trailerHref: "https://framerate.tv/watch/vG6YDVbI",
    trailerEmbed: framerateEmbed("fa867539-7ea1-41fa-9a7b-47bc35ee6d9f"),
  },
];
