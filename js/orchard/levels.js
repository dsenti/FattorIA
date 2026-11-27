// Minigame 3: Il frutteto. THE LEVELS (12 progressive levels + endless generator).
// The orchard is a unit square (x to the right, y down). Fences can be straight lines
// { type: 'line', x1, y1, x2, y2 } or circular enclosures { type: 'circle', mx, my, r }.
// Each level generates a training sample (visible) and an unseen test batch (revealed on lock).
// No emoji, no L4 words.
export const ORCHARD_LEVELS_VERSION = 2;

const L = (x1, y1, x2, y2) => ({ type: 'line', x1, y1, x2, y2 });
const V = (x) => L(x, 0, x, 1);
const Hz = (y) => L(0, y, 1, y);
const C = (mx, my, r) => ({ type: 'circle', mx, my, r });
const above = (l, x, y) => (l.x2 - l.x1) * (y - l.y1) - (l.y2 - l.y1) * (x - l.x1) < 0;
const inCirc = (c, x, y) => Math.hypot(x - c.mx, y - c.my) < c.r;

export const ORCHARD_LEVELS = [
  {
    id: 'meta', title: 'A metà', hint: 'Trascina un recinto dritto tra alberi e capre.',
    n: 14, testN: 24, fences: 1, tools: ['line'], noise: 0, pass: 0.85,
    truth: [V(0.5)], zone: (x) => (x < 0.5 ? 'tree' : 'goat'),
  },
  {
    id: 'storto', title: 'Di traverso', hint: 'Il recinto può essere anche obliquo.',
    n: 16, testN: 24, fences: 1, tools: ['line'], noise: 0, pass: 0.85,
    truth: [L(0, 0.16, 1, 0.84)], zone: (x, y) => (y < 0.16 + 0.68 * x ? 'tree' : 'goat'),
  },
  {
    id: 'ripido', title: 'Una capra ribelle', hint: 'Una capra sola non cambia il confine migliore.',
    n: 16, testN: 26, fences: 1, tools: ['line'], noise: 1, pass: 0.82,
    truth: [L(0.24, 0, 0.72, 1)], zone: (x, y) => (x < 0.24 + 0.48 * y ? 'tree' : 'goat'),
  },
  {
    id: 'angolo', title: 'Nell\'angolo', hint: 'Usa due recinti dritti per chiudere un angolo.',
    n: 18, testN: 26, fences: 2, tools: ['line'], noise: 0, pass: 0.85,
    truth: [V(0.54), Hz(0.5)], zone: (x, y) => (x < 0.54 && y < 0.5 ? 'tree' : 'goat'),
  },
  {
    id: 'striscia', title: 'La striscia', hint: 'Due recinti paralleli proteggono la fascia in mezzo.',
    n: 18, testN: 26, fences: 2, tools: ['line'], noise: 0, pass: 0.85,
    truth: [Hz(0.32), Hz(0.68)], zone: (x, y) => (y > 0.32 && y < 0.68 ? 'tree' : 'goat'),
  },
  {
    id: 'cuneo', title: 'Il cuneo', hint: 'Due recinti inclinati e qualche intruso.',
    n: 20, testN: 28, fences: 2, tools: ['line'], noise: 1, pass: 0.82,
    truth: [L(0.2, 0, 0.65, 1), L(0, 0.75, 1, 0.3)],
    zone: (x, y) => (x < 0.2 + 0.45 * y && y < 0.75 - 0.45 * x ? 'tree' : 'goat'),
  },
  {
    id: 'vento', title: 'Giorno di vento', hint: 'Alcuni sbagli sono inevitabili: pensa al test!',
    n: 22, testN: 28, fences: 1, tools: ['line'], noise: 3, pass: 0.78,
    truth: [L(0, 0.8, 1, 0.2)], zone: (x, y) => (y > 0.8 - 0.6 * x ? 'tree' : 'goat'),
  },
  {
    id: 'scacchi', title: 'Scacchiera', hint: 'Due recinti che si incrociano creano quattro zone.',
    n: 22, testN: 28, fences: 2, tools: ['line'], noise: 1, pass: 0.82,
    truth: [V(0.5), Hz(0.5)], zone: (x, y) => ((x < 0.5) === (y < 0.5) ? 'tree' : 'goat'),
  },
  {
    id: 'isola', title: 'L\'isola di mele', hint: 'Nuovo! Scegli il recinto tondo per chiudere un\'isola.',
    n: 20, testN: 28, fences: 1, tools: ['line', 'circle'], defaultTool: 'circle', noise: 0, pass: 0.85,
    truth: [C(0.5, 0.5, 0.29)], zone: (x, y) => (inCirc(C(0.5, 0.5, 0.29), x, y) ? 'tree' : 'goat'),
  },
  {
    id: 'anello', title: 'Capre in mezzo', hint: 'Un recinto tondo chiude dentro le capre!',
    n: 20, testN: 28, fences: 1, tools: ['line', 'circle'], defaultTool: 'circle', noise: 1, pass: 0.82,
    truth: [C(0.46, 0.54, 0.28)], zone: (x, y) => (inCirc(C(0.46, 0.54, 0.28), x, y) ? 'goat' : 'tree'),
  },
  {
    id: 'due_isole', title: 'Due radure', hint: 'Servono due recinti tondi per due isole separate.',
    n: 22, testN: 30, fences: 2, tools: ['line', 'circle'], defaultTool: 'circle', noise: 0, pass: 0.84,
    truth: [C(0.28, 0.32, 0.21), C(0.72, 0.68, 0.22)],
    zone: (x, y) => (inCirc(C(0.28, 0.32, 0.21), x, y) || inCirc(C(0.72, 0.68, 0.22), x, y) ? 'tree' : 'goat'),
  },
  {
    id: 'misto', title: 'Frutteto del Matese', hint: 'Combina un recinto dritto e un recinto tondo!',
    n: 24, testN: 30, fences: 2, tools: ['line', 'circle'], defaultTool: 'line', noise: 1, pass: 0.82,
    truth: [V(0.52), C(0.26, 0.52, 0.19)],
    zone: (x, y) => {
      const right = x >= 0.52;
      const pocket = inCirc(C(0.26, 0.52, 0.19), x, y);
      return (right || pocket) ? 'goat' : 'tree';
    },
  },
];

