import { clamp, lerp } from './utils.js';
import { Tracking } from './tracking.js';
import { Bouquet } from './bouquet.js';
import { Picker } from './picker.js';
import { HUD } from './hud.js';
import { Controls } from './controls.js';
import { createHandTracker } from './hands.js';

const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const hint = document.getElementById('hint');
const statusEl = document.getElementById('status');
const statusText = statusEl.querySelector('.status-text');
const statusBar = statusEl.querySelector('.status-bar span');
const statusBtn = statusEl.querySelector('.status-btn');
const intro = document.getElementById('intro');
const introText = intro.querySelector('.intro-text');

let dpr = 1;
let w = 0;
let h = 0;
let animStart = 0;
let lastFrame = 0;
let resetting = false;
let resetStart = 0;
let resetFromGrow = 0;
let resetFromBloom = 0;
const RESET_DURATION = 0.8;

// 'starting' → asking for the camera; 'camera' → webcam + hand tracking;
// 'pointer' → no camera, mouse/touch only
let inputMode = 'starting';
let tracker = null;
let trackerState = 'idle'; // idle | loading | ready | error
let cameraOn = false;
// The bouquet plays itself until someone interacts, so visitors see what it does
let userInteracted = false;
let statusAction = null;
const compact = window.matchMedia('(max-width: 640px), (max-height: 520px)');

let sideRight = 0;
function measureSide() {
  sideRight = document.getElementById('side').getBoundingClientRect().right + 16;
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  w = window.innerWidth;
  h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  measureSide();
}

