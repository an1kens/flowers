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
  const particles = [];
  const particlePool = [];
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
    try { localStorage.setItem(STORAGE_KEY, mode); } catch (_) {}
  }

  function getMode() { return currentMode; }

  function init() {
    rebuild();
    for (let i = 0; i < 12; i++) {
      particlePool.push({ x: 0, y: 0, life: 0, maxLife: 0, vx: 0, vy: 0, color: '#f0c0d8' });
    }
  }

  function spawnParticle(x, y, color, rng) {
    if (particles.length >= 12) return;
    const p = particlePool[particles.length];
    p.x = x;
    p.y = y;
    p.life = 0;
    p.color = color;
    p.maxLife = lerp(2.5, 4.5, rng());
    p.vx = lerp(8, 18, rng());
    p.vy = lerp(-25, -12, rng());
    particles.push(p);
  }

  function drawParticles(ctx, dt, bloom, w, h, grow, swayRad) {
    if (bloom < 0.7) return;
    const anchorX = w * 0.68;
    const anchorY = h;

    if (particles.length < 12 && particleRng() < 0.02 * bloom) {
      const fi = Math.floor(particleRng() * flowers.length);
      const flower = flowers[fi];
      const g = clamp(grow * 1.35 - fi * (0.85 / flowers.length), 0, 1);
      const sp = flower.stemPoint(anchorX, anchorY, w, h, g, swayRad);
      const color = SPECIES[flower.speciesId]?.particle || '#f0c0d8';
      spawnParticle(
        sp.x + (particleRng() - 0.5) * 24,
        sp.y + (particleRng() - 0.5) * 14,
        color,
        particleRng
      );
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const alpha = clamp(1 - p.life / p.maxLife, 0, 1) * 0.45;
      if (alpha <= 0) {
        const last = particles.length - 1;
        if (i !== last) particles[i] = particles[last];
        particles.pop();
        continue;
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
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
    drawParticles(ctx, dt, bloom, w, h, grow, swayAngle);
  }

  return { init, draw, rebuild, setMode, getMode };
})();
