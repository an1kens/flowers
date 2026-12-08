import { lerp, lerpColor, smoothstep } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

// [upright petals (standards), drooping petals (falls), beard]
const PALETTES = [
  ['#9c7ae0', '#4a2a8c', '#f2b630'],
  ['#8ea2ec', '#2c3d96', '#f4c040'],
  ['#efe9fb', '#8c76c8', '#f0a826'],
  ['#f8dc6a', '#c78a10', '#e8731a'],
];

// Seen from the front, pointing along the stem: three standards stand up,
// three falls droop with a yellow beard, and three small style arms arch
// over the falls. Petals start furled together in a green sheath and
// swing out to their places as the flower opens.
export class Iris {
  constructor(index, rng, layout) {
    this.headScale = 1.15;
    this.speciesId = 'iris';
    FlowerBase.init(this, index, rng, layout);
    [this.standard, this.fall, this.beard] = PALETTES[Math.floor(rng() * PALETTES.length)];
    this.leafLenMul = 2.8;
    this.leafWMul = 0.22;
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }

  petal(ctx, angle, L, W, colors, opts, after) {
    ctx.save();
    ctx.rotate(angle);
    const path = FlowerBase.petalPath(L, W, opts);
    FlowerBase.fillPetal(ctx, path, L, colors, { edge: colors[0], edgeAlpha: 0.4 });
    if (after) after(L, W);
    ctx.restore();
  }

  drawHead(ctx, sz, bloom) {
    const open = smoothstep(0.08, 0.9, bloom);
    const grow = lerp(0.7, 1, smoothstep(0, 0.4, bloom));
    const std = [lerpColor(this.standard, '#000000', 0.3), this.standard, lerpColor(this.standard, '#ffffff', 0.25)];
    const fall = [lerpColor(this.fall, '#000000', 0.25), this.fall, lerpColor(this.fall, '#ffffff', 0.15)];
    const color = smoothstep(0.05, 0.3, bloom);
    const tint = (c) => c.map((x) => lerpColor('#6f9a4c', x, color));

    // Green sheath behind the bud, slipping back as it opens
    const sheath = sz * lerp(1.05, 0.4, open);
    ctx.fillStyle = '#4c7a36';
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.rotate(s * lerp(0.08, 0.35, open));
      ctx.fill(FlowerBase.petalPath(sheath, sz * 0.18, { tip: 'point' }));
      ctx.restore();
    }

    // Standards (back)
    const sSpread = lerp(0.05, 0.42, open);
    for (const a of [-sSpread, sSpread, 0]) {
      this.petal(ctx, a, sz * 0.95 * grow, sz * lerp(0.16, 0.34, open), tint(std), { bumps: 2, ruffle: 0.6, spoon: 0.4 });
    }

    // Falls swing from upright down to hanging
    // Side falls swing out each to their own side; the middle one grows down
    const fallAngles = [-(Math.PI - 0.9), Math.PI - 0.9, Math.PI];
    fallAngles.forEach((target, k) => {
      const a = k === 2 ? Math.PI : lerp(k === 0 ? -0.1 : 0.1, target, open);
      const len = k === 2 ? lerp(0.25, 1.05, open) : 1.05;
      this.petal(ctx, a, sz * len * grow, sz * lerp(0.16, 0.4, open), tint(fall), { bumps: 2, ruffle: 0.8, spoon: 0.5 }, (L, W) => {
        if (open < 0.3) return;
        const show = smoothstep(0.3, 0.7, open);
        // White signal patch with dark veins, then the fuzzy yellow beard
        ctx.globalAlpha = show * 0.85;
        ctx.fillStyle = '#f6f1fb';
        ctx.beginPath();
        ctx.ellipse(0, -L * 0.32, W * 0.32, L * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = show;
        FlowerBase.petalVeins(ctx, L * 0.55, W * 0.6, this.fall, 0.8, 5, 0.9);
        ctx.strokeStyle = this.beard;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(1, W * 0.16);
        ctx.beginPath();
        ctx.moveTo(0, -L * 0.08);
        ctx.lineTo(0, -L * 0.42);
        ctx.stroke();
        ctx.globalAlpha = 1;
      });
    });

    // Style arms over the base of each fall
    if (open > 0.35) {
      ctx.globalAlpha = smoothstep(0.35, 0.7, open);
      const arm = [lerpColor(this.standard, '#000000', 0.15), lerpColor(this.standard, '#ffffff', 0.35), lerpColor(this.standard, '#ffffff', 0.55)];
      for (const a of fallAngles) this.petal(ctx, a, sz * 0.42, sz * 0.13, arm, { bumps: 2, ruffle: 0.5 });
      ctx.globalAlpha = 1;
    }
  }

  drawFlower(ctx, x, y, bloom, t, w, h) {
    return FlowerBase.drawAlongStem(ctx, this, x, y, t, h, (ctx, sz) => this.drawHead(ctx, sz, bloom));
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
