// Station 5: L'addestramento / Training — Loss Functions & Reinforcement Learning (2 tabs):
//   1. Rischi e scelte / Stakes & Loss (3 randomized rounds of 4/4 — must pass all 3 to unlock Tab 2!)
//   2. Robot pastore / Sheepdog (RL Penalty Tuning, 9 levels)
import { RL_LEVELS } from './rl.js';
import { STAKES_ROUNDS } from './stakes.js';

export const HERD_LEVELS_VERSION = 4;

export const HERD_OPTIONS = {
  stakes: { id: 'stakes', label: '1. Rischi e scelte', labelEn: '1. Stakes & Loss', levels: STAKES_ROUNDS },
  rl: { id: 'rl', label: '2. Robot pastore', labelEn: '2. Sheepdog', levels: RL_LEVELS },
};

export const HERD_OPTION_IDS = ['stakes', 'rl'];
export const HERD_LEVELS = RL_LEVELS;
