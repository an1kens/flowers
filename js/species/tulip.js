import { lerp, lerpColor, smoothstep } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

const BLOOM_CFG = { bud: [0, 0.15, 0.45], petal: [0.05, 0.35], open: [0.05, 0.95], organ: [0.70, 0.95] };
const HUES = ['#d0243a', '#f0b020', '#ec5a8e', '#8a3c9a'];

// Tulips are drawn from the side as a cup of six petals that slowly
// flares open, instead of the face-on star the other flowers use
export class Tulip {
  constructor(index, rng, layout) {
    this.headScale = 1.05;
    this.speciesId = 'tulip';
    FlowerBase.init(this, index, rng, layout);
    this.petalColor = HUES[Math.floor(rng() * HUES.length)];
    this.darkColor = lerpColor(this.petalColor, '#2a0a10', 0.35);
    this.lightColor = lerpColor(this.petalColor, '#fff6ee', 0.4);
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }

  drawCupPetal(ctx, angle, H, W, alpha, shade) {
    ctx.save();
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    const base = lerpColor(this.darkColor, '#000000', shade * 0.3);
    const mid = lerpColor(this.petalColor, '#000000', shade * 0.25);
    const g = ctx.createLinearGradient(0, H * 0.05, 0, -H);
    g.addColorStop(0, base);
    g.addColorStop(0.45, mid);
    g.addColorStop(1, lerpColor(this.lightColor, '#000000', shade * 0.2));
    ctx.fillStyle = g;
    const petal = new Path2D();
    petal.moveTo(0, H * 0.06);
    petal.bezierCurveTo(W * 1.05, -H * 0.04, W * 0.98, -H * 0.78, W * 0.28, -H * 0.97);
    petal.quadraticCurveTo(0, -H * 1.05, -W * 0.28, -H * 0.97);
    petal.bezierCurveTo(-W * 0.98, -H * 0.78, -W * 1.05, -H * 0.04, 0, H * 0.06);
    petal.closePath();
    ctx.fill(petal);
    // Soft sheen down the middle and a faint outline
    ctx.globalAlpha = alpha * 0.22 * (1 - shade);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = W * 0.12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -H * 0.15);
    ctx.quadraticCurveTo(W * 0.08, -H * 0.5, 0, -H * 0.82);
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.35;
    ctx.strokeStyle = this.darkColor;
    ctx.lineWidth = 0.7;
    ctx.stroke(petal);
    ctx.restore();
  }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    // A side-on cup has to point along its stem, not face outwards like the
    // flat flowers, or it hangs upside down
    const sz = FlowerBase.headSize(this, h);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((this._stemAngle || 0) + Math.sin(t * this.swaySpeed + this.swayPhase) * 0.04);
    this.drawHead(ctx, bloom, sz);
    ctx.restore();
    return sz;
  }

  drawHead(ctx, bloom, sz) {
    {
      const ph = FlowerBase.bloomPhases(bloom, BLOOM_CFG);
      const open = smoothstep(0.1, 1, bloom);
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [255, 190, 170]);

      if (ph.budFade > 0.01) {
        FlowerBase.drawRidgedBud(ctx, bloom, sz * 0.9, ph.budFade, {
          height: 0.75, width: 0.28, baseColor: '#5a8a42',
          tipColor: this.petalColor,
          tipMix: smoothstep(0.1, 0.5, bloom),
        });
      }

      const alpha = ph.petalFade;
      if (alpha > 0.01) {
        const H = sz * lerp(0.8, 1.05, open);
        const W = sz * lerp(0.3, 0.36, open);
        const inner = lerp(0.07, 0.42, open);
        const outer = lerp(0.14, 0.62, open);
        // Back row first (shaded, it's the inside of the cup), then the front
        this.drawCupPetal(ctx, -inner, H * 0.96, W, alpha, 0.6);
        this.drawCupPetal(ctx, inner, H * 0.96, W, alpha, 0.6);
        this.drawCupPetal(ctx, 0, H * 0.9, W, alpha, 0.75);
        if (open > 0.55) {
          FlowerBase.drawStamenCluster(ctx, smoothstep(0.55, 0.9, open), sz * 0.55, {
            count: 6, splay: 0.18, sLen: sz * 0.28,
            filamentColor: '#3a3a2a', antherColor: '#241a10', antherHighlight: null,
          });
        }
        this.drawCupPetal(ctx, -outer, H, W, alpha, 0.1);
        this.drawCupPetal(ctx, outer, H, W, alpha, 0.1);
        this.drawCupPetal(ctx, 0, H * lerp(1, 0.8, open), W * 1.05, alpha, 0);

        // Green base where the petals meet the stem
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#4f7f3a';
        ctx.beginPath();
        ctx.ellipse(0, sz * 0.04, sz * 0.13, sz * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
