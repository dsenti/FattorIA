// Il pascolo — Opzione 2: "Addestra il cane" (Reinforcement Learning / Q-learning, 9 levels).
// The player does not steer the sheepdog directly: instead they configure rewards (mud, wolf,
// step fatigue), exploration (curiosità), and optional guiding treats (biscotti), run Q-learning
// training episodes while watching policy arrows emerge on the pasture, then run the final test!
import { CONFIG } from '../config.js';
import { fitPixelCanvas } from '../pixel.js';
import { withPixels, blit, size, spriteImgHTML } from '../weighing/sprites.js';

export const RL_HELP =
  '<h2>Il pascolo · Opzione 2: Addestra il cane</h2>' +
  '<p>Non guidi tu il cane pastore: il cane <b>impara da solo per prove ed errori</b> (<em>reinforcement learning</em>)!</p>' +
  '<p>Imposta le <b>ricompense</b> (penalità per fango e lupi), la <b>curiosità</b> (quanto esplora) e nei livelli avanzati tocca il prato per posare <b>biscotti guida</b>.</p>' +
  '<p>Premi <b>Addestra</b> per vedere nascere le frecce della strategia, poi premi <b>Prova finale</b>!</p>';

// Grid chars: '.' grass, 'S' start, 'G' sheep/goal, '#' rock wall, 'M' mud, 'W' wolf hazard
export const RL_LEVELS = [
  {
    id: 'r_prato', title: 'Primo pascolo', treats: 0, maxSteps: 12,
    hint: 'Premi Addestra e guarda le frecce guidare il cane verso la pecora!',
    defaults: { mud: -1, wolf: -5, eps: 0.35 },
    grid: [
      '....G',
      '.....',
      '.....',
      '.....',
      'S....',
    ],
  },
  {
    id: 'r_fango', title: 'Il fango', treats: 0, maxSteps: 14,
    hint: 'Con penalità fango = 0 il cane ci passa dentro: aumentala per farglielo evitare!',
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
    id: 'r_lupo', title: 'Attento al lupo', treats: 0, maxSteps: 16,
    hint: 'Il lupo blocca la via corta: serve una forte penalità lupo!',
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
    id: 'r_ponte', title: 'Il ponte stretto', treats: 0, maxSteps: 18,
    hint: 'Con poca curiosità il cane si ferma presto: alza la curiosità per trovare il passaggio!',
    defaults: { mud: -3, wolf: -10, eps: 0.1 },
    grid: [
      '.....G',
      '####.#',
      '...M..',
      '.#....',
      'S#....',
    ],
  },
  {
    id: 'r_biscotto', title: 'Biscotti guida', treats: 1, maxSteps: 20,
    hint: 'Tocca una casella vuota a metà strada per posare 1 biscotto guida!',
    defaults: { mud: -3, wolf: -12, eps: 0.35 },
    grid: [
      '.....G',
      '.####.',
      '....#.',
      '.##.#.',
      'S...#.',
    ],
  },
  {
    id: 'r_burrone', title: 'Il sentiero dei lupi', treats: 0, maxSteps: 16,
    hint: 'Classico problema del burrone: tieni alta la penalità lupo così il cane sta al sicuro.',
    defaults: { mud: -2, wolf: -2, eps: 0.35 },
    grid: [
      '......',
      '......',
      '......',
      'SWWWWG',
    ],
  },
  {
    id: 'r_bivio', title: 'Due sentieri', treats: 1, maxSteps: 18,
    hint: 'Via corta nel fango, via media pulita o trappola del lupo: regola le ricompense!',
    defaults: { mud: 0, wolf: -2, eps: 0.35 },
    grid: [
      '.....G',
      '.##W#.',
      '..M...',
      '.##.#.',
      'S.....',
    ],
  },
  {
    id: 'r_labirinto', title: 'Tra le rocce', treats: 2, maxSteps: 24,
    hint: 'Posa fino a 2 biscotti guida nei punti giusti e addestra il cane!',
    defaults: { mud: -3, wolf: -12, eps: 0.45 },
    grid: [
      '......G',
      '.#####.',
      '.....#.',
      '.###.#.',
      '.#W..#.',
      'S#M....',
    ],
  },
  {
    id: 'r_tempesta', title: 'Passo del Matese', treats: 2, maxSteps: 26,
    hint: 'Fango, lupi e rocce: combina ricompense, curiosità e biscotti guida!',
    defaults: { mud: -1, wolf: -2, eps: 0.2 },
    grid: [
      '......G',
      '.#W###.',
      '.#...#.',
      '.#M#.#.',
      '...#W..',
      'S..#...',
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
  const alpha = 0.35, gamma = 0.92;
  const treatKeys = new Set(treats.map((t) => `${t.x},${t.y}`));
  let lastPath = [];

  for (let ep = 0; ep < count; ep++) {
    let x = start.x, y = start.y;
    const usedTreats = new Set();
    const path = [{ x, y }];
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
      let tx = x, ty = y, reward = -0.25, done = false;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H || lv.grid[ny][nx] === '#') {
        reward = -1.2;
      } else {
        tx = nx; ty = ny;
        const ch = lv.grid[ty][tx];
        if (ch === 'G') { reward = 20; done = true; }
        else if (ch === 'W') { reward = params.wolf; done = true; }
        else if (ch === 'M') { reward = params.mud - 0.25; }
        const tk = `${tx},${ty}`;
        if (treatKeys.has(tk) && !usedTreats.has(tk)) {
          usedTreats.add(tk);
          reward += 2.5;
        }
      }
      const ns = ty * W + tx;
      const target = done ? reward : reward + gamma * Math.max(...agent.Q[ns]);
      agent.Q[s][a] += alpha * (target - agent.Q[s][a]);
      x = tx; y = ty;
      path.push({ x, y });
      if (done) break;
    }
    agent.episodes += 1;
    lastPath = path;
  }
  return lastPath;
}

