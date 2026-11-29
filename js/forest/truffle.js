// Il bosco — Opzione 2: "Il cane da tartufi" (Matese Truffle-Dog RL — Patience / Discount Factor
// gamma, Exploration epsilon, and Scent-Trail Shaping, 9 levels).
// Distinct from Pascolo RL: teaches the classic discount factor (pazienza: subito vs futuro)
// where a short-sighted dog grabs a small nearby black truffle (+3) instead of trekking to the
// prized Matese white truffle (+22) deeper in the dusk forest!
import { CONFIG } from '../config.js';
import { fitPixelCanvas } from '../pixel.js';
import { withPixels, blit, size, spriteImgHTML } from '../weighing/sprites.js';
import { drawPolicyArrow, drawDetailedDog, drawConnectedPuddles, drawCuriosityAura, drawFloatingPopups } from '../herd/art.js';

export const TRUFFLE_HELP =
  '<h2>Il bosco · Opzione 2: Il cane da tartufi</h2>' +
  '<p>Addestra il tuo cane da tartufi nei boschi del Matese! Cerca il <b>tartufo bianco pregiato</b> (dorato) evitando i funghi velenosi e le paludi.</p>' +
  '<p>Regola la <b>Pazienza</b> (quanto conta il premio futuro rispetto a quello subito: <em>discount factor</em>) e la <b>Curiosità</b> (esplorazione). Con poca pazienza il cane si ferma al primo tartufino piccolo!</p>' +
  '<p>Nei livelli avanzati tocca il sentiero per lasciare <b>tracce di profumo</b> che guidano l\'addestramento.</p>';

// Grid chars: '.' forest floor, 'S' start, 'T' prized white truffle (goal, +22),
// 't' small nearby black truffle (temptation! ends episode with +4), 'P' poisonous mushroom (-14),
// 'B' bog (-3), '#' dense pines/brambles
export const TRUFFLE_LEVELS = [
  {
    id: 't_primo', title: 'Primo tartufo', scents: 0, maxSteps: 12,
    hint: 'Premi Addestra per insegnare al cane la strada verso il tartufo bianco!',
    defaults: { gamma: 0.9, eps: 0.35 },
    grid: [
      '....T',
      '.#...',
      '.....',
      '...#.',
      'S....',
    ],
  },
  {
    id: 't_subito', title: 'Subito o dopo?', scents: 0, maxSteps: 14,
    hint: 'Con Pazienza bassa il cane si ferma al tartufino nero! Alza la Pazienza.',
    defaults: { gamma: 0.3, eps: 0.45 },
    grid: [
      '....T',
      '.....',
      '.....',
      '.....',
      'S.t..',
    ],
  },
  {
    id: 't_veleno', title: 'Funghi velenosi', scents: 0, maxSteps: 16,
    hint: 'I funghi rossi fanno male al cane: addestralo a girarci intorno!',
    defaults: { gamma: 0.85, eps: 0.4 },
    grid: [
      '....T',
      '.PPP.',
      '.....',
      '..P..',
      'S....',
    ],
  },
  {
    id: 't_palude', title: 'La palude', scents: 0, maxSteps: 16,
    hint: 'La palude rallenta il cane e il tartufino nero lo tenta: alza Pazienza e addestra!',
    defaults: { gamma: 0.4, eps: 0.4 },
    grid: [
      '.....T',
      '.BBBB.',
      '....B.',
      '..t...',
      'S.....',
    ],
  },
  {
    id: 't_bivio', title: 'Due tentazioni', scents: 0, maxSteps: 18,
    hint: 'Due tartufini neri vicini distraggono il cane: servono alta Pazienza e Curiosità!',
    defaults: { gamma: 0.35, eps: 0.15 },
    grid: [
      '.....T',
      '..##..',
      '.t..P.',
      '....t.',
      'S.....',
    ],
  },
  {
    id: 't_profumo', title: 'Scia di profumo', scents: 1, maxSteps: 20,
    hint: 'Tocca il sentiero a metà strada per lasciare 1 traccia di profumo guida!',
    defaults: { gamma: 0.9, eps: 0.4 },
    grid: [
      '.....T',
      '###...',
      't.#.#.',
      '..#...',
      'S.....',
    ],
  },
  {
    id: 't_stretto', title: 'Passaggio tra i faggi', scents: 1, maxSteps: 20,
    hint: 'Il passaggio è stretto e circondato da veleno: alza Curiosità e usa il profumo.',
    defaults: { gamma: 0.85, eps: 0.15 },
    grid: [
      '.....T',
      '.#P#P.',
      '......',
      'P#.#t.',
      'S..#..',
    ],
  },
  {
    id: 't_bosco', title: 'Labirinto dei faggi', scents: 2, maxSteps: 24,
    hint: 'Lascia fino a 2 tracce di profumo lungo il percorso giusto e tieni alta la Pazienza!',
    defaults: { gamma: 0.5, eps: 0.45 },
    grid: [
      '......T',
      '.#####.',
      '.t...#.',
      '.###.#.',
      '.#P..#.',
      'S#B....',
    ],
  },
  {
    id: 't_bianco', title: 'Tartufo bianco del Matese', scents: 2, maxSteps: 26,
    hint: 'Sfida finale nel bosco: evita tentazioni, palude e veleno fino al grande tartufo!',
    defaults: { gamma: 0.4, eps: 0.2 },
    grid: [
      '......T',
      '#.#P##.',
      '..t..#.',
      '.#B#...',
      '...#P..',
      'S..#...',
    ],
  },
];

