// Il pascolo — Opzione 2: "Robot pastore" (Reinforcement Learning / Q-learning, 9 levels).
// The player trains a cute autonomous farm robot leading a lost sheep on a leash back home
// to the herd in the barn (ovile), configuring mud & wolf penalties, curiosity, and guide flags!
import { CONFIG } from '../config.js';
import { fitPixelCanvas } from '../pixel.js';
import { withPixels, spriteImgHTML } from '../weighing/sprites.js';
import { drawDetailedWolf, drawPolicyArrow, drawRockTile, drawGuideFlag, drawConnectedPuddles, drawCuriosityAura, drawFloatingPopups, drawRobotWithSheep, drawBarnWithHerd, drawFailBadge } from './art.js';
import { tr, isEn, HERD_RL_EN } from '../i18n.js';

export const RL_HELP =
  '<h2>Il pascolo · Opzione 2: Robot pastore</h2>' +
  '<p>Un piccolo <b>robot agricolo</b> deve riportare a casa la <b>pecora smarrita</b> fino all\'<b>ovile</b> prima che si scarichi la <b>batteria</b>!</p>' +
  '<p>Imposta le <b>penalità</b> (fango e lupi), la <b>curiosità</b> e nei livelli avanzati pianta <b>segnali guida</b>. Attenzione: punire troppo il fango può far fare giri troppo lunghi e scaricare la batteria, mentre arrivare sporco costa una <b>penalità pulizia</b>!</p>' +
  '<p>Premi <b>Addestra</b> per vedere le frecce imparare, poi premi <b>Prova</b>!</p>';

export function rlHelpHTML() {
  return tr(
    RL_HELP,
    '<h2>The Pasture · Option 2: Sheepdog Robot</h2>' +
    '<p>A little <b>farm robot</b> has to guide a <b>lost sheep</b> back to the <b>barn</b> before its <b>battery</b> runs out!</p>' +
    '<p>Adjust <b>penalties</b> (mud and wolves), <b>curiosity</b>, and in later levels plant <b>guide signposts</b>. Watch out: punishing mud too harshly may cause a detour that drains the battery, while arriving muddy incurs a <b>wash penalty</b>!</p>' +
    '<p>Tap <b>Train</b> to watch the policy arrows learn, then tap <b>Test</b>!</p>',
  );
}

const rlTitle = (lv) => (isEn() && HERD_RL_EN[lv.id] ? HERD_RL_EN[lv.id][0] : lv.title);
const rlHint = (lv) => (isEn() && HERD_RL_EN[lv.id] ? HERD_RL_EN[lv.id][1] : lv.hint);

// Grid chars: '.' grass, 'S' start, 'G' barn with herd (goal), '#' rock wall, 'M' mud, 'W' wolf hazard
// Every level has a battery limit (steps) and maxMud (0 = must arrive spotless; 1 = tight-battery trade-off where
// Fango = -6 takes a dry detour and runs out of battery, Fango = 0 wades through deep swamp, and ONLY Fango = -2 wins!).
export const RL_LEVELS = [
  {
    id: 'r_prato', title: 'Ritorno all\'ovile', treats: 0, battery: 10, maxMud: 0,
    hint: 'Premi Addestra e guarda le frecce guidare il robot verso l\'ovile prima che finisca la batteria!',
    defaults: { mud: -2, wolf: -5, eps: 0.35 },
    grid: [
      '....G',
      '.....',
      '.....',
      '.....',
      'S....',
    ],
  },
  {
    id: 'r_fango', title: 'Il fango', treats: 0, battery: 10, maxMud: 0,
    hint: 'Con Fango = 0 il robot ci passa dentro e arriva sporco: alza la penalità fango!',
    defaults: { mud: 0, wolf: -5, eps: 0.35 },
    grid: [
      '....G',
      '.MMM.',
      '.MMM.',
      '.....',
      'S....',
    ],
  },
  {
    id: 'r_lupo', title: 'Attento al lupo', treats: 0, battery: 11, maxMud: 0,
    hint: 'Il lupo blocca la via corta: serve una forte penalità lupo per salvare la pecora!',
    defaults: { mud: -2, wolf: 0, eps: 0.35 },
    grid: [
      '..#..G',
      '..#...',
      '..W...',
      '......',
      'S.....',
    ],
  },
  {
    id: 'r_batteria', title: 'Batteria corta!', treats: 0, battery: 9, maxMud: 1,
    hint: 'Il giro asciutto scarica la batteria, ma la palude è troppo sporca: trova la penalità fango giusta!',
    defaults: { mud: -6, wolf: -18, eps: 0.35 },
    grid: [
      '..M...',
      'SMMM.G',
      '.####.',
      '.####.',
      '......',
    ],
  },
  {
    id: 'r_ponte', title: 'Il ponte stretto', treats: 0, battery: 13, maxMud: 0,
    hint: 'Con poca curiosità il robot non trova il passaggio pulito: alza la curiosità!',
    defaults: { mud: -6, wolf: -18, eps: 0.1 },
    grid: [
      '.....G',
      '####.#',
      '...M..',
      '.#....',
      'S#....',
    ],
  },
  {
    id: 'r_biscotto', title: 'Segnali guida', treats: 1, battery: 12, maxMud: 0,
    hint: 'Tocca una casella vuota a metà strada per piantare 1 segnale guida per il robot!',
    defaults: { mud: -6, wolf: -18, eps: 0.35 },
    grid: [
      '.....G',
      '.####.',
      '....#.',
      '.##.#.',
      'S...#.',
    ],
  },
  {
    id: 'r_burrone', title: 'Il sentiero dei lupi', treats: 0, battery: 10, maxMud: 0,
    hint: 'Classico problema del burrone: tieni alta la penalità lupo per restare al sicuro!',
    defaults: { mud: -2, wolf: 0, eps: 0.35 },
    grid: [
      '......',
      '......',
      '......',
      'SWWWWG',
    ],
  },
  {
    id: 'r_bivio', title: 'Bilancia le penalità', treats: 1, battery: 9, maxMud: 1,
    hint: 'Lupo a destra, giro asciutto troppo lungo: serve Lupo al massimo ma Fango bilanciato!',
    defaults: { mud: -6, wolf: 0, eps: 0.35 },
    grid: [
      '.G...',
      '..##.',
      'MM##.',
      '.M##.',
      '.MW#.',
      '.S...',
    ],
  },
  {
    id: 'r_tempesta', title: 'Passo del Matese', treats: 2, battery: 10, maxMud: 1,
    hint: 'Sfida finale: evita il lupo e la grande palude, ma non scaricare la batteria sul giro lungo!',
    defaults: { mud: -6, wolf: 0, eps: 0.1 },
    grid: [
      '...M...',
      'S.MMM.G',
      '...W...',
      '.#####.',
      '.......',
    ],
  },
];

