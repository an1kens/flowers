import { KEY_SPECIES, CYCLE_MODES, STORAGE_KEY } from './constants.js';
import { Bouquet } from './bouquet.js';
import { SPECIES } from './species/registry.js';

// Only one panel open at a time in the small-screen bottom bar
export function togglePanel(panel) {
  const open = !panel.classList.contains('open');
  document.querySelectorAll('.panel.open').forEach((p) => p.classList.remove('open'));
  panel.classList.toggle('open', open);
}

export const Picker = (() => {
  const el = document.getElementById('picker');
  const PICKER_ORDER = ['lily', 'iris', 'cherry', 'tulip', 'rose', 'peony', 'dahlia', 'magnolia', 'sunflower', 'orchid'];

  function build() {
    el.innerHTML = '<button class="panel-title" type="button"><span class="panel-label">Flower</span><span class="panel-current"></span></button><div class="picker-list"></div>';
    // On small screens the panel is a chip; tapping the title opens it
    el.querySelector('.panel-title').addEventListener('click', () => togglePanel(el));
    const list = el.querySelector('.picker-list');
    const add = (id, label, extra = '') => {
      const item = document.createElement('div');
      item.className = `picker-item ${extra}`;
      item.dataset.mode = id;
      item.innerHTML = `<span>${label}</span><span class="dot"></span>`;
      item.addEventListener('click', () => select(id));
      list.appendChild(item);
    };
    for (const id of PICKER_ORDER) add(id, SPECIES[id].label);
    add('garden', 'Garden (all)', 'garden');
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
    el.querySelector('.panel-current').textContent =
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
    el.parentElement.classList.toggle('faded', faded);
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
