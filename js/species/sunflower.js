import { lerp, lerpColor, smoothstep, DEG } from '../utils.js';
import { STEM_HEAD_BIAS } from '../constants.js';
import { FlowerBase } from '../flower-base.js';

const GOLDEN = 137.508 * DEG;
const SEEDS = 150;

export class Sunflower {
  constructor(index, rng, layout) {
    this.headScale = 1.4;
    this.speciesId = 'sunflower';
    this.headBias = STEM_HEAD_BIAS + 0.04;
    FlowerBase.init(this, index, rng, layout, 2, 2);
    this.rayCount = 19 + Math.floor(rng() * 4);
    this.twist = rng() * Math.PI * 2;
    this.rayJitter = Array.from({ length: this.rayCount * 2 }, () => rng());
    // A darker red-brown variety now and then, like 'Velvet Queen'
    this.red = rng() < 0.15;
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }
  drawLeavesCustom(ctx, sp, flowerSize) { FlowerBase.drawBroadLeaves(ctx, sp, flowerSize, this); }

  drawRow(ctx, D, rayLen, rayW, offset, colors, open, jitterOffset) {
    for (let i = 0; i < this.rayCount; i++) {
      const j = this.rayJitter[i + jitterOffset];
      ctx.save();
      ctx.rotate(this.twist + ((i + offset) * Math.PI * 2) / this.rayCount + (j - 0.5) * 0.08);
      ctx.translate(0, -D * 0.82);
      const L = rayLen * lerp(0.9, 1.08, j) * lerp(0.25, 1, open);
      const path = FlowerBase.petalPath(L, rayW, { tip: 'point', waist: 1.15 });
      FlowerBase.fillPetal(ctx, path, L, colors, { edge: '#9a6a10', edgeAlpha: 0.35 });
      FlowerBase.petalVeins(ctx, L, rayW, '#b07a10', 0.35, 3, 0.8);
      ctx.restore();
    }
  }

  drawDisk(ctx, D, bloom) {
    const ripe = smoothstep(0.2, 0.8, bloom);
    const inner = lerpColor('#5f7a2a', this.red ? '#2a0c06' : '#2e1a0a', ripe);
    const outer = lerpColor('#88a040', this.red ? '#5a1a0a' : '#5a3a14', ripe);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, D);
    g.addColorStop(0, inner);
    g.addColorStop(0.7, outer);
    g.addColorStop(1, lerpColor(outer, '#7a5a1a', 0.5));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, D, 0, Math.PI * 2);
    ctx.fill();

    // Seeds on the golden-angle spiral, as on a real sunflower head
    const c = (D * 0.92) / Math.sqrt(SEEDS);
    const dot = Math.max(0.5, c * 0.42);
    ctx.fillStyle = lerpColor('#40581c', '#140a04', ripe);
    ctx.beginPath();
    for (let n = 1; n <= SEEDS; n++) {
      const r = c * Math.sqrt(n);
      const a = n * GOLDEN + this.twist;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      ctx.moveTo(x + dot, y);
      ctx.arc(x, y, dot, 0, Math.PI * 2);
    }
    ctx.fill();

    // Ring of open florets with pollen around the edge
    const pollen = smoothstep(0.55, 0.95, bloom);
    if (pollen > 0.01) {
      ctx.globalAlpha = pollen;
      ctx.fillStyle = '#e8b830';
      ctx.beginPath();
      for (let i = 0; i < 36; i++) {
        const a = (i * Math.PI * 2) / 36 + this.twist;
        const r = D * (0.86 + (i % 2) * 0.07);
        ctx.moveTo(Math.cos(a) * r + dot * 1.1, Math.sin(a) * r);
        ctx.arc(Math.cos(a) * r, Math.sin(a) * r, dot * 1.1, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    return FlowerBase.drawFlowerFrame(ctx, this, x, y, bloom, t, w, h, bouquetCX, (ctx, bloom, sz) => {
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [255, 210, 90]);
      const open = smoothstep(0.1, 0.85, bloom);
      const D = sz * lerp(0.26, 0.36, smoothstep(0, 0.6, bloom));

      // Green bracts: they wrap the bud and end up peeking between the rays
      ctx.fillStyle = '#4c7a34';
      for (let i = 0; i < 14; i++) {
        ctx.save();
        ctx.rotate(this.twist + (i * Math.PI * 2) / 14 + 0.11);
        ctx.translate(0, -D * 0.7);
        ctx.fill(FlowerBase.petalPath(D * lerp(0.75, 0.6, open), D * 0.22, { tip: 'point' }));
        ctx.restore();
      }

      if (open > 0.02) {
        const rayLen = sz * 0.62;
        const rayW = sz * 0.13;
        const back = this.red ? ['#6a1a0a', '#a0301a', '#d07040'] : ['#b8860b', '#e0a81c', '#f6cf4a'];
        const front = this.red ? ['#7a200c', '#b84020', '#e89050'] : ['#d09a14', '#f4c22a', '#ffe070'];
        this.drawRow(ctx, D, rayLen, rayW, 0, back, open, 0);
        this.drawRow(ctx, D, rayLen * 0.92, rayW * 0.95, 0.5, front, smoothstep(0.15, 0.95, bloom), this.rayCount);
      }
      this.drawDisk(ctx, D, bloom);
    });
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
