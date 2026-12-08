import { lerp, lerpColor, smoothstep, DEG } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

const BLOOM_CFG = { bud: [0, 0.10, 0.30], petal: [0.08, 0.35], open: [0.05, 0.95], organ: [0.70, 0.95] };
const HUES = ['#b5173d', '#d63c6c', '#e8829e', '#c42a2a'];

// Rings from the outside in: outer petals open first and widest, the
// centre stays a tight spiral like a real rose
const RINGS = [
  { count: 5, radius: 1.0, width: 0.62, openAt: 0.25, shade: 0.0 },
  { count: 5, radius: 0.78, width: 0.52, openAt: 0.4, shade: 0.15 },
  { count: 5, radius: 0.56, width: 0.44, openAt: 0.55, shade: 0.3 },
  { count: 4, radius: 0.36, width: 0.36, openAt: 0.7, shade: 0.45 },
];

export class Rose {
  constructor(index, rng, layout) {
    this.headScale = 1.15;
    this.speciesId = 'rose';
    FlowerBase.init(this, index, rng, layout);
    this.color = HUES[Math.floor(rng() * HUES.length)];
    this.dark = lerpColor(this.color, '#1a0008', 0.45);
    this.light = lerpColor(this.color, '#fff0f2', 0.35);
    this.twist = rng() * Math.PI * 2;
    this.thorns = [];
    for (let i = 0; i < 4; i++) {
      this.thorns.push({ t: lerp(0.3, 0.7, rng()), side: rng() > 0.5 ? 1 : -1 });
    }
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }

  drawStemExtras(ctx, sp, stemW) {
    if (sp.g < 0.15) return;
    ctx.strokeStyle = 'rgba(80, 50, 40, 0.5)';
    ctx.lineWidth = stemW * 0.4;
    for (const th of this.thorns) {
      const lp = FlowerBase.linePoint(sp.ax, sp.ay, sp.tx, sp.ty, th.t * sp.g);
      ctx.save();
      ctx.translate(lp.x, lp.y);
      ctx.rotate(this._stemAngle + th.side * 0.8);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -stemW * 2.5);
      ctx.stroke();
      ctx.restore();
    }
  }

  // One rounded petal pointing out from the centre, with a lighter rolled rim
  drawPetal(ctx, angle, L, W, shade, alpha) {
    ctx.save();
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    const g = ctx.createLinearGradient(0, 0, 0, -L);
    g.addColorStop(0, lerpColor(this.dark, '#000000', shade * 0.3));
    g.addColorStop(0.55, lerpColor(this.color, this.dark, shade));
    g.addColorStop(1, lerpColor(this.light, this.color, shade));
    ctx.fillStyle = g;
    const petal = new Path2D();
    petal.moveTo(0, L * 0.05);
    petal.bezierCurveTo(W * 0.9, -L * 0.1, W * 1.05, -L * 0.75, W * 0.45, -L * 0.96);
    petal.quadraticCurveTo(0, -L * 1.06, -W * 0.45, -L * 0.96);
    petal.bezierCurveTo(-W * 1.05, -L * 0.75, -W * 0.9, -L * 0.1, 0, L * 0.05);
    ctx.fill(petal);
    ctx.globalAlpha = alpha * 0.55;
    ctx.strokeStyle = lerpColor(this.light, '#ffffff', 0.3);
    ctx.lineWidth = Math.max(0.8, L * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W * 0.5, -L * 0.9);
    ctx.quadraticCurveTo(0, -L * 1.02, -W * 0.5, -L * 0.9);
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.3;
    ctx.strokeStyle = this.dark;
    ctx.lineWidth = 0.7;
    ctx.stroke(petal);
    ctx.restore();
  }

  drawCentre(ctx, R, alpha) {
    ctx.globalAlpha = alpha;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, this.dark);
    g.addColorStop(1, this.color);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();
    // Tight spiral of petal edges
    ctx.strokeStyle = this.light;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const r = R * (0.25 + i * 0.22);
      const a0 = this.twist + i * 1.9;
      ctx.globalAlpha = alpha * (0.75 - i * 0.12);
      ctx.lineWidth = Math.max(0.8, R * 0.09);
      ctx.beginPath();
      ctx.arc(0, 0, r, a0, a0 + 200 * DEG);
      ctx.stroke();
    }
  }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    return FlowerBase.drawFlowerFrame(ctx, this, x, y, bloom, t, w, h, bouquetCX, (ctx, bloom, sz) => {
      const ph = FlowerBase.bloomPhases(bloom, BLOOM_CFG);
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [255, 150, 170]);

      if (ph.budFade > 0.01) {
        FlowerBase.drawRidgedBud(ctx, bloom, sz * 0.85, ph.budFade, {
          height: 0.65, width: 0.20, baseColor: '#4a7a38', tipColor: this.color,
          tipMix: smoothstep(0.08, 0.28, bloom), ridges: 3,
        });
      }

      const alpha = ph.petalFade;
      if (alpha <= 0.01) return;
      const R = sz * 0.62;
      RINGS.forEach((ring, ri) => {
        const open = smoothstep(ring.openAt - 0.25, ring.openAt + 0.2, bloom);
        const L = R * ring.radius * lerp(0.45, 1, open);
        const W = R * ring.width * lerp(0.7, 1, open);
        const offset = this.twist + ri * 0.62;
        for (let i = 0; i < ring.count; i++) {
          const ang = offset + (i * Math.PI * 2) / ring.count;
          this.drawPetal(ctx, ang, L, W, ring.shade, alpha);
        }
      });
      this.drawCentre(ctx, R * lerp(0.28, 0.22, bloom), alpha);
      ctx.globalAlpha = 1;
    });
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