// ------------------------------------------------------------------ Pure Q-Learning engine
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // up, right, down, left

export function parseGrid(lv) {
  const H = lv.grid.length, W = lv.grid[0].length;
  let start = { x: 0, y: H - 1 }, goal = { x: W - 1, y: 0 };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (lv.grid[y][x] === 'S') start = { x, y };
      if (lv.grid[y][x] === 'G') goal = { x, y };
    }
  }
  return { W, H, start, goal };
}

export function createAgent(lv) {
  const { W, H } = parseGrid(lv);
  const Q = Array.from({ length: W * H }, () => [0, 0, 0, 0]);
  return { W, H, Q, episodes: 0, seed: 1337 };
}

function nextRand(agent) {
  agent.seed = (agent.seed * 1664525 + 1013904223) >>> 0;
  return agent.seed / 4294967296;
}

export function trainEpisodes(lv, agent, params, count = 25, treats = []) {
  const { W, H, start } = parseGrid(lv);
  const alpha = 0.35, gamma = 0.92, stepCost = -0.30;
  const treatKeys = new Set(treats.map((t) => `${t.x},${t.y}`));
  let lastPath = [];

  for (let ep = 0; ep < count; ep++) {
    let x = start.x, y = start.y;
    const usedTreats = new Set();
    const path = [{ x, y }];
    const steps = [];
    for (let step = 0; step < W * H * 3; step++) {
      const s = y * W + x;
      let a;
      if (nextRand(agent) < params.eps) {
        a = Math.floor(nextRand(agent) * 4);
      } else {
        const qs = agent.Q[s];
        const maxQ = Math.max(...qs);
        const bests = [0, 1, 2, 3].filter((i) => Math.abs(qs[i] - maxQ) < 1e-6);
        a = bests[Math.floor(nextRand(agent) * bests.length)];
      }
      const nx = x + DIRS[a][0], ny = y + DIRS[a][1];
      let tx = x, ty = y, reward = stepCost, done = false;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H || lv.grid[ny][nx] === '#') {
        reward = -1.5;
      } else {
        tx = nx; ty = ny;
        const ch = lv.grid[ty][tx];
        if (ch === 'G') { reward = 20; done = true; }
        else if (ch === 'W') { reward = params.wolf; done = true; }
        else if (ch === 'M') { reward = params.mud + stepCost; }
        const tk = `${tx},${ty}`;
        if (treatKeys.has(tk) && !usedTreats.has(tk)) {
          usedTreats.add(tk);
          reward += 2.5;
        }
      }
      steps.push({ s, a, reward, ns: ty * W + tx, done });
      x = tx; y = ty;
      path.push({ x, y });
      if (done) break;
    }
    // Reverse-sweep Q update propagates goal & penalty values smoothly across detours
    for (let i = steps.length - 1; i >= 0; i--) {
      const st = steps[i];
      const target = st.done ? st.reward : st.reward + gamma * Math.max(...agent.Q[st.ns]);
      agent.Q[st.s][st.a] += alpha * (target - agent.Q[st.s][st.a]);
    }
    agent.episodes += 1;
    lastPath = path;
  }
  return lastPath;
}

// Shortest valid step count (BFS avoiding walls/wolves and respecting lv.maxMud) for fair 3-star scoring.
export function shortestSafeSteps(lv) {
  const { W, H, start, goal } = parseGrid(lv);
  const maxMud = lv.maxMud || 0;
  const q = [[start.x, start.y, 0, 0]];
  const seen = new Set([`${start.x},${start.y},0`]);
  while (q.length) {
    const [x, y, m, d] = q.shift();
    if (x === goal.x && y === goal.y) return d;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      const ch = lv.grid[ny][nx];
      if (ch === '#' || ch === 'W') continue;
      const nm = m + (ch === 'M' ? 1 : 0);
      if (nm > maxMud) continue;
      const key = `${nx},${ny},${nm}`;
      if (seen.has(key)) continue;
      seen.add(key);
      q.push([nx, ny, nm, d + 1]);
    }
  }
  return lv.battery;
}

