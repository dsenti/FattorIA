// Minigame "Il bosco" — metadata for the 3 playable prototype options.
// Once Dominik picks the winner, the other two options can be removed cleanly.
import { KNN_LEVELS } from './knn.js';
import { TRUFFLE_LEVELS } from './truffle.js';
import { NET_LEVELS } from './net.js';

export const FOREST_VERSION = 2;

export const FOREST_OPTIONS = {
  knn: { id: 'knn', label: '1. Guida KNN', short: 'KNN', levels: KNN_LEVELS },
  truffle: { id: 'truffle', label: '2. Cane da tartufi', short: 'Tartufi RL', levels: TRUFFLE_LEVELS },
  net: { id: 'net', label: '3. Rete neurale', short: 'Neuroni', levels: NET_LEVELS },
};

export const FOREST_OPTION_IDS = ['knn', 'truffle', 'net'];
export const FOREST_LEVELS = KNN_LEVELS;
