import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/addons/shaders/FXAAShader.js";
import { createHolographicMaterial } from "./holographic.js";
import { onMediaUnlock, pauseInline, playInline, prepareInlineVideo } from "./media.js";

// Values from the Orby scene export (Excavator, holographic look).
export const LOOK = {
  shaderAnimationSpeed: 0.4,
  patternScale: 0.5,
  intensity: 0.25,
  brightness: 1,
};
const AUTO_ROTATE = 0.5; // rad/s around world Y, Orby "forward"
// Zero-g drift for the model: a second spin about a tilted world axis plus a slow bob.
const TUMBLE = {
  axis: new THREE.Vector3(1, 0, 0.45).normalize(),
  speed: -0.16, // rad/s
  bobAmplitude: 0.05,
  bobSpeed: 0.45, // rad/s of the sine phase
};
// Camera drift around the target: counter-yaw plus a slow pitch swing, so the motion is not single-axis.
const GIMBAL = {
  yawSpeed: -0.12, // rad/s
  pitchAmplitude: 0.38, // rad
  pitchSpeed: 0.21, // rad/s of the sine phase
  resumeRate: 0.8, // how fast the drift eases back in after a drag (1/s)
};
const IMPORT_MAX_DIMENSION = 2; // Orby fits imports to this AABB size, centered at the origin
const CAMERA = {
  fov: 45,
  position: new THREE.Vector3(-1.0023584236479681, -0.0011811847795336061, -1.42632454125149),
  target: new THREE.Vector3(-0.1380760336846219, -0.2324481589637001, -0.03764419707844621),
};
// Orby's bloom panel maps threshold t to t * 0.78 + 0.08.
const BLOOM = { threshold: 1 * 0.78 + 0.08, strength: 0.2, radius: 0.2, tint: "#ffb3d9" };
// The Orby framing was authored on a landscape viewport; pull back on narrow screens so the model stays in frame.
const FRAMING_ASPECT = 1.2;
// Only phone-tall aspects hit this cap; 2 / 1.2 draws the excavator 20% larger there.
const MAX_PORTRAIT_PULLBACK = 2 / 1.2;
// Shaded-pixel cap for the full-screen hero; large/HiDPI displays render below native and upscale.
const PIXEL_BUDGET = 2.5e6;
const MAX_DPR = 2;
// The model mask only gates the video, so it can be coarse.
const MASK_SCALE = 0.5;