// Run greedy policy (eps = 0) from start, bounded by the robot's battery capacity.
export function runGreedyPolicy(lv, agent) {
  const { W, H, start } = parseGrid(lv);
  let x = start.x, y = start.y;
  const path = [{ x, y }];
  const visited = new Set([`${x},${y}`]);
  const limit = lv.battery;
  let mudHits = 0, wolfHit = false, reached = false, stuck = false, batteryDead = false;

  for (let step = 0; step < limit; step++) {
    const s = y * W + x;
    const qs = agent.Q[s];
    let bestA = 0;
    for (let a = 1; a < 4; a++) if (qs[a] > qs[bestA]) bestA = a;
    if (Math.max(...qs) === Math.min(...qs)) { stuck = true; break; }
    const nx = x + DIRS[bestA][0], ny = y + DIRS[bestA][1];
    if (nx < 0 || nx >= W || ny < 0 || ny >= H || lv.grid[ny][nx] === '#') { stuck = true; break; }
    x = nx; y = ny;
    path.push({ x, y });
    const ch = lv.grid[y][x];
    if (ch === 'M') mudHits += 1;
    if (ch === 'W') { wolfHit = true; break; }
    if (ch === 'G') { reached = true; break; }
    const key = `${x},${y}`;
    if (visited.has(key)) { stuck = true; break; }
    visited.add(key);
  }
  const steps = path.length - 1;
  if (!reached && !wolfHit && !stuck && steps >= limit) batteryDead = true;
  const maxMud = lv.maxMud || 0;
  const tooMuddy = mudHits > maxMud;
  const pass = reached && !wolfHit && !batteryDead && !tooMuddy;
  const opt = shortestSafeSteps(lv);
  const washFee = pass && mudHits > 0 ? 2 * mudHits : 0;
  const stars = !pass ? 0 : steps <= opt ? 3 : steps <= opt + 2 ? 2 : 1;
  return { path, reached, mudHits, wolfHit, batteryDead, stuck, tooMuddy, washFee, pass, stars, steps, opt, battery: limit };
}

