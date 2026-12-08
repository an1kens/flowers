import { lerpColor, smoothstep } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

const BLOOM_CFG = { bud: [0, 0.08, 0.20], petal: [0.15, 0.35], open: [0.15, 0.95], organ: [0.75, 0.95] };
const RING_COUNTS = [10, 12, 14, 12, 8];

export class Dahlia {
  constructor(index, rng, layout) {
    this.headScale = 1.00;
    this.speciesId = 'dahlia';
    FlowerBase.init(this, index, rng, layout);
    const hues = ['#c82068', '#e86820', '#e85858'];
    this.hue = hues[Math.floor(rng() * hues.length)];
    this.lightHue = lerpColor(this.hue, '#ffffff', 0.35);
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }

  drawSpiralBud(ctx, sz, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    for (let layer = 0; layer < 3; layer++) {
      const s = 1 - layer * 0.2;
      const sides = 5 + layer;
      ctx.fillStyle = layer === 0 ? '#3a6a30' : layer === 1 ? '#4a7a38' : '#5a8a42';
      ctx.beginPath();
      for (let i = 0; i <= sides; i++) {
        const ang = (i / sides) * Math.PI * 2 - Math.PI / 2 + layer * 0.3;
        const r = sz * 0.2 * s;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r - sz * 0.05;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawCenterFlorets(ctx, sz, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI * 2) / 10;
      ctx.save();
      ctx.rotate(ang);
      const L = sz * 0.08;
      const W = sz * 0.04;
      ctx.fillStyle = this.lightHue;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(W, -L * 0.3, W * 0.5, -L, 0, -L);
      ctx.bezierCurveTo(-W * 0.5, -L, -W, -L * 0.3, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#ffd060';
    ctx.beginPath();
    ctx.arc(0, 0, sz * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    return FlowerBase.drawFlowerFrame(ctx, this, x, y, bloom, t, w, h, bouquetCX, (ctx, bloom, sz) => {
      const ph = FlowerBase.bloomPhases(bloom, BLOOM_CFG);
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [255, 120, 160]);

      if (ph.budFade > 0.01) this.drawSpiralBud(ctx, sz, ph.budFade);

      const radii = [0.08, 0.22, 0.36, 0.50, 0.62];
      for (let ring = 0; ring < 5; ring++) {
        const ringOpen = smoothstep(0.15 + ring * 0.12, 0.35 + ring * 0.12, bloom);
        if (ringOpen <= 0.01) continue;
        const count = RING_COUNTS[ring];
        for (let i = 0; i < count; i++) {
          const ang = (i * Math.PI * 2) / count;
          ctx.save();
          ctx.rotate(ang);
          ctx.translate(sz * radii[ring], 0);
          const L = sz * 0.32 * ringOpen;
          const W = sz * 0.12;
          FlowerBase.drawPetal(ctx, {
            angle: ring * 0.08,
            open: ringOpen,
            sz,
            alpha: ph.petalFade * ringOpen,
            length: L,
            width: W,
            curl: ringOpen * 0.25,
            gradient: {
              type: 'radial',
              cy: -L * 0.3,
              r: L,
              stops: [[0, this.hue], [0.5, this.lightHue], [1, lerpColor(this.lightHue, '#ffffff', 0.5)]],
            },
          });
          ctx.restore();
        }
      }

      if (ph.organFade > 0.01) this.drawCenterFlorets(ctx, sz, ph.organFade);
    });
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
