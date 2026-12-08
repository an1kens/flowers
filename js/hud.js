import { Tracking } from './tracking.js';
import { Bouquet } from './bouquet.js';
import { SPECIES } from './species/registry.js';

export const HUD = (() => {
  let visible = false; // debug readout; press "d" to show

  function toggle() { visible = !visible; }
  function isVisible() { return visible; }

  function draw(ctx, state, w, h) {
    if (!visible) return;

    ctx.save();
    ctx.font = '12px monospace';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    const mode = Tracking.getMode();
    const flowerMode = Bouquet.getMode();
    const flowerLabel = flowerMode === 'garden' ? 'Garden' : (SPECIES[flowerMode]?.label || flowerMode);
    ctx.fillText(
      `flower: ${flowerLabel}   grow ${state.grow.toFixed(2)}   bloom ${state.bloom.toFixed(2)}   pinch: ${mode}`,
      16, 24
    );
    ctx.fillText(
      `Tab cycle · 1–9 pick · 0 garden · [m] latch [r] reset [h] swap [d] hud [ ] bloom −/+`,
      16, 40
    );

    for (const hand of state.hands) {
      const tx = hand.thumb.x * w;
      const ty = hand.thumb.y * h;
      const ix = hand.index.x * w;
      const iy = hand.index.y * h;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.arc(tx, ty, 4, 0, Math.PI * 2);
      ctx.arc(ix, iy, 4, 0, Math.PI * 2);
      ctx.fill();

      const mx = (tx + ix) * 0.5;
      const my = (ty + iy) * 0.5 - 14;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText(`${hand.pinchBloom.toFixed(2)}`, mx - 14, my);
    }
    ctx.restore();
  }

  return { draw, toggle, isVisible };
})();