// ------------------------------------------------------------------ Pure Q-learning engine
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export function parseTruffleGrid(lv) {
  const H = lv.grid.length, W = lv.grid[0].length;
  let start = { x: 0, y: H - 1 }, goal = { x: W - 1, y: 0 };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (lv.grid[y][x] === 'S') start = { x, y };
      if (lv.grid[y][x] === 'T') goal = { x, y };
    }
  }
  return { W, H, start, goal };
}

export function createTruffleAgent(lv) {
  const { W, H } = parseTruffleGrid(lv);
  // Optimistic init (5.0 > small truffle 4.0) so high patience explores past small temptations
  return { W, H, Q: Array.from({ length: W * H }, () => [5, 5, 5, 5]), episodes: 0, seed: 4242 };
}

function nextR(ag) { ag.seed = (ag.seed * 1664525 + 1013904223) >>> 0; return ag.seed / 4294967296; }

export function trainTruffle(lv, ag, params, count = 40, scents = []) {
  const { W, H, start } = parseTruffleGrid(lv);
  const alpha = 0.4;
  const gamma = params.gamma;
  const scentKeys = new Set(scents.map((s) => `${s.x},${s.y}`));
  let lastPath = [];

  for (let ep = 0; ep < count; ep++) {
    let x = start.x, y = start.y;
    const used = new Set();
    const path = [{ x, y }];
    const steps = [];
    for (let step = 0; step < W * H * 3; step++) {
      const s = y * W + x;
      let a;
      if (nextR(ag) < params.eps) a = Math.floor(nextR(ag) * 4);
      else {
        const qs = ag.Q[s], mq = Math.max(...qs);
        const bests = [0, 1, 2, 3].filter((i) => Math.abs(qs[i] - mq) < 1e-6);
        a = bests[Math.floor(nextR(ag) * bests.length)];
      }
      const nx = x + DIRS[a][0], ny = y + DIRS[a][1];
      let tx = x, ty = y, reward = -0.2, done = false;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H || lv.grid[ny][nx] === '#') {
        reward = -1.2;
      } else {
        tx = nx; ty = ny;
        const ch = lv.grid[ty][tx];
        if (ch === 'T') { reward = 32; done = true; }
        else if (ch === 't') { reward = 4; done = true; }
        else if (ch === 'P') { reward = -16; done = true; }
        else if (ch === 'B') { reward = -3.5; }
        const sk = `${tx},${ty}`;
        if (scentKeys.has(sk) && !used.has(sk)) { used.add(sk); reward += 2.5; }
      }
      const ns = ty * W + tx;
      steps.push({ s, a, reward, ns, done });
      x = tx; y = ty;
      path.push({ x, y });
      if (done) break;
    }
    // Reverse-sweep Q-learning update propagates terminal rewards smoothly in fewer episodes
    for (let i = steps.length - 1; i >= 0; i--) {
      const st = steps[i];
      const target = st.done ? st.reward : st.reward + gamma * Math.max(...ag.Q[st.ns]);
      ag.Q[st.s][st.a] += alpha * (target - ag.Q[st.s][st.a]);
    }
    ag.episodes += 1;
    lastPath = path;
  }
  return lastPath;
}

