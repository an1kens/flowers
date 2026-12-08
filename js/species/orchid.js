import { lerp, smoothstep } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

const BLOOM_CFG = { bud: [0, 0.10, 0.25], petal: [0.10, 0.40], open: [0.10, 0.88], organ: [0.55, 0.80] };

export class Orchid {
  constructor(index, rng, layout) {
    this.headScale = 0.95;
    this.speciesId = 'orchid';
    FlowerBase.init(this, index, rng, layout, 3, 4);
    this.spots = [];
    for (let i = 0; i < 8; i++) {
      this.spots.push({
        x: lerp(-0.3, 0.3, rng()),
        y: lerp(-0.2, 0.1, rng()),
        r: lerp(0.02, 0.05, rng()),
      });
    }
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }

  drawBulbBud(ctx, sz, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#6a9a48';
    ctx.beginPath();
    ctx.ellipse(0, 0, sz * 0.15, sz * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * sz * 0.18, sz * 0.05, sz * 0.08, sz * 0.12, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawDorsalSepal(ctx, lateralOpen, sz, alpha) {
    ctx.globalAlpha = alpha;
    const L = sz * 0.35 * lateralOpen;
    const W = sz * 0.22 * lateralOpen;
    const lg = ctx.createLinearGradient(0, L * 0.1, 0, -L);
    lg.addColorStop(0, '#e8e0f0');
    lg.addColorStop(1, '#f8f4fc');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, L * 0.05);
    ctx.bezierCurveTo(W * 0.5, -L * 0.1, W * 0.3, -L * 0.9, 0, -L);
    ctx.bezierCurveTo(-W * 0.3, -L * 0.9, -W * 0.5, -L * 0.1, 0, L * 0.05);
    ctx.fill();
    ctx.globalAlpha = alpha * 0.3;
    ctx.strokeStyle = '#c8b0d8';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(0, L * 0.05);
    ctx.lineTo(0, -L * 0.85);
    ctx.stroke();
    for (let s = 0; s < 3; s++) {
      ctx.globalAlpha = alpha * smoothstep(0.3, 0.5, lateralOpen) * 0.6;
      ctx.fillStyle = '#8a48a0';
      const sx = (s - 1) * W * 0.25;
      const sy = -L * lerp(0.3, 0.6, s / 2);
      ctx.beginPath();
      ctx.arc(sx, sy, sz * 0.025, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawLateralPetal(ctx, side, lateralOpen, sz, alpha) {
    ctx.save();
    ctx.rotate(side * 0.5 * lateralOpen);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#f8f0f8';
    ctx.beginPath();
    ctx.ellipse(side * sz * 0.35 * lateralOpen, -sz * 0.05, sz * 0.32 * lateralOpen, sz * 0.16 * lateralOpen, side * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha * smoothstep(0.3, 0.5, lateralOpen);
    ctx.fillStyle = '#7a38a0';
    for (const sp of this.spots) {
      const px = side * sz * 0.35 * lateralOpen + sp.x * sz;
      const py = -sz * 0.05 + sp.y * sz;
      ctx.beginPath();
      ctx.arc(px, py, sp.r * sz, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawLabellum(ctx, lipOpen, sz, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha * lipOpen;
    const lg = ctx.createLinearGradient(0, 0, 0, sz * 0.5);
    lg.addColorStop(0, '#c82078');
    lg.addColorStop(1, '#e858a8');
    ctx.fillStyle = lg;
    const w = sz * 0.2 * lipOpen;
    const h = sz * 0.35 * lipOpen;
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.bezierCurveTo(-w * 0.8, h * 0.5, -w * 0.3, h * 0.9 + Math.sin(0) * sz * 0.04, 0, h);
    ctx.bezierCurveTo(w * 0.3, h * 0.9 + Math.sin(1) * sz * 0.04, w * 0.8, h * 0.5, w, 0);
    ctx.bezierCurveTo(w * 0.4, h * 0.3, -w * 0.4, h * 0.3, -w, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(160, 20, 80, 0.5)';
    ctx.lineWidth = sz * 0.008;
    for (let r = -1; r <= 1; r++) {
      ctx.beginPath();
      ctx.moveTo(r * w * 0.15, h * 0.1);
      ctx.lineTo(r * w * 0.1, h * 0.65);
      ctx.stroke();
    }
    ctx.globalAlpha = alpha * lipOpen * 0.7;
    ctx.fillStyle = '#fff8fc';
    for (let s = 0; s < 4; s++) {
      const sx = (s - 1.5) * w * 0.3;
      ctx.beginPath();
      ctx.arc(sx, h * 0.45, sz * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawColumn(ctx, open, sz, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#f0e8f0';
    ctx.beginPath();
    ctx.ellipse(0, -sz * 0.02, sz * 0.06, sz * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d8e8';
    ctx.beginPath();
    ctx.arc(0, -sz * 0.12, sz * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c8a8c8';
    ctx.beginPath();
    ctx.ellipse(0, -sz * 0.16, sz * 0.04, sz * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    return FlowerBase.drawFlowerFrame(ctx, this, x, y, bloom, t, w, h, bouquetCX, (ctx, bloom, sz) => {
      const ph = FlowerBase.bloomPhases(bloom, BLOOM_CFG);
      const lipOpen = smoothstep(0, 0.45, bloom);
      const lateralOpen = smoothstep(0.25, 0.85, bloom);
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [255, 200, 240]);

      if (ph.budFade > 0.01) this.drawBulbBud(ctx, sz, ph.budFade);

      if (ph.petalFade > 0.01) {
        this.drawDorsalSepal(ctx, lateralOpen, sz, ph.petalFade);
        for (const side of [-1, 1]) {
          this.drawLateralPetal(ctx, side, lateralOpen, sz, ph.petalFade);
        }
        this.drawLabellum(ctx, lipOpen, sz, ph.petalFade);
      }

      if (ph.organFade > 0.01) this.drawColumn(ctx, ph.organFade, sz, ph.organFade);
    });
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