function drawBackdrop() {
  if (cameraOn && video.readyState >= 2) {
    // Cover the screen with the mirrored video without stretching it
    const vw = video.videoWidth || 16;
    const vh = video.videoHeight || 9;
    const scale = Math.max(w / vw, h / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1b1726');
    bg.addColorStop(0.6, '#2a2030');
    bg.addColorStop(1, '#141018');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  const vg = ctx.createRadialGradient(w * 0.70, h * 0.36, h * 0.05, w * 0.70, h * 0.36, h * 0.50);
  vg.addColorStop(0, 'rgba(0, 0, 0, 0.30)');
  vg.addColorStop(0.55, 'rgba(0, 0, 0, 0.12)');
  vg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
}

function startReset() {
  if (resetting) return;
  resetting = true;
  resetStart = performance.now();
  resetFromGrow = Tracking.state.grow;
  resetFromBloom = Tracking.state.bloom;
  Tracking.resetTargets();
}

function updateReset(now) {
  if (!resetting) return;
  const t = clamp((now - resetStart) / (RESET_DURATION * 1000), 0, 1);
  const eased = 1 - Math.pow(1 - t, 3);
  Tracking.state.grow = lerp(resetFromGrow, 0, eased);
  Tracking.state.bloom = lerp(resetFromBloom, 0, eased);
  Tracking.state.targetGrow = 0;
  Tracking.state.targetBloom = 0;
  if (t >= 1) {
    resetting = false;
    Tracking.endReset();
  }
}

// Self-playing loop: grow, bloom, hold, fold back down
function updateDemo(t) {
  const cycle = 11;
  const p = t % cycle;
  let grow;
  let bloom;
  if (p < 3) { grow = p / 3; bloom = 0; }
  else if (p < 6) { grow = 1; bloom = (p - 3) / 3; }
  else if (p < 9) { grow = 1; bloom = 1; }
  else { grow = 1 - (p - 9) / 2; bloom = 1 - (p - 9) / 2; }
  Tracking.state.targetGrow = grow;
  Tracking.state.targetBloom = bloom;
}

function setStatus({ text, progress = null, action = null, actionLabel = '', hidden = false }) {
  statusEl.classList.toggle('hidden', hidden);
  if (hidden) return;
  if (statusText.textContent !== text) statusText.textContent = text;
  statusEl.classList.toggle('has-progress', progress !== null);
  if (progress !== null) statusBar.style.width = `${Math.round(progress * 100)}%`;
  statusAction = action;
  statusBtn.hidden = !action;
  statusBtn.textContent = actionLabel;
}

// One how-to line for the current input; shown in the Controls panel, and
// above the bottom bar on small screens
function howtoText() {
  if (inputMode === 'camera') {
    const [grow, bloom] = Tracking.isSwapped() ? ['Right', 'Left'] : ['Left', 'Right'];
    return `${grow} hand: spread thumb and finger to grow. ${bloom} hand: spread them to bloom.`;
  }
  return 'Drag up to grow the bouquet, drag right to make it bloom.';
}

// ── Intro card: sits over the self-playing bouquet until the visitor
// starts (button, any key, a tap, or simply holding up their hands) ──
let introOpen = true;
try { introOpen = sessionStorage.getItem('flowers-intro-seen') !== '1'; } catch (_) {}
if (!introOpen) intro.classList.add('gone');

function introCopy() {
  if (inputMode === 'camera') {
    return 'Hold up both hands. Spread your left thumb and finger to grow the stems, and your right to open the flowers.';
  }
  if (inputMode === 'pointer') return 'Drag up to grow the stems, and drag right to open the flowers.';
  return 'Allow the camera to play with your hands, or just drag on the screen.';
}

function closeIntro() {
  if (!introOpen) return;
  introOpen = false;
  intro.classList.add('gone');
  try { sessionStorage.setItem('flowers-intro-seen', '1'); } catch (_) {}
  canvas.focus?.();
}

intro.querySelector('.intro-btn').addEventListener('click', closeIntro);
intro.addEventListener('pointerdown', (e) => { if (e.target === intro) closeIntro(); });

function updateHint() {
  if (introOpen) {
    const copy = introCopy();
    if (introText.textContent !== copy) introText.textContent = copy;
  }
  const text = howtoText();
  if (hint.textContent !== text) hint.textContent = text;
  Controls.update(Tracking.state, text);
}

function render(now) {
  requestAnimationFrame(render);
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  if (!animStart) animStart = now;
  const t = (now - animStart) / 1000;

  if (tracker && cameraOn) {
    try {
      const results = tracker.detect(video, now);
      if (results) Tracking.onResults(results);
    } catch (err) {
      console.error('[hand tracking]', err);
    }
  }
  if (Tracking.state.hands.length > 0 && !userInteracted) {
    userInteracted = true;
    setStatus({ hidden: true });
  }
  if (Tracking.state.hands.length > 0) closeIntro();
  if (!userInteracted && !resetting) updateDemo(t);

  if (!resetting) Tracking.update();
  else updateReset(now);

  // Start every frame from a clean canvas state, so an error mid-draw
  // can't leave a stray transform or alpha behind for later frames
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  drawBackdrop();
  // Lay the bouquet out in the space the panels leave free: right of the
  // left column on bigger screens, above the bottom bar on small ones.
  // It sits right of centre to leave room for you in the camera; on tall
  // screens it's laid out on a wider virtual canvas and centred instead,
  // so it isn't squeezed or cut off.
  const left = compact.matches ? 0 : sideRight;
  const inset = compact.matches ? 104 : 0;
  const layout = (width) => {
    const vw = Math.max(width, Math.min(width * 2.3, h * 1.6));
    const k = clamp((vw - width) / (width * 1.3), 0, 1);
    return { vw, tx: (width / 2 - 0.69 * vw) * k };
  };
  // Use the whole width when the bouquet's left edge (outermost heads,
  // plus room for petals and arching stems) stays clear of the column;
  // otherwise fit it into the space beside the column
  let { vw, tx } = layout(w);
  if (tx + 0.525 * vw - h * 0.12 < left) {
    ({ vw, tx } = layout(w - left));
    tx += left;
  }
  ctx.save();
  ctx.translate(tx, 0);
  Bouquet.draw(ctx, Tracking.state, t, vw, h - inset, dt);
  ctx.restore();
  HUD.draw(ctx, Tracking.state, w, h);

  updateHint();
  Picker.setFaded(Tracking.state.hands.length > 0);
}

// ── Mouse / touch: one drag controls both (up = grow, right = bloom) ──
let dragging = false;

function pointerTargets(e) {
  const x = e.clientX / w;
  const y = e.clientY / h;
  Tracking.state.targetGrow = clamp((0.9 - y) / 0.75, 0, 1);
  Tracking.state.targetBloom = clamp((x - 0.1) / 0.8, 0, 1);
}

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  userInteracted = true;
  canvas.setPointerCapture(e.pointerId);
  pointerTargets(e);
});
canvas.addEventListener('pointermove', (e) => { if (dragging) pointerTargets(e); });
canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('pointercancel', () => { dragging = false; });
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  userInteracted = true;
  Tracking.state.targetBloom = clamp(Tracking.state.targetBloom - e.deltaY * 0.0015, 0, 1);
  if (Tracking.state.targetGrow < 0.6) Tracking.state.targetGrow = 1;
}, { passive: false });

