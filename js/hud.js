
export const HUD = (() => {
  // Fingertip markers over the video; "d" hides them with the Controls panel
  let visible = true;

  function toggle() { visible = !visible; }
  function isVisible() { return visible; }

  function draw(ctx, state, w, h) {
    if (!visible) return;

    ctx.save();
    ctx.font = '12px monospace';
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
