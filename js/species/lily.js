import { lerp, lerpColor, smoothstep, DEG } from '../utils.js';
import { FlowerBase } from '../flower-base.js';

const BLOOM_CFG = { bud: [0, 0.12, 0.62], petal: [0.05, 0.38], open: [0.02, 0.95], organ: [0.38, 0.72] };

export class Lily {
  constructor(index, rng, layout) {
    this.headScale = 1.28;
    this.speciesId = 'lily';
    FlowerBase.init(this, index, rng, layout);
    this.speckles = [];
    for (let t = 0; t < 22; t++) {
      this.speckles.push({
        u: lerp(0.08, 0.42, rng()),
        v: lerp(-0.22, 0.22, rng()),
        r: lerp(0.004, 0.012, rng()),
      });
    }
  }

  stemPoint(a, b, w, h, g, s) { return FlowerBase.stemPoint(this, a, b, w, h, g, s); }
  drawStem(ctx, sp, stemW) { FlowerBase.drawStem(ctx, sp, stemW); }

  drawFlower(ctx, x, y, bloom, t, w, h, bouquetCX) {
    return FlowerBase.drawFlowerFrame(ctx, this, x, y, bloom, t, w, h, bouquetCX, (ctx, bloom, sz) => {
      const ph = FlowerBase.bloomPhases(bloom, BLOOM_CFG);
      FlowerBase.drawFlowerGlow(ctx, bloom, sz, [255, 220, 240]);
      const greenMix = 1 - smoothstep(0.06, 0.42, ph.petalOpen);

      if (ph.budFade > 0.004) {
        FlowerBase.drawRidgedBud(ctx, bloom, sz * lerp(1.0, 0.42, smoothstep(0.12, 0.58, bloom)), ph.budFade, {
          tipColor: '#e878a8', tipMix: smoothstep(0.15, 0.55, bloom),
        });
      }

      if (ph.petalFade > 0.004) {
        for (let i = 0; i < 6; i++) {
          const back = i === 3 || i === 4;
          const spread = lerp(4, 58, ph.petalOpen) * DEG;
          FlowerBase.drawPetal(ctx, {
            angle: (i * Math.PI * 2) / 6,
            open: ph.petalOpen,
            sz,
            alpha: ph.petalFade,
            spread,
            // A gentle curl; the full curl folds the tip outline over itself
            // and leaves thin stray slivers past the petal edges
            curl: ph.petalOpen * 0.35,
            depth: back ? 'back' : 'front',
            gradient: {
              type: 'radial',
              stops: [
                [0, lerpColor('#4a7a38', '#c4126a', 1 - greenMix * 0.85)],
                [0.22, lerpColor('#6a9a48', '#d4207a', 1 - greenMix * 0.75)],
                [0.45, lerpColor('#8aba68', '#e85898', 1 - greenMix * 0.55)],
                [0.68, lerpColor('#b0c890', '#f4a0c0', 1 - greenMix * 0.3)],
                [0.88, '#fce0ec'],
                [1, '#fff8fa'],
              ],
            },
            vein: { color: '#b81868', secondary: '#d888a8' },
            speckles: { items: this.speckles, color: '#5c1428' },
          });
        }
        FlowerBase.drawStamenCluster(ctx, ph.petalOpen, sz);
      }
    });
  }

  draw(ctx, a, b, w, h, g, bl, t, s, sw, cx) {
    return FlowerBase.draw(ctx, this, a, b, w, h, g, bl, t, s, sw, cx);
  }
}