window.addEventListener('keydown', (e) => {
  // While the intro is up, any key just dismisses it
  if (introOpen) {
    if (!e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); closeIntro(); }
    return;
  }
  const step = 0.1;
  if (e.key === 'm') { Tracking.toggleMode(); Controls.sync(); }
  else if (e.key === 'r') startReset();
  else if (e.key === 'h') { Tracking.toggleSwap(); Controls.sync(); }
  else if (e.key === 'd') { HUD.toggle(); Controls.toggle(); }
  else if (e.key === '[') Tracking.adjustBloomRange(-0.05);
  else if (e.key === ']') Tracking.adjustBloomRange(0.05);
  else if (e.key === 'Tab') { e.preventDefault(); Picker.cycleMode(); }
  else if (e.key >= '0' && e.key <= '9') Picker.selectByKey(e.key);
  else if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    userInteracted = true;
    const s = Tracking.state;
    if (e.key === 'ArrowUp') s.targetGrow = clamp(s.targetGrow + step, 0, 1);
    if (e.key === 'ArrowDown') s.targetGrow = clamp(s.targetGrow - step, 0, 1);
    if (e.key === 'ArrowRight') s.targetBloom = clamp(s.targetBloom + step, 0, 1);
    if (e.key === 'ArrowLeft') s.targetBloom = clamp(s.targetBloom - step, 0, 1);
  }
});

statusBtn.addEventListener('click', () => statusAction?.());

window.addEventListener('resize', resize);
resize();
Bouquet.init();
Picker.init();
Controls.init(() => startReset());
requestAnimationFrame(render);

function usePointer(reason) {
  inputMode = 'pointer';
  setStatus({
    text: reason,
    action: () => startCamera(),
    actionLabel: 'Try camera',
  });
}

async function startCamera() {
  setStatus({ text: 'Asking for camera access…' });
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    video.srcObject = stream;
    await video.play();
    cameraOn = true;
    inputMode = 'camera';
  } catch (err) {
    console.warn('[camera]', err);
    usePointer('No camera — drag to play');
    return;
  }
  loadTracking();
}

async function loadTracking() {
  if (trackerState === 'loading' || trackerState === 'ready') return;
  trackerState = 'loading';
  try {
    tracker = await createHandTracker((s) => setStatus(s));
    trackerState = 'ready';
    if (Tracking.state.hands.length === 0) {
      setStatus({ text: 'Ready — show both hands to the camera' });
      setTimeout(() => {
        if (trackerState === 'ready') setStatus({ hidden: true });
      }, 6000);
    }
  } catch (err) {
    console.error('[hand tracking]', err);
    trackerState = 'error';
    setStatus({
      text: 'Hand tracking didn’t load — drag on the screen instead',
      action: () => loadTracking(),
      actionLabel: 'Retry',
    });
  }
}

startCamera();
