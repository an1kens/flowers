export const BOUQUET_SCALE = 0.86;
export const STEM_HEAD_BIAS = 0.07;
export const STORAGE_KEY = 'flora-garden-mode';

export const BOUQUET_FAN = [
  { headX: 0.50, headY: 0.38, baseOff: -0.052, cpX: 0.46, cpY: 0.88, scale: 0.74, tilt: -0.34, faceOff: 0.30 },
  { headX: 0.54, headY: 0.33, baseOff: -0.044, cpX: 0.50, cpY: 0.82, scale: 0.82, tilt: -0.28, faceOff: 0.22 },
  { headX: 0.57, headY: 0.36, baseOff: -0.040, cpX: 0.53, cpY: 0.86, scale: 0.78, tilt: -0.24, faceOff: 0.26 },
  { headX: 0.61, headY: 0.30, baseOff: -0.032, cpX: 0.58, cpY: 0.76, scale: 0.88, tilt: -0.14, faceOff: 0.12 },
  { headX: 0.65, headY: 0.32, baseOff: -0.024, cpX: 0.62, cpY: 0.78, scale: 0.86, tilt: -0.10, faceOff: 0.08 },
  { headX: 0.69, headY: 0.28, baseOff: -0.012, cpX: 0.67, cpY: 0.72, scale: 0.96, tilt: -0.05, faceOff: 0.03 },
  { headX: 0.72, headY: 0.29, baseOff: 0.000, cpX: 0.70, cpY: 0.73, scale: 1.00, tilt: 0.00, faceOff: 0.00 },
  { headX: 0.75, headY: 0.28, baseOff: 0.008, cpX: 0.73, cpY: 0.72, scale: 0.96, tilt: 0.05, faceOff: -0.03 },
  { headX: 0.79, headY: 0.30, baseOff: 0.018, cpX: 0.77, cpY: 0.76, scale: 0.88, tilt: 0.12, faceOff: -0.10 },
  { headX: 0.83, headY: 0.33, baseOff: 0.028, cpX: 0.81, cpY: 0.82, scale: 0.82, tilt: 0.22, faceOff: -0.18 },
  { headX: 0.87, headY: 0.36, baseOff: 0.038, cpX: 0.85, cpY: 0.86, scale: 0.74, tilt: 0.30, faceOff: -0.26 },
  { headX: 0.62, headY: 0.31, baseOff: -0.020, cpX: 0.60, cpY: 0.74, scale: 0.72, tilt: 0.16, faceOff: -0.08 },
  { headX: 0.70, headY: 0.30, baseOff: -0.006, cpX: 0.68, cpY: 0.73, scale: 0.74, tilt: 0.06, faceOff: -0.02 },
  { headX: 0.78, headY: 0.31, baseOff: 0.010, cpX: 0.76, cpY: 0.74, scale: 0.72, tilt: -0.10, faceOff: 0.06 },
  { headX: 0.85, headY: 0.32, baseOff: 0.026, cpX: 0.83, cpY: 0.75, scale: 0.70, tilt: 0.20, faceOff: -0.14 },
];

export const GARDEN_SLOTS = [
  { species: 'lily', ...BOUQUET_FAN[0] },
  { species: 'iris', ...BOUQUET_FAN[1] },
  { species: 'cherry', ...BOUQUET_FAN[2] },
  { species: 'tulip', ...BOUQUET_FAN[3] },
  { species: 'rose', ...BOUQUET_FAN[4] },
  { species: 'peony', ...BOUQUET_FAN[5] },
  { species: 'dahlia', ...BOUQUET_FAN[6] },
  { species: 'magnolia', ...BOUQUET_FAN[7] },
  { species: 'sunflower', ...BOUQUET_FAN[8] },
  { species: 'lily', ...BOUQUET_FAN[9] },
  { species: 'iris', ...BOUQUET_FAN[10] },
  { species: 'rose', ...BOUQUET_FAN[11] },
  { species: 'orchid', ...BOUQUET_FAN[12] },
  { species: 'iris', ...BOUQUET_FAN[13] },
  { species: 'rose', ...BOUQUET_FAN[14] },
];

export const KEY_SPECIES = ['lily', 'iris', 'cherry', 'tulip', 'rose', 'peony', 'dahlia', 'magnolia', 'sunflower'];
export const CYCLE_MODES = [...KEY_SPECIES, 'orchid', 'garden'];
