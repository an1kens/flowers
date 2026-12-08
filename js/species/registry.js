import { Lily } from './lily.js';
import { Iris } from './iris.js';
import { CherryBlossom } from './cherry.js';
import { Tulip } from './tulip.js';
import { Rose } from './rose.js';
import { Peony } from './peony.js';
import { Dahlia } from './dahlia.js';
import { Magnolia } from './magnolia.js';
import { Sunflower } from './sunflower.js';
import { Orchid } from './orchid.js';

export const SPECIES = {
  lily:      { id: 'lily',      label: 'Lily',           Class: Lily,          headScale: 1.28, particle: '#f0c0d8' },
  iris:      { id: 'iris',      label: 'Iris',           Class: Iris,          headScale: 1.15, particle: '#c8a0e8' },
  cherry:    { id: 'cherry',    label: 'Cherry Blossom', Class: CherryBlossom, headScale: 0.95, particle: '#f8c8d8', stems: 7 },
  tulip:     { id: 'tulip',     label: 'Tulip',          Class: Tulip,         headScale: 1.05, particle: '#f0a0a0' },
  rose:      { id: 'rose',      label: 'Rose',           Class: Rose,          headScale: 1.15, particle: '#f0a0b0' },
  peony:     { id: 'peony',     label: 'Peony',          Class: Peony,         headScale: 1.5, particle: '#f8c0d0' },
  dahlia:    { id: 'dahlia',    label: 'Dahlia',         Class: Dahlia,        headScale: 1.1, particle: '#f0a0c0' },
  magnolia:  { id: 'magnolia',  label: 'Magnolia',       Class: Magnolia,      headScale: 1.2, particle: '#fff0e8' },
  sunflower: { id: 'sunflower', label: 'Sunflower',      Class: Sunflower,     headScale: 1.40, particle: '#f0d060' },
  orchid:    { id: 'orchid',    label: 'Orchid',         Class: Orchid,        headScale: 1.0, particle: '#e8c0e8', stems: 6 },
};

export function createFlower(speciesId, index, rng, layout) {
  const spec = SPECIES[speciesId] || SPECIES.lily;
  return new spec.Class(index, rng, layout);
}
