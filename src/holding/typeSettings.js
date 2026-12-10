const STORAGE_KEY = "holding.type.v12";

/*
 * One entry per typographic section. `scale` multiplies every breakpoint's size formula in the
 * stylesheets (via --type-<id>-scale), so the responsive ramps keep their shape at any value.
 * Leading, tracking, weight and colour are never overridden by a media query, so they hold everywhere.
 * `defaults` mirror the shipped CSS; `selector` is the element whose computed size the panel reads.
 * Entries without type keys (e.g. only brand colours) just get the controls for the keys they define.
 * Every size and line-height is wrapped in round(…, 1px) in CSS, so any scale lands on whole pixels.
 *
 * Colour model:
 * - Brand owns the palette (primary, ink, text leading, surface, …).
 * - Most type inherits --brand-ink / --brand-text-leading — no per-section white swatches.
 * - Only intentional divergences keep a colour key (links list blend ink, links spine).
 *
 * Shared families (see CSS comments):
 * - hero size/weight/tracking also drive .links__list (links keeps its own leading + colour)
 * - cta weight/tracking also drive .scroll-cue (cue keeps its own scale; colour from brand ink)
 * - project-title style also drives .services__contact + .playground__title (playground has its own size)
 * - eyebrow size also drives .links__launch base
 * - brand section writes the real --brand-* tokens (see BRAND_VARS)
 */
export const TYPE_SECTIONS = [
  {
    id: "brand",
    label: "Brand colours",
    defaults: {
      bg: "#0a0a0b",
      primary: "#c4ff00",
      onPrimary: "#202020",
      secondary: "#3b00ff",
      surface: "#141416",
      textPrimary: "#ffffff",
      textLeading: "#c8c8c8",
    },
  },
  {
    id: "hero",
    label: "Display · hero+links",
    selector: ".holding-title",
    defaults: { scale: 1, leading: 0.85, tracking: -0.03, weight: 900 },
  },
  {
    id: "nav",
    label: "Hero nav",
    selector: ".site-nav",
    defaults: { scale: 1, tracking: -0.02, weight: 900 },
  },
  {
    id: "cue",
    label: "Scroll cue size",
    selector: ".scroll-cue__label",
    defaults: { scale: 1 },
  },
  {
    id: "section-title",
    label: "Section titles",
    selector: ".services__title",
    defaults: { scale: 1, tracking: -0.01, weight: 400 },
  },
  {
    id: "statement",
    label: "Statement body",
    selector: ".services__body",
    defaults: { scale: 1, leading: 1.025, tracking: -0.015, weight: 900 },
  },
  {
    id: "eyebrow",
    label: "Eyebrows",
    selector: ".project__eyebrow",
    defaults: { scale: 1, tracking: 0.066, weight: 600 },
  },
  {
    id: "project-title",
    label: "Titles · 68",
    selector: ".project__title",
    defaults: { scale: 1, leading: 72 / 68, tracking: 0, weight: 900 },
  },
  {
    id: "exp-title",
    label: "Playground titles",
    selector: ".playground__title",
    defaults: { scale: 1 },
  },
  {
    id: "lede",
    label: "Project lede",
    selector: ".project__lede",
    defaults: { scale: 1, leading: 1.4, weight: 400 },
  },
  {
    id: "cta",
    label: "Buttons · cue style",
    selector: ".project-btn",
    defaults: { scale: 1, tracking: 0.04, weight: 900 },
  },
  {
    id: "links",
    label: "Links list",
    selector: ".links__list",
    defaults: { leading: 0.8925, colour: "#e7e7e7" },
  },
  {
    id: "launch",
    label: "Links spine",
    selector: ".links__launch-text",
    defaults: { scale: 1, tracking: 0.242, weight: 600, colour: "#181818" },
  },
];

/** Brand section keys → live CSS variables used across the holding page. */
export const BRAND_VARS = {
  bg: "--brand-bg",
  primary: "--brand-accent",
  onPrimary: "--brand-on-accent",
  secondary: "--brand-secondary",
  surface: "--brand-surface",
  textPrimary: "--brand-ink",
  textLeading: "--brand-text-leading",
};

export const COLOUR_LABELS = {
  colour: "colour",
  bg: "background",
  primary: "brand primary",
  onPrimary: "on primary",
  secondary: "secondary",
  surface: "surface",
  textPrimary: "text primary",
  textLeading: "text leading",
};

/** Former per-section whites / bgs — cleared so brand tokens win after upgrades. */
const RETIRED_COLOUR_VARS = [
  "--type-hero-colour",
  "--type-nav-colour",
  "--type-section-title-colour",
  "--type-statement-colour",
  "--type-eyebrow-colour",
  "--type-project-title-colour",
  "--type-cta-colour",
  "--type-lede-colour",
  "--type-in-progress-bg",
];

export function defaultTypeSettings() {
  return Object.fromEntries(TYPE_SECTIONS.map((section) => [section.id, { ...section.defaults }]));
}

export function loadTypeSettings() {
  const d = defaultTypeSettings();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved || typeof saved !== "object") return d;
    return Object.fromEntries(
      Object.entries(d).map(([id, values]) => [id, { ...values, ...(saved[id] || {}) }])
    );
  } catch {
    return d;
  }
}

export function saveTypeSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* storage full or blocked */
  }
}

const UNITS = {
  scale: "",
  leading: "",
  tracking: "em",
  weight: "",
  colour: "",
  bg: "",
  primary: "",
  onPrimary: "",
  secondary: "",
  surface: "",
  textPrimary: "",
  textLeading: "",
};

export function applyTypeSettings(settings) {
  const root = document.documentElement.style;
  for (const prop of RETIRED_COLOUR_VARS) root.removeProperty(prop);

  for (const [id, values] of Object.entries(settings)) {
    for (const [key, value] of Object.entries(values)) {
      if (id === "brand" && BRAND_VARS[key]) {
        root.setProperty(BRAND_VARS[key], String(value));
        continue;
      }
      root.setProperty(`--type-${id}-${key}`, `${value}${UNITS[key] ?? ""}`);
    }
  }
}

export function typeColour(id, fallback = "#ffffff") {
  const style = getComputedStyle(document.documentElement);
  return (
    style.getPropertyValue(`--type-${id}-colour`).trim() ||
    style.getPropertyValue("--brand-ink").trim() ||
    fallback
  );
}
