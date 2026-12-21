// Mini-portfolio below the hero — same entries as Orby's marketing "Other projects" panel.
// `eyebrow` is the category preheader (2026 — personal project, Showreel, …).
// `lede` is a string, or an array of strings and { label, href } inline links.

const media = (file) => `${import.meta.env.BASE_URL}projects/${file}`;
const publicMedia = (file) => `${import.meta.env.BASE_URL}media/${file}`;
// Framerate player in the minimal white theme; `trailerHref` stays as the open-in-new-tab fallback.
export const framerateEmbed = (id) =>
  `https://framerate.tv/embed/${id}?primary_color=%23ffffff&track_color=%23ffffff&theme=minimal`;

// Shared by the hero link and its project card.
export const MAIN_REEL = {
  title: "2020–2026 Showreel",
  href: "https://framerate.tv/watch/4Msh9IGs",
  embed: framerateEmbed("6fb755f0-af82-4744-9eef-40e383b78abd"),
};

// The "In progress" centerpiece below the case studies. `videoSrc` should be a 16:9 loop.
export const IN_PROGRESS = {
  eyebrow: "Currently in development",
  title: "Logotype & Parametric Brand Tool for Polyrig",
  lede: [
    "See it in action on ",
    { label: "polyrig.tech", href: "https://polyrig.tech/" },
    " — full case study coming soon.",
  ],
  videoSrc: publicMedia("polyrig-promo.mp4"),
};

// Closing slideshow of the projects list — work from Epic Games, Ritual and 1910. Each slide crossfades in
// and shows `title` + `credit` as a small lower third. Images are cropped to fill 16:9.
export const GALLERY = {
  title: "Fragments from 5+ years at Epic Games",
  lede: "A small selection from a much larger body of work, created between 2020 and 2026.",
  slides: [
    {
      src: publicMedia("gallery/gallery-epic-01.webp"),
      title: "Epic Games",
      credit: "Creative Direction & Brand Development",
    },
    {
      src: publicMedia("gallery/gallery-epic-02.webp"),
      title: "Epic Games",
      credit: "Campaign Visuals",
    },
    {
      src: publicMedia("gallery/gallery-epic-03.webp"),
      title: "Epic Games",
      credit: "EGS Campaign Development",
    },
    {
      src: publicMedia("gallery/gallery-epic-04.webp"),
      title: "Epic Games",
      credit: "EGS Icon Development (Assistant AD, 3D Artists: Hugo Jackson / Brian Tong)",
    },
    {
      src: publicMedia("gallery/gallery-fortnite-01.jpg"),
      title: "Epic Games",
      credit: "Fortnite Campaign Visuals",
    },
    {
      src: publicMedia("gallery/gallery-fortnite-02.jpg"),
      title: "Epic Games",
      credit: "Fortnite Campaign Visuals",
    },
    {
      src: publicMedia("gallery/gallery-ue-01.webp"),
      title: "Epic Games",
      credit: "Unreal Engine 2023 Logotype",
    },
    {
      src: publicMedia("gallery/gallery-ue-02.webp"),
      title: "Epic Games",
      credit: "Unreal Engine Marketing Visuals (CD)",
    },
    {
      src: publicMedia("gallery/gallery-ue-03.webp"),
      title: "Epic Games",
      credit: "Unreal Engine Marketing Visuals (CD, Hands on design)",
    },
    {
      src: publicMedia("gallery/gallery-ue-03b.webp"),
      title: "Epic Games",
      credit: "Unreal Engine Multiple Sale Videos (Motion Graphics, 3D Artist: Hugo Jackson)",
    },
    {
      src: publicMedia("gallery/gallery-ue-04.webp"),
      title: "Epic Games",
      credit: "UEFN Logotype",
    },
    {
      src: publicMedia("gallery/gallery-ue-05.webp"),
      title: "Epic Games",
      credit: "Metahuman Logotype 2023",
    },
    {
      src: publicMedia("gallery/gallery-ue-06.webp"),
      title: "Epic Games",
      credit: "Realityscan Logotype & Creative Direction",
    },
    {
      src: publicMedia("gallery/gallery-megascans-00.webp"),
      title: "Epic Games",
      credit: "Quixel Megascans Marketing (CD, 3D Artist: Hugo Jackson)",
    },
    {
      src: publicMedia("gallery/gallery-megascans-01.webp"),
      title: "Epic Games",
      credit: "Quixel Megascans Marketing (CD, 3D Artist: Hugo Jackson)",
    },
    {
      src: publicMedia("gallery/gallery-megascans.webp"),
      title: "Epic Games",
      credit: "Quixel Megascans Marketing (CD, 3D Artist: Hugo Jackson)",
    },
    {
      src: publicMedia("gallery/gallery-artstation-02.webp"),
      title: "Epic Games",
      credit: "Artstation Campaigns (CD, Hands on design)",
    },
    {
      src: publicMedia("gallery/gallery-fab-01.webp"),
      title: "Epic Games",
      credit: "Fab, GTM Cinematic Work (CD - 3D Artist: Hugo Jackson)",
    },
    {
      src: publicMedia("gallery/gallery-ue-07.webp"),
      title: "Epic Games",
      credit: "Lore Logotype",
    },
  ],
};

