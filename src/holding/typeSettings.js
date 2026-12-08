const STORAGE_KEY = "holding.type.v6";

/*
 * One entry per typographic section. `scale` multiplies every breakpoint's size formula in the
 * stylesheets (via --type-<id>-scale), so the responsive ramps keep their shape at any value.
 * Leading, tracking, weight and colour are never overridden by a media query, so they hold everywhere.
 * `defaults` mirror the shipped CSS; `selector` is the element whose computed size the panel reads.
 * Entries without type keys (e.g. only `bg`) just get the controls for the keys they define.
 */
export const TYPE_SECTIONS = [
  {
    id: "hero",
    label: "Hero title",
    selector: ".holding-title",
    defaults: { scale: 1, leading: 0.85, tracking: -0.03, weight: 900, colour: "#ffffff" },
  },
  {
    id: "nav",
    label: "Hero nav",
    selector: ".site-nav",
    defaults: { scale: 1, tracking: -0.02, weight: 900, colour: "#ffffff" },
  },
  {
    id: "cue",
    label: "Scroll cue",
    selector: ".scroll-cue__label",
    defaults: { scale: 1, tracking: 0.04, weight: 900, colour: "#ffffff" },
  },
  {
    id: "section-title",
    label: "Section titles",
    selector: ".services__title",
    defaults: { scale: 1, tracking: -0.01, weight: 400, colour: "#ffffff" },
  },
  {
    id: "statement",
    label: "Statement body",
    selector: ".services__body",
    defaults: { scale: 1, leading: 1, tracking: -0.015, weight: 900, colour: "#ffffff" },
  },
  {
    id: "eyebrow",
    label: "Eyebrows",
    selector: ".project__eyebrow",
    defaults: { scale: 1, tracking: 0.182, weight: 600, colour: "#ffffff" },
  },
  {
    id: "project-title",
    label: "Project title",
    selector: ".project__title",
    defaults: { scale: 1, leading: 1, tracking: 0, weight: 900, colour: "#ffffff" },
  },
  {
    id: "lede",
    label: "Project lede",
    selector: ".project__lede",
    defaults: { scale: 1.04, leading: 1.4, weight: 400, colour: "#c8c8c8" },
  },
  {
    id: "cta",
    label: "Buttons",
    selector: ".project-btn",
    defaults: { scale: 1, tracking: 0.04, weight: 900, colour: "#ffffff" },
  },
  {
    id: "links",
    label: "Links list",
    selector: ".links__list",
    defaults: { scale: 1, leading: 0.8925, tracking: -0.03, weight: 900, colour: "#e7e7e7" },
  },
  {
    id: "launch",
    label: "Links spine",
    selector: ".links__launch-text",
    defaults: { scale: 1, tracking: 0.242, weight: 600, colour: "#141416" },
  },
  {
    id: "in-progress",
    label: "In progress",
    defaults: { bg: "#141416" },
  },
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

const UNITS = { scale: "", leading: "", tracking: "em", weight: "", colour: "", bg: "" };

export function applyTypeSettings(settings) {
  const root = document.documentElement.style;
  for (const [id, values] of Object.entries(settings)) {
    for (const [key, value] of Object.entries(values)) {
      root.setProperty(`--type-${id}-${key}`, `${value}${UNITS[key] ?? ""}`);
    }
  }
}

export function typeColour(id, fallback = "#ffffff") {
  return (
    getComputedStyle(document.documentElement).getPropertyValue(`--type-${id}-colour`).trim() ||
    fallback
  );
}
