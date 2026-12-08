import { lerp, smoothstep, DEG } from '../utils.js';
import { STEM_HEAD_BIAS } from '../constants.js';
import { FlowerBase } from '../flower-base.js';

const BLOOM_CFG = { bud: [0, 0.10, 0.25], petal: [0.05, 0.30], open: [0.05, 0.90], organ: [0.40, 0.85] };

export class Sunflower {
  constructor(index, rng, layout) {
    this.headScale = 1.40;
    this.speciesId = 'sunflower';
    this.headBias = STEM_HEAD_BIAS + 0.04;
    FlowerBase.init(this, index, rng, layout, 2, 2);
    this.rayCount = 16 + Math.floor(rng() * 5);
    this.diskDots = [];
    const golden = 137.5 * DEG;
    for (let i = 0; i < 18; i++) {
      const r = Math.sqrt(i + 1) / Math.sqrt(19) * 0.35;
      this.diskDots.push({ ang: i * golden, r });
    }
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }
  drawLeavesCustom(ctx, sp, flowerSize) {
    FlowerBase.drawBroadLeaves(ctx, sp, flowerSize, this);
  }

  drawDomeBud(ctx, sz, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    const grad = ctx.createRadialGradient(0, -sz * 0.05, 0, 0, -sz * 0.05, sz * 0.3);
    grad.addColorStop(0, '#6a9a48');
    grad.addColorStop(0.7, '#5a8a42');
    grad.addColorStop(1, '#4a7a38');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -sz * 0.05, sz * 0.28, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI * 2) / 8;
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = '#4a7a38';
      ctx.beginPath();
      ctx.moveTo(sz * 0.2, sz * 0.1);
      ctx.lineTo(sz * 0.28, sz * 0.2);
      ctx.lineTo(sz * 0.22, sz * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  drawRay(ctx, ang, rayOpen, sz, alpha, i) {
    ctx.save();
    ctx.rotate(ang);
    const L = sz * lerp(0.3, 0.75, rayOpen);
    const W = sz * 0.06;
    ctx.globalAlpha = alpha;
    const lg = ctx.createLinearGradient(0, sz * 0.15, 0, -L);
    lg.addColorStop(0, '#c89820');
    lg.addColorStop(0.4, '#f0c830');
    lg.addColorStop(1, '#fff8a0');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(-W, sz * 0.15);
    ctx.quadraticCurveTo(-W * 0.5, -L * 0.5, 0, -L);
    ctx.quadraticCurveTo(W * 0.5, -L * 0.5, W, sz * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(90, 56, 24, 0.35)';
    ctx.beginPath();
    ctx.moveTo(-W * 0.3, sz * 0.12);
    ctx.lineTo(0, -L * 0.85);
    ctx.lineTo(W * 0.3, sz * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawDiskFlorets(ctx, sz, alpha) {
    if (alpha <= 0.01) return;
    const ringR = sz * 0.32;
    for (let i = 0; i < 32; i++) {
      const ang = (i * Math.PI * 2) / 32;
      const dx = Math.cos(ang) * ringR;
      const dy = Math.sin(ang) * ringR;
      ctx.globalAlpha = alpha * 0.7;
      ctx.fillStyle = '#8a6838';
      for (let p = 0; p < 5; p++) {
        const pa = ang + (p * Math.PI * 2) / 5;
        const px = dx + Math.cos(pa) * sz * 0.02;
        const py = dy + Math.sin(pa) * sz * 0.02;
        ctx.beginPath();
        ctx.arc(px, py, sz * 0.012, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    return FlowerBase.drawFlowerFrame(ctx, this, x, y, bloom, t, w, h, bouquetCX, (ctx, bloom, sz) => {
      const ph = FlowerBase.bloomPhases(bloom, BLOOM_CFG);
      const diskOpen = smoothstep(0.4, 0.9, bloom);
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [255, 220, 80]);

      if (ph.budFade > 0.01) this.drawDomeBud(ctx, sz, ph.budFade);

      for (let i = 0; i < this.rayCount; i++) {
        const ang = (i * Math.PI * 2) / this.rayCount;
        const rayOpen = smoothstep(i / this.rayCount * 0.3, i / this.rayCount * 0.3 + 0.4, bloom);
        if (rayOpen <= 0.01) continue;
        this.drawRay(ctx, ang, rayOpen, sz, ph.petalFade * rayOpen, i);
      }

      if (diskOpen > 0.01) {
        ctx.globalAlpha = diskOpen;
        ctx.fillStyle = '#5a3818';
        ctx.beginPath();
        ctx.arc(0, 0, sz * 0.28, 0, Math.PI * 2);
        ctx.fill();
        this.drawDiskFlorets(ctx, sz, diskOpen);
        for (const d of this.diskDots) {
          const dx = Math.cos(d.ang) * d.r * sz;
          const dy = Math.sin(d.ang) * d.r * sz;
          ctx.fillStyle = '#3a2810';
          ctx.beginPath();
          ctx.arc(dx, dy, sz * 0.025, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    });
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
