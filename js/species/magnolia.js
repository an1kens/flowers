import { lerp, smoothstep } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

const BLOOM_CFG = { bud: [0, 0.10, 0.30], petal: [0.08, 0.45], open: [0.05, 0.95], organ: [0.35, 0.70] };

export class Magnolia {
  constructor(index, rng, layout) {
    this.headScale = 1.35;
    this.speciesId = 'magnolia';
    FlowerBase.init(this, index, rng, layout);
    this.tepalCount = 6 + Math.floor(rng() * 3);
    this.fuzz = [];
    for (let i = 0; i < 35; i++) {
      this.fuzz.push({
        ang: rng() * Math.PI * 2,
        len: lerp(0.04, 0.12, rng()),
        dist: lerp(0.15, 0.35, rng()),
      });
    }
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }

  drawFuzzyBud(ctx, sz, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#8a6848';
    ctx.beginPath();
    ctx.ellipse(0, 0, sz * 0.22, sz * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 90, 60, 0.5)';
    ctx.lineWidth = 0.5;
    for (const f of this.fuzz) {
      const fx = Math.cos(f.ang) * f.dist * sz;
      const fy = Math.sin(f.ang) * f.dist * sz;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(f.ang) * f.len * sz, fy + Math.sin(f.ang) * f.len * sz);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    return FlowerBase.drawFlowerFrame(ctx, this, x, y, bloom, t, w, h, bouquetCX, (ctx, bloom, sz) => {
      const ph = FlowerBase.bloomPhases(bloom, BLOOM_CFG);
      const open = ph.petalOpen;
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [255, 240, 230]);

      if (ph.budFade > 0.01) this.drawFuzzyBud(ctx, sz, ph.budFade);

      if (ph.organFade > 0.01) {
        FlowerBase.drawCone(ctx, ph.organFade, sz, ph.organFade * 0.9, {
          height: 0.5, width: 0.12, baseColor: '#e08090', tipColor: '#f8c0c8',
          carpels: 50, carpelColor: '#d06070',
        });
      }

      const backCount = Math.floor(this.tepalCount / 2);
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < this.tepalCount; i++) {
          const isBack = i < backCount;
          if ((pass === 0 && !isBack) || (pass === 1 && isBack)) continue;
          const stagger = (i % 2) * 0.1;
          const tepalOpen = smoothstep(0.08 + stagger, 0.55 + stagger, bloom);
          if (tepalOpen <= 0.01) continue;
          const ang = (i * Math.PI * 2) / this.tepalCount;
          const spread = lerp(0.08, 0.65, open);
          const L = sz * lerp(0.45, 1.1, tepalOpen);
          const W = sz * 0.55;
          FlowerBase.drawPetal(ctx, {
            angle: ang + spread,
            open: tepalOpen,
            sz,
            alpha: ph.petalFade * tepalOpen,
            length: L,
            width: W,
            curl: tepalOpen * 0.15,
            depth: isBack ? 'back' : 'front',
            gradient: {
              type: 'radial',
              cy: L * 0.05,
              r: L,
              stops: [[0, '#d08090'], [0.3, '#f0a0b0'], [0.6, '#fff8f0'], [1, '#fffef8']],
            },
          });
        }
      }
    });
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
