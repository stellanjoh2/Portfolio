import { useEffect, useRef, useState } from "react";
import {
  COLOUR_LABELS,
  TYPE_SECTIONS,
  applyTypeSettings,
  defaultTypeSettings,
  loadTypeSettings,
  saveTypeSettings,
} from "./typeSettings.js";
import "./type-panel.css";

const WEIGHTS = [400, 600, 900];
const TABS = [
  { id: "type", label: "Typography" },
  { id: "colour", label: "Colours" },
];
const METRIC_KEYS = new Set(["scale", "leading", "tracking", "weight"]);

const CONTROLS = {
  scale: { label: "size", min: 0.5, max: 2, step: 0.01, fmt: (v) => v.toFixed(2), suffix: "×" },
  leading: { label: "leading", min: 0.7, max: 2, step: 0.005, fmt: (v) => v.toFixed(3) },
  tracking: {
    label: "tracking",
    min: -0.1,
    max: 0.4,
    step: 0.001,
    fmt: (v) => v.toFixed(3),
    suffix: "em",
  },
};

function Row({ label, value, children }) {
  return (
    <div className={value != null ? "row row--val" : "row"}>
      <label>{label}</label>
      {children}
      {value}
    </div>
  );
}

/** Double-click the readout to type a number; Enter / blur commits, Esc cancels. */
function EditableVal({ value, display, min, max, step, onCommit }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (!editing) return;
    inputRef.current?.select();
  }, [editing]);

  function start() {
    setDraft(String(value));
    setEditing(true);
  }

  function commit() {
    setEditing(false);
    const n = Number(draft);
    if (!Number.isFinite(n)) return;
    const snapped = step ? Math.round(n / step) * step : n;
    onCommit(Math.min(max, Math.max(min, snapped)));
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        className="val val--edit"
        type="text"
        inputMode="decimal"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            setEditing(false);
          }
        }}
      />
    );
  }

  return (
    <button type="button" className="val" title="Double-click to type" onDoubleClick={start}>
      {display}
    </button>
  );
}

function measure(selector) {
  const el = selector && document.querySelector(selector);
  if (!el) return null;
  return Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10;
}

function sectionChanged(id, values, keys) {
  const d = defaultTypeSettings()[id];
  return keys.some((key) => key in d && values[key] !== d[key]);
}

/** Only the values that differ from the shipped CSS, so pasted settings are easy to read. */
function changedSettings(settings) {
  const d = defaultTypeSettings();
  const out = {};
  for (const [id, values] of Object.entries(settings)) {
    for (const [key, value] of Object.entries(values)) {
      if (value !== d[id][key]) (out[id] ||= {})[key] = value;
    }
  }
  return out;
}

function metricKeys(values) {
  return Object.keys(values).filter((key) => METRIC_KEYS.has(key));
}

function colourKeys(values) {
  return Object.keys(values).filter((key) => key in COLOUR_LABELS);
}

