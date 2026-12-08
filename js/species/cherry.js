import { lerp, lerpColor, smoothstep } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

// [petal edge, petal base]
const PALETTES = [
  ['#fde4ec', '#ec93b0'],
  ['#fff6f8', '#f3b8c9'],
  ['#f9bcd0', '#d8628a'],
];

// Cherry blossoms grow in small clusters, so each stem carries a main
// blossom, two smaller ones on short stalks, and a bud
export class CherryBlossom {
  constructor(index, rng, layout) {
    this.headScale = 0.95;
    this.speciesId = 'cherry';
    this.growsFully = true;
    FlowerBase.init(this, index, rng, layout, 2, 3);
    [this.edge, this.base] = PALETTES[Math.floor(rng() * PALETTES.length)];
    this.twist = rng() * Math.PI * 2;
    this.cluster = [
      { x: 0, y: 0, s: 1, rot: rng() * 6, delay: 0 },
      { x: -0.72, y: 0.45, s: 0.72, rot: rng() * 6, delay: 0.08 },
      { x: 0.7, y: 0.6, s: 0.66, rot: rng() * 6, delay: 0.15 },
      { x: 0.2, y: -0.75, s: 0.5, rot: rng() * 6, delay: 0.5, bud: true },
    ];
    // Branch shape: a few kinks along the main branch and two side twigs
    this.kinks = Array.from({ length: 4 }, () => lerp(-0.5, 0.5, rng()));
    const first = rng() > 0.5 ? 1 : -1;
    this.twigs = [
      { at: lerp(0.45, 0.55, rng()), side: first, angle: lerp(0.6, 0.9, rng()), len: lerp(1.8, 2.3, rng()) },
      { at: lerp(0.68, 0.78, rng()), side: -first, angle: lerp(0.6, 0.9, rng()), len: lerp(1.5, 2.0, rng()) },
    ];
    this.spin = Array.from({ length: 4 }, () => rng() * Math.PI * 2);
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) {
    // Dark bark-coloured twigs
    FlowerBase.drawStem(ctx, sp, stemW * 0.9, [[0, '#5a4034'], [0.6, '#7a5644'], [1, '#8a6450']]);
  }

