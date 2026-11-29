// Minigame 4: Il pascolo — metadata for its playable options.
// (Il gregge misterioso moved to La radura right next to Il bosco!)
import { BIAS_LEVELS } from './bias.js';
import { RL_LEVELS } from './rl.js';

export const HERD_LEVELS_VERSION = 2;

export const HERD_OPTIONS = {
  bias: { id: 'bias', label: '1. Lupo o pecora', short: 'Bias dati', levels: BIAS_LEVELS },
  rl: { id: 'rl', label: '2. Robot pastore', short: 'Rinforzo', levels: RL_LEVELS },
};

export const HERD_OPTION_IDS = ['bias', 'rl'];
// Backwards-compatible default export list
export const HERD_LEVELS = BIAS_LEVELS;
