import { lerp, lerpColor, smoothstep } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

// [tip colour, base colour]
const PALETTES = [
  ['#ff9fc4', '#b0124f'],
  ['#ffc46b', '#d4470f'],
  ['#ff9a8a', '#c2283a'],
  ['#f7e7ff', '#9a3fb8'],
  ['#d66a8a', '#5e0d2c'],
];

// Concentric rings, each offset by half a petal so they interlock like a
// real dahlia. Outer rings open first; the centre stays tightly cupped.
const RINGS = [
  { count: 16, len: 1.0, width: 0.24, from: 0.1, to: 0.55 },
  { count: 16, len: 0.84, width: 0.24, from: 0.2, to: 0.65 },
  { count: 14, len: 0.67, width: 0.23, from: 0.3, to: 0.75 },
  { count: 12, len: 0.5, width: 0.22, from: 0.42, to: 0.85 },
  { count: 10, len: 0.34, width: 0.2, from: 0.55, to: 0.95 },
];

export class Dahlia {
  constructor(index, rng, layout) {
    this.headScale = 1.1;
    this.speciesId = 'dahlia';
    FlowerBase.init(this, index, rng, layout);
    [this.tip, this.base] = PALETTES[Math.floor(rng() * PALETTES.length)];
    this.twist = rng() * Math.PI * 2;
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }

  drawPetal(ctx, L, W, depth) {
    const path = FlowerBase.petalPath(L, W, { waist: 0.75 });
    const base = lerpColor(this.base, '#1a0410', depth * 0.2);
    const mid = lerpColor(this.tip, this.base, 0.12 + depth * 0.4);
    const tip = lerpColor(lerpColor(this.tip, '#ffffff', 0.25), this.base, depth * 0.35);
    FlowerBase.fillPetal(ctx, path, L, [base, mid, tip], { edge: this.base, edgeAlpha: 0.45 });
    // Centre crease makes each petal look cupped
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = lerpColor(this.base, '#000000', 0.2);
    ctx.lineWidth = Math.max(0.6, W * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -L * 0.12);
    ctx.lineTo(0, -L * 0.82);
    ctx.stroke();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = lerpColor(tip, '#ffffff', 0.5);
    ctx.lineWidth = Math.max(0.5, W * 0.08);
    ctx.beginPath();
    ctx.moveTo(W * 0.32, -L * 0.2);
    ctx.quadraticCurveTo(W * 0.42, -L * 0.55, W * 0.12, -L * 0.85);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    return FlowerBase.drawFlowerFrame(ctx, this, x, y, bloom, t, w, h, bouquetCX, (ctx, bloom, sz) => {
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [255, 170, 150]);
      const R = sz * 0.82;
      const core = R * 0.2;

      // Green bracts behind the head; they show around the bud
      const bract = 1 - smoothstep(0.15, 0.45, bloom) * 0.7;
      ctx.globalAlpha = bract;
      ctx.fillStyle = '#4f7f3a';
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate(this.twist + (i * Math.PI * 2) / 8 + 0.2);
        ctx.fill(FlowerBase.petalPath(R * lerp(0.42, 0.5, bloom), R * 0.2, { tip: 'point' }));
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      RINGS.forEach((ring, ri) => {
        const open = smoothstep(ring.from, ring.to, bloom);
        const L = lerp(core * 1.5, R * ring.len, open);
        const W = R * ring.width * lerp(0.75, 1, open);
        const depth = ri / (RINGS.length - 1);
        for (let i = 0; i < ring.count; i++) {
          ctx.save();
          ctx.rotate(this.twist + ((i + (ri % 2) * 0.5) * Math.PI * 2) / ring.count);
          this.drawPetal(ctx, L, W, depth);
          ctx.restore();
        }
      });

      // Tightly closed centre petals
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, core);
      g.addColorStop(0, lerpColor(this.base, '#000000', 0.25));
      g.addColorStop(1, this.base);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, core, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lerpColor(this.tip, this.base, 0.5);
      ctx.lineWidth = Math.max(0.6, core * 0.12);
      for (let i = 0; i < 6; i++) {
        const a0 = this.twist + i * 1.05;
        ctx.beginPath();
        ctx.arc(0, 0, core * (0.35 + (i % 3) * 0.22), a0, a0 + 1.6);
        ctx.stroke();
      }
    });
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
