// Il bosco — Opzione 2: "Il cane da tartufi" (Matese Truffle-Dog RL — Patience / Discount Factor
// gamma, Exploration epsilon, and Scent-Trail Shaping, 9 levels).
// Distinct from Pascolo RL: teaches the classic discount factor (pazienza: subito vs futuro)
// where a short-sighted dog grabs a small nearby black truffle (+3) instead of trekking to the
// prized Matese white truffle (+22) deeper in the dusk forest!
import { CONFIG } from '../config.js';
import { fitPixelCanvas } from '../pixel.js';
import { withPixels, blit, size, spriteImgHTML } from '../weighing/sprites.js';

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
  const stars = !pass ? 0 : ag.episodes <= 80 ? 3 : ag.episodes <= 160 ? 2 : 1;
  return { path, outcome, bogHits, pass, stars, steps: path.length - 1 };
}

// ------------------------------------------------------------------ Interactive Controller
export class TruffleGame {
  constructor(mount, host) {
    this.mount = mount;
    this.host = host;
    this.li = 0;
    this.showQ = true;
    this.animTimer = null;
  }

  get levels() { return TRUFFLE_LEVELS; }
  get st() { return this.host.optState('truffle'); }

  load(i) {
    clearInterval(this.animTimer);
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
    clearInterval(this.animTimer);
    this.agent = createTruffleAgent(this.lv);
    this.dogPos = parseTruffleGrid(this.lv).start;
    this.testRes = null;
    this.draw();
    this.renderStatus();
  }

  train(n) {
    clearInterval(this.animTimer);
    this.testRes = null;
    const path = trainTruffle(this.lv, this.agent, this.params, n, this.scents);
    this.dogPos = path[path.length - 1];
    this.draw();
    this.renderStatus();
  }

  runFinal() {
    clearInterval(this.animTimer);
    const res = runTrufflePolicy(this.lv, this.agent);
    this.testRes = null;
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
          const coins = Math.round((res.stars === 3 ? 10 : res.stars === 2 ? 7 : 5) * (replay ? CONFIG.FOREST.REPLAY_FACTOR : 1));
          this.host.recordPass('truffle', this.lv.id, res.stars, coins);
          res.coins = coins;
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
    if (this.lv.scents <= 0) return;
    const r = this.canvas.getBoundingClientRect();
    const { W, H } = parseTruffleGrid(this.lv);
    const cell = Math.min((r.width - 12) / W, (r.height - 12) / H);
    const ox = (r.width - cell * W) / 2, oy = (r.height - cell * H) / 2;
    const gx = Math.floor((e.clientX - r.left - ox) / cell);
    const gy = Math.floor((e.clientY - r.top - oy) / cell);
    if (gx < 0 || gx >= W || gy < 0 || gy >= H || this.lv.grid[gy][gx] !== '.') return;
    const idx = this.scents.findIndex((s) => s.x === gx && s.y === gy);
    if (idx >= 0) this.scents.splice(idx, 1);
    else if (this.scents.length < this.lv.scents) this.scents.push({ x: gx, y: gy });
    this.draw();
    this.renderStatus();
  }