// Small WIP / play experiments — two-up grid under the centerpiece. Omit `videoSrc` for coming-soon.
export const PLAYGROUND_INTRO = {
  title: "Playground",
  lede: "A canvas for trying new things: new tech, new tools, new ways of making stuff. Some experiments grow into real projects — others just stay sketches.",
};

export const PLAYGROUND = [
  {
    id: "exp-01",
    title: "Web Game – Tanks",
    videoSrc: publicMedia("playground-tanks.mp4"),
  },
  {
    id: "exp-02",
    title: "Tool – Rfrct",
    videoSrc: publicMedia("playground-rfrct.mp4"),
  },
  {
    id: "exp-03",
    title: "Tool – Type Revealer",
    videoSrc: publicMedia("playground-typereveal.mp4"),
  },
  {
    id: "exp-04",
    title: "Web Experience – Car Configurator",
    videoSrc: publicMedia("playground-showroom.mp4"),
  },
  {
    id: "exp-05",
    title: "Tool – Dynamic Gallery",
    videoSrc: publicMedia("playground-gallery.mp4"),
  },
  {
    id: "exp-06",
    title: "Web Game – Dreams",
    videoSrc: publicMedia("playground-dreams.mp4"),
  },
];

export const PROJECTS = [
  {
    id: "main-reel",
    title: "Selected work from Epic Games and personal projects, 2020–2026",
    lede:
      "A selection of some of my favourite projects from my time at Epic Games (2020–2026), spanning brand identity, creative direction, art direction, motion design and 3D visuals, created alongside some incredibly talented teams and collaborators. The second part of the reel features my independent creative work, including interactive experiences, real-time 3D projects and tool development.",
    // Full-width centerpiece (same frame as In progress), kept on the projects black.
    layout: "featured",
    videoSrc: media("main-reel-promo.mp4"),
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
      "Logotypes, websites and motion graphics for studios such as Hazelight, Coffee Stain, Neon Giant and many more, done before Epic Games as Design Director at both ",
      { label: "1910", href: "https://weare1910.com/" },
      " and ",
      { label: "Ritual Design & Development", href: "https://madebyritual.com/" },
      ", often building full visual identities. Game cinematics and gameplay footage included for context. Note: Polyrig logotype is from 2026.",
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
    eyebrow: "2026 — personal project",
    title: "Orby: Your virtual studio, in the browser",
    lede:
      "Orby is more than a 3D viewer. It's a browser-based studio where you can combine multiple models, create and animate type, and set up camera paths to export as video. Go photoreal for portfolios and client decks, or push into stylized looks for your designs and animations. I built it to learn more about three.js, and because I wanted lighting and camera setups in seconds, without booting up Unreal Engine or Blender.",
    layout: "media-right",
    videoSrc: media("orby-promo.mp4"),
    imageAlt: "Orby virtual studio — lighting and grading a 3D model in the browser",
    ctaLabel: "Launch website",
    ctaHref: "https://orby.studio",
  },
  {
    id: "ultrapilled",
    eyebrow: "2026 — personal project",
    title: "Ultrapilled: Expressive layouts powered by gravity",
    lede:
      "Ultrapilled is a free browser playground for making visuals with physics. You drop in words, shapes, icons, photos, GIFs or video clips, press a key, and everything falls, bounces and piles up. Export the moment it lands as a still, or capture the whole fall as an animation. You can also switch to a Layout mode and arrange things by hand, a bit like a simple design tool.",
    layout: "media-left",
    videoSrc: media("ultrapilled-promo.mp4"),
    imageAlt: "Ultrapilled physics playground — text pills and media in motion",
    ctaLabel: "Launch website",
    ctaHref: "https://ultrapilled.com",
  },
  {
    id: "mozayk",
    eyebrow: "2026 — personal project",
    title: "Mozayk: Build visuals from a grid of shapes",
    lede:
      "Mozayk is a free mosaic generator for random abstract visuals — start on a blank canvas, generate a clean layout, or import a photo or video. Scramble, restyle, and export. Shape palettes, colour, overlays, and a timeline, then ship stills or a short animation.",
    layout: "media-right",
    videoSrc: media("mozayk-promo.mp4"),
    imageAlt: "Mozayk mosaic generator — abstract grid mosaics",
    ctaLabel: "Launch website",
    ctaHref: "https://mozayk.design/",
  },
  {
    id: "lx01",
    eyebrow: "2026 — personal project",
    title: "LX01: A Speech Synthesizer for Robotic Voices",
    lede:
      "LX01 is a free, browser-based text-to-speech tool for making robotic voices. You type a line of text, choose one of four voice engines or start from a classic reciter preset, and then shape the sound with formant, EQ, crush and pronunciation controls until it sounds the way you want.",
    layout: "media-left",
    videoSrc: media("lx01-promo.mp4"),
    imageAlt: "LX01 speech synthesizer — robotic voice vocoder",
    ctaLabel: "Launch website",
    ctaHref: "https://stellanjoh2.github.io/Cyborg/",
  },
];
