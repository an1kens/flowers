import { lerp, lerpColor, smoothstep } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

// [petal, vein/speckle, lip]
const PALETTES = [
  ['#fbf7fb', '#d98ab8', '#b0185a'],
  ['#f6c3df', '#c2408a', '#8a0f45'],
  ['#fff4c8', '#d89a3a', '#c2421a'],
  ['#e8d4f6', '#8a4ab8', '#5a1a7a'],
];

// A moth orchid (Phalaenopsis) from the front: a dorsal sepal on top,
// two lateral sepals below, two broad petals to the sides, and the small
// three-lobed lip in the middle with the white column above it
export class Orchid {
  constructor(index, rng, layout) {
    this.headScale = 1.0;
    this.speciesId = 'orchid';
    this.growsFully = true;
    FlowerBase.init(this, index, rng, layout, 3, 4);
    [this.petalColor, this.vein, this.lip] = PALETTES[Math.floor(rng() * PALETTES.length)];
    this.speckles = Array.from({ length: 14 }, () => ({ u: lerp(0.12, 0.42, rng()), v: lerp(-0.4, 0.4, rng()), r: lerp(0.5, 1, rng()) }));
    // Broad leaves stay low, near the base of the spike
    for (const leaf of this.leafSlots) leaf.t = lerp(0.03, 0.18, rng());
    // Arch away from the middle of the bouquet
    const dx = layout.headX - 0.69;
    this.side = Math.abs(dx) > 0.02 ? Math.sign(dx) : (index % 2 ? 1 : -1);
    this.blooms = 4 + Math.floor(rng() * 2); // including the bud at the tip
    this.tilts = Array.from({ length: 6 }, () => lerp(-0.15, 0.15, rng()));
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW * 0.8); }

  part(ctx, angle, L, W, opts, speckle) {
    ctx.save();
    ctx.rotate(angle);
    const path = FlowerBase.petalPath(L, W, opts);
    const colors = [lerpColor(this.petalColor, this.vein, 0.35), this.petalColor, lerpColor(this.petalColor, '#ffffff', 0.4)];
    FlowerBase.fillPetal(ctx, path, L, colors, { edge: this.vein, edgeAlpha: 0.35 });
    FlowerBase.petalVeins(ctx, L, W, this.vein, 0.35, 7, 0.82);
    if (speckle) {
      ctx.fillStyle = this.vein;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      for (const s of this.speckles) {
        const x = s.v * W * 0.6;
        const y = -L * s.u;
        const r = Math.max(0.5, W * 0.035 * s.r);
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  drawLip(ctx, sz) {
    const L = sz * 0.5;
    ctx.save();
    ctx.translate(0, sz * 0.06);
    // Two side lobes curling up around the column
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.rotate(s * 0.9);
      const lobe = FlowerBase.petalPath(L * 0.55, L * 0.3);
      FlowerBase.fillPetal(ctx, lobe, L * 0.55, [lerpColor(this.lip, '#000000', 0.2), this.lip, '#f0c020'], { edge: this.lip, edgeAlpha: 0.5 });
      ctx.restore();
    }
    // Middle lobe hanging down, with two little tendrils at its tip
    ctx.rotate(Math.PI);
    const mid = FlowerBase.petalPath(L, L * 0.42, { bumps: 2, ruffle: 0.6, spoon: 0.5 });
    FlowerBase.fillPetal(ctx, mid, L, [lerpColor(this.lip, '#f0c020', 0.5), this.lip, lerpColor(this.lip, '#000000', 0.15)], { edge: this.lip, edgeAlpha: 0.6 });
    ctx.strokeStyle = this.lip;
    ctx.lineWidth = Math.max(0.6, sz * 0.02);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-L * 0.05, -L * 0.96);
    ctx.quadraticCurveTo(-L * 0.22, -L * 1.12, -L * 0.12, -L * 1.2);
    ctx.moveTo(L * 0.05, -L * 0.96);
    ctx.quadraticCurveTo(L * 0.22, -L * 1.12, L * 0.12, -L * 1.2);
    ctx.stroke();
    ctx.restore();
    // White column
    ctx.fillStyle = '#fbf7f2';
    ctx.beginPath();
    ctx.ellipse(0, -sz * 0.08, sz * 0.07, sz * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHead(ctx, sz, bloom) {
    const open = smoothstep(0.12, 0.85, bloom);
    // Round green bud that swells and splits into the flower
    const budFade = 1 - smoothstep(0.14, 0.24, bloom);
    const s = lerp(0.3, 1, open);
    if (open > 0.02) {
      this.part(ctx, 2.45, sz * 0.72 * s, sz * 0.26 * s, {}, false); // lateral sepals
      this.part(ctx, -2.45, sz * 0.72 * s, sz * 0.26 * s, {}, false);
      this.part(ctx, 0, sz * 0.78 * s, sz * 0.27 * s, {}, false); // dorsal sepal
      this.part(ctx, 1.5, sz * 0.82 * s, sz * 0.52 * s, { waist: 0.6 }, true); // petals
      this.part(ctx, -1.5, sz * 0.82 * s, sz * 0.52 * s, { waist: 0.6 }, true);
      if (open > 0.3) {
        ctx.globalAlpha = smoothstep(0.3, 0.6, open);
        this.drawLip(ctx, sz * s);
        ctx.globalAlpha = 1;
      }
    }
    if (budFade > 0.01) {
      ctx.globalAlpha = budFade;
      const r = sz * lerp(0.18, 0.3, smoothstep(0, 0.15, bloom));
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, lerpColor(this.petalColor, '#c8e0a0', 0.4));
      g.addColorStop(1, '#6f9a4c');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.2, r, r * 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  drawFlower(ctx, x, y, bloom, t, w, h) {
    return FlowerBase.drawAlongStem(ctx, this, x, y, t, h, (ctx, sz) => this.drawHead(ctx, sz, bloom));
  }

  // A spike that rises, arches over, and carries a row of flowers along the
  // arch. Flowers open from the base of the arch towards the tip, which
  // stays a bud, the way real moth orchids open.
  draw(ctx, ax, ay, w, h, grow, bloom, t, swayRad, stemW) {
    const sp = this.stemPoint(ax, ay, w, h, 1, swayRad);
    const sz = FlowerBase.headSize(this, h) * 0.95;
    const side = this.side;
    const sway = Math.sin(t * this.swaySpeed + this.swayPhase) * sz * 0.08;
    const base = { x: sp.ax, y: sp.ay };
    const apex = { x: lerp(sp.ax, sp.tx, 0.8), y: lerp(sp.ay, sp.ty, 0.86) };
    const tip = { x: apex.x + side * sz * 2.6 + sway, y: apex.y + sz * 2.2 };
    const pts = FlowerBase.cubicPoints(base, { x: base.x, y: lerp(base.y, apex.y, 0.5) },
      { x: apex.x - side * sz * 0.6, y: apex.y + sz * 0.9 }, apex, 24);
    const riseLen = FlowerBase.measure(pts).at(-1);
    FlowerBase.cubicPoints(apex, { x: apex.x + side * sz * 1.3, y: apex.y - sz * 0.9 },
      { x: tip.x - side * sz * 0.1, y: tip.y - sz * 1.3 }, tip, 18, pts);
    const acc = FlowerBase.measure(pts);
    const total = acc.at(-1);
    const archStart = riseLen / total;

    const leafSp = { ...sp, g: Math.min(grow * 3, 1) };
    FlowerBase.drawBroadLeaves(ctx, leafSp, h * 0.048 * this.layout.scale * 0.9, this);
    FlowerBase.drawTaperedPath(ctx, pts, acc, grow, stemW * 1.1, stemW * 0.5, '#5f7a3a');

    // Flowers from the tip back to the base, so the nearer ones sit in front
    for (let k = this.blooms - 1; k >= 0; k--) {
      const u = lerp(archStart + 0.08, 0.98, k / (this.blooms - 1));
      if (grow < u) continue;
      const p = FlowerBase.pointAt(pts, acc, u);
      const isBud = k === this.blooms - 1;
      const local = isBud ? 0 : smoothstep(k * 0.12, 0.6 + k * 0.1, bloom);
      const size = sz * (isBud ? 0.55 : lerp(1, 0.82, k / this.blooms)) * smoothstep(u, u + 0.08, grow);
      ctx.save();
      // Short stalk, then the flower hangs just below the arch facing out
      ctx.strokeStyle = '#6a8a40';
      ctx.lineWidth = Math.max(0.8, stemW * 0.4);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x, p.y + size * 0.35);
      ctx.stroke();
      ctx.translate(p.x, p.y + size * 0.35);
      ctx.rotate(this.tilts[k] + side * 0.1);
      ctx.translate(0, size * 0.25);
      this.drawHead(ctx, size, isBud ? 0.05 : local);
      ctx.restore();
    }
    return { ...sp, g: grow, x: tip.x, y: tip.y };
  }
}