export function shortestTruffleSteps(lv) {
  const { W, H, start, goal } = parseTruffleGrid(lv);
  const q = [[start.x, start.y, 0]];
  const seen = new Set([`${start.x},${start.y}`]);
  while (q.length) {
    const [x, y, d] = q.shift();
    if (x === goal.x && y === goal.y) return d;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy, key = `${nx},${ny}`;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H || seen.has(key)) continue;
      const ch = lv.grid[ny][nx];
      if (ch === '#' || ch === 'P' || ch === 'B' || ch === 't') continue;
      seen.add(key);
      q.push([nx, ny, d + 1]);
    }
  }
  return lv.maxSteps;
}

export function runTrufflePolicy(lv, ag) {
  const { W, H, start } = parseTruffleGrid(lv);
  let x = start.x, y = start.y;
  const path = [{ x, y }];
  const seen = new Set([`${x},${y}`]);
  let outcome = 'stuck', bogHits = 0;

  for (let step = 0; step < lv.maxSteps; step++) {
    const qs = ag.Q[y * W + x];
    if (Math.max(...qs) === Math.min(...qs)) break;
    let bestA = 0;
    for (let a = 1; a < 4; a++) if (qs[a] > qs[bestA]) bestA = a;
    const nx = x + DIRS[bestA][0], ny = y + DIRS[bestA][1];
    if (nx < 0 || nx >= W || ny < 0 || ny >= H || lv.grid[ny][nx] === '#') break;
    x = nx; y = ny;
    path.push({ x, y });
    const ch = lv.grid[y][x];
    if (ch === 'B') bogHits += 1;
    if (ch === 'T') { outcome = 'white'; break; }
    if (ch === 't') { outcome = 'black'; break; }
    if (ch === 'P') { outcome = 'poison'; break; }
    const key = `${x},${y}`;
    if (seen.has(key)) break;
    seen.add(key);
  }
  const pass = outcome === 'white' && bogHits === 0;
  const opt = shortestTruffleSteps(lv);
  const steps = path.length - 1;
  const stars = !pass ? 0 : steps <= opt ? 3 : steps <= opt + 2 ? 2 : 1;
  return { path, outcome, bogHits, pass, stars, steps, opt };
}

