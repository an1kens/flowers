import { lerp, lerpColor, smoothstep } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

// [light petal edge, deep petal base]
const PALETTES = [
  ['#fbd1de', '#d0557f'],
  ['#fdeef1', '#e79ab0'],
  ['#fbb8a8', '#c9505a'],
  ['#f285b4', '#9a2058'],
];

// Outer rings open first; the centre stays a tight ball of petals, which is
// also what the bud is, so the flower opens without any cross-fade
const RINGS = [
  { count: 8, len: 1.0, width: 0.62, from: 0.12, to: 0.55, shade: 0.0 },
  { count: 8, len: 0.84, width: 0.56, from: 0.22, to: 0.68, shade: 0.18 },
  { count: 9, len: 0.68, width: 0.48, from: 0.34, to: 0.8, shade: 0.36 },
  { count: 10, len: 0.52, width: 0.4, from: 0.46, to: 0.92, shade: 0.52 },
];

export class Peony {
  constructor(index, rng, layout) {
    this.headScale = 1.5;
    this.speciesId = 'peony';
    FlowerBase.init(this, index, rng, layout);
    [this.light, this.deep] = PALETTES[Math.floor(rng() * PALETTES.length)];
    this.twist = rng() * Math.PI * 2;
    this.jitter = Array.from({ length: 40 }, () => rng());
    // Crumpled petal edges in the centre ball
    this.crumples = Array.from({ length: 9 }, () => ({
      r: lerp(0.15, 0.85, rng()), a: rng() * Math.PI * 2, span: lerp(0.8, 1.8, rng()),
    }));
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }
  drawLeavesCustom(ctx, sp, flowerSize) { FlowerBase.drawBroadLeaves(ctx, sp, flowerSize, this); }

  drawSepals(ctx, R, bloom) {
    const a = ctx.globalAlpha;
    // Green sepals cupping the bud, folding away as it opens
    const sep = 1 - smoothstep(0.08, 0.35, bloom);
    if (sep > 0.01) {
      ctx.globalAlpha = a * sep;
      ctx.fillStyle = '#4f7f3a';
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate(Math.PI + (i - 1.5) * 0.9);
        ctx.fill(FlowerBase.petalPath(R * 1.45, R * 0.55));
        ctx.restore();
      }
      ctx.globalAlpha = a;
    }
  }

  drawBall(ctx, R, bloom) {
    const a = ctx.globalAlpha;
    const green = 1 - smoothstep(0.02, 0.3, bloom);
    const deep = lerpColor(this.deep, '#5f8a45', green * 0.8);
    const light = lerpColor(this.light, '#a8c888', green * 0.7);
    const g = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
    g.addColorStop(0, deep);
    g.addColorStop(1, lerpColor(light, deep, 0.5));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();
    // Tight inner petals, each a small cupped petal with a shadowed base
    const show = smoothstep(0.1, 0.5, bloom);
    if (show > 0.01) {
      ctx.globalAlpha = a * show;
      for (const c of this.crumples) {
        ctx.save();
        ctx.rotate(c.a + this.twist);
        ctx.translate(0, R * (1 - c.r) * 0.55);
        const len = R * lerp(0.55, 0.95, c.r);
        const path = FlowerBase.petalPath(len, len * 0.6, { bumps: 2, ruffle: 1, seed: c.span });
        FlowerBase.fillPetal(ctx, path, len, [deep, lerpColor(light, deep, 0.4), light], { edge: deep, edgeAlpha: 0.5 });
        ctx.restore();
      }
      ctx.globalAlpha = a;
    }
  }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    return FlowerBase.drawFlowerFrame(ctx, this, x, y, bloom, t, w, h, bouquetCX, (ctx, bloom, sz) => {
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [255, 200, 215]);
      const R = sz * 0.78;
      const ballR = R * lerp(0.3, 0.4, smoothstep(0, 0.2, bloom)) * lerp(1, 0.78, smoothstep(0.4, 1, bloom));
      this.drawSepals(ctx, ballR, bloom);
      let j = 0;
      RINGS.forEach((ring, ri) => {
        const open = smoothstep(ring.from, ring.to, bloom);
        if (open <= 0.01) return;
        const L = lerp(ballR * 0.95, R * ring.len, open);
        const W = R * ring.width * lerp(0.6, 1, open);
        const base = lerpColor(this.deep, '#2a0614', ring.shade * 0.25);
        const mid = lerpColor(this.light, this.deep, 0.35 + ring.shade * 0.5);
        const tip = lerpColor(this.light, this.deep, ring.shade * 0.6);
        for (let i = 0; i < ring.count; i++) {
          const jit = this.jitter[j++ % this.jitter.length];
          ctx.save();
          ctx.rotate(this.twist + ri * 0.4 + (i * Math.PI * 2) / ring.count + (jit - 0.5) * 0.25);
          const len = L * lerp(0.9, 1.06, jit);
          const path = FlowerBase.petalPath(len, W, { bumps: 3, ruffle: 1, seed: jit * 10 + ri });
          FlowerBase.fillPetal(ctx, path, len, [base, mid, tip], { edge: this.deep, edgeAlpha: 0.35 });
          // Light rolled edge along the petal tip
          ctx.globalAlpha = 0.45;
          ctx.strokeStyle = lerpColor(tip, '#ffffff', 0.5);
          ctx.lineWidth = Math.max(0.7, len * 0.035);
          ctx.beginPath();
          ctx.moveTo(W * 0.5, -len * 0.88);
          ctx.quadraticCurveTo(0, -len * 1.02, -W * 0.5, -len * 0.88);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.restore();
        }
      });
      this.drawBall(ctx, ballR, bloom);
    });
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