  drawBlossom(ctx, sz, open) {
    const L = sz * lerp(0.25, 0.62, open);
    const W = sz * lerp(0.22, 0.52, open);
    const spread = lerp(0.3, 1, open);
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      // Petals close in towards the centre while opening
      ctx.translate(0, -sz * 0.04 * (1 - spread));
      const path = FlowerBase.petalPath(L, W, { tip: 'notch', waist: 0.55 });
      FlowerBase.fillPetal(ctx, path, L, [this.base, lerpColor(this.edge, this.base, 0.25), this.edge], { edge: this.base, edgeAlpha: 0.4 });
      FlowerBase.petalVeins(ctx, L, W, this.base, 0.3, 3, 0.7);
      ctx.restore();
    }
    // Deep pink eye, then fine stamens with yellow tips
    const eye = ctx.createRadialGradient(0, 0, 0, 0, 0, sz * 0.12);
    eye.addColorStop(0, '#b02a4a');
    eye.addColorStop(1, lerpColor(this.base, '#b02a4a', 0.3));
    ctx.fillStyle = eye;
    ctx.beginPath();
    ctx.arc(0, 0, sz * 0.12, 0, Math.PI * 2);
    ctx.fill();
    const st = smoothstep(0.4, 0.9, open);
    if (st > 0.01) {
      ctx.globalAlpha = st;
      ctx.strokeStyle = '#f6e6ea';
      ctx.lineWidth = Math.max(0.4, sz * 0.012);
      ctx.fillStyle = '#e8b830';
      for (let i = 0; i < 18; i++) {
        const a = (i * Math.PI * 2) / 18 + this.twist;
        const r = sz * (0.24 + (i % 3) * 0.04);
        const x = Math.sin(a) * r;
        const y = -Math.cos(a) * r;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.6, sz * 0.022), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  drawBud(ctx, sz) {
    ctx.fillStyle = '#6a7a3a';
    ctx.beginPath();
    ctx.ellipse(0, sz * 0.12, sz * 0.12, sz * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createLinearGradient(0, sz * 0.1, 0, -sz * 0.3);
    g.addColorStop(0, this.base);
    g.addColorStop(1, this.edge);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, -sz * 0.06, sz * 0.15, sz * 0.21, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    return FlowerBase.drawFlowerFrame(ctx, this, x, y, bloom, t, w, h, bouquetCX, (ctx, bloom, sz) => this.drawCluster(ctx, sz, bloom));
  }

  drawCluster(ctx, sz, bloom) {
    {
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [255, 210, 225]);
      // Short stalks from the main stem tip out to each blossom
      ctx.strokeStyle = '#7a5644';
      ctx.lineWidth = Math.max(0.8, sz * 0.04);
      ctx.lineCap = 'round';
      for (const c of this.cluster) {
        if (!c.x && !c.y) continue;
        ctx.beginPath();
        ctx.moveTo(0, sz * 0.2);
        ctx.quadraticCurveTo(c.x * sz * 0.3, sz * 0.1, c.x * sz, c.y * sz);
        ctx.stroke();
      }
      for (const c of [...this.cluster].reverse()) {
        const s = sz * c.s;
        ctx.save();
        ctx.translate(c.x * sz, c.y * sz);
        ctx.rotate(c.rot);
        const open = smoothstep(0.1 + c.delay, 0.85 + c.delay * 0.3, bloom);
        if (c.bud || open < 0.05) this.drawBud(ctx, s * lerp(0.7, 1, smoothstep(0, 0.2, bloom)));
        else this.drawBlossom(ctx, s, open);
        ctx.restore();
      }
    }
  }

  // A crooked bare branch with two side twigs; blossom clusters sit at the
  // tip, on each twig, and one partway along. No leaves: cherries flower
  // before they leaf out.
  draw(ctx, ax, ay, w, h, grow, bloom, t, swayRad, stemW) {
    const sp = this.stemPoint(ax, ay, w, h, 1, swayRad);
    const sz = FlowerBase.headSize(this, h) * 0.8;
    const bark = '#7a5644';
    const dx = sp.tx - sp.ax;
    const dy = sp.ty - sp.ay;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    // Main branch through a few kinked points
    const pts = [{ x: sp.ax, y: sp.ay }];
    this.kinks.forEach((k, i) => {
      const f = (i + 1) / (this.kinks.length + 1);
      const off = k * sz * Math.min(1, f * 2.5);
      pts.push({ x: sp.ax + dx * f + nx * off, y: sp.ay + dy * f + ny * off });
    });
    pts.push({ x: sp.tx, y: sp.ty });
    const acc = FlowerBase.measure(pts);
    FlowerBase.drawTaperedPath(ctx, pts, acc, grow, stemW * 1.5, stemW * 0.55, bark);

    const clusters = [];
    this.twigs.forEach((tw, i) => {
      const reach = smoothstep(tw.at, tw.at + 0.2, grow);
      if (reach <= 0) return;
      const p = FlowerBase.pointAt(pts, acc, tw.at);
      const a = p.angle - Math.PI / 2 + tw.side * tw.angle;
      const L = sz * tw.len * reach;
      const end = { x: p.x + Math.cos(a) * L, y: p.y + Math.sin(a) * L };
      const mid = { x: p.x + Math.cos(a - tw.side * 0.25) * L * 0.55, y: p.y + Math.sin(a - tw.side * 0.25) * L * 0.55 };
      ctx.strokeStyle = bark;
      ctx.lineWidth = stemW * 0.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(mid.x, mid.y, end.x, end.y);
      ctx.stroke();
      clusters.push({ x: end.x, y: end.y, s: 0.85, show: smoothstep(0.8, 1, reach), spin: this.spin[i], delay: 0.06 * (i + 1) });
    });
    if (grow > 0.35) {
      const p = FlowerBase.pointAt(pts, acc, 0.33);
      clusters.push({ x: p.x, y: p.y, s: 0.6, show: smoothstep(0.35, 0.45, grow), spin: this.spin[2], delay: 0.15 });
    }
    const tip = FlowerBase.pointAt(pts, acc, grow);
    clusters.push({ x: tip.x, y: tip.y, s: 1, show: smoothstep(0.04, 0.2, grow), spin: this.spin[3], delay: 0 });

    for (const c of clusters) {
      if (c.show <= 0.01) continue;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.spin);
      this.drawCluster(ctx, sz * c.s * c.show, smoothstep(c.delay, 1, bloom));
      ctx.restore();
    }
    return { ...sp, g: grow, x: tip.x, y: tip.y };
  }
}
