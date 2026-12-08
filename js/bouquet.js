import { clamp, lerp, seededRandom, DEG } from './utils.js';
import {
  BOUQUET_SCALE, BOUQUET_FAN, GARDEN_SLOTS, STORAGE_KEY,
} from './constants.js';
import { Tracking } from './tracking.js';
import { createFlower, SPECIES } from './species/registry.js';

export const Bouquet = (() => {
  const flowers = [];
  let currentMode = 'lily';
  let swayAngle = 0;
  let swayTarget = 0;
  const drawOrder = [];
  let particleRng = seededRandom(99);

  function rebuild() {
    flowers.length = 0;
    // Branching flowers (orchid sprays, cherry branches) carry several
    // blooms per stem, so they use fewer stems spread across the fan
    const stems = SPECIES[currentMode]?.stems;
    const fan = stems
      ? Array.from({ length: stems }, (_, i) => BOUQUET_FAN[Math.round((i * 10) / (stems - 1))])
      : BOUQUET_FAN;
    const slots = currentMode === 'garden'
      ? GARDEN_SLOTS
      : fan.map(layout => ({ species: currentMode, ...layout }));

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      flowers.push(createFlower(slot.species, i, seededRandom(1000 + i * 137), slot));
    }
  }

  function setMode(mode) {
    currentMode = mode;
    rebuild();
    petals.length = 0;
    try { localStorage.setItem(STORAGE_KEY, mode); } catch (_) {}
  }

  function getMode() { return currentMode; }

  function init() {
    rebuild();
  }

  // ── Falling petals: once the bouquet is in full bloom, petals let go of
  // the flower heads and tumble down, drifting side to side ──
  const MAX_PETALS = 26;
  const petals = [];

  function spawnPetal(w, h, grow, swayRad) {
    const fi = Math.floor(particleRng() * flowers.length);
    const flower = flowers[fi];
    const g = clamp(grow * 1.35 - fi * (0.85 / flowers.length), 0, 1);
    if (g < 0.9) return;
    const anchorX = w * 0.68;
    const sp = flower.stemPoint(anchorX, h, w, h, g, swayRad);
    // Sprays and branches carry blooms along their length, so spread wider
    const spread = flower.growsFully ? h * 0.09 : h * 0.03;
    const lx = sp.x + (particleRng() - 0.5) * spread * 2 - anchorX;
    const ly = sp.y + (particleRng() - 0.5) * spread - h;
    // Same transform the bouquet is drawn with (scale, then sway)
    const c = Math.cos(swayRad);
    const s = Math.sin(swayRad);
    const sx = lx * BOUQUET_SCALE;
    const sy = ly * BOUQUET_SCALE;
    const spec = SPECIES[flower.speciesId];
    petals.push({
      x: anchorX + sx * c - sy * s,
      y: h + sx * s + sy * c,
      vy: lerp(4, 12, particleRng()),
      fall: lerp(45, 75, particleRng()) * (h / 900),
      drift: lerp(10, 22, particleRng()) * (h / 900),
      wind: lerp(4, 12, particleRng()) * (h / 900),
      phase: particleRng() * Math.PI * 2,
      freq: lerp(0.9, 1.6, particleRng()),
      spin: lerp(-1.4, 1.4, particleRng()),
      rot: particleRng() * Math.PI * 2,
      size: h * lerp(0.014, 0.021, particleRng()) * (spec?.headScale || 1),
      color: spec?.particle || '#f0c0d8',
      life: 0,
    });
  }

  function drawPetal(ctx, p) {
    // Tumbling: the petal's width flips as it turns over
    const flip = Math.cos(p.life * p.freq * 2.2 + p.phase);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(0.35 + 0.65 * Math.abs(flip), 1);
    const L = p.size;
    const W = p.size * 0.62;
    ctx.beginPath();
    ctx.moveTo(0, L * 0.5);
    ctx.bezierCurveTo(W, L * 0.25, W * 0.9, -L * 0.45, W * 0.12, -L * 0.5);
    ctx.lineTo(0, -L * 0.4);
    ctx.lineTo(-W * 0.12, -L * 0.5);
    ctx.bezierCurveTo(-W * 0.9, -L * 0.45, -W, L * 0.25, 0, L * 0.5);
    ctx.fillStyle = p.color;
    ctx.fill();
    // The underside shows slightly darker as it turns over
    if (flip < 0) {
      ctx.fillStyle = `rgba(60, 20, 40, ${(-flip * 0.22).toFixed(3)})`;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPetals(ctx, dt, bloom, w, h, grow, swayRad) {
    // Only spawn near full bloom; petals already falling finish their fall
    if (bloom > 0.85 && petals.length < MAX_PETALS && particleRng() < dt * 3 * (bloom - 0.85) / 0.15) {
      spawnPetal(w, h, grow, swayRad);
    }
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.life += dt;
      p.vy = Math.min(p.vy + dt * 40, p.fall);
      p.y += p.vy * dt;
      p.x += (Math.sin(p.life * p.freq + p.phase) * p.drift + p.wind) * dt;
      p.rot += p.spin * dt + Math.cos(p.life * p.freq + p.phase) * 0.6 * dt;
      // Fade in quickly, and out over the last stretch before the bottom
      const alpha = Math.min(p.life / 0.4, 1) * clamp((h - p.y) / (h * 0.12), 0, 1);
      if (alpha <= 0 && p.life > 0.4) { petals.splice(i, 1); continue; }
      ctx.globalAlpha = alpha * 0.9;
      drawPetal(ctx, p);
    }
    ctx.globalAlpha = 1;
  }

  function draw(ctx, state, t, w, h, dt) {
    const anchorX = w * 0.68;
    const anchorY = h;
    const bouquetCX = w * 0.72;
    const stemW = Math.max(2.5, h * 0.0038);

    const SWAY_MAX = 0.9 * DEG;
    const swayCenter = 0.68;
    const handX = Tracking.getSwayTargetX();
    const offset = clamp(handX - swayCenter, -0.06, 0.06) / 0.06;
    swayTarget = offset * SWAY_MAX;
    swayAngle += (swayTarget - swayAngle) * 0.025;

    const { grow, bloom } = state;

    drawOrder.length = 0;
    for (let i = 0; i < flowers.length; i++) {
      const g = clamp(grow * 1.35 - i * (0.85 / flowers.length), 0, 1);
      const sp = flowers[i].stemPoint(anchorX, anchorY, w, h, g, swayAngle);
      drawOrder.push({ i, g, depth: sp.y });
    }
    drawOrder.sort((a, b) => a.depth - b.depth);

    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.scale(BOUQUET_SCALE, BOUQUET_SCALE);
    ctx.rotate(swayAngle);
    ctx.translate(-anchorX, -anchorY);

    for (const item of drawOrder) {
      const f = flowers[item.i];
      // Staggered growth leaves back stems short, which suits straight
      // stems; sprays and branches need to finish growing to show flowers
      let g = item.g;
      if (f.growsFully) g = clamp(g / clamp(1.35 - item.i * (0.85 / flowers.length), 0.05, 1), 0, 1);
      f.draw(ctx, anchorX, anchorY, w, h, g, bloom, t, swayAngle, stemW, bouquetCX);
    }

    ctx.restore();
    drawPetals(ctx, dt, bloom, w, h, grow, swayAngle);
  }

  return { init, draw, rebuild, setMode, getMode };
})();
