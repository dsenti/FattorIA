// Minigame 4: Il pascolo — metadata for the 3 playable prototype options.
// Once Dominik picks the winner, the other two options can be removed cleanly.
import { BIAS_LEVELS } from './bias.js';
import { RL_LEVELS } from './rl.js';
import { ANOMALY_LEVELS } from './anomaly.js';

export const HERD_LEVELS_VERSION = 2;

export const HERD_OPTIONS = {
  bias: { id: 'bias', label: '1. Lupo o pecora', short: 'Bias dati', levels: BIAS_LEVELS },
  rl: { id: 'rl', label: '2. Addestra il cane', short: 'Rinforzo', levels: RL_LEVELS },
  anomaly: { id: 'anomaly', label: '3. Gregge misterioso', short: 'Anomalie', levels: ANOMALY_LEVELS },
};

export const HERD_OPTION_IDS = ['bias', 'rl', 'anomaly'];
// Backwards-compatible default export list
export const HERD_LEVELS = BIAS_LEVELS;