// Run greedy policy (eps = 0) from start to evaluate the trained sheepdog.
export function runGreedyPolicy(lv, agent) {
  const { W, H, start } = parseGrid(lv);
  let x = start.x, y = start.y;
  const path = [{ x, y }];
  const visited = new Set([`${x},${y}`]);
  let mudHits = 0, wolfHit = false, reached = false, stuck = false;

  for (let step = 0; step < lv.maxSteps; step++) {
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
  const pass = reached && !wolfHit && mudHits === 0;
  const stars = !pass ? 0 : agent.episodes <= 75 ? 3 : agent.episodes <= 150 ? 2 : 1;
  return { path, reached, mudHits, wolfHit, stuck, pass, stars, steps: path.length - 1 };
}

// ------------------------------------------------------------------ Interactive Controller
export class RLGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.showQ = true;
    this.animTimer = null;
  }

  get levels() { return RL_LEVELS; }
  get st() { return this.host.optState('rl'); }

  load(i) {
    clearInterval(this.animTimer);
    this.li = i;
    this.lv = RL_LEVELS[i];
    this.params = { ...this.lv.defaults };
    this.treats = [];
    this.agent = createAgent(this.lv);
    this.dogPos = parseGrid(this.lv).start;
    this.testRes = null;
    this.animPath = null;
    this.render();
  }

  resetBrain() {
    clearInterval(this.animTimer);
    this.agent = createAgent(this.lv);
    this.dogPos = parseGrid(this.lv).start;
    this.testRes = null;
    this.animPath = null;
    this.draw();
    this.renderStatus();
  }

  train(n) {
    clearInterval(this.animTimer);
    this.testRes = null;
    const path = trainEpisodes(this.lv, this.agent, this.params, n, this.treats);
    this.animPath = path;
    this.dogPos = path[path.length - 1];
    this.draw();
    this.renderStatus();
  }

  runFinalTest() {
    clearInterval(this.animTimer);
    const res = runGreedyPolicy(this.lv, this.agent);
    this.testRes = null;
    this.animPath = res.path;
    let step = 0;
    this.dogPos = res.path[0];
    this.draw();
    this.animTimer = setInterval(() => {
      step += 1;
      if (step >= res.path.length) {
        clearInterval(this.animTimer);
        this.testRes = res;
        if (res.pass) {
          const replay = this.st.passed.includes(this.lv.id);
          const coins = Math.round((res.stars === 3 ? 10 : res.stars === 2 ? 7 : 5) * (replay ? CONFIG.HERD.REPLAY_FACTOR : 1));
          this.host.recordPass('rl', this.lv.id, res.stars, coins);
          this.testRes.coins = coins;
        }
        this.renderStatus();
        this.draw();
        return;
      }
      this.dogPos = res.path[step];
      this.draw();
    }, 170);
  }

  onTapCanvas(e) {
    if (this.lv.treats <= 0) return;
    const c = this.canvas;
    const r = c.getBoundingClientRect();
    const { W, H } = parseGrid(this.lv);
    const cell = Math.min(r.width / W, r.height / H);
    const ox = (r.width - cell * W) / 2, oy = (r.height - cell * H) / 2;
    const gx = Math.floor((e.clientX - r.left - ox) / cell);
    const gy = Math.floor((e.clientY - r.top - oy) / cell);
    if (gx < 0 || gx >= W || gy < 0 || gy >= H) return;
    if (this.lv.grid[gy][gx] !== '.') return;
    const idx = this.treats.findIndex((t) => t.x === gx && t.y === gy);
    if (idx >= 0) this.treats.splice(idx, 1);
    else if (this.treats.length < this.lv.treats) this.treats.push({ x: gx, y: gy });
    this.draw();
    this.renderStatus();
  }

  draw() {
    if (!this.canvas || !this.lv) return;
    const { ctx, W: CW, H: CH } = fitPixelCanvas(this.canvas);
    ctx.clearRect(0, 0, CW, CH);
    const { W, H } = parseGrid(this.lv);
    const cell = Math.min((CW - 12) / W, (CH - 12) / H);
    const ox = (CW - cell * W) / 2, oy = (CH - cell * H) / 2;

    withPixels(ctx, (k) => {
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const ch = this.lv.grid[y][x];
          const px = Math.round((ox + x * cell) * k), py = Math.round((oy + y * cell) * k);
          const cs = Math.ceil(cell * k);
          // Base tile
          ctx.fillStyle = (x + y) % 2 === 0 ? '#7fb463' : '#74a859';
          ctx.fillRect(px, py, cs, cs);

          // Q-value heatmap tint
          if (this.showQ && ch !== '#' && this.agent.episodes > 0) {
            const maxQ = Math.max(...this.agent.Q[y * W + x]);
            if (maxQ > 0.3) {
              ctx.fillStyle = `rgba(245, 202, 99, ${Math.min(0.45, maxQ / 25)})`;
              ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            } else if (maxQ < -0.5) {
              ctx.fillStyle = 'rgba(216, 96, 76, 0.28)';
              ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            }
          }

          if (ch === '#') {
            ctx.fillStyle = '#4e5d64'; ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            ctx.fillStyle = '#6f7f84'; ctx.fillRect(px + 2, py + 2, cs - 5, Math.max(3, Math.round(cs * 0.4)));
            ctx.fillStyle = '#22313a'; ctx.fillRect(px + 1, py + cs - 3, cs - 2, 2);
          } else if (ch === 'M') {
            ctx.fillStyle = '#6b4f38'; ctx.fillRect(px + 2, py + 3, cs - 4, cs - 6);
            ctx.fillStyle = '#8b6849'; ctx.fillRect(px + 4, py + 5, cs - 8, 2);
          } else if (ch === 'W') {
            ctx.fillStyle = 'rgba(216, 96, 76, 0.35)'; ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            // Tiny pixel wolf head
            const cx = px + Math.round(cs / 2), cy = py + Math.round(cs / 2);
            ctx.fillStyle = '#22313a'; ctx.fillRect(cx - 5, cy - 4, 10, 8);
            ctx.fillRect(cx - 5, cy - 7, 3, 3); ctx.fillRect(cx + 2, cy - 7, 3, 3);
            ctx.fillStyle = '#6f7f84'; ctx.fillRect(cx - 4, cy - 3, 8, 6);
            ctx.fillStyle = '#f5ca63'; ctx.fillRect(cx - 3, cy - 1, 2, 1); ctx.fillRect(cx + 1, cy - 1, 2, 1);
          } else if (ch === 'G') {
            const [sw, sh] = size('sheep_r_0');
            blit(ctx, 'sheep_r_0', px + Math.round((cs - sw) / 2), py + Math.round((cs - sh) / 2));
          }

          // Shaping treat (biscotto)
          if (this.treats.some((t) => t.x === x && t.y === y)) {
            const cx = px + Math.round(cs / 2), cy = py + Math.round(cs / 2);
            ctx.fillStyle = '#22313a'; ctx.fillRect(cx - 4, cy - 2, 8, 5);
            ctx.fillStyle = '#f5ca63'; ctx.fillRect(cx - 3, cy - 1, 6, 3);
          }

          // Learned policy arrow
          if (this.showQ && (ch === '.' || ch === 'S' || ch === 'M') && this.agent.episodes > 0) {
            const qs = this.agent.Q[y * W + x];
            if (Math.max(...qs) !== Math.min(...qs)) {
              let best = 0;
              for (let a = 1; a < 4; a++) if (qs[a] > qs[best]) best = a;
              const [dx, dy] = DIRS[best];
              const cx = px + Math.round(cs / 2), cy = py + Math.round(cs / 2);
              ctx.fillStyle = '#22313a';
              for (let t = -3; t <= 4; t++) ctx.fillRect(cx + dx * t, cy + dy * t, 2, 2);
              ctx.fillStyle = '#fbf7ef';
              ctx.fillRect(cx + dx * 4, cy + dy * 4, 2, 2);
            }
          }

          // Grid border
          ctx.fillStyle = 'rgba(34,49,58,0.22)';
          ctx.fillRect(px, py, cs, 1); ctx.fillRect(px, py, 1, cs);
        }
      }

      // Draw sheepdog at current position
      if (this.dogPos) {
        const px = Math.round((ox + (this.dogPos.x + 0.5) * cell) * k);
        const py = Math.round((oy + (this.dogPos.y + 0.5) * cell) * k);
        const [sw, sh] = size('sdog_b_stand');
        blit(ctx, 'sdog_b_stand', px - Math.round(sw / 2), py - Math.round(sh / 2));
      }
    });
  }

  renderStatus() {
    const box = this.mount.querySelector('#rl-status');
    const nextBtn = this.mount.querySelector('#rl-next');
    if (!box) return;
    const lv = this.lv;
    if (!this.testRes) {
      const tInfo = lv.treats > 0 ? ` · Biscotti ${this.treats.length}/${lv.treats}` : '';
      box.innerHTML = `<div class="o-hint"><span>Episodi: ${this.agent.episodes}${tInfo}</span><span class="rl-hint-sub">${lv.hint}</span></div>`;
    } else {
      const r = this.testRes;
      const msg = r.pass ? `Arrivato in ${r.steps} passi!`
        : r.wolfHit ? 'Il cane è finito dal lupo! Aumenta la penalità lupo.'
          : r.mudHits > 0 ? 'È passato nel fango! Aumenta la penalità fango.'
            : 'Non ha ancora trovato la pecora: addestra di più o alza la curiosità.';
      const stars = [0, 1, 2].map((k) => `<span class="o-star${k < r.stars ? ' on' : ''}"></span>`).join('');
      box.innerHTML = `<div class="o-row"><span>${msg}</span>${r.pass ? `<span class="o-stars">${stars}</span>` : ''}` +
        `${r.coins ? `<b class="o-coins">+${r.coins} ${spriteImgHTML('u_coin', 16, 16)}</b>` : ''}</div>`;
    }
    const canNext = (this.st.passed.includes(lv.id) || this.host.unlockAll) && this.li < RL_LEVELS.length - 1;
    if (nextBtn) nextBtn.disabled = !canNext;
    this.host.updateHeader(this.li, RL_LEVELS.length, `ep. ${this.agent.episodes}`);
  }

  render() {
    const lv = this.lv;
    const pills = (key, label, opts) =>
      `<div class="rl-row"><span class="rl-lbl">${label}</span><div class="rl-pills">` +
      opts.map(([v, txt]) => `<button class="btn rl-pill${this.params[key] === v ? ' on' : ''}" data-k="${key}" data-v="${v}">${txt}</button>`).join('') +
      '</div></div>';

    this.mount.innerHTML =
      `<div class="rl-stage"><div class="rl-head"><b>${lv.title}</b>` +
      `<button class="btn rl-mini" id="rl-qtoggle">${this.showQ ? 'Frecce: SI' : 'Frecce: NO'}</button>` +
      `<button class="btn rl-mini" id="rl-reset">Azzera IA</button></div>` +
      `<div class="rl-canvas-wrap"><canvas id="rl-canvas"></canvas></div>` +
      `<div class="rl-controls">` +
      pills('mud', 'Fango', [[0, '0'], [-2, '-2'], [-6, '-6']]) +
      pills('wolf', 'Lupo', [[0, '0'], [-5, '-5'], [-18, '-18']]) +
      pills('eps', 'Curiosità', [[0.1, 'Bassa'], [0.35, 'Media'], [0.7, 'Alta']]) +
      `</div></div>` +
      `<div class="s-bottom"><div class="o-result" id="rl-status"></div>` +
      `<div class="s-actions">` +
      `<button class="btn olive big" id="rl-train">Addestra ×30</button>` +
      `<button class="btn primary big" id="rl-test">Prova finale</button>` +
      `<button class="btn big" id="rl-next" disabled>Avanti</button>` +
      '</div></div>';

    this.canvas = this.mount.querySelector('#rl-canvas');
    this.canvas.addEventListener('pointerdown', (e) => this.onTapCanvas(e));
    this.mount.querySelectorAll('.rl-pill').forEach((b) => b.addEventListener('click', () => {
      this.params[b.dataset.k] = Number(b.dataset.v);
      this.render();
    }));
    this.mount.querySelector('#rl-qtoggle').addEventListener('click', () => { this.showQ = !this.showQ; this.render(); });
    this.mount.querySelector('#rl-reset').addEventListener('click', () => this.resetBrain());
    this.mount.querySelector('#rl-train').addEventListener('click', () => this.train(30));
    this.mount.querySelector('#rl-test').addEventListener('click', () => this.runFinalTest());
    this.mount.querySelector('#rl-next').addEventListener('click', () => this.host.load(this.li + 1));
    this.draw();
    this.renderStatus();
  }
}