export function TypePanel({ open, onClose, onChange }) {
  const [settings, setSettings] = useState(loadTypeSettings);
  const [copied, setCopied] = useState(false);
  const [sizes, setSizes] = useState({});
  const [viewport, setViewport] = useState("");
  const [tab, setTab] = useState("type");

  useEffect(() => {
    applyTypeSettings(settings);
    saveTypeSettings(settings);
    onChange?.();
  }, [settings, onChange]);

  useEffect(() => {
    if (!open) return;
    function read() {
      setViewport(`${window.innerWidth}×${window.innerHeight}`);
      setSizes(Object.fromEntries(TYPE_SECTIONS.map((section) => [section.id, measure(section.selector)])));
    }
    const raf = requestAnimationFrame(read);
    window.addEventListener("resize", read);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", read);
    };
  }, [open, settings]);

  function set(id, key, value) {
    setSettings((prev) => ({ ...prev, [id]: { ...prev[id], [key]: value } }));
  }

  function resetSection(id, keys) {
    const defaults = defaultTypeSettings()[id];
    setSettings((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        ...Object.fromEntries(keys.map((key) => [key, defaults[key]])),
      },
    }));
  }

  function copySettings() {
    const payload = {
      holdingType: changedSettings(settings),
      viewport,
      note: "brand owns the palette; only links list + spine keep local colour overrides",
    };
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  if (!open) return null;

  const typeSections = TYPE_SECTIONS.filter((section) => metricKeys(section.defaults).length > 0);
  const colourSections = TYPE_SECTIONS.filter((section) => colourKeys(section.defaults).length > 0);

  return (
    <aside className="panel type-panel" aria-label="Type settings">
      <header className="panel-head">
        <h1>Type</h1>
        <div className="panel-head-actions">
          <button className="copy" type="button" onClick={onClose}>
            hide · H
          </button>
          <button className="copy" type="button" onClick={copySettings}>
            {copied ? "copied" : "copy settings"}
          </button>
        </div>
      </header>

      <div className="type-panel-tabs" role="tablist" aria-label="Settings">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={tab === item.id ? "type-panel-tab is-active" : "type-panel-tab"}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <p className="sub">
        {tab === "type"
          ? `Size scales every breakpoint · double-click a value to type · ${viewport}`
          : `Brand tokens write --brand-* · section swatches override locally · ${viewport}`}
      </p>

      {tab === "type"
        ? typeSections.map((section) => {
            const values = settings[section.id];
            const keys = metricKeys(values);
            return (
              <div className="section" key={section.id}>
                <h2>
                  {section.label}
                  <span className="type-panel-meta">
                    {sizes[section.id] != null && (
                      <span className="type-panel-px">{sizes[section.id]}px</span>
                    )}
                    {sectionChanged(section.id, values, keys) && (
                      <button
                        type="button"
                        className="type-panel-reset"
                        onClick={() => resetSection(section.id, keys)}
                      >
                        reset
                      </button>
                    )}
                  </span>
                </h2>
                {Object.entries(CONTROLS).map(([key, c]) =>
                  key in values ? (
                    <Row
                      key={key}
                      label={c.label}
                      value={
                        <EditableVal
                          value={Number(values[key])}
                          display={`${c.fmt(Number(values[key]))}${c.suffix || ""}`}
                          min={c.min}
                          max={c.max}
                          step={c.step}
                          onCommit={(n) => set(section.id, key, n)}
                        />
                      }
                    >
                      <input
                        type="range"
                        min={c.min}
                        max={c.max}
                        step={c.step}
                        value={values[key]}
                        onChange={(e) => set(section.id, key, Number(e.target.value))}
                      />
                    </Row>
                  ) : null
                )}
                {"weight" in values ? (
                  <Row label="weight">
                    <select
                      value={values.weight}
                      onChange={(e) => {
                        set(section.id, "weight", Number(e.target.value));
                        e.target.blur();
                      }}
                    >
                      {WEIGHTS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </Row>
                ) : null}
              </div>
            );
          })
        : colourSections.map((section) => {
            const values = settings[section.id];
            const keys = colourKeys(values);
            return (
              <div className="section" key={section.id}>
                <h2>
                  {section.label}
                  <span className="type-panel-meta">
                    {sectionChanged(section.id, values, keys) && (
                      <button
                        type="button"
                        className="type-panel-reset"
                        onClick={() => resetSection(section.id, keys)}
                      >
                        reset
                      </button>
                    )}
                  </span>
                </h2>
                {Object.entries(COLOUR_LABELS).map(([key, label]) =>
                  key in values ? (
                    <Row
                      key={key}
                      label={label}
                      value={<span className="val type-panel-hex">{values[key]}</span>}
                    >
                      <input
                        type="color"
                        value={values[key]}
                        onChange={(e) => set(section.id, key, e.target.value)}
                      />
                    </Row>
                  ) : null
                )}
              </div>
            );
          })}

      <div className="type-panel-actions">
        <button className="copy" type="button" onClick={() => setSettings(defaultTypeSettings())}>
          reset all
        </button>
        <button className="copy" type="button" onClick={copySettings}>
          {copied ? "copied" : "copy settings"}
        </button>
      </div>
    </aside>
  );
}
