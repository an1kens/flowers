import { clamp, dist2d } from './utils.js';

export const Tracking = (() => {
  const SMOOTH = 0.12;
  const PINCHED = 0.04;
  const state = {
    grow: 0,
    bloom: 0,
    targetGrow: 0,
    targetBloom: 0,
    hands: [],
    lastHandTime: 0,
  };

  const pinchCfg = { growOpen: 0.88, bloomOpen: 1.32, bloomCurve: 1.3 };

  let swapHands = false;
  let mode = 'DIRECT';
  let handsReady = false;
  let resetting = false;

  function computePinch(landmarks, openMax) {
    const pinchDist = dist2d(landmarks[4], landmarks[8]);
    const scale = dist2d(landmarks[0], landmarks[9]);
    if (scale < 0.001) return 0;
    const ratio = pinchDist / scale;
    return clamp((ratio - PINCHED) / (openMax - PINCHED), 0, 1);
  }

  function mapBloom(raw) {
    return Math.pow(raw, pinchCfg.bloomCurve);
  }

  function adjustBloomRange(delta) {
    pinchCfg.bloomOpen = clamp(pinchCfg.bloomOpen + delta, 0.95, 1.75);
  }

  function getBloomOpen() { return pinchCfg.bloomOpen; }

  function resolveLabel(label) {
    return label === 'Left' ? 'Right' : 'Left';
  }

  function onResults(results) {
    handsReady = true;
    const detected = [];

    if (results.multiHandLandmarks && results.multiHandedness) {
      for (let i = 0; i < results.multiHandLandmarks.length; i++) {
        const landmarks = results.multiHandLandmarks[i];
        const label = results.multiHandedness[i]?.label ?? 'Right';
        const side = resolveLabel(label);
        detected.push({
          label: side,
          pinch: computePinch(landmarks, pinchCfg.growOpen),
          pinchBloom: computePinch(landmarks, pinchCfg.bloomOpen),
          thumb: { x: 1 - landmarks[4].x, y: landmarks[4].y },
          index: { x: 1 - landmarks[8].x, y: landmarks[8].y },
          wrist: { x: 1 - landmarks[0].x, y: landmarks[0].y },
        });
      }
    }

    state.hands = detected;
    if (detected.length > 0) state.lastHandTime = performance.now();
    if (resetting) return;

    const growHand = swapHands ? 'Right' : 'Left';
    const bloomHand = swapHands ? 'Left' : 'Right';
    const growH = detected.find(h => h.label === growHand);
    const bloomH = detected.find(h => h.label === bloomHand);
    if (growH) state.targetGrow = growH.pinch;
    if (bloomH) state.targetBloom = mapBloom(bloomH.pinchBloom);
  }

  function update() {
    const apply = (current, target) => {
      if (mode === 'LATCH') {
        if (target > current) return current + (target - current) * SMOOTH;
        return current;
      }
      return current + (target - current) * SMOOTH;
    };
    state.grow = apply(state.grow, state.targetGrow);
    state.bloom = apply(state.bloom, state.targetBloom);
  }

  function setMode(m) { mode = m; }
  function toggleMode() { mode = mode === 'DIRECT' ? 'LATCH' : 'DIRECT'; }
  function toggleSwap() { swapHands = !swapHands; }
  function getMode() { return mode; }
  function isSwapped() { return swapHands; }
  function isReady() { return handsReady; }

  function resetTargets() {
    resetting = true;
    state.targetGrow = 0;
    state.targetBloom = 0;
  }

  function endReset() { resetting = false; }
  function isResetting() { return resetting; }

  function getSwayTargetX() {
    const center = 0.68;
    const { hands } = state;
    if (hands.length === 0) return center;
    let x;
    const left = hands.find(h => h.label === 'Left');
    const right = hands.find(h => h.label === 'Right');
    if (left && right) x = (left.wrist.x + right.wrist.x) * 0.5;
    else x = hands[0].wrist.x;
    const influence = 0.18;
    return center + clamp(x - center, -0.07, 0.07) * influence;
  }

  return {
    state, onResults, update, setMode, toggleMode, toggleSwap,
    getMode, isSwapped, isReady, resetTargets, endReset, isResetting, getSwayTargetX,
    adjustBloomRange, getBloomOpen,
  };
})();