// Display-space composite of the finished frame: background video screened under the scene,
// then the UI overlay (straight alpha) difference-blended on top.
const OverlayDifferenceShader = {
  uniforms: {
    tDiffuse: { value: null },
    tOverlay: { value: null },
    tVideo: { value: null },
    tModelMask: { value: null },
    uVideoMix: { value: 0 },
    uVideoScale: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D tOverlay;
    uniform sampler2D tVideo;
    uniform sampler2D tModelMask;
    uniform float uVideoMix;
    uniform vec2 uVideoScale;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float occluded = texture2D(tModelMask, vUv).r;
      vec3 v = texture2D(tVideo, (vUv - 0.5) * uVideoScale + 0.5).rgb * uVideoMix * (1.0 - occluded);
      c = 1.0 - (1.0 - c) * (1.0 - v);
      vec4 ui = texture2D(tOverlay, vUv);
      gl_FragColor = vec4(mix(c, abs(ui.rgb - c), ui.a), 1.0);
    }
  `,
};

/**
 * @param {HTMLElement} host
 * @param {{ modelUrl: string, videoUrl?: string, paintOverlay: (canvas: HTMLCanvasElement, dpr: number) => void, onReady?: () => void }} opts
 *   paintOverlay — draws the difference-blended UI; runs on every resize and on repaintOverlay().
 *   videoUrl — looping clip that covers the full canvas behind the model.
 */
export function mountHoldingScene(host, { modelUrl, videoUrl, paintOverlay, onReady }) {
  const overlayCanvas = document.createElement("canvas");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  const brandBg = () =>
    getComputedStyle(document.documentElement).getPropertyValue("--brand-bg").trim() || "#0a0a0b";
  renderer.setClearColor(brandBg(), 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.1, 100);
  camera.position.copy(CAMERA.position);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  // Wheel and pinch scroll the page down to the projects instead of dollying the camera.
  controls.enableZoom = false;
  controls.target.copy(CAMERA.target);
  // OrbitControls sets touch-action: none inline, which would trap touch scrolling on the hero.
  renderer.domElement.style.touchAction = "pan-y";
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = Math.PI - 0.15;

  let dragging = false;
  controls.addEventListener("start", () => {
    dragging = true;
  });
  controls.addEventListener("end", () => {
    dragging = false;
  });

  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
  );
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), BLOOM.strength, BLOOM.radius, BLOOM.threshold);
  const tint = new THREE.Color(BLOOM.tint);
  for (const c of bloom.bloomTintColors) c.set(tint.r, tint.g, tint.b);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const fxaa = new ShaderPass(FXAAShader);
  composer.addPass(fxaa);

  const overlayTexture = new THREE.CanvasTexture(overlayCanvas);
  overlayTexture.minFilter = THREE.LinearFilter;
  overlayTexture.generateMipmaps = false;
  const overlay = new ShaderPass(OverlayDifferenceShader);
  overlay.uniforms.tOverlay.value = overlayTexture;
  composer.addPass(overlay);

  const video = document.createElement("video");
  const videoTexture = new THREE.VideoTexture(video);
  videoTexture.minFilter = THREE.LinearFilter;
  videoTexture.generateMipmaps = false;
  overlay.uniforms.tVideo.value = videoTexture;

  // Coverage of the model, so the video sits behind it instead of screening through it.
  const maskTarget = new THREE.WebGLRenderTarget(1, 1);
  const maskMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  overlay.uniforms.tModelMask.value = maskTarget.texture;
  const black = new THREE.Color(0x000000);
  function renderMask() {
    // Fully faded-out video ignores the mask.
    if (overlay.uniforms.uVideoMix.value <= 0) return;
    scene.overrideMaterial = maskMaterial;
    renderer.setRenderTarget(maskTarget);
    renderer.setClearColor(black, 1);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
  }
  let videoAspect = 16 / 9;
  const playVideo = () => playInline(video);
  // Intro owns the fade-up; keep the mix at 0 until the page timeline runs.
  overlay.uniforms.uVideoMix.value = 0;
  let modelReady = false;
  let videoReady = !videoUrl;
  let announced = false;
  let readyTimer = 0;
  let playRetry = 0;
  let playRetryStop = 0;
  let unbindUnlock = () => {};
  function maybeReady() {
    if (announced || !modelReady || !videoReady) return;
    announced = true;
    onReady?.();
  }
  function markVideoReady() {
    if (video.videoWidth) {
      videoAspect = video.videoWidth / video.videoHeight || videoAspect;
      fitVideo();
    }
    if (videoReady) return;
    videoReady = true;
    maybeReady();
  }
  if (videoUrl) {
    prepareInlineVideo(video);
    video.loop = true;
    video.preload = "auto";
    video.className = "holding-scene__video";
    video.setAttribute("aria-hidden", "true");
    // iOS will not decode an off-DOM clip, and LinkedIn's WebView often never fires loadeddata.
    host.insertBefore(video, renderer.domElement);
    video.addEventListener("loadeddata", markVideoReady);
    video.addEventListener("loadedmetadata", markVideoReady);
    video.addEventListener("playing", markVideoReady);
    video.src = videoUrl;
    video.load();
    if (!reduceMotion) {
      playVideo();
      unbindUnlock = onMediaUnlock(playVideo);
      playRetry = window.setInterval(() => {
        if (!video.paused) {
          window.clearInterval(playRetry);
          playRetry = 0;
          return;
        }
        playVideo();
      }, 400);
      playRetryStop = window.setTimeout(() => {
        window.clearInterval(playRetry);
        playRetry = 0;
      }, 4000);
    }
    readyTimer = window.setTimeout(() => {
      videoReady = true;
      maybeReady();
    }, 1600);
  }

  function fitVideo() {
    const aspect = renderer.domElement.width / renderer.domElement.height || 1;
    overlay.uniforms.uVideoScale.value.set(
      Math.min(1, aspect / videoAspect),
      Math.min(1, videoAspect / aspect)
    );
  }

  const material = createHolographicMaterial(LOOK);
  const pivot = new THREE.Group();
  pivot.scale.setScalar(0);
  scene.add(pivot);

  let disposed = false;
  let active = true;
  new GLTFLoader().load(modelUrl, (gltf) => {
    if (disposed) return;
    const model = gltf.scene;
    model.traverse((obj) => {
      if (obj.isMesh) obj.material = material;
    });
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = IMPORT_MAX_DIMENSION / Math.max(size.x, size.y, size.z);
    model.scale.multiplyScalar(scale);
    model.position.sub(center.multiplyScalar(scale));
    pivot.add(model);
    modelReady = true;
    maybeReady();
  });

  function resize() {
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    const aspect = w / h;
    const dpr = Math.min(window.devicePixelRatio, MAX_DPR, Math.sqrt(PIXEL_BUDGET / (w * h)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    maskTarget.setSize(Math.ceil(w * dpr * MASK_SCALE), Math.ceil(h * dpr * MASK_SCALE));
    fxaa.material.uniforms.resolution.value.set(1 / (w * dpr), 1 / (h * dpr));

    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    const pullback = THREE.MathUtils.clamp(FRAMING_ASPECT / aspect, 1, MAX_PORTRAIT_PULLBACK);
    const offset = camera.position.clone().sub(controls.target);
    const base = CAMERA.position.distanceTo(CAMERA.target);
    camera.position.copy(controls.target).add(offset.setLength(base * pullback));
    controls.update();
    fitVideo();
    repaintOverlay();
  }

  function repaintOverlay() {
    renderer.setClearColor(brandBg(), 1);
    const { width, height } = overlayCanvas;
    paintOverlay(overlayCanvas, renderer.getPixelRatio());
    // GPU storage is allocated at the first upload's size; a resized canvas needs a fresh texture.
    if (overlayCanvas.width !== width || overlayCanvas.height !== height) overlayTexture.dispose();
    overlayTexture.needsUpdate = true;
    // Resizing clears the canvas, and hover colours live in the overlay; redraw the frozen frame.
    if (!active && !disposed) {
      if (videoUrl) renderMask();
      composer.render();
    }
  }

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const timer = new THREE.Timer();
  timer.connect(document);
  let elapsed = 0;
  const orbitOffset = new THREE.Vector3();
  const orbit = new THREE.Spherical();
  const WORLD_UP = new THREE.Vector3(0, 1, 0);
  const spinStep = new THREE.Quaternion();
  const tumbleStep = new THREE.Quaternion();
  let gimbalWeight = 1;
  let gimbalPhase = 0;
  let lastPitch = 0;

  function driftCamera(delta) {
    const goal = dragging ? 0 : 1;
    gimbalWeight += (goal - gimbalWeight) * Math.min(1, delta * GIMBAL.resumeRate);
    gimbalPhase += delta * GIMBAL.pitchSpeed * gimbalWeight;
    const pitch = GIMBAL.pitchAmplitude * Math.sin(gimbalPhase);
    const pitchStep = pitch - lastPitch;
    lastPitch = pitch;

    orbitOffset.copy(camera.position).sub(controls.target);
    orbit.setFromVector3(orbitOffset);
    orbit.theta += GIMBAL.yawSpeed * delta * gimbalWeight;
    orbit.phi = THREE.MathUtils.clamp(orbit.phi + pitchStep, controls.minPolarAngle, controls.maxPolarAngle);
    camera.position.setFromSpherical(orbit).add(controls.target);
  }

  function frame(now) {
    timer.update(now);
    const delta = Math.min(timer.getDelta(), 0.1);
    elapsed += delta;
    material.uniforms.uTime.value = elapsed * LOOK.shaderAnimationSpeed;
    if (!reduceMotion) {
      spinStep.setFromAxisAngle(WORLD_UP, delta * AUTO_ROTATE);
      tumbleStep.setFromAxisAngle(TUMBLE.axis, delta * TUMBLE.speed);
      pivot.quaternion.premultiply(spinStep).premultiply(tumbleStep).normalize();
      pivot.position.y = TUMBLE.bobAmplitude * Math.sin(elapsed * TUMBLE.bobSpeed);
      driftCamera(delta);
    }
    controls.update();
    if (videoUrl) renderMask();
    composer.render();
  }
  renderer.setAnimationLoop(frame);

  // Freeze rendering and the background clip while the hero is hidden.
  function setActive(next) {
    if (disposed || next === active) return;
    active = next;
    if (active) {
      timer.reset();
      renderer.setAnimationLoop(frame);
      if (videoUrl && !reduceMotion) playVideo();
    } else {
      renderer.setAnimationLoop(null);
      pauseInline(video);
    }
  }

  return {
    repaintOverlay,
    setActive,
    /** GSAP targets for the entry sequence: videoMix.value, modelScale.{x,y,z}. */
    intro: {
      videoMix: overlay.uniforms.uVideoMix,
      modelScale: pivot.scale,
    },
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      timer.dispose();
      ro.disconnect();
      controls.dispose();
      pivot.traverse((obj) => obj.geometry?.dispose());
      material.dispose();
      overlayTexture.dispose();
      window.clearTimeout(readyTimer);
      window.clearTimeout(playRetryStop);
      window.clearInterval(playRetry);
      unbindUnlock();
      pauseInline(video);
      video.removeAttribute("src");
      video.load();
      video.remove();
      videoTexture.dispose();
      maskTarget.dispose();
      maskMaterial.dispose();
      composer.dispose();
      renderer.dispose();
      // Release the context now rather than at GC, so remounts can't exhaust the browser's context cap.
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
