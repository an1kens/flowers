import { lerp, lerpColor, smoothstep } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

const BLOOM_CFG = { bud: [0, 0.10, 0.25], petal: [0.10, 0.35], open: [0.10, 0.95], organ: [0.55, 0.85] };

export class Peony {
  constructor(index, rng, layout) {
    this.headScale = 1.20;
    this.speciesId = 'peony';
    FlowerBase.init(this, index, rng, layout);
    const petals = [];
    const layerCounts = [8, 7, 7, 8];
    let idx = 0;
    for (let layer = 0; layer < 4; layer++) {
      for (let i = 0; i < layerCounts[layer]; i++) {
        petals.push({
          ang: (i / layerCounts[layer]) * Math.PI * 2 + rng() * 0.3 + layer * 0.15,
          layer,
          jitter: lerp(-0.15, 0.15, rng()),
          size: lerp(layer === 0 ? 1.0 : 0.7, layer === 3 ? 0.55 : 0.85, rng()),
          ruffle: [rng() * 0.04 - 0.02, rng() * 0.06 - 0.03, rng() * 0.04 - 0.02],
        });
        idx++;
      }
    }
    this.petals = FlowerBase.presortByLayer(petals);
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }

  drawBractBud(ctx, sz, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    for (let b = 0; b < 3; b++) {
      const s = 1 - b * 0.15;
      ctx.fillStyle = b === 0 ? '#4a7a38' : b === 1 ? '#5a8a42' : '#6a9a48';
      ctx.beginPath();
      ctx.ellipse(0, 0, sz * 0.28 * s, sz * 0.38 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    return FlowerBase.drawFlowerFrame(ctx, this, x, y, bloom, t, w, h, bouquetCX, (ctx, bloom, sz) => {
      const ph = FlowerBase.bloomPhases(bloom, BLOOM_CFG);
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [255, 200, 220]);

      if (ph.budFade > 0.01) this.drawBractBud(ctx, sz, ph.budFade);

      for (const p of this.petals) {
        const layerOpen = smoothstep(0.10 + p.layer * 0.18, 0.45 + p.layer * 0.18, bloom);
        if (layerOpen <= 0.01) continue;
        const L = sz * lerp(0.28, 0.38, p.layer / 3) * p.size * layerOpen;
        const W = sz * lerp(0.22, 0.16, p.layer / 3);
        const baseColor = lerpColor('#fff0f4', '#e06080', p.layer / 3);
        const tipColor = lerpColor('#f8d0d8', '#fff0f4', p.layer / 3);
        FlowerBase.drawPetal(ctx, {
          angle: p.ang + p.jitter * layerOpen,
          open: layerOpen,
          sz,
          alpha: ph.petalFade * layerOpen,
          length: L,
          width: W,
          curl: p.layer > 1 ? layerOpen * 0.35 : layerOpen * 0.1,
          shape: 'ruffled',
          ruffle: p.ruffle.map(v => v * sz),
          depth: p.layer < 2 ? 'back' : 'front',
          gradient: {
            type: 'linear',
            y0: 0,
            y1: -L,
            stops: [[0, baseColor], [0.5, lerpColor(baseColor, tipColor, 0.5)], [1, tipColor]],
          },
        });
      }

      if (ph.organFade > 0.01) {
        FlowerBase.drawCone(ctx, ph.organFade, sz, ph.organFade, {
          height: 0.35, width: 0.14, baseColor: '#ffd0d8', tipColor: '#fff0f4',
          carpels: 35, carpelColor: '#f0c060',
        });
      }
    });
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
