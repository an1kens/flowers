import { Tracking } from './tracking.js';
import { togglePanel } from './picker.js';

// The always-visible Controls panel: how to play, live grow/bloom meters,
// buttons for each function (with their keyboard shortcut), and the full
// list of shortcuts.
export const Controls = (() => {
  const el = document.getElementById('controls');
  let onReset = () => {};
  let growBar;
  let bloomBar;
  let growVal;
  let bloomVal;
  let howto;
  let latchBtn;
  let swapBtn;
  let last = '';

  function build() {
    el.innerHTML = `
      <button class="panel-title" type="button"><span class="panel-label">Controls</span><span class="panel-current"></span></button>
      <p class="howto"></p>
      <div class="meter"><span>Grow</span><div class="meter-bar"><span data-bar="grow"></span></div><span class="meter-value" data-val="grow">0%</span></div>
      <div class="meter"><span>Bloom</span><div class="meter-bar"><span data-bar="bloom"></span></div><span class="meter-value" data-val="bloom">0%</span></div>
      <div class="actions">
        <button type="button" data-act="reset"><span>Fold back down</span><kbd>R</kbd></button>
        <button type="button" data-act="latch" aria-pressed="false"><span>Hold open</span><span class="state"></span><kbd>M</kbd></button>
        <button type="button" data-act="swap" aria-pressed="false"><span>Swap hands</span><span class="state"></span><kbd>H</kbd></button>
      </div>
      <dl class="keys">
        <dt><kbd>Tab</kbd></dt><dd>next flower</dd>
        <dt><kbd>1</kbd>–<kbd>9</kbd></dt><dd>pick a flower</dd>
        <dt><kbd>0</kbd></dt><dd>Garden</dd>
        <dt><kbd>↑</kbd><kbd>↓</kbd></dt><dd>grow / shrink</dd>
        <dt><kbd>←</kbd><kbd>→</kbd></dt><dd>close / bloom</dd>
        <dt><kbd>[</kbd><kbd>]</kbd></dt><dd>bloom sensitivity</dd>
        <dt><kbd>D</kbd></dt><dd>hide this panel</dd>
      </dl>`;
    el.querySelector('.panel-title').addEventListener('click', () => togglePanel(el));
    growBar = el.querySelector('[data-bar="grow"]');
    bloomBar = el.querySelector('[data-bar="bloom"]');
    growVal = el.querySelector('[data-val="grow"]');
    bloomVal = el.querySelector('[data-val="bloom"]');
    howto = el.querySelector('.howto');
    latchBtn = el.querySelector('[data-act="latch"]');
    swapBtn = el.querySelector('[data-act="swap"]');
    el.querySelector('[data-act="reset"]').addEventListener('click', () => onReset());
    latchBtn.addEventListener('click', () => { Tracking.toggleMode(); sync(); });
    swapBtn.addEventListener('click', () => { Tracking.toggleSwap(); sync(); });
    sync();
  }

  // Reflect the toggles' current state on their buttons
  function sync() {
    const latched = Tracking.getMode() === 'LATCH';
    latchBtn.setAttribute('aria-pressed', String(latched));
    latchBtn.querySelector('.state').textContent = latched ? 'on' : 'off';
    const swapped = Tracking.isSwapped();
    swapBtn.setAttribute('aria-pressed', String(swapped));
    swapBtn.querySelector('.state').textContent = swapped ? 'R grows' : 'L grows';
  }

  function update(state, howtoText) {
    const g = Math.round(state.grow * 100);
    const b = Math.round(state.bloom * 100);
    const key = `${g}|${b}|${howtoText}`;
    if (key === last) return;
    last = key;
    growBar.style.width = `${g}%`;
    bloomBar.style.width = `${b}%`;
    growVal.textContent = `${g}%`;
    bloomVal.textContent = `${b}%`;
    el.querySelector('.panel-current').textContent = `${g}% · ${b}%`;
    if (howto.textContent !== howtoText) howto.textContent = howtoText;
  }

  function toggle() { el.classList.toggle('hidden'); }

  function init(resetFn) {
    onReset = resetFn;
    build();
  }

  return { init, update, sync, toggle };
})();
