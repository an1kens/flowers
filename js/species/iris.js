import { lerp, smoothstep, DEG } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

const BLOOM_CFG = { bud: [0, 0.12, 0.35], petal: [0.05, 0.40], open: [0.02, 0.95], organ: [0.50, 0.70] };

export class Iris {
  constructor(index, rng, layout) {
    this.headScale = 1.10;
    this.speciesId = 'iris';
    FlowerBase.init(this, index, rng, layout);
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }

  drawSwordBud(ctx, bloom, sz, alpha) {
    if (alpha <= 0.01) return;
    const bh = sz * 0.55;
    const bw = sz * 0.22;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#5a8a42';
    ctx.beginPath();
    ctx.ellipse(0, -bh * 0.15, bw, bh * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40, 70, 30, 0.4)';
    ctx.lineWidth = 0.7;
    for (let r = -1; r <= 1; r++) {
      ctx.beginPath();
      ctx.moveTo(r * bw * 0.3, bh * 0.1);
      ctx.lineTo(r * bw * 0.15, -bh * 0.7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawStandard(ctx, ang, open, sz, alpha, depth) {
    ctx.save();
    ctx.rotate(ang);
    const L = sz * lerp(0.4, 0.90, open);
    const W = sz * 0.38;
    const arch = -L * 0.08 * open;
    ctx.globalAlpha = alpha * (depth === 'back' ? 0.85 : 0.97);
    const rg = ctx.createRadialGradient(0, -L * 0.35, 0, 0, -L * 0.35, L);
    rg.addColorStop(0, '#4a1880');
    rg.addColorStop(0.4, '#7a38b0');
    rg.addColorStop(0.8, '#9a58c8');
    rg.addColorStop(1, '#b878d8');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(W * 0.6, -L * 0.25 + arch, W * 0.5, -L * 0.92, 0, -L);
    ctx.bezierCurveTo(-W * 0.5, -L * 0.92, -W * 0.6, -L * 0.25 + arch, 0, 0);
    ctx.fill();
    ctx.globalAlpha = alpha * 0.25;
    ctx.strokeStyle = '#c8a8e8';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -L * 0.75);
    ctx.stroke();
    ctx.restore();
  }

  drawFall(ctx, ang, open, sz, alpha) {
    const droop = lerp(0, 0.4, open);
    ctx.save();
    ctx.rotate(ang + droop);
    const L = sz * lerp(0.45, 1.05, open);
    const W = sz * 0.44;
    ctx.globalAlpha = alpha;
    const lg = ctx.createLinearGradient(0, L * 0.2, 0, -L * 0.1);
    lg.addColorStop(0, '#e8e0f8');
    lg.addColorStop(0.5, '#f8f4fc');
    lg.addColorStop(1, '#d8c8e8');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(W * 0.7, L * 0.15, W * 0.6, L * 0.88, 0, L);
    ctx.bezierCurveTo(-W * 0.6, L * 0.88, -W * 0.7, L * 0.15, 0, 0);
    ctx.fill();

    if (open > 0.2) {
      const patchA = alpha * smoothstep(0.2, 0.5, open);
      const pg = ctx.createRadialGradient(0, L * 0.35, 0, 0, L * 0.35, W * 0.5);
      pg.addColorStop(0, 'rgba(255, 220, 80, 0.85)');
      pg.addColorStop(0.6, 'rgba(255, 240, 160, 0.4)');
      pg.addColorStop(1, 'rgba(255, 255, 200, 0)');
      ctx.globalAlpha = patchA;
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(0, L * 0.35, W * 0.45, L * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (open > 0.25) {
      const beardA = alpha * smoothstep(0.25, 0.55, open);
      for (let b = 0; b < 16; b++) {
        const bx = (b - 7.5) * W * 0.04;
        const by = L * lerp(0.12, 0.55, b / 16);
        const ba = beardA * lerp(0.3, 1, (b % 3) / 2);
        ctx.globalAlpha = ba;
        ctx.strokeStyle = '#e8c030';
        ctx.lineWidth = sz * 0.008;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + (b - 8) * 0.8, by + L * 0.08);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawStyleArms(ctx, open, sz, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#e8e0f0';
    ctx.lineWidth = sz * 0.025;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * sz * 0.08, -sz * 0.05, sz * 0.12, side > 0 ? Math.PI * 0.8 : Math.PI * 0.2, side > 0 ? Math.PI * 1.5 : Math.PI * 0.5);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    return FlowerBase.drawFlowerFrame(ctx, this, x, y, bloom, t, w, h, bouquetCX, (ctx, bloom, sz) => {
      const ph = FlowerBase.bloomPhases(bloom, BLOOM_CFG);
      const standardsOpen = smoothstep(0, 0.55, bloom);
      const fallsOpen = smoothstep(0.25, 0.95, bloom);
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [200, 160, 255]);

      if (ph.budFade > 0.01) this.drawSwordBud(ctx, bloom, sz, ph.budFade);

      for (let i = 0; i < 3; i++) {
        this.drawStandard(ctx, (i * Math.PI * 2) / 3 - Math.PI / 2, standardsOpen, sz, ph.petalFade, i === 1 ? 'back' : 'front');
      }
      for (let i = 0; i < 3; i++) {
        this.drawFall(ctx, (i * Math.PI * 2) / 3 + Math.PI / 6, fallsOpen, sz, smoothstep(0.2, 0.5, bloom));
      }
      this.drawStyleArms(ctx, standardsOpen, sz, ph.organFade);
    });
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
