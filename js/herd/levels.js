// Station 5: Il pascolo — Loss Functions & Optimization (3 tabs):
//   1. Robot pastore (RL Penalty Intro)
//   2. Soglia e rischi (Asymmetric Loss & Over/Under-Prediction)
//   3. Serra intelligente (Multi-Factor Greenhouse Optimization + Upgrades)
import { RL_LEVELS } from './rl.js';
import { STAKES_LEVELS } from './stakes.js';
import { GH_LEVELS } from './greenhouse.js';

export const HERD_LEVELS_VERSION = 3;

export const HERD_OPTIONS = {
  rl: { id: 'rl', label: '1. Robot pastore', labelEn: '1. Sheepdog', levels: RL_LEVELS },
  stakes: { id: 'stakes', label: '2. Soglia e rischi', labelEn: '2. Stakes', levels: STAKES_LEVELS },
  greenhouse: { id: 'greenhouse', label: '3. Serra IA', labelEn: '3. Greenhouse', levels: GH_LEVELS },
};

export const HERD_OPTION_IDS = ['rl', 'stakes', 'greenhouse'];
export const HERD_LEVELS = RL_LEVELS;