// ------------------------------------------------------------------ Interactive Controller
export class RLGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.showQ = true;
    this.animTimer = null;
    this.fxRaf = null;
    this.trainQueue = 0;
    this.trainTrail = null;
    this.popups = [];
    this.auraPulse = null;
    this.dogDir = 'R';
    this.muddy = false;
    this.mudCount = 0;
    this.wolfCaught = false;
    this.batteryDead = false;
    this.delivered = false;
    this.batteryLeft = 10;
    this.failMarks = [];
  }

  get levels() { return RL_LEVELS; }
  get st() { return this.host.optState('rl'); }

  curiosityRadius(eps = this.params.eps) {
    return eps <= 0.15 ? 0.85 : eps <= 0.45 ? 1.75 : 2.85;
  }

  clearFailState() {
    this.muddy = false;
    this.mudCount = 0;
    this.wolfCaught = false;
    this.batteryDead = false;
    this.delivered = false;
    this.batteryLeft = this.lv ? this.lv.battery : 10;
    this.failMarks = [];
  }

  renderBattery() {
    const fill = this.mount.querySelector('#rl-batt-fill');
    const txt = this.mount.querySelector('#rl-batt-txt');
    if (!fill || !txt || !this.lv) return;
    const max = Math.max(1, this.lv.battery);
    const ratio = Math.max(0, Math.min(1, this.batteryLeft / max));
    fill.style.width = `${Math.round(ratio * 100)}%`;
    fill.classList.toggle('low', ratio <= 0.25);
    fill.classList.toggle('mid', ratio > 0.25 && ratio <= 0.5);
    txt.textContent = `${this.batteryLeft}/${this.lv.battery}`;
  }

  stopAnim(clearFx = false) {
    clearInterval(this.animTimer);
    this.animTimer = null;
    this.trainQueue = 0;
    this.trainTrail = null;
    if (clearFx) {
      cancelAnimationFrame(this.fxRaf);
      this.fxRaf = null;
      this.popups = [];
      this.auraPulse = null;
    }
  }

  ensureFxLoop() {
    if (this.fxRaf) return;
    const tick = () => {
      const now = performance.now();
      this.popups = this.popups.filter((p) => now - p.t0 < p.dur);
      if (this.auraPulse && now - this.auraPulse.t0 >= this.auraPulse.dur) this.auraPulse = null;
      this.draw();
      if (this.popups.length || this.auraPulse) {
        this.fxRaf = requestAnimationFrame(tick);
      } else {
        this.fxRaf = null;
      }
    };
    this.fxRaf = requestAnimationFrame(tick);
  }

  spawnPopup(gx, gy, text, kind = 'bad', big = false) {
    this.popups.push({ gx, gy, text, kind, big, t0: performance.now(), dur: 1150 });
    this.ensureFxLoop();
  }

  previewParam(key, val) {
    const { W, H } = parseGrid(this.lv);
    if (key === 'mud' || key === 'wolf') {
      const target = key === 'mud' ? 'M' : 'W';
      const tiles = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (this.lv.grid[y][x] === target) tiles.push({ x, y });
      const text = val < 0 ? `${val}` : '0';
      const kind = val < 0 ? 'bad' : 'neutral';
      const big = val <= -6;
      const step = Math.max(1, Math.ceil(tiles.length / 4));
      for (let i = 0; i < tiles.length; i += step) this.spawnPopup(tiles[i].x, tiles[i].y, text, kind, big);
    } else if (key === 'eps') {
      const lbl = val <= 0.15 ? tr('Curiosità bassa', 'Low curiosity')
        : val <= 0.45 ? tr('Curiosità media', 'Medium curiosity')
        : tr('Curiosità alta', 'High curiosity');
      this.auraPulse = { radius: this.curiosityRadius(val), label: lbl, t0: performance.now(), dur: 1350 };
      this.ensureFxLoop();
    }
  }

  load(i) {
    this.stopAnim(true);
    this.li = i;
    this.lv = RL_LEVELS[i];
    this.clearFailState();
    this.params = { ...this.lv.defaults };
    this.treats = [];
    this.agent = createAgent(this.lv);
    this.dogPos = parseGrid(this.lv).start;
    this.dogDir = 'R';
    this.testRes = null;
    this.animPath = null;
    this.render();
  }

  resetBrain() {
    this.stopAnim(true);
    this.clearFailState();
    this.agent = createAgent(this.lv);
    this.dogPos = parseGrid(this.lv).start;
    this.dogDir = 'R';
    this.testRes = null;
    this.animPath = null;
    this.draw();
    this.renderStatus();
  }

  train(n) {
    this.testRes = null;
    this.clearFailState();
    this.renderBattery();
    // Queue additional episodes if a training animation is already running
    if (this.trainQueue > 0 && this.animTimer) {
      this.trainQueue += n;
      return;
    }
    this.stopAnim();
    this.trainQueue = n;
    const stepOne = () => {
      if (this.trainQueue <= 0) {
        this.stopAnim();
        this.dogPos = parseGrid(this.lv).start;
        this.dogDir = 'R';
        this.draw();
        this.renderStatus();
        return;
      }
      this.trainQueue -= 1;
      const path = trainEpisodes(this.lv, this.agent, this.params, 1, this.treats);
      this.animPath = path;
      const last = path[path.length - 1];
      const prev = path.length > 1 ? path[path.length - 2] : last;
      if (last.x < prev.x) this.dogDir = 'L';
      else if (last.x > prev.x) this.dogDir = 'R';
      const ch = this.lv.grid[last.y][last.x];
      const col = ch === 'G' ? '#f5ca63' : ch === 'W' ? '#e05344' : '#fbf7ef';
      this.trainTrail = { path, col };
      this.dogPos = last;

      // Visual reward/punishment popups for what happened during this episode
      const mudStep = path.find((p) => this.lv.grid[p.y][p.x] === 'M');
      if (mudStep) {
        this.spawnPopup(mudStep.x, mudStep.y, this.params.mud < 0 ? `${this.params.mud}` : '0', this.params.mud < 0 ? 'bad' : 'neutral', this.params.mud <= -6);
      }
      const treatStep = this.treats.find((t) => path.some((p) => p.x === t.x && p.y === t.y));
      if (treatStep) this.spawnPopup(treatStep.x, treatStep.y, '+3', 'good', false);
      if (ch === 'W') {
        this.spawnPopup(last.x, last.y, this.params.wolf < 0 ? `${this.params.wolf}` : '0', this.params.wolf < 0 ? 'bad' : 'neutral', this.params.wolf <= -5);
      } else if (ch === 'G') {
        this.spawnPopup(last.x, last.y, '+20', 'good', true);
      }

      this.draw();
      this.renderStatus();
    };
    stepOne();
    // ~480ms per episode -> ~2.4s per 5-episode training burst so every trial is clear to follow
    this.animTimer = setInterval(stepOne, 480);
  }

  runFinalTest() {
    this.stopAnim();
    this.clearFailState();
    const res = runGreedyPolicy(this.lv, this.agent);
    this.testRes = null;
    this.animPath = res.path;
    const usedTreats = new Set();
    let step = 0;
    this.dogPos = res.path[0];
    this.dogDir = 'R';
    this.batteryLeft = this.lv.battery;
    this.renderBattery();
    this.draw();
    this.animTimer = setInterval(() => {
      step += 1;
      if (step >= res.path.length) {
        this.stopAnim();
        this.testRes = res;
        if (res.batteryDead) {
          this.batteryDead = true;
          const last = res.path[res.path.length - 1];
          if (!this.failMarks.some((m) => m.x === last.x && m.y === last.y)) this.failMarks.push({ x: last.x, y: last.y });
          this.spawnPopup(last.x, last.y, tr('✕ Batteria!', '✕ Battery!'), 'bad', true);
        }
        if (res.pass) {
          const replay = this.st.passed.includes(this.lv.id);
          const baseCoins = res.stars === 3 ? 10 : res.stars === 2 ? 7 : 5;
          const coins = Math.round(Math.max(1, baseCoins - res.washFee) * (replay ? CONFIG.HERD.REPLAY_FACTOR : 1));
          this.host.recordPass('rl', this.lv.id, res.stars, coins);
          this.testRes.coins = coins;
        }
        this.renderStatus();
        this.draw();
        return;
      }
      const prev = res.path[step - 1];
      const pos = res.path[step];
      if (pos.x < prev.x) this.dogDir = 'L';
      else if (pos.x > prev.x) this.dogDir = 'R';
      this.dogPos = pos;
      this.batteryLeft = Math.max(0, this.lv.battery - step);
      this.renderBattery();
      const ch = this.lv.grid[pos.y][pos.x];
      const maxMud = this.lv.maxMud || 0;
      if (ch === 'M') {
        this.mudCount += 1;
        this.muddy = true;
        if (this.mudCount > maxMud) {
          if (!this.failMarks.some((m) => m.x === pos.x && m.y === pos.y)) this.failMarks.push({ x: pos.x, y: pos.y });
          this.spawnPopup(pos.x, pos.y, this.params.mud < 0 ? `✕ ${this.params.mud}` : tr('✕ Fango!', '✕ Mud!'), 'bad', true);
        } else {
          this.spawnPopup(pos.x, pos.y, tr('-2 lavaggio', '-2 wash'), 'amber', true);
        }
      }
      if (ch === 'W') {
        this.wolfCaught = true;
        if (!this.failMarks.some((m) => m.x === pos.x && m.y === pos.y)) this.failMarks.push({ x: pos.x, y: pos.y });
        this.spawnPopup(pos.x, pos.y, this.params.wolf < 0 ? `✕ ${this.params.wolf}` : tr('✕ Lupo!', '✕ Wolf!'), 'bad', true);
      }
      if (ch === 'G') {
        if (this.mudCount > maxMud) {
          this.spawnPopup(pos.x, pos.y, tr('✕ Sporco!', '✕ Muddy!'), 'bad', true);
        } else {
          this.delivered = true;
          this.spawnPopup(pos.x, pos.y, '+20', 'good', true);
        }
      }
      const tk = `${pos.x},${pos.y}`;
      if (!usedTreats.has(tk) && this.treats.some((t) => t.x === pos.x && t.y === pos.y)) {
        usedTreats.add(tk);
        this.spawnPopup(pos.x, pos.y, '+3', 'good', false);
      }
      this.draw();
    }, 240);
  }

  onTapCanvas(e) {
    if (this.lv.treats <= 0) return;
    const c = this.canvas;
    const r = c.getBoundingClientRect();
    const { W, H } = parseGrid(this.lv);
    const cell = Math.min((r.width - 14) / W, (r.height - 14) / H);
    const ox = (r.width - cell * W) / 2, oy = (r.height - cell * H) / 2;
    const gx = Math.floor((e.clientX - r.left - ox) / cell);
    const gy = Math.floor((e.clientY - r.top - oy) / cell);
    if (gx < 0 || gx >= W || gy < 0 || gy >= H) return;
    if (this.lv.grid[gy][gx] !== '.') return;
    const idx = this.treats.findIndex((t) => t.x === gx && t.y === gy);
    if (idx >= 0) this.treats.splice(idx, 1);
    else if (this.treats.length < this.lv.treats) {
      this.treats.push({ x: gx, y: gy });
      this.spawnPopup(gx, gy, '+3', 'good', false);
    }
    this.draw();
    this.renderStatus();
  }

  draw() {
    if (!this.canvas || !this.lv) return;
    const { ctx, W: CW, H: CH } = fitPixelCanvas(this.canvas);
    ctx.clearRect(0, 0, CW, CH);
    const { W, H } = parseGrid(this.lv);
    const cell = Math.min((CW - 14) / W, (CH - 14) / H);
    const ox = (CW - cell * W) / 2, oy = (CH - cell * H) / 2;

    // Highlight squares along the current learned greedy path if it reaches the barn!
    const greedy = this.agent.episodes > 0 ? runGreedyPolicy(this.lv, this.agent) : null;
    const goodPath = new Set(greedy && greedy.reached ? greedy.path.map((p) => `${p.x},${p.y}`) : []);

    withPixels(ctx, (k) => {
      const pw = Math.ceil(CW * k), ph = Math.ceil(CH * k);
      // Lush alpine meadow backdrop surrounding the pasture
      ctx.fillStyle = '#5e964b';
      ctx.fillRect(0, 0, pw, ph);
      for (let i = 0; i < 42; i++) {
        const fx = (i * 37 + 11) % Math.max(10, pw - 6);
        const fy = (i * 23 + 7) % Math.max(10, ph - 6);
        ctx.fillStyle = i % 2 === 0 ? '#4e823e' : '#73ad5b';
        ctx.fillRect(fx, fy, 1, 2); ctx.fillRect(fx + 2, fy + 1, 1, 2);
        if (i % 5 === 0) {
          ctx.fillStyle = i % 10 === 0 ? '#fbf7ef' : '#f5ca63';
          ctx.fillRect(fx + 1, fy - 1, 2, 2);
        }
      }

      // Wooden pasture fence frame around grid + corner posts
      const bx0 = Math.round(ox * k) - 4, by0 = Math.round(oy * k) - 4;
      const bw = Math.ceil(cell * W * k) + 8, bh = Math.ceil(cell * H * k) + 8;
      ctx.fillStyle = 'rgba(20, 35, 28, 0.3)';
      ctx.fillRect(bx0 + 2, by0 + 2, bw, bh);
      ctx.fillStyle = '#3b2416'; ctx.fillRect(bx0, by0, bw, bh);
      ctx.fillStyle = '#8d6644'; ctx.fillRect(bx0 + 1, by0 + 1, bw - 2, bh - 2);
      ctx.fillStyle = '#b0865c'; ctx.fillRect(bx0 + 2, by0 + 1, bw - 4, 1);
      for (const [cxp, cyp] of [[bx0 - 1, by0 - 1], [bx0 + bw - 4, by0 - 1], [bx0 - 1, by0 + bh - 4], [bx0 + bw - 4, by0 + bh - 4]]) {
        ctx.fillStyle = '#2d1a0f'; ctx.fillRect(cxp, cyp, 5, 5);
        ctx.fillStyle = '#a67b51'; ctx.fillRect(cxp + 1, cyp + 1, 3, 3);
        ctx.fillStyle = '#d4ad7d'; ctx.fillRect(cxp + 1, cyp + 1, 2, 1);
      }

      // Pass 1: Grass, flowers, start pen, and Q-value tints
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const ch = this.lv.grid[y][x];
          const px = Math.round((ox + x * cell) * k), py = Math.round((oy + y * cell) * k);
          const cs = Math.ceil(cell * k);
          const seed = x * 13 + y * 29;

          ctx.fillStyle = (x + y) % 2 === 0 ? '#81ba63' : '#74ad58';
          ctx.fillRect(px, py, cs, cs);
          if (ch === '.' || ch === 'G') {
            ctx.fillStyle = (x + y) % 2 === 0 ? '#6aa04e' : '#5f9446';
            const gx1 = px + 3 + (seed % Math.max(3, cs - 8));
            const gy1 = py + 3 + ((seed * 3) % Math.max(3, cs - 8));
            ctx.fillRect(gx1, gy1, 1, 2); ctx.fillRect(gx1 + 2, gy1 + 1, 1, 2);
            ctx.fillStyle = '#97cc76';
            ctx.fillRect(gx1, gy1, 1, 1);
            if (seed % 4 === 0) {
              ctx.fillStyle = seed % 8 === 0 ? '#fbf7ef' : '#f5ca63';
              ctx.fillRect(px + cs - 5, py + 4, 2, 2);
              ctx.fillStyle = '#528742';
              ctx.fillRect(px + cs - 5, py + 6, 1, 1);
            }
          }
          if (ch === 'S') {
            ctx.fillStyle = '#7b5a3c'; ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            ctx.fillStyle = '#d8b56c'; ctx.fillRect(px + 2, py + 2, cs - 4, cs - 4);
            ctx.fillStyle = '#ecd495'; ctx.fillRect(px + 4, py + 4, cs - 8, cs - 8);
            ctx.fillStyle = '#c49d52';
            ctx.fillRect(px + 4, py + 5, 3, 1); ctx.fillRect(px + cs - 8, py + cs - 6, 3, 1);
          }
          if (this.showQ && ch !== '#' && ch !== 'M' && this.agent.episodes > 0) {
            const maxQ = Math.max(...this.agent.Q[y * W + x]);
            if (goodPath.has(`${x},${y}`)) {
              ctx.fillStyle = 'rgba(245, 202, 99, 0.34)';
              ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            } else if (maxQ > 0.3) {
              ctx.fillStyle = `rgba(245, 202, 99, ${Math.min(0.24, maxQ / 35)})`;
              ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            } else if (maxQ < -0.5) {
              ctx.fillStyle = 'rgba(216, 96, 76, 0.25)';
              ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            }
          }
        }
      }

      // Pass 2: Seamless connected mud puddles (merges adjacent 'M' tiles into one big puddle!)
      drawConnectedPuddles(ctx, this.lv.grid, 'M', 'mud', ox, oy, cell, k);

      // Pass 3: Objects, treats, policy arrows, and subtle tile seams (skipped inside connected mud)
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const ch = this.lv.grid[y][x];
          const px = Math.round((ox + x * cell) * k), py = Math.round((oy + y * cell) * k);
          const cs = Math.ceil(cell * k);
          const seed = x * 13 + y * 29;

          if (ch === '#') {
            drawRockTile(ctx, px, py, cs, seed);
          } else if (ch === 'W') {
            ctx.fillStyle = 'rgba(184, 74, 58, 0.34)'; ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            const cx = px + Math.round(cs / 2), by = py + Math.round(cs * 0.85);
            drawDetailedWolf(ctx, cx, by, 'dark', 'L', Math.max(0.58, cs / 34));
          } else if (ch === 'G') {
            drawBarnWithHerd(ctx, px, py, cs, this.delivered, this.muddy);
          }

          if (this.treats.some((t) => t.x === x && t.y === y)) {
            drawGuideFlag(ctx, px + Math.round(cs / 2), py + Math.round(cs / 2));
          }

          if (this.showQ && (ch === '.' || ch === 'S' || ch === 'M') && this.agent.episodes > 0) {
            const qs = this.agent.Q[y * W + x];
            if (Math.max(...qs) !== Math.min(...qs)) {
              let best = 0;
              for (let a = 1; a < 4; a++) if (qs[a] > qs[best]) best = a;
              const [dx, dy] = DIRS[best];
              const cx = px + Math.round(cs / 2), cy = py + Math.round(cs / 2);
              const arrowCol = goodPath.has(`${x},${y}`) ? '#f5ca63' : '#fbf7ef';
              drawPolicyArrow(ctx, cx, cy, dx, dy, Math.max(10, Math.round(cs * 0.56)), arrowCol);
            }
          }

          // Subtle pixel tile seam (hidden between two connected mud tiles)
          ctx.fillStyle = 'rgba(34,49,58,0.14)';
          if (!(ch === 'M' && y > 0 && this.lv.grid[y - 1][x] === 'M')) ctx.fillRect(px, py, cs, 1);
          if (!(ch === 'M' && x > 0 && this.lv.grid[y][x - 1] === 'M')) ctx.fillRect(px, py, 1, cs);
        }
      }

      // Live exploration trail (last ~10 steps) during animated training episodes
      if (this.trainTrail && this.trainTrail.path.length > 1) {
        const tail = this.trainTrail.path.slice(-11);
        const col = this.trainTrail.col;
        for (let i = 1; i < tail.length; i++) {
          const a = tail[i - 1], b = tail[i];
          const ax = Math.round((ox + (a.x + 0.5) * cell) * k), ay = Math.round((oy + (a.y + 0.5) * cell) * k);
          const bx = Math.round((ox + (b.x + 0.5) * cell) * k), by = Math.round((oy + (b.y + 0.5) * cell) * k);
          const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1);
          ctx.globalAlpha = 0.25 + 0.7 * (i / tail.length);
          for (let s = 0; s <= steps; s += 4) {
            const tx = Math.round(ax + ((bx - ax) * s) / steps);
            const ty = Math.round(ay + ((by - ay) * s) / steps);
            ctx.fillStyle = col; ctx.fillRect(tx, ty, 2, 2);
          }
        }
        ctx.globalAlpha = 1;
      }

      // Draw cute farm robot (with sheep on leash, or cheering solo beside the barn once delivered!)
      if (this.dogPos) {
        const rx = this.delivered && this.dogPos.x > 0 ? this.dogPos.x - 0.16 : this.dogPos.x + 0.5;
        const px = Math.round((ox + rx * cell) * k);
        const by = Math.round((oy + (this.dogPos.y + 0.88) * cell) * k);
        drawRobotWithSheep(ctx, px, by, this.dogDir || 'R', Math.max(0.68, (cell * k) / 31), {
          muddy: this.muddy,
          wolfCaught: this.wolfCaught,
          batteryDead: this.batteryDead,
          delivered: this.delivered,
        });
      }
    });

    // Crisp vector-overlay FX (curiosity radius ring, red X fail badges, rising popups)
    const now = performance.now();
    if (this.dogPos) {
      const dcx = ox + (this.dogPos.x + 0.5) * cell;
      const dcy = oy + (this.dogPos.y + 0.5) * cell;
      if (this.auraPulse && now - this.auraPulse.t0 < this.auraPulse.dur) {
        const t = (now - this.auraPulse.t0) / this.auraPulse.dur;
        const grow = t < 0.25 ? 0.55 + 0.45 * (t / 0.25) : 1 + Math.sin(t * Math.PI * 3) * 0.04;
        const strength = t < 0.7 ? 1 : Math.max(0.28, 1 - ((t - 0.7) / 0.3) * 0.72);
        drawCuriosityAura(ctx, dcx, dcy, this.auraPulse.radius * cell * grow, strength, '#49a6c8', this.auraPulse.label);
      } else if (!this.animTimer && !this.muddy && !this.wolfCaught && !this.batteryDead && !this.delivered) {
        // Persistent subtle curiosity radius around the robot so you always feel its exploration reach
        drawCuriosityAura(ctx, dcx, dcy, this.curiosityRadius() * cell, 0.32, '#49a6c8');
      }
    }
    // Persistent red X punishment badges on mud/wolf/dead-battery tiles hit during Prova
    for (const m of this.failMarks) {
      drawFailBadge(ctx, ox + (m.x + 0.78) * cell, oy + (m.y + 0.22) * cell, Math.max(7, cell * 0.17));
    }
    // Prominent red X badge over the agent/barn when Prova failed due to mud, wolf, or dead battery
    if ((this.wolfCaught || this.batteryDead || (this.muddy && !this.delivered)) && this.dogPos) {
      const alreadyMarked = this.failMarks.some((m) => m.x === this.dogPos.x && m.y === this.dogPos.y);
      if (!alreadyMarked) {
        drawFailBadge(ctx, ox + (this.dogPos.x + 0.78) * cell, oy + (this.dogPos.y + 0.22) * cell, Math.max(8, cell * 0.2));
      }
    }
    if (this.popups.length) {
      drawFloatingPopups(ctx, this.popups, now, ox, oy, cell);
    }
  }

  renderStatus() {
    const box = this.mount.querySelector('#rl-status');
    const nextBtn = this.mount.querySelector('#rl-next');
    if (!box) return;
    const lv = this.lv;
    if (!this.testRes) {
      const tInfo = lv.treats > 0 ? ` · ${tr('Segnali', 'Signposts')} ${this.treats.length}/${lv.treats}` : '';
      box.innerHTML = `<div class="o-hint"><span>${tr('Episodi:', 'Episodes:')} ${this.agent.episodes}${tInfo}</span><span class="rl-hint-sub">${rlHint(lv)}</span></div>`;
    } else {
      const r = this.testRes;
      const msg = r.pass
        ? (r.washFee > 0
          ? tr(`All'ovile con ${r.battery - r.steps} batteria! (-${r.washFee} lavaggio)`, `Reached the barn with ${r.battery - r.steps} battery left! (-${r.washFee} wash)`)
          : r.stars === 3
            ? tr(`Percorso ottimo: all'ovile in ${r.steps} passi!`, `Optimal path: reached the barn in ${r.steps} steps!`)
            : tr(`All'ovile in ${r.steps} passi (minimo: ${r.opt})!`, `Reached the barn in ${r.steps} steps (best: ${r.opt})!`))
        : r.wolfHit ? `<b style="color:#c93f32">✕</b> ${tr('Il lupo ha preso la pecora! Aumenta la penalità lupo.', 'The wolf caught the sheep! Increase the wolf penalty.')}`
          : r.batteryDead ? `<b style="color:#c93f32">✕</b> ${tr(`Batteria scarica (${r.steps}/${r.battery})! Accorcia il giro o riduci Fango.`, `Out of battery (${r.steps}/${r.battery})! Shorten the path or lower Mud penalty.`)}`
            : r.tooMuddy ? ((lv.maxMud || 0) === 0
              ? `<b style="color:#c93f32">✕</b> ${tr('Arrivato sporco di fango! Aumenta la penalità fango.', 'Arrived muddy! Increase the mud penalty.')}`
              : `<b style="color:#c93f32">✕</b> ${tr(`Troppo fango (${r.mudHits} caselle)! Alza un po' la penalità fango.`, `Too much mud (${r.mudHits} tiles)! Raise the mud penalty a bit.`)}`)
              : `<b style="color:#c93f32">✕</b> ${tr('Non ha raggiunto l\'ovile: addestra di più o alza la curiosità.', 'Did not reach the barn: train more or raise curiosity.')}`;
      const stars = [0, 1, 2].map((k) => `<span class="o-star${k < r.stars ? ' on' : ''}"></span>`).join('');
      box.innerHTML = `<div class="o-row"><span>${msg}</span>${r.pass ? `<span class="o-stars">${stars}</span>` : ''}` +
        `${r.coins ? `<b class="o-coins">+${r.coins} ${spriteImgHTML('u_coin', 16, 16)}</b>` : ''}</div>`;
    }
    const canNext = (this.st.passed.includes(lv.id) || this.host.unlockAll) && this.li < RL_LEVELS.length - 1;
    if (nextBtn) nextBtn.disabled = !canNext;
    this.renderBattery();
    this.host.updateHeader(this.li, RL_LEVELS.length, `ep. ${this.agent.episodes}`);
  }

  render() {
    const lv = this.lv;
    const pills = (key, label, opts) =>
      `<div class="rl-row"><span class="rl-lbl">${label}</span><div class="rl-pills">` +
      opts.map(([v, txt]) => `<button class="btn rl-pill${this.params[key] === v ? ' on' : ''}" data-k="${key}" data-v="${v}">${txt}</button>`).join('') +
      '</div></div>';

    this.mount.innerHTML =
      `<div class="rl-stage"><div class="rl-head"><b>${rlTitle(lv)}</b>` +
      `<span class="rl-batt" id="rl-batt" title="${tr('Batteria robot', 'Robot battery')}"><span class="rl-batt-shell"><span class="rl-batt-fill" id="rl-batt-fill"></span></span><span id="rl-batt-txt">${lv.battery}/${lv.battery}</span></span>` +
      `<button class="btn rl-mini" id="rl-qtoggle">${this.showQ ? tr('Frecce: SI', 'Arrows: ON') : tr('Frecce: NO', 'Arrows: OFF')}</button></div>` +
      `<div class="rl-guide">${tr('1. Imposta penalità e curiosità · 2. Premi <b>Addestra</b> finché le frecce portano all\'ovile · 3. Premi <b>Prova</b>', '1. Set penalties & curiosity · 2. Tap <b>Train</b> until arrows lead to the barn · 3. Tap <b>Test</b>')}</div>` +
      `<div class="rl-canvas-wrap"><canvas id="rl-canvas"></canvas></div>` +
      `<div class="rl-controls">` +
      pills('mud', tr('Fango', 'Mud'), [[0, '0'], [-2, '-2'], [-6, '-6']]) +
      pills('wolf', tr('Lupo', 'Wolf'), [[0, '0'], [-5, '-5'], [-18, '-18']]) +
      pills('eps', tr('Curiosità', 'Curiosity'), [[0.1, tr('Bassa', 'Low')], [0.35, tr('Media', 'Med')], [0.7, tr('Alta', 'High')]]) +
      `</div></div>` +
      `<div class="s-bottom"><div class="o-result" id="rl-status"></div>` +
      `<div class="s-actions rl-actions">` +
      `<button class="btn rl-reset-btn" id="rl-reset" aria-label="${tr('Azzera IA', 'Reset AI')}" title="${tr('Azzera IA', 'Reset AI')}">${spriteImgHTML('u_restart', 22, 22)}</button>` +
      `<button class="btn olive big" id="rl-train">${tr('Addestra ×5', 'Train ×5')}</button>` +
      `<button class="btn primary big" id="rl-test">${tr('Prova', 'Test')}</button>` +
      `<button class="btn big" id="rl-next" disabled>${tr('Avanti', 'Next')}</button>` +
      '</div></div>';

    this.canvas = this.mount.querySelector('#rl-canvas');
    this.canvas.addEventListener('pointerdown', (e) => this.onTapCanvas(e));
    this.mount.querySelectorAll('.rl-pill').forEach((b) => b.addEventListener('click', () => {
      const key = b.dataset.k, val = Number(b.dataset.v);
      this.stopAnim();
      this.clearFailState();
      this.dogPos = parseGrid(this.lv).start;
      this.dogDir = 'R';
      this.params[key] = val;
      this.mount.querySelectorAll(`.rl-pill[data-k="${key}"]`).forEach((p) => p.classList.toggle('on', Number(p.dataset.v) === val));
      this.previewParam(key, val);
      this.renderBattery();
      this.draw();
    }));
    this.mount.querySelector('#rl-qtoggle').addEventListener('click', () => {
      this.showQ = !this.showQ;
      this.mount.querySelector('#rl-qtoggle').textContent = this.showQ ? tr('Frecce: SI', 'Arrows: ON') : tr('Frecce: NO', 'Arrows: OFF');
      this.draw();
    });
    this.mount.querySelector('#rl-reset').addEventListener('click', () => this.resetBrain());
    this.mount.querySelector('#rl-train').addEventListener('click', () => this.train(5));
    this.mount.querySelector('#rl-test').addEventListener('click', () => this.runFinalTest());
    this.mount.querySelector('#rl-next').addEventListener('click', () => this.host.load(this.li + 1));
    this.draw();
    this.renderStatus();
  }
}