// ------------------------------------------------------------------ Interactive Controller
export class TruffleGame {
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
  }

  get levels() { return TRUFFLE_LEVELS; }
  get st() { return this.host.optState('truffle'); }

  curiosityRadius(eps = this.params.eps) {
    return eps <= 0.2 ? 0.85 : eps <= 0.5 ? 1.75 : 2.85;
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
    const { W, H, goal } = parseTruffleGrid(this.lv);
    if (key === 'eps') {
      const lbl = val <= 0.2 ? 'Curiosità bassa' : val <= 0.5 ? 'Curiosità media' : 'Curiosità alta';
      this.auraPulse = { target: 'dog', radius: this.curiosityRadius(val), color: '#49a6c8', label: lbl, t0: performance.now(), dur: 1350 };
      this.ensureFxLoop();
    } else if (key === 'gamma') {
      const rad = val <= 0.4 ? 0.75 : val <= 0.75 ? 1.55 : 2.55;
      const lbl = val <= 0.4 ? 'Premio subito' : val <= 0.75 ? 'Pazienza media' : 'Premio futuro!';
      this.auraPulse = { target: 'goal', radius: rad, color: '#f5ca63', label: lbl, t0: performance.now(), dur: 1350 };
      this.spawnPopup(goal.x, goal.y, val >= 0.8 ? '+32' : val >= 0.5 ? '+16' : '+4', 'good', val >= 0.8);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (this.lv.grid[y][x] === 't') this.spawnPopup(x, y, '+4', 'amber', val <= 0.4);
        }
      }
      this.ensureFxLoop();
    }
  }

  load(i) {
    this.stopAnim(true);
    this.li = i;
    this.lv = TRUFFLE_LEVELS[i];
    this.params = { ...this.lv.defaults };
    this.scents = [];
    this.agent = createTruffleAgent(this.lv);
    this.dogPos = parseTruffleGrid(this.lv).start;
    this.testRes = null;
    this.render();
  }

  resetBrain() {
    this.stopAnim(true);
    this.agent = createTruffleAgent(this.lv);
    this.dogPos = parseTruffleGrid(this.lv).start;
    this.testRes = null;
    this.draw();
    this.renderStatus();
  }

  train(n) {
    this.testRes = null;
    if (this.trainQueue > 0 && this.animTimer) {
      this.trainQueue += n;
      return;
    }
    this.stopAnim();
    this.trainQueue = n;
    const stepOne = () => {
      if (this.trainQueue <= 0) {
        this.stopAnim();
        this.dogPos = parseTruffleGrid(this.lv).start;
        this.draw();
        this.renderStatus();
        return;
      }
      this.trainQueue -= 1;
      const path = trainTruffle(this.lv, this.agent, this.params, 1, this.scents);
      const last = path[path.length - 1];
      const ch = this.lv.grid[last.y][last.x];
      const col = ch === 'T' ? '#f5ca63' : ch === 'P' ? '#e05344' : ch === 't' ? '#c88d55' : '#a8d6cf';
      this.trainTrail = { path, col };
      this.dogPos = last;

      const bogStep = path.find((p) => this.lv.grid[p.y][p.x] === 'B');
      if (bogStep) this.spawnPopup(bogStep.x, bogStep.y, '-3', 'bad', false);
      const scentStep = this.scents.find((s) => path.some((p) => p.x === s.x && p.y === s.y));
      if (scentStep) this.spawnPopup(scentStep.x, scentStep.y, '+3', 'good', false);
      if (ch === 'P') this.spawnPopup(last.x, last.y, '-16', 'bad', true);
      else if (ch === 't') this.spawnPopup(last.x, last.y, '+4', 'amber', false);
      else if (ch === 'T') this.spawnPopup(last.x, last.y, '+32', 'good', true);

      this.draw();
      this.renderStatus();
    };
    stepOne();
    // ~430ms per episode -> ~2.6s per 6-episode training burst
    this.animTimer = setInterval(stepOne, 430);
  }

  runFinal() {
    this.stopAnim();
    const res = runTrufflePolicy(this.lv, this.agent);
    this.testRes = null;
    const usedScents = new Set();
    let step = 0;
    this.dogPos = res.path[0];
    this.draw();
    this.animTimer = setInterval(() => {
      step += 1;
      if (step >= res.path.length) {
        this.stopAnim();
        this.testRes = res;
        if (res.pass) {
          const replay = this.st.passed.includes(this.lv.id);
          const coins = Math.round((res.stars === 3 ? 10 : res.stars === 2 ? 7 : 5) * (replay ? CONFIG.FOREST.REPLAY_FACTOR : 1));
          this.host.recordPass('truffle', this.lv.id, res.stars, coins);
          res.coins = coins;
        }
        this.renderStatus();
        this.draw();
        return;
      }
      const pos = res.path[step];
      this.dogPos = pos;
      const ch = this.lv.grid[pos.y][pos.x];
      if (ch === 'B') this.spawnPopup(pos.x, pos.y, '-3', 'bad', false);
      if (ch === 'P') this.spawnPopup(pos.x, pos.y, '-16', 'bad', true);
      if (ch === 't') this.spawnPopup(pos.x, pos.y, '+4', 'amber', false);
      if (ch === 'T') this.spawnPopup(pos.x, pos.y, '+32', 'good', true);
      const sk = `${pos.x},${pos.y}`;
      if (!usedScents.has(sk) && this.scents.some((s) => s.x === pos.x && s.y === pos.y)) {
        usedScents.add(sk);
        this.spawnPopup(pos.x, pos.y, '+3', 'good', false);
      }
      this.draw();
    }, 240);
  }

  onTapCanvas(e) {
    if (this.lv.scents <= 0) return;
    const r = this.canvas.getBoundingClientRect();
    const { W, H } = parseTruffleGrid(this.lv);
    const cell = Math.min((r.width - 14) / W, (r.height - 14) / H);
    const ox = (r.width - cell * W) / 2, oy = (r.height - cell * H) / 2;
    const gx = Math.floor((e.clientX - r.left - ox) / cell);
    const gy = Math.floor((e.clientY - r.top - oy) / cell);
    if (gx < 0 || gx >= W || gy < 0 || gy >= H || this.lv.grid[gy][gx] !== '.') return;
    const idx = this.scents.findIndex((s) => s.x === gx && s.y === gy);
    if (idx >= 0) this.scents.splice(idx, 1);
    else if (this.scents.length < this.lv.scents) {
      this.scents.push({ x: gx, y: gy });
      this.spawnPopup(gx, gy, '+3', 'good', false);
    }
    this.draw();
    this.renderStatus();
  }

  draw() {
    if (!this.canvas || !this.lv) return;
    const { ctx, W: CW, H: CH } = fitPixelCanvas(this.canvas);
    ctx.clearRect(0, 0, CW, CH);
    const { W, H, goal } = parseTruffleGrid(this.lv);
    const cell = Math.min((CW - 14) / W, (CH - 14) / H);
    const ox = (CW - cell * W) / 2, oy = (CH - cell * H) / 2;

    const greedy = this.agent.episodes > 0 ? runTrufflePolicy(this.lv, this.agent) : null;
    const goodPath = new Set(greedy && greedy.outcome === 'white' ? greedy.path.map((p) => `${p.x},${p.y}`) : []);

    withPixels(ctx, (k) => {
      const pw = Math.ceil(CW * k), ph = Math.ceil(CH * k);
      ctx.fillStyle = '#264033';
      ctx.fillRect(0, 0, pw, ph);
      for (let i = 0; i < 42; i++) {
        const fx = (i * 41 + 9) % Math.max(10, pw - 6);
        const fy = (i * 29 + 5) % Math.max(10, ph - 6);
        ctx.fillStyle = i % 2 === 0 ? '#1e3429' : '#355945';
        ctx.fillRect(fx, fy, 2, 1); ctx.fillRect(fx + 1, fy + 1, 2, 1);
        if (i % 5 === 0) {
          ctx.fillStyle = i % 10 === 0 ? '#c87b44' : '#d8a354';
          ctx.fillRect(fx, fy, 2, 1);
        }
      }

      const bx0 = Math.round(ox * k) - 4, by0 = Math.round(oy * k) - 4;
      const bw = Math.ceil(cell * W * k) + 8, bh = Math.ceil(cell * H * k) + 8;
      ctx.fillStyle = 'rgba(12, 22, 18, 0.45)';
      ctx.fillRect(bx0 + 2, by0 + 2, bw, bh);
      ctx.fillStyle = '#221811'; ctx.fillRect(bx0, by0, bw, bh);
      ctx.fillStyle = '#694932'; ctx.fillRect(bx0 + 1, by0 + 1, bw - 2, bh - 2);
      ctx.fillStyle = '#8b6446'; ctx.fillRect(bx0 + 2, by0 + 1, bw - 4, 1);
      for (const [cxp, cyp] of [[bx0 - 1, by0 - 1], [bx0 + bw - 4, by0 - 1], [bx0 - 1, by0 + bh - 4], [bx0 + bw - 4, by0 + bh - 4]]) {
        ctx.fillStyle = '#1a110b'; ctx.fillRect(cxp, cyp, 5, 5);
        ctx.fillStyle = '#7d583c'; ctx.fillRect(cxp + 1, cyp + 1, 3, 3);
        ctx.fillStyle = '#a87d59'; ctx.fillRect(cxp + 1, cyp + 1, 2, 1);
      }

      // Pass 1: Woodland floor tiles, clearing, and Q tints
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const ch = this.lv.grid[y][x];
          const px = Math.round((ox + x * cell) * k), py = Math.round((oy + y * cell) * k);
          const cs = Math.ceil(cell * k);
          const seed = x * 17 + y * 31;

          ctx.fillStyle = (x + y) % 2 === 0 ? '#3b614b' : '#335642';
          ctx.fillRect(px, py, cs, cs);
          if (ch === '.' || ch === 'S') {
            ctx.fillStyle = (x + y) % 2 === 0 ? '#4b785d' : '#2b4a38';
            const gx1 = px + 3 + (seed % Math.max(3, cs - 8));
            const gy1 = py + 3 + ((seed * 3) % Math.max(3, cs - 8));
            ctx.fillRect(gx1, gy1, 2, 1); ctx.fillRect(gx1 + 1, gy1 + 1, 1, 1);
            if (seed % 5 === 0) {
              ctx.fillStyle = seed % 10 === 0 ? '#c87b44' : '#d8a354';
              ctx.fillRect(px + cs - 5, py + 4, 2, 1); ctx.fillRect(px + cs - 4, py + 5, 1, 1);
            }
          }
          if (ch === 'S') {
            ctx.fillStyle = '#5c4430'; ctx.fillRect(px + 2, py + 2, cs - 4, cs - 4);
            ctx.fillStyle = '#8b6849'; ctx.fillRect(px + 3, py + 3, cs - 6, cs - 6);
            ctx.fillStyle = '#a6825c'; ctx.fillRect(px + 4, py + 4, cs - 8, cs - 8);
          }
          if (this.showQ && ch !== '#' && ch !== 'B' && this.agent.episodes > 0) {
            const qs = this.agent.Q[y * W + x];
            const visited = Math.max(...qs) !== Math.min(...qs);
            const mq = Math.max(...qs);
            if (goodPath.has(`${x},${y}`)) {
              ctx.fillStyle = 'rgba(245, 202, 99, 0.34)';
              ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            } else if (visited && mq > 5.4) {
              ctx.fillStyle = `rgba(245, 202, 99, ${Math.min(0.28, (mq - 5) / 30)})`;
              ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            } else if (visited && mq < 2) {
              ctx.fillStyle = 'rgba(216, 96, 76, 0.28)';
              ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            }
          }
        }
      }

      // Pass 2: Seamless connected woodland bogs
      drawConnectedPuddles(ctx, this.lv.grid, 'B', 'bog', ox, oy, cell, k);

      // Pass 3: Pines, poison mushrooms, truffles, scents, arrows, and tile seams
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const ch = this.lv.grid[y][x];
          const px = Math.round((ox + x * cell) * k), py = Math.round((oy + y * cell) * k);
          const cs = Math.ceil(cell * k);
          const cx = px + Math.round(cs / 2), cy = py + Math.round(cs / 2);

          if (ch === '#') {
            const [pw, ph] = size('fpine');
            blit(ctx, 'fpine', cx - Math.round(pw / 2), cy - Math.round(ph / 2));
          } else if (ch === 'P') {
            ctx.fillStyle = 'rgba(184, 74, 58, 0.28)'; ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            const [mw, mh] = size('mush_bad');
            blit(ctx, 'mush_bad', cx - Math.round(mw / 2), cy - Math.round(mh / 2));
          } else if (ch === 't') {
            ctx.fillStyle = 'rgba(18, 28, 22, 0.4)'; ctx.fillRect(cx - 6, cy + 4, 12, 2);
            ctx.fillStyle = '#1a2429';
            ctx.fillRect(cx - 6, cy - 3, 12, 7); ctx.fillRect(cx - 5, cy - 5, 9, 10); ctx.fillRect(cx - 3, cy - 6, 6, 12);
            ctx.fillStyle = '#3e2f26';
            ctx.fillRect(cx - 5, cy - 3, 10, 6); ctx.fillRect(cx - 4, cy - 4, 7, 8);
            ctx.fillStyle = '#5c4638';
            ctx.fillRect(cx - 4, cy - 3, 6, 4); ctx.fillRect(cx - 2, cy - 4, 4, 2);
            ctx.fillStyle = '#8d6e58';
            ctx.fillRect(cx - 3, cy - 3, 2, 1); ctx.fillRect(cx + 1, cy - 1, 2, 1); ctx.fillRect(cx - 1, cy + 1, 1, 1);
          } else if (ch === 'T') {
            ctx.fillStyle = 'rgba(245, 202, 99, 0.28)'; ctx.fillRect(cx - 10, cy - 9, 20, 18);
            ctx.fillStyle = 'rgba(255, 243, 196, 0.36)'; ctx.fillRect(cx - 8, cy - 7, 16, 14);
            ctx.fillStyle = '#22313a';
            ctx.fillRect(cx - 7, cy - 4, 14, 9); ctx.fillRect(cx - 6, cy - 6, 11, 12); ctx.fillRect(cx - 4, cy - 7, 8, 14);
            ctx.fillStyle = '#d9be86';
            ctx.fillRect(cx - 6, cy - 4, 12, 8); ctx.fillRect(cx - 5, cy - 5, 9, 10);
            ctx.fillStyle = '#f8ecd0';
            ctx.fillRect(cx - 5, cy - 4, 8, 6); ctx.fillRect(cx - 3, cy - 5, 5, 2);
            ctx.fillStyle = '#f5ca63';
            ctx.fillRect(cx - 2, cy + 1, 6, 3); ctx.fillRect(cx + 1, cy - 2, 3, 3);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(cx - 4, cy - 4, 3, 2); ctx.fillRect(cx - 2, cy - 5, 2, 1);
            ctx.fillStyle = '#fff5cc';
            ctx.fillRect(cx - 8, cy - 7, 1, 3); ctx.fillRect(cx - 9, cy - 6, 3, 1);
            ctx.fillRect(cx + 7, cy - 6, 1, 3); ctx.fillRect(cx + 6, cy - 5, 3, 1);
            ctx.fillRect(cx + 6, cy + 5, 2, 2);
          }

          if (this.scents.some((s) => s.x === x && s.y === y)) {
            ctx.fillStyle = '#8fc0c8';
            ctx.fillRect(cx - 4, cy - 3, 2, 3); ctx.fillRect(cx - 2, cy - 5, 2, 3);
            ctx.fillRect(cx + 2, cy - 2, 2, 3); ctx.fillRect(cx + 4, cy - 4, 2, 3);
            ctx.fillStyle = '#fbf7ef'; ctx.fillRect(cx - 1, cy - 7, 2, 2);
          }

          if (this.showQ && (ch === '.' || ch === 'S' || ch === 'B') && this.agent.episodes > 0) {
            const qs = this.agent.Q[y * W + x];
            if (Math.max(...qs) !== Math.min(...qs)) {
              let best = 0;
              for (let a = 1; a < 4; a++) if (qs[a] > qs[best]) best = a;
              const [dx, dy] = DIRS[best];
              const arrowCol = goodPath.has(`${x},${y}`) ? '#f5ca63' : '#fbf7ef';
              drawPolicyArrow(ctx, cx, cy, dx, dy, Math.max(10, Math.round(cs * 0.56)), arrowCol);
            }
          }

          ctx.fillStyle = 'rgba(20,35,40,0.22)';
          if (!(ch === 'B' && y > 0 && this.lv.grid[y - 1][x] === 'B')) ctx.fillRect(px, py, cs, 1);
          if (!(ch === 'B' && x > 0 && this.lv.grid[y][x - 1] === 'B')) ctx.fillRect(px, py, 1, cs);
        }
      }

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

      if (this.dogPos) {
        const px = Math.round((ox + (this.dogPos.x + 0.5) * cell) * k);
        const by = Math.round((oy + (this.dogPos.y + 0.85) * cell) * k);
        drawDetailedDog(ctx, px, by, 'grey', 'R', Math.max(0.58, (cell * k) / 34));
      }
    });

    const now = performance.now();
    if (this.auraPulse && now - this.auraPulse.t0 < this.auraPulse.dur) {
      const t = (now - this.auraPulse.t0) / this.auraPulse.dur;
      const grow = t < 0.25 ? 0.55 + 0.45 * (t / 0.25) : 1 + Math.sin(t * Math.PI * 3) * 0.04;
      const strength = t < 0.7 ? 1 : Math.max(0.28, 1 - ((t - 0.7) / 0.3) * 0.72);
      const anchor = this.auraPulse.target === 'goal' ? goal : this.dogPos;
      if (anchor) {
        drawCuriosityAura(ctx, ox + (anchor.x + 0.5) * cell, oy + (anchor.y + 0.5) * cell, this.auraPulse.radius * cell * grow, strength, this.auraPulse.color, this.auraPulse.label);
      }
    } else if (this.dogPos && !this.animTimer) {
      drawCuriosityAura(ctx, ox + (this.dogPos.x + 0.5) * cell, oy + (this.dogPos.y + 0.5) * cell, this.curiosityRadius() * cell, 0.32, '#49a6c8');
    }
    if (this.popups.length) {
      drawFloatingPopups(ctx, this.popups, now, ox, oy, cell);
    }
  }

  renderStatus() {
    const box = this.mount.querySelector('#ft-status');
    const nextBtn = this.mount.querySelector('#ft-next');
    if (!box) return;
    const lv = this.lv;
    if (!this.testRes) {
      const sInfo = lv.scents > 0 ? ` · Profumo ${this.scents.length}/${lv.scents}` : '';
      box.innerHTML = `<div class="o-hint"><span>Episodi: ${this.agent.episodes}${sInfo}</span><span class="rl-hint-sub">${lv.hint}</span></div>`;
    } else {
      const r = this.testRes;
      const msg = r.pass
        ? (r.stars === 3 ? `Percorso ottimo in ${r.steps} passi!` : `Tartufo trovato in ${r.steps} passi (minimo: ${r.opt})!`)
        : r.outcome === 'black' ? 'Si è fermato al tartufino nero! Alza la Pazienza e riaddestra.'
          : r.outcome === 'poison' ? 'Ha morso un fungo velenoso! Addestra ancora.'
            : r.bogHits > 0 ? 'È passato nella palude: fai ancora qualche episodio.'
              : 'Non ha raggiunto il tartufo bianco: alza Curiosità o addestra di più.';
      const stars = [0, 1, 2].map((s) => `<span class="o-star${s < r.stars ? ' on' : ''}"></span>`).join('');
      box.innerHTML = `<div class="o-row"><span>${msg}</span>${r.pass ? `<span class="o-stars">${stars}</span>` : ''}` +
        `${r.coins ? `<b class="o-coins">+${r.coins} ${spriteImgHTML('u_coin', 16, 16)}</b>` : ''}</div>`;
    }
    const canNext = (this.st.passed.includes(lv.id) || this.host.unlockAll) && this.li < TRUFFLE_LEVELS.length - 1;
    if (nextBtn) nextBtn.disabled = !canNext;
    this.host.updateHeader(this.li, TRUFFLE_LEVELS.length, `ep. ${this.agent.episodes}`);
  }

  render() {
    const lv = this.lv;
    const pills = (key, label, opts) =>
      `<div class="rl-row"><span class="rl-lbl">${label}</span><div class="rl-pills">` +
      opts.map(([v, txt]) => `<button class="btn rl-pill${this.params[key] === v ? ' on' : ''}" data-k="${key}" data-v="${v}">${txt}</button>`).join('') +
      '</div></div>';

    this.mount.innerHTML =
      `<div class="rl-stage"><div class="rl-head"><b>${lv.title}</b>` +
      `<button class="btn rl-mini" id="ft-qtoggle">${this.showQ ? 'Frecce: SI' : 'Frecce: NO'}</button></div>` +
      `<div class="rl-canvas-wrap ft-canvas-wrap"><canvas id="ft-canvas"></canvas></div>` +
      `<div class="rl-controls">` +
      pills('gamma', 'Pazienza', [[0.3, 'Subito'], [0.65, 'Media'], [0.95, 'Futuro']]) +
      pills('eps', 'Curiosità', [[0.15, 'Bassa'], [0.4, 'Media'], [0.75, 'Alta']]) +
      `</div></div>` +
      `<div class="s-bottom"><div class="o-result" id="ft-status"></div>` +
      `<div class="s-actions rl-actions">` +
      `<button class="btn rl-reset-btn" id="ft-reset" aria-label="Azzera IA" title="Azzera IA">${spriteImgHTML('u_restart', 22, 22)}</button>` +
      `<button class="btn olive big" id="ft-train">Addestra ×6</button>` +
      `<button class="btn primary big" id="ft-test">Cerca</button>` +
      `<button class="btn big" id="ft-next" disabled>Avanti</button>` +
      '</div></div>';

    this.canvas = this.mount.querySelector('#ft-canvas');
    this.canvas.addEventListener('pointerdown', (e) => this.onTapCanvas(e));
    this.mount.querySelectorAll('.rl-pill').forEach((b) => b.addEventListener('click', () => {
      const key = b.dataset.k, val = Number(b.dataset.v);
      this.stopAnim();
      this.dogPos = parseTruffleGrid(this.lv).start;
      this.params[key] = val;
      this.mount.querySelectorAll(`.rl-pill[data-k="${key}"]`).forEach((p) => p.classList.toggle('on', Number(p.dataset.v) === val));
      this.previewParam(key, val);
      this.draw();
    }));
    this.mount.querySelector('#ft-qtoggle').addEventListener('click', () => {
      this.showQ = !this.showQ;
      this.mount.querySelector('#ft-qtoggle').textContent = this.showQ ? 'Frecce: SI' : 'Frecce: NO';
      this.draw();
    });
    this.mount.querySelector('#ft-reset').addEventListener('click', () => this.resetBrain());
    this.mount.querySelector('#ft-train').addEventListener('click', () => this.train(6));
    this.mount.querySelector('#ft-test').addEventListener('click', () => this.runFinal());
    this.mount.querySelector('#ft-next').addEventListener('click', () => this.host.load(this.li + 1));
    this.draw();
    this.renderStatus();
  }
}
