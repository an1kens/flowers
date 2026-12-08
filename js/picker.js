import { KEY_SPECIES, CYCLE_MODES, STORAGE_KEY } from './constants.js';
import { Bouquet } from './bouquet.js';
import { SPECIES } from './species/registry.js';

export const Picker = (() => {
  const el = document.getElementById('picker');
  const PICKER_ORDER = ['lily', 'iris', 'cherry', 'tulip', 'rose', 'peony', 'dahlia', 'magnolia', 'sunflower', 'orchid'];

  function build() {
    el.innerHTML = '<div class="picker-title"><span class="picker-label">Choose flower</span><span class="picker-current"></span></div>';
    // On small screens the list folds away; tapping the title opens it
    el.querySelector('.picker-title').addEventListener('click', () => el.classList.toggle('open'));
    for (const id of PICKER_ORDER) {
      const spec = SPECIES[id];
      const item = document.createElement('div');
      item.className = 'picker-item';
      item.dataset.mode = id;
      item.innerHTML = `<span>${spec.label}</span><span class="dot"></span>`;
      item.addEventListener('click', () => select(id));
      el.appendChild(item);
    }
    const div = document.createElement('div');
    div.className = 'picker-divider';
    el.appendChild(div);
    const garden = document.createElement('div');
    garden.className = 'picker-item';
    garden.dataset.mode = 'garden';
    garden.innerHTML = '<span>Garden (all)</span><span class="dot"></span>';
    garden.addEventListener('click', () => select('garden'));
    el.appendChild(garden);
  }

  function select(mode) {
    Bouquet.setMode(mode);
    updateActive();
    el.classList.remove('open');
  }

  function updateActive() {
    const mode = Bouquet.getMode();
    for (const item of el.querySelectorAll('.picker-item')) {
      item.classList.toggle('active', item.dataset.mode === mode);
    }
    el.querySelector('.picker-current').textContent =
      mode === 'garden' ? 'Garden (all)' : (SPECIES[mode]?.label || mode);
  }

  function loadSaved() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && (SPECIES[saved] || saved === 'garden')) {
        Bouquet.setMode(saved);
      }
    } catch (_) {}
    updateActive();
  }

  function setFaded(faded) {
    el.classList.toggle('faded', faded);
  }

  function cycleMode() {
    const mode = Bouquet.getMode();
    const idx = CYCLE_MODES.indexOf(mode);
    const next = CYCLE_MODES[(idx + 1) % CYCLE_MODES.length];
    select(next);
  }

  function selectByKey(key) {
    if (key >= '1' && key <= '9') {
      const idx = parseInt(key, 10) - 1;
      if (KEY_SPECIES[idx]) select(KEY_SPECIES[idx]);
    } else if (key === '0') {
      select('garden');
    }
  }

  function init() {
    build();
    loadSaved();
  }

  return { init, select, cycleMode, selectByKey, setFaded, updateActive };
})();