  draw() {
    if (!this.canvas || !this.lv) return;
    const { ctx, W: CW, H: CH } = fitPixelCanvas(this.canvas);
    ctx.clearRect(0, 0, CW, CH);
    const { W, H } = parseTruffleGrid(this.lv);
    const cell = Math.min((CW - 12) / W, (CH - 12) / H);
    const ox = (CW - cell * W) / 2, oy = (CH - cell * H) / 2;

    withPixels(ctx, (k) => {
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const ch = this.lv.grid[y][x];
          const px = Math.round((ox + x * cell) * k), py = Math.round((oy + y * cell) * k);
          const cs = Math.ceil(cell * k);
          // Dusk woodland tiles
          ctx.fillStyle = (x + y) % 2 === 0 ? '#365543' : '#2f4b3b';
          ctx.fillRect(px, py, cs, cs);

          if (this.showQ && ch !== '#' && this.agent.episodes > 0) {
            const qs = this.agent.Q[y * W + x];
            const visited = Math.max(...qs) !== Math.min(...qs);
            const mq = Math.max(...qs);
            if (visited && mq > 5.4) {
              ctx.fillStyle = `rgba(245, 202, 99, ${Math.min(0.45, (mq - 5) / 26)})`;
              ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            } else if (visited && mq < 2) {
              ctx.fillStyle = 'rgba(216, 96, 76, 0.28)';
              ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
            }
          }

          const cx = px + Math.round(cs / 2), cy = py + Math.round(cs / 2);
          if (ch === '#') {
            const [pw, ph] = size('fpine');
            blit(ctx, 'fpine', cx - Math.round(pw / 2), cy - Math.round(ph / 2));
          } else if (ch === 'B') {
            ctx.fillStyle = '#3c4d52'; ctx.fillRect(px + 2, py + 3, cs - 4, cs - 6);
            ctx.fillStyle = '#5e7e7d'; ctx.fillRect(px + 4, py + 5, cs - 8, 2);
          } else if (ch === 'P') {
            const [mw, mh] = size('mush_bad');
            blit(ctx, 'mush_bad', cx - Math.round(mw / 2), cy - Math.round(mh / 2));
          } else if (ch === 't') {
            // Small black truffle temptation
            ctx.fillStyle = '#22313a'; ctx.fillRect(cx - 4, cy - 3, 8, 6);
            ctx.fillStyle = '#5b4636'; ctx.fillRect(cx - 3, cy - 2, 6, 4);
            ctx.fillStyle = '#8b6849'; ctx.fillRect(cx - 2, cy - 1, 2, 1);
          } else if (ch === 'T') {
            // Prized golden-white Matese truffle with glow!
            ctx.fillStyle = 'rgba(245, 202, 99, 0.35)'; ctx.fillRect(cx - 8, cy - 8, 16, 16);
            ctx.fillStyle = '#22313a'; ctx.fillRect(cx - 6, cy - 5, 12, 10);
            ctx.fillStyle = '#f5e6c4'; ctx.fillRect(cx - 5, cy - 4, 10, 8);
            ctx.fillStyle = '#f5ca63'; ctx.fillRect(cx - 3, cy - 3, 5, 3);
            ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 3, cy - 3, 2, 1);
          }

          if (this.scents.some((s) => s.x === x && s.y === y)) {
            ctx.fillStyle = '#8fc0c8';
            ctx.fillRect(cx - 3, cy - 4, 2, 3); ctx.fillRect(cx + 1, cy - 2, 2, 3);
            ctx.fillStyle = '#fbf7ef'; ctx.fillRect(cx - 1, cy - 6, 2, 2);
          }

          if (this.showQ && (ch === '.' || ch === 'S' || ch === 'B') && this.agent.episodes > 0) {
            const qs = this.agent.Q[y * W + x];
            if (Math.max(...qs) !== Math.min(...qs)) {
              let best = 0;
              for (let a = 1; a < 4; a++) if (qs[a] > qs[best]) best = a;
              const [dx, dy] = DIRS[best];
              ctx.fillStyle = '#f5ca63';
              for (let t = -3; t <= 4; t++) ctx.fillRect(cx + dx * t, cy + dy * t, 2, 2);
              ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + dx * 4, cy + dy * 4, 2, 2);
            }
          }

          ctx.fillStyle = 'rgba(20,35,40,0.35)';
          ctx.fillRect(px, py, cs, 1); ctx.fillRect(px, py, 1, cs);
        }
      }

      if (this.dogPos) {
        const px = Math.round((ox + (this.dogPos.x + 0.5) * cell) * k);
        const py = Math.round((oy + (this.dogPos.y + 0.5) * cell) * k);
        const [sw, sh] = size('sdog_y_stand');
        blit(ctx, 'sdog_y_stand', px - Math.round(sw / 2), py - Math.round(sh / 2));
      }
    });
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
      const msg = r.pass ? `Tartufo bianco trovato in ${r.steps} passi!`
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
      `<button class="btn rl-mini" id="ft-qtoggle">${this.showQ ? 'Frecce: SI' : 'Frecce: NO'}</button>` +
      `<button class="btn rl-mini" id="ft-reset">Azzera IA</button></div>` +
      `<div class="rl-canvas-wrap ft-canvas-wrap"><canvas id="ft-canvas"></canvas></div>` +
      `<div class="rl-controls">` +
      pills('gamma', 'Pazienza', [[0.3, 'Subito'], [0.65, 'Media'], [0.95, 'Futuro']]) +
      pills('eps', 'Curiosità', [[0.15, 'Bassa'], [0.4, 'Media'], [0.75, 'Alta']]) +
      `</div></div>` +
      `<div class="s-bottom"><div class="o-result" id="ft-status"></div>` +
      `<div class="s-actions">` +
      `<button class="btn olive big" id="ft-train">Addestra ×40</button>` +
      `<button class="btn primary big" id="ft-test">Cerca tartufi</button>` +
      `<button class="btn big" id="ft-next" disabled>Avanti</button>` +
      '</div></div>';

    this.canvas = this.mount.querySelector('#ft-canvas');
    this.canvas.addEventListener('pointerdown', (e) => this.onTapCanvas(e));
    this.mount.querySelectorAll('.rl-pill').forEach((b) => b.addEventListener('click', () => {
      this.params[b.dataset.k] = Number(b.dataset.v);
      this.render();
    }));
    this.mount.querySelector('#ft-qtoggle').addEventListener('click', () => { this.showQ = !this.showQ; this.render(); });
    this.mount.querySelector('#ft-reset').addEventListener('click', () => this.resetBrain());
    this.mount.querySelector('#ft-train').addEventListener('click', () => this.train(40));
    this.mount.querySelector('#ft-test').addEventListener('click', () => this.runFinal());
    this.mount.querySelector('#ft-next').addEventListener('click', () => this.host.load(this.li + 1));
    this.draw();
    this.renderStatus();
  }
}