// Endless orchard generator unlocked after level 12 (deterministic for a given index n >= 1).
export function makeEndlessLevel(n) {
  let s = (n * 2654435761 + 9187) >>> 0;
  const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const kind = n % 4;
  if (kind === 1) {
    const y1 = 0.15 + r() * 0.7, y2 = 0.15 + r() * 0.7;
    const flip = r() < 0.5;
    const l = L(0, y1, 1, y2);
    return {
      id: `endless-${n}`, endless: true, title: `Infinito #${n}`, hint: 'Confine obliquo: guarda bene il campione!',
      n: 18, testN: 28, fences: 1, tools: ['line', 'circle'], defaultTool: 'line', noise: n > 4 ? 2 : 1, pass: 0.82,
      truth: [l], zone: (x, y) => ((above(l, x, y) !== flip) ? 'tree' : 'goat'),
    };
  }
  if (kind === 2) {
    const mx = 0.34 + r() * 0.32, my = 0.34 + r() * 0.32, rad = 0.24 + r() * 0.08;
    const inv = r() < 0.5;
    const c = C(mx, my, rad);
    return {
      id: `endless-${n}`, endless: true, title: `Infinito #${n}`, hint: 'Una radura tonda in mezzo al prato.',
      n: 20, testN: 28, fences: 1, tools: ['line', 'circle'], defaultTool: 'circle', noise: 1, pass: 0.82,
      truth: [c], zone: (x, y) => ((inCirc(c, x, y) !== inv) ? 'tree' : 'goat'),
    };
  }
  if (kind === 3) {
    const x0 = 0.38 + r() * 0.24, y0 = 0.38 + r() * 0.24;
    const chess = r() < 0.5;
    return {
      id: `endless-${n}`, endless: true, title: `Infinito #${n}`, hint: 'Due recinti dritti per dividere il campo.',
      n: 22, testN: 30, fences: 2, tools: ['line', 'circle'], defaultTool: 'line', noise: 1, pass: 0.82,
      truth: [V(x0), Hz(y0)],
      zone: (x, y) => (chess ? ((x < x0) === (y < y0) ? 'tree' : 'goat') : (x < x0 && y < y0 ? 'tree' : 'goat')),
    };
  }
  const c1 = C(0.28, 0.28 + r() * 0.44, 0.2), c2 = C(0.72, 0.28 + r() * 0.44, 0.2);
  return {
    id: `endless-${n}`, endless: true, title: `Infinito #${n}`, hint: 'Due isole nel frutteto.',
    n: 22, testN: 30, fences: 2, tools: ['line', 'circle'], defaultTool: 'circle', noise: 1, pass: 0.82,
    truth: [c1, c2], zone: (x, y) => (inCirc(c1, x, y) || inCirc(c2, x, y) ? 'tree' : 'goat'),
  };
}
