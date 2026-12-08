import { lerp, lerpColor, smoothstep } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

// [outside base colour, tip colour]
const PALETTES = [
  ['#a63a72', '#fff6f4'],
  ['#d9a3b8', '#fffdf8'],
  ['#7e1f58', '#f6d6e6'],
];

// A saucer magnolia from the side: a cup of thick, spoon-shaped tepals,
// rosy outside and white inside, opening wider as it blooms
export class Magnolia {
  constructor(index, rng, layout) {
    this.headScale = 1.2;
    this.speciesId = 'magnolia';
    FlowerBase.init(this, index, rng, layout, 3, 4);
    [this.base, this.tip] = PALETTES[Math.floor(rng() * PALETTES.length)];
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) {
    // Woody brown stems, unlike the green ones
    FlowerBase.drawStem(ctx, sp, stemW * 1.1, [[0, '#4a3426'], [0.5, '#6a4a36'], [1, '#5a3e2c']]);
  }
  drawLeavesCustom(ctx, sp, flowerSize) { FlowerBase.drawBroadLeaves(ctx, sp, flowerSize * 0.8, this); }

  tepal(ctx, angle, L, W, inside) {
    ctx.save();
    ctx.rotate(angle);
    const path = FlowerBase.petalPath(L, W, { spoon: 0.6, waist: 0.8 });
    const colors = inside
      ? [lerpColor(this.base, '#ffffff', 0.45), lerpColor(this.tip, this.base, 0.08), this.tip]
      : [lerpColor(this.base, '#2a0818', 0.1), lerpColor(this.base, this.tip, 0.3), this.tip];
    FlowerBase.fillPetal(ctx, path, L, colors, { edge: this.base, edgeAlpha: 0.35 });
    // Waxy sheen down the middle
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineWidth = W * 0.16;
    ctx.beginPath();
    ctx.moveTo(0, -L * 0.25);
    ctx.quadraticCurveTo(W * 0.1, -L * 0.55, 0, -L * 0.82);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  drawHead(ctx, sz, bloom) {
    const open = smoothstep(0.15, 0.95, bloom);
    const H = sz * lerp(0.85, 1.05, open);
    const W = sz * lerp(0.22, 0.27, open);

    // Inside tepals at the back (white faces)
    const back = lerp(0.06, 0.62, open);
    for (const k of [-1, -0.4, 0.4, 1]) this.tepal(ctx, back * k, H * 0.95, W, open > 0.25);

    // Central cone of stamens and the green pistil
    if (open > 0.4) {
      const s = smoothstep(0.4, 0.8, open);
      ctx.globalAlpha = s;
      ctx.fillStyle = '#c04a6a';
      ctx.beginPath();
      ctx.ellipse(0, -sz * 0.18, sz * 0.13, sz * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7aa050';
      ctx.beginPath();
      ctx.ellipse(0, -sz * 0.34, sz * 0.06, sz * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Outside tepals at the front
    const front = lerp(0.1, 1.05, open);
    for (const k of [-1, 1, -0.45, 0.45]) this.tepal(ctx, front * k, H * (Math.abs(k) < 1 ? 0.97 : 1), W, false);
    this.tepal(ctx, 0, H * lerp(1, 0.82, open), W * 1.05, false);

    // Furry bud casing that splits and drops away
    const fur = 1 - smoothstep(0.12, 0.22, bloom);
    if (fur > 0.01) {
      ctx.globalAlpha = fur;
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.rotate(s * lerp(0.02, 0.6, smoothstep(0.08, 0.22, bloom)));
        const g = ctx.createLinearGradient(0, 0, 0, -H);
        g.addColorStop(0, '#5a6a3a');
        g.addColorStop(1, '#a89a70');
        ctx.fillStyle = g;
        ctx.fill(FlowerBase.petalPath(H * 1.02, W * 0.62, { tip: 'point', waist: 1.1 }));
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    // Small green base
    ctx.fillStyle = '#4f6a34';
    ctx.beginPath();
    ctx.ellipse(0, sz * 0.03, sz * 0.12, sz * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawFlower(ctx, x, y, bloom, t, w, h) {
    return FlowerBase.drawAlongStem(ctx, this, x, y, t, h, (ctx, sz) => this.drawHead(ctx, sz, bloom));
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
