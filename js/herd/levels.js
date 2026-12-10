// Station 5: Il pascolo — Loss Functions (2 tabs):
//   1. Robot pastore (RL Penalty Intro)
//   2. Soglia e rischi (Illustrated Asymmetric Loss Choice)
import { RL_LEVELS } from './rl.js';
import { STAKES_LEVELS } from './stakes.js';

export const HERD_LEVELS_VERSION = 3;

export const HERD_OPTIONS = {
  rl: { id: 'rl', label: '1. Robot pastore', labelEn: '1. Sheepdog', levels: RL_LEVELS },
  stakes: { id: 'stakes', label: '2. Soglia e rischi', labelEn: '2. Stakes & Loss', levels: STAKES_LEVELS },
};

export const HERD_OPTION_IDS = ['rl', 'stakes'];
export const HERD_LEVELS = RL_LEVELS;
