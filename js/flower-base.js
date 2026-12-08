import { clamp, lerp, lerpColor, smoothstep, DEG } from './utils.js';
import { STEM_HEAD_BIAS } from './constants.js';

export const FlowerBase = {
  bloomPhases(bloom, config) {
    const c = config;
    const budStart = c.bud?.[0] ?? 0;
    const budPeak = c.bud?.[1] ?? 0.15;
    const budEnd = c.bud?.[2] ?? 0.62;
    const petalStart = c.petal?.[0] ?? 0.05;
    const petalEnd = c.petal?.[1] ?? 0.38;
    const openStart = c.open?.[0] ?? 0.02;
    const openEnd = c.open?.[1] ?? 0.95;
    const organStart = c.organ?.[0] ?? 0.38;
    const organEnd = c.organ?.[1] ?? 0.72;
    // Quick handover: the bud is gone by the time the petals are fully
    // there, instead of both showing half-transparent on top of each other
    const hand = petalStart + (petalEnd - petalStart) * 0.35;
    return {
      budFade: Math.min(1 - smoothstep(budPeak, budEnd, bloom), 1 - smoothstep(hand - 0.02, hand + 0.06, bloom)),
      budGrow: smoothstep(budStart, budPeak, bloom),
      petalFade: smoothstep(hand - 0.06, hand + 0.02, bloom),
      petalOpen: smoothstep(openStart, openEnd, bloom),
      organFade: smoothstep(organStart, organEnd, bloom),
    };
  },

  presortByLayer(items) {
    return [...items].sort((a, b) => a.layer - b.layer);
  },

  init(f, index, rng, layout, leafMin = 5, leafMax = 6) {
    f.index = index;
    f.rng = rng;
    f.layout = layout;
    f.swaySpeed = lerp(0.5, 1.2, rng());
    f.swayPhase = rng() * Math.PI * 2;
    f.faceBias = lerp(-0.08, 0.08, rng());
    f._stemAngle = 0;
    const leafCount = leafMin + Math.floor(rng() * (leafMax - leafMin + 1));
    f.leafSlots = [];
    for (let li = 0; li < leafCount; li++) {
      f.leafSlots.push({
        t: lerp(0.22, 0.78, li / Math.max(leafCount - 1, 1) + rng() * 0.06),
        side: rng() > 0.5 ? 1 : -1,
        len: lerp(0.85, 1.18, rng()),
        droop: lerp(0.12, 0.50, rng()),
      });
    }
  },

  linePoint(ax, ay, tx, ty, t) {
    return { x: ax + (tx - ax) * t, y: ay + (ty - ay) * t };
  },

  stemPoint(f, anchorX, anchorY, w, h, grow, swayRad) {
    const g = clamp(grow, 0, 1);
    const L = f.layout;
    const ax = anchorX + L.baseOff * w;
    const ay = anchorY;
    const tx = L.headX * w + swayRad * w * 4;
    const ty = clamp((L.headY + (f.headBias || STEM_HEAD_BIAS)) * h, 0, h);
    const pt = this.linePoint(ax, ay, tx, ty, g);
    const pt2 = this.linePoint(ax, ay, tx, ty, clamp(g - 0.02, 0, 1));
    f._stemAngle = Math.atan2(pt.y - pt2.y, pt.x - pt2.x) + Math.PI / 2;
    return { x: pt.x, y: pt.y, ax, ay, tx, ty, g };
  },

  drawStem(ctx, sp, stemW, stops) {
    if (sp.g <= 0.004) return;
    const s = stops || [
      [0, '#8a7050'], [0.18, '#6d8a48'], [0.55, '#4e7a38'], [1, '#5a9448'],
    ];
    const grad = ctx.createLinearGradient(sp.ax, sp.ay, sp.x, sp.y);
    for (const [t, c] of s) grad.addColorStop(t, c);
    ctx.strokeStyle = grad;
    ctx.lineWidth = lerp(stemW * 1.35, stemW * 0.48, sp.g);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sp.ax, sp.ay);
    ctx.lineTo(sp.x, sp.y);
    ctx.stroke();
  },

  drawLeaves(ctx, sp, flowerSize, f, palette) {
    if (sp.g < 0.10) return;
    const leafLen = flowerSize * (f.leafLenMul || 2.1);
    const leafW = flowerSize * (f.leafWMul || 0.28);
    const p = palette || ['#1e4a22', '#2d6230', '#3a7538', '#1e4a22'];
    for (const leaf of f.leafSlots) {
      const lt = leaf.t * sp.g;
      const lp = this.linePoint(sp.ax, sp.ay, sp.tx, sp.ty, lt);
      ctx.save();
      ctx.translate(lp.x, lp.y);
      ctx.rotate(f._stemAngle + (leaf.side || 0.35) * (0.65 + leaf.droop));
      const grad = ctx.createLinearGradient(-leafW, 0, leafW, 0);
      grad.addColorStop(0, p[0]);
      grad.addColorStop(0.35, p[1]);
      grad.addColorStop(0.65, p[2]);
      grad.addColorStop(1, p[3]);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(leafW * 0.85, -leafLen * 0.18, leafW * 0.55, -leafLen * 0.62, 0, -leafLen * leaf.len);
      ctx.bezierCurveTo(-leafW * 0.45, -leafLen * 0.55, -leafW * 0.7, -leafLen * 0.12, 0, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 50, 22, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(leafW * 0.08, -leafLen * 0.45, 0, -leafLen * leaf.len);
      ctx.stroke();
      ctx.restore();
    }
  },

  drawBroadLeaves(ctx, sp, flowerSize, f) {
    if (sp.g < 0.10) return;
    const leafLen = flowerSize * 2.4;
    const leafW = flowerSize * 0.55;
    for (const leaf of f.leafSlots) {
      const lt = leaf.t * sp.g;
      const lp = this.linePoint(sp.ax, sp.ay, sp.tx, sp.ty, lt);
      ctx.save();
      ctx.translate(lp.x, lp.y);
      ctx.rotate(f._stemAngle + leaf.side * 0.5);
      const grad = ctx.createLinearGradient(-leafW, 0, leafW, 0);
      grad.addColorStop(0, '#1a4020');
      grad.addColorStop(0.5, '#3a7538');
      grad.addColorStop(1, '#1a4020');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(leafW * 1.1, -leafLen * 0.12, leafW * 0.7, -leafLen * 0.55, 0, -leafLen);
      ctx.bezierCurveTo(-leafW * 0.7, -leafLen * 0.55, -leafW * 1.1, -leafLen * 0.12, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  },

  drawRidgedBud(ctx, bloom, sz, alpha, opts = {}) {
    const {
      height = 0.75, width = 0.24, baseColor = '#5a8a42', tipColor = '#9ed070',
      ridges = 5, tipMix = smoothstep(0.15, 0.55, bloom),
    } = opts;
    const bh = sz * lerp(height * 0.6, height, smoothstep(0, 0.5, bloom));
    const bw = sz * lerp(width * 0.85, width, smoothstep(0, 0.5, bloom));
    ctx.globalAlpha = alpha;
    const grad = ctx.createLinearGradient(0, bh * 0.3, 0, -bh);
    grad.addColorStop(0, baseColor);
    grad.addColorStop(0.4, lerpColor(baseColor, '#7aaa58', 0.5));
    grad.addColorStop(0.85, lerpColor('#8ec068', tipColor, tipMix));
    grad.addColorStop(1, lerpColor('#9ed070', tipColor, tipMix));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, bh * 0.15);
    ctx.bezierCurveTo(bw, bh * 0.05, bw * 0.85, -bh * 0.55, 0, -bh);
    ctx.bezierCurveTo(-bw * 0.85, -bh * 0.55, -bw, bh * 0.05, 0, bh * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(40, 70, 30, 0.35)';
    ctx.lineWidth = 0.8;
    const half = Math.floor(ridges / 2);
    for (let r = -half; r <= half; r++) {
      ctx.beginPath();
      ctx.moveTo(r * bw * 0.22, bh * 0.1);
      ctx.lineTo(r * bw * 0.12, -bh * 0.85);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },

  drawPetal(ctx, opts) {
    const {
      angle = 0, open = 1, sz, alpha = 1, length, width, spread = 0,
      curl = null, gradient, vein, speckles, depth = 'front', edgeStroke,
      shape = 'standard', ruffle = 0,
    } = opts;
    const depthMul = depth === 'back' ? 0.88 : 0.97;
    const petalScale = lerp(0.38, 1.0, smoothstep(0, 0.55, open));
    const L = (length ?? sz * 1.08) * petalScale;
    const W = (width ?? sz * 0.46) * petalScale;
    const curlAmt = curl !== null ? curl : open * open;
    const tipBack = curlAmt * L * 0.48;

    ctx.save();
    ctx.rotate(angle + spread);
    ctx.beginPath();

    if (shape === 'emarginate') {
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(W * 0.5, -L * 0.15, W * 0.35, -L * 0.55, W * 0.12, -L * 0.78);
      ctx.bezierCurveTo(W * 0.04, -L * 0.92, -W * 0.04, -L * 0.92, -W * 0.12, -L * 0.78);
      ctx.bezierCurveTo(-W * 0.35, -L * 0.55, -W * 0.5, -L * 0.15, 0, 4);
    } else if (shape === 'pointed') {
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(W * 0.4, -L * 0.2, W * 0.35, -L * 0.85, 0, -L);
      ctx.bezierCurveTo(-W * 0.35, -L * 0.85, -W * 0.4, -L * 0.2, 0, 4);
    } else if (shape === 'ruffled' && ruffle) {
      const r1 = ruffle[0] || 0;
      const r2 = ruffle[1] || 0;
      const r3 = ruffle[2] || 0;
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(W + r1, -L * 0.2, W * 0.6 + r2, -L * 0.7 + r3, 0, -L);
      ctx.bezierCurveTo(-W * 0.6 - r2, -L * 0.7 + r3, -W - r1, -L * 0.2, 0, 4);
    } else {
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(W * 0.32, -L * 0.04, W * 0.92, -L * 0.38, W * 0.12 + tipBack, -L * 0.86);
      ctx.bezierCurveTo(W * 0.04 + tipBack * 1.15, -L * 0.96, -W * 0.04 + tipBack * 0.9, -L * 0.94, 0, -L * 0.88);
      ctx.bezierCurveTo(W * 0.04 + tipBack * 0.9, -L * 0.94, -W * 0.04 + tipBack * 1.15, -L * 0.96, -W * 0.12 + tipBack, -L * 0.86);
      ctx.bezierCurveTo(-W * 0.92, -L * 0.38, -W * 0.32, -L * 0.04, 0, 4);
    }
    ctx.closePath();

    if (gradient) {
      if (gradient.type === 'radial') {
        const rg = ctx.createRadialGradient(0, gradient.cy ?? -L * 0.28, 0, 0, gradient.cy ?? -L * 0.28, L * (gradient.r ?? 0.95));
        for (const [t, c] of gradient.stops) rg.addColorStop(t, c);
        ctx.fillStyle = rg;
      } else {
        const lg = ctx.createLinearGradient(0, gradient.y0 ?? L * 0.1, 0, gradient.y1 ?? -L);
        for (const [t, c] of gradient.stops) lg.addColorStop(t, c);
        ctx.fillStyle = lg;
      }
    }

    ctx.globalAlpha = alpha;
    ctx.fill();
    if (depthMul < 0.95) {
      // Back petals are shaded darker rather than made see-through
      ctx.globalAlpha = alpha * (1 - depthMul);
      ctx.fillStyle = '#000';
      ctx.fill();
    }

    if (vein) {
      ctx.globalAlpha = alpha * (vein.alpha ?? 0.35);
      ctx.strokeStyle = vein.color ?? '#b81868';
      ctx.lineWidth = vein.width ?? sz * 0.014;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -L * lerp(vein.start ?? 0.15, vein.end ?? 0.62, open));
      ctx.stroke();
      if (vein.secondary) {
        ctx.globalAlpha = alpha * 0.18;
        ctx.strokeStyle = vein.secondary;
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(0, -L * 0.8);
        ctx.stroke();
      }
    }

    if (speckles?.length) {
      ctx.globalAlpha = alpha * smoothstep(0.18, 0.55, open) * 0.9;
      ctx.fillStyle = speckles.color ?? '#5c1428';
      for (const sp of speckles.items) {
        const px = sp.v * W * 0.55;
        const py = -L * sp.u * lerp(0.08, 0.55, open);
        if (py > -L * 0.06) continue;
        ctx.beginPath();
        ctx.ellipse(px, py, sp.r * sz * 2.2, sp.r * sz * 2.8, sp.v * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (edgeStroke) {
      ctx.globalAlpha = alpha * (edgeStroke.alpha ?? 0.25);
      ctx.strokeStyle = edgeStroke.color;
      ctx.lineWidth = edgeStroke.width ?? 0.6;
      ctx.stroke();
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  },

  drawStamenCluster(ctx, open, sz, opts = {}) {
    const {
      count = 6, splay = lerp(0.12, 0.72, open), sLen = sz * 0.52,
      filamentColor = '#c8a878', antherColor = '#c87820',
      antherHighlight = 'rgba(220, 180, 60, 0.55)',
      showPistil = true, pistilColor = '#6a9a50', pistilTip = '#8ec060',
      thin = false,
    } = opts;
    const sa = smoothstep(0.38, 0.72, open);
    if (sa <= 0.005) return;
    ctx.globalAlpha = sa;
    const filamentW = thin ? sz * 0.012 : sz * 0.022;
    const antherRx = thin ? sz * 0.035 : sz * 0.055;
    const antherRy = thin ? sz * 0.07 : sz * 0.11;

    for (let i = 0; i < count; i++) {
      const ang = (i * Math.PI * 2) / count + open * 0.2;
      const fx = Math.sin(ang) * sLen * splay;
      const fy = -Math.cos(ang) * sLen * splay - sz * 0.1;
      ctx.strokeStyle = filamentColor;
      ctx.lineWidth = filamentW;
      ctx.beginPath();
      ctx.moveTo(0, -sz * 0.05);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      ctx.fillStyle = antherColor;
      ctx.beginPath();
      ctx.ellipse(fx, fy - sz * 0.05, antherRx, antherRy, ang + 0.3, 0, Math.PI * 2);
      ctx.fill();
      if (antherHighlight) {
        ctx.fillStyle = antherHighlight;
        ctx.beginPath();
        ctx.ellipse(fx, fy - sz * 0.05, antherRx * 0.7, antherRy * 0.65, ang, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (showPistil) {
      const pLen = sz * (0.78 + open * 0.22);
      ctx.strokeStyle = pistilColor;
      ctx.lineWidth = sz * 0.028;
      ctx.beginPath();
      ctx.moveTo(0, -sz * 0.05);
      ctx.lineTo(0, -pLen);
      ctx.stroke();
      ctx.fillStyle = pistilTip;
      ctx.beginPath();
      ctx.ellipse(0, -pLen - sz * 0.02, sz * 0.04, sz * 0.065, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  drawCone(ctx, open, sz, alpha, opts = {}) {
    const {
      height = 0.55, width = 0.18, baseColor = '#f0a0b0', tipColor = '#ffd0d8',
      carpels = 40, carpelColor = '#e87898',
    } = opts;
    if (open <= 0.01 || alpha <= 0.01) return;
    const h = sz * height * open;
    const w = sz * width;
    ctx.globalAlpha = alpha * open;
    const grad = ctx.createLinearGradient(0, h * 0.3, 0, -h);
    grad.addColorStop(0, baseColor);
    grad.addColorStop(0.5, tipColor);
    grad.addColorStop(1, '#fff0f4');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.2);
    ctx.bezierCurveTo(w, h * 0.05, w * 0.6, -h * 0.7, 0, -h);
    ctx.bezierCurveTo(-w * 0.6, -h * 0.7, -w, h * 0.05, 0, h * 0.2);
    ctx.fill();

    for (let i = 0; i < carpels; i++) {
      const t = i / carpels;
      const cy = -h * lerp(0.15, 0.85, t);
      const cx = Math.sin(i * 2.1) * w * 0.35 * (1 - t * 0.5);
      ctx.fillStyle = carpelColor;
      ctx.beginPath();
      ctx.arc(cx, cy, sz * 0.018 * (1 - t * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  // Petal outline pointing up (−y) from the centre. tip: 'round' (optionally
  // ruffled with several bumps), 'notch' (cherry) or 'point'.
  petalPath(L, W, { tip = 'round', bumps = 1, ruffle = 0, seed = 0, waist = 0.9, spoon = 0 } = {}) {
    const p = new Path2D();
    p.moveTo(0, 0);
    if (tip === 'point') {
      p.bezierCurveTo(W * waist, -L * 0.15, W * 0.95, -L * 0.62, 0, -L);
      p.bezierCurveTo(-W * 0.95, -L * 0.62, -W * waist, -L * 0.15, 0, 0);
      return p;
    }
    // spoon > 0 narrows the base so the petal widens towards the tip
    const bw = W * waist * (1 - spoon * 0.7);
    const sx = W * 0.62;
    const ty = -L * 0.88;
    p.bezierCurveTo(bw, -L * 0.08, W * 1.04, -L * (0.6 + spoon * 0.12), sx, ty);
    if (tip === 'notch') {
      p.quadraticCurveTo(W * 0.4, -L * 1.03, W * 0.1, -L * 0.98);
      p.lineTo(0, -L * 0.9);
      p.lineTo(-W * 0.1, -L * 0.98);
      p.quadraticCurveTo(-W * 0.4, -L * 1.03, -sx, ty);
    } else {
      const dome = (x) => ty - L * 0.12 * (1 - (x / sx) ** 2);
      const n = Math.max(1, bumps);
      for (let k = 0; k < n; k++) {
        const x0 = sx - (2 * sx * k) / n;
        const x1 = sx - (2 * sx * (k + 1)) / n;
        const mid = (x0 + x1) / 2;
        const wob = n > 1 ? ruffle * (0.6 + 0.4 * Math.sin(seed * 3.1 + k * 2.3)) : 0;
        p.quadraticCurveTo(mid, dome(mid) - L * (n > 1 ? 0.07 + 0.07 * wob : 0.12), x1, dome(x1));
      }
    }
    p.bezierCurveTo(-W * 1.04, -L * (0.6 + spoon * 0.12), -bw, -L * 0.08, 0, 0);
    return p;
  },

  // Fill a petal path with a base→tip gradient and an optional fine outline
  fillPetal(ctx, path, L, [base, mid, tip], { edge = null, edgeAlpha = 0.3, edgeWidth = 0.7 } = {}) {
    const g = ctx.createLinearGradient(0, 0, 0, -L);
    g.addColorStop(0, base);
    g.addColorStop(0.55, mid);
    g.addColorStop(1, tip);
    ctx.fillStyle = g;
    ctx.fill(path);
    if (edge) {
      const a = ctx.globalAlpha;
      ctx.globalAlpha = a * edgeAlpha;
      ctx.strokeStyle = edge;
      ctx.lineWidth = edgeWidth;
      ctx.stroke(path);
      ctx.globalAlpha = a;
    }
  },

  // Fine lines from the base towards the tip, for veining
  petalVeins(ctx, L, W, color, alpha, count = 5, reach = 0.75) {
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(0.5, W * 0.03);
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const u = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      ctx.moveTo(u * W * 0.08, -L * 0.06);
      ctx.quadraticCurveTo(u * W * 0.45, -L * 0.4, u * W * 0.5, -L * reach);
    }
    ctx.stroke();
    ctx.globalAlpha = a;
  },

  // Points along a cubic Bézier, appended to `out`
  cubicPoints(p0, c1, c2, p3, n, out = []) {
    for (let i = out.length ? 1 : 0; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      out.push({
        x: u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p3.x,
        y: u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p3.y,
      });
    }
    return out;
  },

  // Cumulative lengths so a path can be revealed or sampled by fraction
  measure(pts) {
    const acc = [0];
    for (let i = 1; i < pts.length; i++) {
      acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    }
    return acc;
  },

  // Point and direction at a fraction of the path's length
  pointAt(pts, acc, frac) {
    const target = acc[acc.length - 1] * clamp(frac, 0, 1);
    let i = 1;
    while (i < acc.length - 1 && acc[i] < target) i++;
    const seg = acc[i] - acc[i - 1] || 1;
    const k = clamp((target - acc[i - 1]) / seg, 0, 1);
    const a = pts[i - 1];
    const b = pts[i];
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, angle: Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2 };
  },

  // Draw a path up to `frac` of its length, tapering from w0 to w1
  drawTaperedPath(ctx, pts, acc, frac, w0, w1, color) {
    const total = acc[acc.length - 1] * clamp(frac, 0, 1);
    if (total <= 0) return;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    for (let i = 1; i < pts.length && acc[i - 1] < total; i++) {
      const end = acc[i] <= total ? pts[i] : this.pointAt(pts, acc, total / acc[acc.length - 1]);
      ctx.lineWidth = lerp(w0, w1, acc[i - 1] / acc[acc.length - 1]);
      ctx.beginPath();
      ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }
  },

  // For side-on and two-sided flowers (tulip, iris, orchid, magnolia):
  // point the head along its stem instead of facing out from the bouquet
  drawAlongStem(ctx, f, x, y, t, h, drawFn) {
    const sz = this.headSize(f, h);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((f._stemAngle || 0) + Math.sin(t * f.swaySpeed + f.swayPhase) * 0.04);
    drawFn(ctx, sz);
    ctx.restore();
    return sz;
  },

  drawFlowerGlow(ctx, bloom, sz, rgb = [255, 255, 255]) {
    const intensity = smoothstep(0.08, 0.82, bloom);
    if (intensity < 0.01) return;
    const gy = sz * 0.06;
    const r = sz * 0.62;
    const [cr, cg, cb] = rgb;
    const glow = ctx.createRadialGradient(0, gy, r * 0.02, 0, gy, r);
    glow.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${0.4 * intensity})`);
    glow.addColorStop(0.35, `rgba(${cr}, ${cg}, ${cb}, ${0.2 * intensity})`);
    glow.addColorStop(0.65, `rgba(255, 252, 248, ${0.06 * intensity})`);
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, gy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  faceRotation(f, x, y, t, w, h, bouquetCX) {
    const sway = Math.sin(t * f.swaySpeed + f.swayPhase) * 0.45 * DEG;
    const L = f.layout;
    return Math.atan2(x - bouquetCX, -(y - h * 0.22)) + L.faceOff + f.faceBias + sway;
  },

  headSize(f, h) {
    return h * 0.050 * f.layout.scale * f.headScale;
  },

  drawFlowerFrame(ctx, f, x, y, bloom, t, w, h, bouquetCX, drawFn) {
    const face = this.faceRotation(f, x, y, t, w, h, bouquetCX);
    const sz = this.headSize(f, h);
    const L = f.layout;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(face);
    ctx.scale(1, 1 - Math.abs(L.tilt) * 0.22);
    ctx.rotate(L.tilt * 0.35);
    drawFn(ctx, bloom, sz);
    ctx.restore();
    return sz;
  },

  draw(ctx, f, anchorX, anchorY, w, h, grow, bloom, t, swayRad, stemW, bouquetCX) {
    const sp = f.stemPoint(anchorX, anchorY, w, h, grow, swayRad);
    const flowerSize = h * 0.048 * f.layout.scale;
    f.drawStem(ctx, sp, stemW);
    if (f.drawLeavesCustom) f.drawLeavesCustom(ctx, sp, flowerSize);
    else FlowerBase.drawLeaves(ctx, sp, flowerSize, f);
    if (f.drawStemExtras) f.drawStemExtras(ctx, sp, stemW, grow);
    if (sp.g > 0.04) f.drawFlower(ctx, sp.x, sp.y, bloom, t, w, h, bouquetCX);
    return sp;
  },
};
