import { lerp, smoothstep } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

const BLOOM_CFG = { bud: [0, 0.12, 0.50], petal: [0.08, 0.40], open: [0.02, 0.90], organ: [0.50, 0.80] };

export class CherryBlossom {
  constructor(index, rng, layout) {
    this.headScale = 0.85;
    this.speciesId = 'cherry';
    FlowerBase.init(this, index, rng, layout, 2, 3);
    this.flutter = lerp(-0.04, 0.04, rng());
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }

  drawSepalBud(ctx, bloom, sz, alpha) {
    if (alpha <= 0.01) return;
    const bh = sz * lerp(0.22, 0.35, smoothstep(0, 0.5, bloom));
    const bw = sz * 0.18;
    ctx.globalAlpha = alpha;
    const grad = ctx.createLinearGradient(0, bh * 0.3, 0, -bh);
    grad.addColorStop(0, '#6a9a48');
    grad.addColorStop(0.5, '#f0c0d0');
    grad.addColorStop(1, '#f8d0e0');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -bh * 0.1, bw, bh * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const ang = (i * Math.PI * 2) / 5 + Math.PI / 2;
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = '#5a8a42';
      ctx.beginPath();
      ctx.moveTo(0, bh * 0.15);
      ctx.lineTo(bw * 0.25, bh * 0.35);
      ctx.lineTo(0, bh * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    return FlowerBase.drawFlowerFrame(ctx, this, x, y, bloom, t, w, h, bouquetCX, (ctx, bloom, sz) => {
      const ph = FlowerBase.bloomPhases(bloom, BLOOM_CFG);
      const open = ph.petalOpen;
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [255, 200, 220]);

      if (ph.budFade > 0.01) this.drawSepalBud(ctx, bloom, sz, ph.budFade);

      if (ph.petalFade > 0.01) {
        for (let i = 0; i < 5; i++) {
          const ang = (i * Math.PI * 2) / 5 - Math.PI / 2;
          const spread = lerp(0, 0.55, open);
          const L = sz * lerp(0.35, 0.95, open);
          const W = sz * 0.38 * lerp(0.4, 1, open);
          FlowerBase.drawPetal(ctx, {
            angle: ang + spread * Math.sin(ang) + this.flutter * open,
            open,
            sz,
            alpha: ph.petalFade,
            length: L,
            width: W,
            shape: 'emarginate',
            depth: i === 2 ? 'back' : 'front',
            gradient: {
              type: 'radial',
              cy: -L * 0.3,
              r: L,
              stops: [[0, '#e8a0b8'], [0.4, '#f8c8d8'], [0.75, '#fce8f0'], [1, '#fff8fa']],
            },
            vein: { color: 'rgba(200, 120, 140, 0.4)', width: 0.5, start: 0.1, end: 0.7, alpha: 0.3 },
          });
        }

        if (ph.organFade > 0.01) {
          FlowerBase.drawStamenCluster(ctx, ph.organFade, sz * 0.85, {
            count: 24, splay: lerp(0.15, 0.55, ph.organFade), sLen: sz * 0.22,
            filamentColor: '#f8f0e8', antherColor: '#d04050', antherHighlight: 'rgba(220, 80, 80, 0.5)',
            showPistil: false, thin: true,
          });
        }
      }
    });
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
