import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import logoSvg from "../assets/s-logo.svg?raw";
import { createHolographicMaterial } from "./holographic.js";
import { LOOK } from "./scene.js";
import { watchInView } from "./media.js";

const REVOLUTION_SECONDS = 10;
const BASE_SPIN = (Math.PI * 2) / REVOLUTION_SECONDS; // rad/s idle auto-rotate
// Match the excavator's OrbitControls damping / post-drag resume.
const SPIN_RESUME = 0.8; // 1/s — eases velocity back toward BASE_SPIN after a flick
const FILL_HEIGHT = 0.85; // share of the host's height the mark spans
const FILL_WIDTH = 0.95; // cap on narrow screens so the widest pose stays in frame
const MOBILE_QUERY = "(max-width: 899px)"; // matches the links CSS breakpoint
const MOBILE_SCALE = 0.75;
const MARK_HEIGHT = 2; // world units; matches the excavator's fit so the shader pattern reads the same
const FOV = 30;
const REDUCED_MOTION_ANGLE = 0.45; // rad; a static three-quarter pose shows the extrusion
// In SVG units (the logo viewBox is 198 × 248.77).
const EXTRUDE = {
  depth: 42.5,
  bevelEnabled: true,
  bevelThickness: 0.75,
  bevelSize: 0.75,
  bevelSegments: 1,
  curveSegments: 32,
};
// Blender's auto-smooth default: curve segments blend, the 45° chamfer and 60° corners stay hard.
const CREASE_ANGLE = THREE.MathUtils.degToRad(30);

function buildGeometry() {
  const shapes = new SVGLoader().parse(logoSvg).paths.flatMap((path) => path.toShapes(true));
  let geometry = new THREE.ExtrudeGeometry(shapes, EXTRUDE);
  // SVG y points down; a half-turn about X flips it upright without inverting the winding.
  geometry.rotateX(Math.PI);
  geometry.center();
  geometry.computeBoundingBox();
  const size = geometry.boundingBox.getSize(new THREE.Vector3());
  geometry.scale(MARK_HEIGHT / size.y, MARK_HEIGHT / size.y, MARK_HEIGHT / size.y);
  const creased = toCreasedNormals(geometry, CREASE_ANGLE);
  geometry.dispose();
  geometry = creased;
  geometry.computeBoundingBox();
  return geometry;
}

/**
 * Extruded S mark in the excavator's holographic material, spinning about Y on a transparent canvas.
 * Renders only while visibilityTarget (default: host) is on screen.
 * @param {HTMLElement} host
 * @param {{ visibilityTarget?: HTMLElement }} [opts]
 */
export function mountSpinningMark(host, { visibilityTarget = host } = {}) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  const geometry = buildGeometry();
  const material = createHolographicMaterial(LOOK);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.y = reduceMotion ? REDUCED_MOTION_ANGLE : 0;
  scene.add(mesh);

  const markSize = geometry.boundingBox.getSize(new THREE.Vector3());
  const halfTan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

  function resize() {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    const aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const scale = window.matchMedia(MOBILE_QUERY).matches ? MOBILE_SCALE : 1;
    const viewHeight = Math.max(markSize.y / FILL_HEIGHT, markSize.x / (FILL_WIDTH * aspect)) / scale;
    camera.position.set(0, 0, viewHeight / (2 * halfTan));
    camera.lookAt(0, 0, 0);
    if (!running) renderer.render(scene, camera);
  }

  const timer = new THREE.Timer();
  timer.connect(document);
  let elapsed = 0;
  let running = false;
  // Drag flicks the Y spin; velocity eases back to the idle rate when released.
  let angle = reduceMotion ? REDUCED_MOTION_ANGLE : 0;
  let velocity = BASE_SPIN;
  let dragging = false;
  let lastX = 0;
  let lastT = 0;
  const canvas = renderer.domElement;
  // Vertical swipes still scroll the page; horizontal drags spin the mark (same idea as the excavator).
  canvas.style.touchAction = "pan-y";

  function frame(now) {
    timer.update(now);
    const delta = Math.min(timer.getDelta(), 0.1);
    elapsed += delta;
    material.uniforms.uTime.value = elapsed * LOOK.shaderAnimationSpeed;
    if (!reduceMotion) {
      // Pointer move owns the angle while dragging; afterward velocity coasts back to idle.
      if (!dragging) {
        velocity += (BASE_SPIN - velocity) * Math.min(1, delta * SPIN_RESUME);
        angle += velocity * delta;
      }
      mesh.rotation.y = angle;
    }
    renderer.render(scene, camera);
  }

  function setRunning(next) {
    if (next === running) return;
    running = next;
    if (running) timer.reset();
    renderer.setAnimationLoop(running ? frame : null);
  }

  function onPointerDown(e) {
    if (reduceMotion || e.button !== 0) return;
    dragging = true;
    lastX = e.clientX;
    lastT = performance.now();
    host.classList.add("is-dragging");
    canvas.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const now = performance.now();
    const dt = Math.max((now - lastT) / 1000, 1 / 240);
    // One host-width of drag ≈ one full turn.
    const dAngle = ((e.clientX - lastX) / Math.max(host.clientWidth, 1)) * Math.PI * 2;
    angle += dAngle;
    mesh.rotation.y = angle;
    velocity = dAngle / dt;
    lastX = e.clientX;
    lastT = now;
    if (!running) renderer.render(scene, camera);
  }

  function onPointerUp(e) {
    if (!dragging) return;
    dragging = false;
    host.classList.remove("is-dragging");
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const io = watchInView(([entry]) => setRunning(entry.isIntersecting));
  io.observe(visibilityTarget);

  return {
    dispose() {
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      renderer.setAnimationLoop(null);
      timer.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      // Browsers cap live WebGL contexts (~16) and kill the oldest — the hero's — once remounts pile up.
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
