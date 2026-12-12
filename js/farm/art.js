// High-craft pixel-art renderer for "La mia fattoria" / "My Farm" — styled after the original
// FattorIA valley map (tools/pixelart/mapgen.py & js/valley.js):
//   - Bayer 4x4 dithered alpine sky, faceted snow-capped Matese mountains, pine treeline & mist
//   - Value-noise dithered wildflower meadow, pebbled lane, 3/4-view stone/stucco farmhouse & red barn
//   - Perspective plowed fields with timber fences, cracked dry earth, pale depleted soil, creeping
//     dark fungal mycelium with shaded colored spore caps, and 4-stage crop-specific pixel plants
//   - Multi-tone outlined birds with 3-frame wing flap, ground shadows, earmuffs & aviator sunglasses
//   - Physical IoT soil sensor stakes with live progress bars & radio arcs
//   - Crop-specific harvest items & sorting trucks for the Lo smistamento-style Harvest Decision Tree
// Zero raw emoji.
import { CROP_BY_ID, FIELD_COSTS, canUnlockAdditionalFields } from './data.js';
import { tr } from '../i18n.js';

const INK = '#22313a';
const OL = '#2e3a3c';

// Exact DAY ramps from tools/pixelart/mapgen.py
const SKY_DAY = ['#79b4d4', '#86bdd9', '#95c6de', '#a6cfe2', '#b8d9e6', '#cbe3e9', '#dcebea'];
const SKY_LATE = ['#6ca9cc', '#7db6d4', '#92c3da', '#a9d0df', '#c2dde2', '#d9e6de', '#ebe9d8'];
const MFAR_LIT = ['#93a8bb', '#a5b9ca', '#b6c8d6'];
const MFAR_DARK = ['#6f849a', '#7d92a7'];
const MFAR_SNOW = ['#cfdbe6', '#e8eff5', '#ffffff'];
const MNEAR_LIT = ['#6a8c8a', '#7b9c97'];
const MNEAR_DARK = ['#4f706d', '#5b7c78'];
const GRASS_RAMP = ['#5f9450', '#699e57', '#74a85f', '#7fb267', '#8bbc71', '#9bc67f'];
const PATH_RAMP = ['#9e8060', '#c3a37a', '#d4b68a', '#e3c99d'];
const PINE_RAMP = ['#1d4630', '#2a5f3e', '#3c7b4c', '#57975c', '#89c278'];
const OAK_RAMP = ['#2c5a2c', '#3c7638', '#559646', '#76b458', '#a6d278'];

const B4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function bay(x, y) {
  return (B4[y & 3][x & 3] + 0.5) / 16;
}

function hsh(x, y, s = 0) {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647)) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) & 0xffff) / 65535;
}

function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const a = hsh(xi, yi, s), b = hsh(xi + 1, yi, s);
  const c = hsh(xi, yi + 1, s), d = hsh(xi + 1, yi + 1, s);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function pickRamp(ramp, t, x, y) {
  const cl = t < 0 ? 0 : t > 1 ? 1 : t;
  const f = cl * (ramp.length - 1);
  let i = f | 0;
  if (f - i > bay(x, y)) i += 1;
  return ramp[i < ramp.length ? i : ramp.length - 1];
}

function hexRgb(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function px(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

function shadowEllipse(ctx, x, y, rx, ry, a = 0.24) {
  ctx.save();
  ctx.fillStyle = `rgba(22, 36, 30, ${a})`;
  ctx.beginPath();
  ctx.ellipse(Math.round(x), Math.round(y), Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ================================================================== 1. WINTER FARMHOUSE OFFICE SCENE
export function drawWinterOffice(canvas, t = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.imageSmoothingEnabled = false;

  // Warm tongue-and-groove timber cabin wall with wood grain
  px(ctx, 0, 0, W, H, '#6d4c34');
  for (let y = 0; y < H; y += 12) {
    px(ctx, 0, y, W, 1, '#4c3320');
    px(ctx, 0, y + 1, W, 2, '#855f43');
    px(ctx, (y * 17) % W, y + 5, 18, 1, '#5e402a');
  }

  // Left paned window looking out onto snowy alpine night
  const wx = 12, wy = 10, ww = 88, wh = 66;
  px(ctx, wx - 4, wy - 4, ww + 8, wh + 8, INK);
  px(ctx, wx - 2, wy - 2, ww + 4, wh + 4, '#b98b5c');
  // Night sky gradient inside window
  px(ctx, wx, wy, ww, 22, '#1a2740');
  px(ctx, wx, wy + 22, ww, 24, '#243b55');
  px(ctx, wx, wy + 44, ww, 22, '#e8f1f8');
  // Crescent moon & stars
  px(ctx, wx + 70, wy + 8, 6, 6, '#fff3c4');
  px(ctx, wx + 72, wy + 7, 5, 5, '#1a2740');
  px(ctx, wx + 18, wy + 9, 1, 1, '#ffffff');
  px(ctx, wx + 46, wy + 6, 1, 1, '#cfdbe6');
  // Faceted snowy alpine peaks outside window
  for (let dx = -16; dx <= 16; dx++) {
    const hgt = 16 - Math.abs(dx);
    px(ctx, wx + 24 + dx, wy + 44 - hgt, 1, hgt, dx < 0 ? '#8fa6bd' : '#cfddea');
    if (hgt > 9) px(ctx, wx + 24 + dx, wy + 44 - hgt, 1, hgt - 9, '#ffffff');
  }
  for (let dx = -18; dx <= 18; dx++) {
    const hgt = 18 - Math.abs(dx);
    px(ctx, wx + 62 + dx, wy + 44 - hgt, 1, hgt, dx < 0 ? '#7d92a7' : '#c2d4e6');
    if (hgt > 10) px(ctx, wx + 62 + dx, wy + 44 - hgt, 1, hgt - 10, '#f4f9fd');
  }
  // Layered snow-laden pine tree
  px(ctx, wx + 41, wy + 36, 3, 12, '#4b3322');
  for (let tier = 0; tier < 3; tier++) {
    const tw = 16 - tier * 4, ty = wy + 38 - tier * 5;
    px(ctx, wx + 42 - tw / 2, ty, tw, 4, '#224f39');
    px(ctx, wx + 42 - tw / 2 + 1, ty - 1, tw - 2, 2, '#eaf4fb');
  }
  // Falling pixel snowflakes
  for (let i = 0; i < 18; i++) {
    const sx = wx + 3 + ((i * 19 + Math.floor(t * 13 + i * 3)) % (ww - 6));
    const sy = wy + 3 + ((i * 13 + Math.floor(t * 21)) % (wh - 6));
    px(ctx, sx, sy, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1, '#ffffff');
  }
  // Window mullions & frosted sill
  px(ctx, wx + ww / 2 - 1, wy, 3, wh, '#b98b5c');
  px(ctx, wx, wy + wh / 2 - 1, ww, 3, '#b98b5c');
  px(ctx, wx - 4, wy + wh + 1, ww + 8, 3, '#eef6fc');

  // Little framed farm photo on cabin wall
  px(ctx, 232, 14, 24, 18, INK);
  px(ctx, 233, 15, 22, 16, '#d9b382');
  px(ctx, 235, 17, 18, 7, '#8ac7ea');
  px(ctx, 235, 24, 18, 5, '#699e57');
  px(ctx, 241, 21, 6, 5, '#c94c38');

  // Heavy oak desk across bottom
  px(ctx, 0, H - 25, W, 3, INK);
  px(ctx, 0, H - 22, W, 3, '#b5835a');
  px(ctx, 0, H - 19, W, 19, '#8b5e3c');

  // Farmer sitting at desk in plaid flannel & knit pom-pom beanie
  const bob = Math.round(Math.sin(t * 4) * 1);
  const fx = 122, fy = H - 56 + bob;
  px(ctx, fx - 13, fy + 7, 7, 26, INK);
  px(ctx, fx - 12, fy + 8, 5, 24, '#4a3222');
  px(ctx, fx - 7, fy + 9, 22, 23, INK);
  px(ctx, fx - 6, fy + 10, 20, 21, '#c94a38');
  px(ctx, fx - 2, fy + 10, 4, 21, '#912e22');
  px(ctx, fx - 6, fy + 16, 20, 3, '#912e22');
  px(ctx, fx + 12, fy + 17, 16, 7, INK);
  px(ctx, fx + 12, fy + 18, 15, 5, '#d95845');
  px(ctx, fx + 26, fy + 19, 5, 4, '#f2c6a0');
  // Head + knit winter beanie
  px(ctx, fx - 4, fy - 6, 18, 16, INK);
  px(ctx, fx - 3, fy - 5, 16, 14, '#f2c6a0');
  px(ctx, fx + 7, fy + 2, 5, 3, '#e0a982');
  px(ctx, fx - 6, fy - 12, 22, 8, INK);
  px(ctx, fx - 5, fy - 11, 20, 6, '#3b6e8c');
  px(ctx, fx - 5, fy - 7, 20, 2, '#558fb0');
  px(ctx, fx + 1, fy - 16, 6, 4, '#f5ca63');
  px(ctx, fx + 9, fy - 1, 2, 3, INK);

  // Desktop PC Monitor with glowing scatter plot & step-tree curve
  const mx = 166, my = H - 73;
  px(ctx, mx - 3, my - 3, 62, 43, INK);
  px(ctx, mx - 2, my - 2, 60, 41, '#cfd6dc');
  px(ctx, mx - 2, my - 2, 60, 2, '#eef3f6');
  px(ctx, mx + 2, my + 2, 52, 31, '#122630');
  px(ctx, mx + 22, my + 38, 12, 6, '#8f9ba3');
  px(ctx, mx + 14, my + 44, 28, 4, INK);
  px(ctx, mx - 18, H - 26, 24, 3, '#d6dde2');
  // Screen axes, points & pulsing regression tree
  px(ctx, mx + 6, my + 27, 44, 1, '#3b6778');
  px(ctx, mx + 6, my + 6, 1, 22, '#3b6778');
  const pts = [[10, 23], [14, 20], [19, 15], [24, 14], [30, 15], [35, 17], [41, 10], [47, 9]];
  for (const [dx, dy] of pts) px(ctx, mx + dx, my + dy, 2, 2, '#7ce0a3');
  const pulse = Math.sin(t * 3) > 0 ? '#ffb347' : '#ff7b3a';
  px(ctx, mx + 8, my + 21, 10, 2, pulse);
  px(ctx, mx + 18, my + 14, 18, 2, pulse);
  px(ctx, mx + 36, my + 10, 13, 2, pulse);

  // Steaming enamel cocoa mug
  const cx = 242, cy = H - 36;
  px(ctx, cx, cy, 11, 11, INK);
  px(ctx, cx + 1, cy + 1, 9, 9, '#d95843');
  px(ctx, cx + 1, cy + 1, 9, 2, '#f28b78');
  px(ctx, cx + 11, cy + 2, 3, 6, INK);
  const stOff = Math.floor(t * 4) % 5;
  px(ctx, cx + 3, cy - 4 - stOff, 2, 3, 'rgba(255,255,255,0.75)');
  px(ctx, cx + 7, cy - 7 - ((stOff + 2) % 5), 2, 3, 'rgba(255,255,255,0.6)');
}

// ================================================================== 2. NEIGHBOR CONSULTING REACTION
export function drawNeighborReaction(canvas, mood = 'ask', t = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.imageSmoothingEnabled = false;

  const bgTop = mood === 'love' ? '#ffe6e0' : mood === 'angry' ? '#ebd0cb' : '#d8ebf2';
  const bgBot = mood === 'love' ? '#fff4f0' : mood === 'angry' ? '#f7e4e0' : '#eef7f0';
  px(ctx, 0, 0, W, H * 0.5, bgTop);
  px(ctx, 0, H * 0.5, W, H * 0.5, bgBot);

  // Meadow & rustic fence behind neighbor
  px(ctx, 0, H - 23, W, 23, '#7fb267');
  px(ctx, 0, H - 25, W, 2, '#5f9450');
  for (let x = 8; x < W; x += 22) {
    px(ctx, x - 1, H - 36, 6, 15, INK);
    px(ctx, x, H - 35, 4, 13, '#a87452');
  }
  px(ctx, 0, H - 31, W, 4, INK);
  px(ctx, 0, H - 30, W, 2, '#c8966c');

  const cx = Math.round(W / 2), cy = Math.round(H / 2) + 6;
  const shakeX = mood === 'angry' ? Math.round(Math.sin(t * 28) * 2) : 0;
  const bobY = mood === 'love' ? Math.round(Math.abs(Math.sin(t * 6)) * -3) : 0;
  const nx = cx + shakeX, ny = cy + bobY;

  // Overalls & plaid shirt
  px(ctx, nx - 17, ny + 8, 34, 23, INK);
  px(ctx, nx - 15, ny + 10, 30, 21, '#c95c48');
  px(ctx, nx - 11, ny + 13, 22, 18, '#3d6b8c');
  px(ctx, nx - 10, ny + 10, 4, 8, '#3d6b8c');
  px(ctx, nx + 6, ny + 10, 4, 8, '#3d6b8c');
  px(ctx, nx - 9, ny + 14, 2, 2, '#f5ca63');
  px(ctx, nx + 7, ny + 14, 2, 2, '#f5ca63');

  // Head & Woven Straw Hat
  const skin = mood === 'angry' ? '#e66353' : '#f4c7a1';
  const skinSh = mood === 'angry' ? '#c94738' : '#dba881';
  px(ctx, nx - 13, ny - 14, 26, 23, INK);
  px(ctx, nx - 11, ny - 12, 22, 19, skin);
  px(ctx, nx - 11, ny + 3, 22, 4, skinSh);
  // Straw hat
  px(ctx, nx - 21, ny - 18, 42, 5, INK);
  px(ctx, nx - 19, ny - 17, 38, 3, '#e8c167');
  px(ctx, nx - 13, ny - 26, 26, 9, INK);
  px(ctx, nx - 11, ny - 24, 22, 7, '#f5d47e');
  px(ctx, nx - 11, ny - 19, 22, 2, '#b84435');

  const drawHeart = (hx, hy, col = '#e63946') => {
    px(ctx, hx - 4, hy - 3, 4, 4, INK);
    px(ctx, hx + 1, hy - 3, 4, 4, INK);
    px(ctx, hx - 5, hy - 2, 11, 4, INK);
    px(ctx, hx - 3, hy - 2, 3, 3, col);
    px(ctx, hx + 1, hy - 2, 3, 3, col);
    px(ctx, hx - 4, hy - 1, 9, 3, col);
    px(ctx, hx - 3, hy + 2, 7, 2, col);
    px(ctx, hx - 1, hy + 4, 3, 2, col);
    px(ctx, hx - 3, hy - 2, 1, 1, '#ffb3c1');
  };

  if (mood === 'love') {
    drawHeart(nx - 5, ny - 4, '#e0243c');
    drawHeart(nx + 6, ny - 4, '#e0243c');
    px(ctx, nx - 5, ny + 2, 10, 3, INK);
    px(ctx, nx - 4, ny + 2, 8, 2, '#ffffff');
    for (let i = 0; i < 4; i++) {
      const ang = t * 3.2 + (i * Math.PI) / 2;
      const hx = cx + Math.round(Math.cos(ang) * 36);
      const hy = ny - 12 + Math.round(Math.sin(ang) * 14);
      drawHeart(hx, hy, i % 2 === 0 ? '#e63946' : '#ff6b8b');
    }
  } else if (mood === 'angry') {
    px(ctx, nx - 8, ny - 8, 5, 2, INK);
    px(ctx, nx - 5, ny - 6, 3, 2, INK);
    px(ctx, nx + 4, ny - 8, 5, 2, INK);
    px(ctx, nx + 2, ny - 6, 3, 2, INK);
    px(ctx, nx - 6, ny - 4, 3, 3, '#ffffff');
    px(ctx, nx + 3, ny - 4, 3, 3, '#ffffff');
    px(ctx, nx - 5, ny - 3, 2, 2, INK);
    px(ctx, nx + 4, ny - 3, 2, 2, INK);
    px(ctx, nx - 5, ny + 1, 10, 5, INK);
    px(ctx, nx - 3, ny + 2, 6, 3, '#6e1111');
    const puff = Math.round((t * 18) % 8);
    px(ctx, nx - 23 - puff, ny - 8, 6, 5, '#ffffff');
    px(ctx, nx - 26 - puff, ny - 11, 5, 5, '#dce4e8');
    px(ctx, nx + 17 + puff, ny - 8, 6, 5, '#ffffff');
    px(ctx, nx + 21 + puff, ny - 11, 5, 5, '#dce4e8');
    // Storm cloud + lightning overhead
    px(ctx, cx - 19, 5, 38, 11, INK);
    px(ctx, cx - 18, 6, 36, 9, '#44505c');
    px(ctx, cx - 12, 3, 24, 6, '#5c6b7a');
    if (Math.sin(t * 14) > -0.2) {
      px(ctx, cx - 1, 16, 4, 4, '#ffd43b');
      px(ctx, cx - 3, 19, 4, 4, '#fff07c');
    }
  } else {
    px(ctx, nx - 6, ny - 5, 3, 3, INK);
    px(ctx, nx + 4, ny - 5, 3, 3, INK);
    px(ctx, nx - 5, ny - 5, 1, 1, '#ffffff');
    px(ctx, nx + 5, ny - 5, 1, 1, '#ffffff');
    px(ctx, nx - 3, ny + 2, 7, 2, INK);
  }
}

// ================================================================== 3. DETAILED PIXEL BIRDS & PHOTO CARDS
export function drawBirdSprite(ctx, x, y, type = 'crow', flying = false, t = 0, scale = 1) {
  const s = scale;
  const p = (dx, dy, w, h, c) => px(ctx, x + dx * s, y + dy * s, w * s, h * s, c);

  // Species palettes with multi-tone plumage shading
  const pal = type === 'shades'
    ? { dark: '#18222c', mid: '#283848', hi: '#455e75', belly: '#eef5f8', tail: '#1f5366', wingHi: '#ffffff' }
    : type === 'earmuff'
      ? { dark: '#28223b', mid: '#433963', hi: '#65568f', belly: '#534678', tail: '#28223b', wingHi: '#8a7ab8' }
      : type === 'vip'
        ? { dark: '#171326', mid: '#2d2547', hi: '#4e4178', belly: '#624b94', tail: '#171326', wingHi: '#8c72c4' }
        : { dark: '#1d242b', mid: '#2f3a45', hi: '#4a5a6b', belly: '#374452', tail: '#1d242b', wingHi: '#607387' };

  const peckDip = !flying && Math.sin(t * 9 + x * 0.3) > 0.45 ? 2 : 0;

  // Ground shadow (farther below & softer when flying)
  if (flying) {
    shadowEllipse(ctx, x, y + 11 * s, 7 * s, 2.2 * s, 0.2);
  } else {
    shadowEllipse(ctx, x, y + 7 * s, 8 * s, 2.5 * s, 0.3);
  }

  // Notched tail feathers with dark outline
  p(-12, -2, 6, 4, OL);
  p(-11, -1, 5, 2, pal.tail);
  p(-12, 0, 2, 1, pal.hi);

  // Legs & 3-toed claws when perched
  if (!flying) {
    p(-2, 4, 2, 4, '#c97a1e');
    p(2, 4, 2, 4, '#e0962f');
    p(-3, 7, 4, 1, '#c97a1e');
    p(1, 7, 4, 1, '#e0962f');
    if (type === 'vip') p(2, 5, 2, 1, '#ffd43b'); // VIP gold leg band!
  }

  // Plump outlined bird body with shaded back & breast
  p(-7, -3, 13, 8, OL);
  p(-6, -2, 11, 6, pal.mid);
  p(-5, -2, 9, 2, pal.hi);
  p(-4, 1, 8, 3, pal.belly);
  // Starling iridescent speckles
  if (type === 'earmuff') {
    p(-3, 0, 1, 1, '#e0d6ff');
    p(0, 2, 1, 1, '#b8f2e6');
  }

  // Layered 3-phase flapping / folded wing
  const flapPhase = flying ? Math.floor((t * 14 + x * 0.1) % 3) : -1;
  if (flapPhase === 0) {
    // Wing raised high
    p(-4, -9, 7, 7, OL);
    p(-3, -8, 5, 5, pal.dark);
    p(-2, -7, 3, 3, pal.wingHi);
  } else if (flapPhase === 2) {
    // Wing swept down
    p(-4, 0, 7, 6, OL);
    p(-3, 1, 5, 4, pal.dark);
    p(-2, 1, 3, 2, pal.wingHi);
  } else {
    // Mid / folded wing
    p(-5, -2, 8, 5, OL);
    p(-4, -1, 6, 3, pal.dark);
    p(-3, -1, 4, 1, pal.wingHi);
  }

  // Outlined head + two-tone curved beak (dips down when pecking!)
  const hy = -6 + peckDip;
  p(3, hy - 1, 8, 7, OL);
  p(4, hy, 6, 5, pal.mid);
  p(5, hy, 4, 2, pal.hi);
  // Two-tone beak
  p(10, hy + 1 + (peckDip ? 1 : 0), 5, 4, OL);
  p(10, hy + 2 + (peckDip ? 1 : 0), 4, 2, '#f5b038');
  p(10, hy + 2 + (peckDip ? 1 : 0), 3, 1, '#ffd97d');
  // Eye + white specular glint
  p(7, hy + 1, 2, 2, '#11161c');
  p(8, hy + 1, 1, 1, '#ffffff');

  // Chunky orange/gold acoustic ear-defender earmuffs!
  if (type === 'earmuff' || type === 'vip') {
    const cupMain = type === 'vip' ? '#ffd43b' : '#ff7b29';
    const cupHi = type === 'vip' ? '#fff3b0' : '#ffb86b';
    p(4, hy - 3, 6, 2, OL);
    p(5, hy - 2, 4, 1, '#5a6b78'); // spring headband
    p(3, hy, 4, 5, OL);
    p(4, hy + 1, 2, 3, cupMain);
    p(4, hy + 1, 1, 2, cupHi);
  }

  // Sleek mirrored aviator pixel sunglasses!
  if (type === 'shades' || type === 'vip') {
    p(4, hy + 1, 7, 3, '#0b0f14');
    p(6, hy + 1, 5, 3, '#141d26');
    p(7, hy + 1, 2, 1, '#7ce8ff');
    p(9, hy + 2, 1, 1, '#ffffff');
  }
}

export function drawBirdPhotoCard(canvas, card, t = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.imageSmoothingEnabled = false;

  if (card.bg === 'sky') {
    // Dithered valley sky + distant snow peak + multi-lobe pixel clouds
    for (let y = 0; y < H; y += 2) {
      for (let x = 0; x < W; x += 2) {
        px(ctx, x, y, 2, 2, pickRamp(SKY_DAY, y / H, x >> 1, y >> 1));
      }
    }
    // Distant mountain silhouette at bottom of sky shot
    for (let x = 0; x < W; x += 2) {
      const mh = Math.max(0, 10 - Math.abs(x - W * 0.72) * 0.45);
      if (mh > 0) {
        px(ctx, x, H - mh, 2, mh, x < W * 0.72 ? '#7d92a7' : '#a5b9ca');
        if (mh > 6) px(ctx, x, H - mh, 2, 3, '#eef5fa');
      }
    }
    // Fluffy pixel cloud
    px(ctx, 8, 12, 24, 6, '#b3c8d8');
    px(ctx, 8, 10, 24, 6, '#eaf3f8');
    px(ctx, 13, 7, 14, 5, '#ffffff');
  } else {
    // Detailed plowed soil furrows + pebbles + green sprouts
    for (let y = 0; y < H; y += 2) {
      const band = y % 10;
      const base = band < 2 ? '#5c3f2b' : band < 5 ? '#76563c' : band < 8 ? '#8a6748' : '#9c7854';
      px(ctx, 0, y, W, 2, base);
    }
    for (let i = 0; i < 14; i++) {
      px(ctx, (i * 23 + 5) % (W - 4), (i * 17 + 3) % (H - 4), 2, 2, i % 2 ? '#a88460' : '#4f3523');
    }
    for (let x = 8; x < W - 6; x += 16) {
      px(ctx, x, H - 12, 2, 6, '#2c5a2c');
      px(ctx, x - 2, H - 14, 3, 3, '#559646');
      px(ctx, x + 1, H - 14, 3, 3, '#86c05c');
    }
  }

  if (card.isBird) {
    drawBirdSprite(ctx, Math.round(W / 2) - 3, Math.round(H / 2) + 2, card.species, card.bg === 'sky', t, 2);
  } else if (card.decoy === 'leaf') {
    // Detailed swirling autumn oak/maple leaves with veins
    const leaves = [[W / 2 - 12, H / 2 - 5, '#c95328', '#f08c3a'], [W / 2 + 3, H / 2 + 3, '#b8431e', '#e37830']];
    for (const [lx, ly, dk, hi] of leaves) {
      px(ctx, lx - 1, ly - 1, 12, 9, OL);
      px(ctx, lx, ly, 10, 7, dk);
      px(ctx, lx + 2, ly - 2, 6, 4, hi);
      px(ctx, lx - 3, ly + 3, 4, 2, '#5c3a21');
    }
  } else if (card.decoy === 'tractor') {
    // Mini vintage red tractor decoy (matching valley.js 'trattore')
    const tx = Math.round(W / 2) - 2, ty = Math.round(H / 2) + 2;
    px(ctx, tx + 8, ty - 14, 3, 8, OL);
    px(ctx, tx - 12, ty - 14, 12, 3, OL);
    px(ctx, tx - 11, ty - 13, 10, 2, '#f5e9d3');
    px(ctx, tx - 11, ty - 11, 2, 7, OL);
    px(ctx, tx - 2, ty - 11, 2, 7, OL);
    px(ctx, tx - 12, ty - 4, 25, 9, OL);
    px(ctx, tx - 11, ty - 3, 23, 7, '#cc3d2d');
    px(ctx, tx - 10, ty - 3, 20, 2, '#eb5b49');
    px(ctx, tx - 13, ty - 1, 12, 12, OL);
    px(ctx, tx - 11, ty + 1, 8, 8, '#2b353b');
    px(ctx, tx - 9, ty + 3, 4, 4, '#f5ca63');
    px(ctx, tx + 5, ty + 3, 8, 8, OL);
    px(ctx, tx + 7, ty + 5, 4, 4, '#f5ca63');
  }
}

// ================================================================== 4. SOIL SENSOR & SOIL SAMPLER TEXTURES
export function drawSoilBackdropPx(ctx, W, H, truth, applied, isWater) {
  const step = 4;
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      if (applied) {
        const u = (x + step * 0.5) / W, v = (y + step * 0.5) / H;
        drawSoilCellPx(ctx, x, y, step, truth(u, v), isWater);
      } else {
        // Rich dithered unprobed topsoil cover with subtle furrow rows & clods
        const n = vnoise(x * 0.08, y * 0.08, 17);
        const furrow = ((y >> 2) % 4 === 0) ? -0.1 : 0;
        const ramp = ['#4e3727', '#5c4230', '#6b4d38', '#7a5942'];
        px(ctx, x, y, step, step, pickRamp(ramp, n + furrow, x >> 2, y >> 2));
      }
    }
  }
  if (!applied) {
    // Tiny border grass tufts & pebbles so it looks like a real field soil bed
    for (let i = 0; i < 24; i++) {
      const gx = (i * 37 + 9) % (W - 8) + 4;
      const gy = i < 12 ? 3 : H - 7;
      px(ctx, gx, gy, 3, 3, '#4f8242');
      px(ctx, gx + 1, gy - 1, 2, 2, '#7fb267');
    }
  }
}

export function drawSoilCellPx(ctx, x, y, step, needsTreatment, isWater) {
  const h = hsh(x >> 2, y >> 2, 91);
  if (isWater) {
    if (needsTreatment) {
      // Parched sun-cracked ochre desert earth
      const col = h < 0.35 ? '#c79b5c' : h < 0.78 ? '#d8b074' : '#e6c58e';
      px(ctx, x, y, step, step, col);
      if (h > 0.84) px(ctx, x, y + 1, step, 1, '#5e3c1e'); // dark dry crack!
    } else {
      // Moist dark loam with tiny water glints
      const col = h < 0.4 ? '#355442' : h < 0.82 ? '#416952' : '#4f7d63';
      px(ctx, x, y, step, step, col);
      if (h > 0.88) px(ctx, x + 1, y + 1, 2, 2, '#7cc9f0');
    }
  } else if (needsTreatment) {
    // Nutrient-depleted leached pale-yellow soil
    const col = h < 0.38 ? '#bfb262' : h < 0.8 ? '#d4c674' : '#e5d88a';
    px(ctx, x, y, step, step, col);
    if (h > 0.85) px(ctx, x + 1, y + 1, 2, 1, '#8c7a32');
  } else {
    // Rich dark fertile humus with emerald vitality specks
    const col = h < 0.4 ? '#355e3c' : h < 0.82 ? '#43754b' : '#538c5c';
    px(ctx, x, y, step, step, col);
    if (h > 0.87) px(ctx, x + 1, y + 1, 2, 2, '#8ce87b');
  }
}

// Draws an actual physical pixel-art IoT Soil Sensor stake at (sx, sy)!
// While `progress < 1`, shows blinking amber LED, sonar ring & filling pixel progress bar.
// Once `progress >= 1`, lights emerald/cyan LED and pulses a wireless telemetry arc!
export function drawSoilSensorPx(ctx, sx, sy, progress, probeLv = 0, t = 0) {
  const x = Math.round(sx), y = Math.round(sy);
  const ready = progress >= 1;

  // Expanding underground scanning pulse while sensor is taking its reading!
  if (!ready) {
    const pulseR = 6 + ((t * 22) % 16);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 196, 61, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(x, y + 2, pulseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  shadowEllipse(ctx, x, y + 5, 7, 2.5, 0.32);

  // Twin stainless steel probe prongs planted into the soil
  px(ctx, x - 3, y - 1, 3, 7, OL);
  px(ctx, x - 2, y - 1, 1, 6, '#b8c7cf');
  px(ctx, x + 1, y - 1, 3, 7, OL);
  px(ctx, x + 2, y - 1, 1, 6, '#dce6eb');

  // Weatherproof IoT sensor body housing (upgraded tiers get sleeker dual-band look!)
  const bodyCol = probeLv >= 2 ? '#e3f4f7' : probeLv === 1 ? '#eef4f5' : '#e8e2d5';
  px(ctx, x - 6, y - 10, 13, 10, OL);
  px(ctx, x - 5, y - 9, 11, 8, bodyCol);
  px(ctx, x + 3, y - 9, 3, 8, '#b0bcc2'); // right side shadow
  // Dark mini LCD telemetry window
  px(ctx, x - 4, y - 7, 6, 4, '#18303b');
  if (ready) {
    px(ctx, x - 3, y - 6, 4, 1, '#5ce6f5');
    px(ctx, x - 3, y - 4, 3, 1, '#5ce675');
  } else {
    const scanX = Math.floor((t * 8) % 4);
    px(ctx, x - 3 + scanX, y - 5, 1, 2, '#ffb703');
  }
  // Status LED
  const ledCol = ready
    ? '#5ce675'
    : (Math.sin(t * 14) > 0 ? '#ffb703' : '#8a5a00');
  px(ctx, x + 3, y - 7, 2, 2, ledCol);

  // Photovoltaic solar cap on top + whip antenna
  px(ctx, x - 7, y - 12, 15, 3, OL);
  px(ctx, x - 6, y - 11, 13, 2, probeLv >= 1 ? '#1e5799' : '#4a5d6b');
  px(ctx, x - 4, y - 11, 3, 1, '#6eb4f7');
  px(ctx, x, y - 17, 2, 5, OL);
  px(ctx, x - 1, y - 19, 4, 3, OL);
  px(ctx, x, y - 18, 2, 2, ready ? '#5ce6f5' : '#ffb703');

  if (!ready) {
    // Crisp pixel progress bar floating above antenna while sensor measures!
    const bw = 22, bh = 5;
    const bx = x - Math.floor(bw / 2), by = y - 27;
    px(ctx, bx - 1, by - 1, bw + 2, bh + 2, OL);
    px(ctx, bx, by, bw, bh, '#23323b');
    const fillW = Math.max(1, Math.round(bw * Math.max(0, Math.min(1, progress))));
    px(ctx, bx, by, fillW, bh, progress > 0.7 ? '#5ce6f5' : '#ffb703');
  } else {
    // Wireless radio wave ping once reading is live!
    const wave = (t * 1.4 + (x * 0.03)) % 1;
    ctx.save();
    ctx.strokeStyle = `rgba(92, 230, 245, ${0.85 * (1 - wave)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x + 1, y - 18, 3 + wave * 9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  }
}

// ================================================================== 5. CROP HARVEST ITEMS & SORTING TRUCKS
// Draws a crop-specific harvested item at (cx, cy) inside the Lo smistamento-style Harvest Decision Tree!
export function drawCropHarvestItemPx(ctx, cropId, item, cx, cy, scale = 1) {
  const s = scale;
  const p = (dx, dy, w, h, c) => px(ctx, cx + dx * s, cy + dy * s, w * s, h * s, c);
  const trt = item?.traits || {};

  if (cropId === 'wheat') {
    const big = trt.q_big !== false;
    const pale = !!trt.q_pale;
    const gold = pale ? '#e8d999' : '#ebb438';
    const hi = pale ? '#fff9db' : '#ffe382';
    const sh = '#b57e22';
    // Stalk
    p(-1, 2, 2, 7, '#9e7428');
    // Braided wheat ear (noticeably large & plump vs small thin grain!)
    const hw = big ? 4 : 2.5;
    const hh = big ? 8 : 5;
    p(-hw - 1, -hh + 2, hw * 2 + 2, hh + 2, OL);
    p(-hw, -hh + 3, hw * 2, hh, gold);
    p(-hw + 1, -hh + 3, Math.max(1, hw - 1), hh - 1, hi);
    p(0, -hh + 4, hw, hh - 1, sh);
    // Awns / whiskers
    p(-2, -hh, 1, 2, '#d4a23a');
    p(1, -hh, 1, 2, '#d4a23a');
    if (trt.q_twin) p(hw, -3, 2, 5, gold);
  } else if (cropId === 'straw') {
    const intact = trt.q_intact !== false;
    const ripe = trt.q_ripe !== false;
    const big = trt.q_big !== false;
    const col = ripe ? '#de352c' : '#8bbf4b';
    const hi = ripe ? '#ff7b6b' : '#b8e376';
    const sh = ripe ? '#9e1c18' : '#5e8c2a';
    const rw = big ? 5 : 4;
    // Berry body
    p(-rw - 1, -4, rw * 2 + 2, 10, OL);
    p(-rw, -3, rw * 2, 8, col);
    p(-rw + 1, -2, 2, 4, hi);
    p(1, -2, rw - 1, 7, sh);
    p(-rw + 2, 5, rw * 2 - 4, 2, col);
    // Tiny achene seeds
    p(-2, 0, 1, 1, '#ffe680');
    p(1, 2, 1, 1, '#ffe680');
    p(0, -1, 1, 1, '#ffe680');
    // Green leafy calyx cap
    p(-4, -6, 8, 3, OL);
    p(-3, -5, 6, 2, '#3d8a3e');
    p(-1, -7, 2, 2, '#2d6330');
    // Bite / peck notch if damaged (!intact)
    if (!intact) {
      p(rw - 2, -1, 4, 4, '#fbf7ef');
      p(rw - 3, 0, 2, 2, '#6e3229');
    }
  } else if (cropId === 'grape') {
    const clean = trt.q_clean !== false;
    const sweet = trt.q_sweet !== false;
    const firm = trt.q_firm !== false;
    const main = sweet ? '#6c3a9e' : '#589c7e';
    const hi = sweet ? '#b384e6' : '#96d9b8';
    const sh = sweet ? '#47216e' : '#396e56';
    // Stem & vine leaf
    p(-1, -8, 2, 4, '#5a3e2e');
    p(-5, -7, 4, 3, '#4ca35b');
    // Clustered round grape berries
    const orbs = [[-3, -4], [1, -4], [-5, -1], [-1, -1], [3, -1], [-3, 2], [1, 2], [-1, 5]];
    for (const [ox, oy] of orbs) {
      const squish = firm ? 4 : 3;
      p(ox - 1, oy - 1, 5, squish + 1, OL);
      p(ox, oy, 3, squish - 1, main);
      p(ox, oy, 1, 1, hi);
      p(ox + 2, oy + 1, 1, 1, sh);
    }
    // Mold / rot spots if !clean
    if (!clean) {
      p(-2, -1, 3, 3, '#c8d1be');
      p(1, 2, 3, 2, '#8b997e');
    }
  } else {
    // Alpine Saffron: lilac crocus / crimson 3-thread stigma bundle (q_pure, q_long, q_dry, q_aroma)!
    const pure = trt.q_pure !== false;
    const dry = trt.q_dry !== false;
    const longT = trt.q_long !== false;
    const aroma = trt.q_aroma !== false;
    const len = longT ? 8 : 4;
    // Lilac crocus cup at base
    p(-4, 2, 9, 5, OL);
    p(-3, 3, 7, 3, '#8f62c9');
    p(-2, 3, 3, 2, '#bfa0eb');
    // 3 precious crimson saffron stigma threads fanning upward
    p(-4, 2 - len, 3, len + 1, OL);
    p(-1, 1 - len, 3, len + 2, OL);
    p(2, 2 - len, 3, len + 1, OL);
    p(-3, 3 - len, 1, len, '#d92323');
    p(0, 2 - len, 1, len + 1, '#ff6b57');
    p(3, 3 - len, 1, len, '#d92323');
    // Yellow pollen dust clump if impure (!q_pure)
    if (!pure) p(-2, 0, 5, 3, '#f5d442');
    // Dew droplet if not dried (!q_dry)
    if (!dry) {
      p(3, -3, 3, 3, '#4cc9f0');
      p(3, -3, 1, 1, '#ffffff');
    }
    // Warm golden aroma wave pixel if rich aroma (q_aroma)
    if (aroma) p(0, -len - 2, 2, 2, '#ffe066');
  }
}

// Draws a mini Lo smistamento-style delivery truck / bin at (tx, ty, w, h)
export function drawHarvestTruckPx(ctx, x, y, w, h, color, label) {
  // Cargo box + cab
  const cabW = Math.max(12, Math.round(w * 0.24));
  const boxW = w - cabW - 2;
  // Shadow
  px(ctx, x + 2, y + h - 2, w - 2, 3, 'rgba(20,30,36,0.25)');
  // Cargo body
  px(ctx, x, y, boxW, h - 4, OL);
  px(ctx, x + 2, y + 2, boxW - 4, h - 8, '#e3cfa8');
  // Colored category emblem plate on cargo side
  px(ctx, x + 4, y + 4, boxW - 8, h - 12, OL);
  px(ctx, x + 5, y + 5, boxW - 10, h - 14, color);
  px(ctx, x + 5, y + 5, boxW - 10, 2, 'rgba(255,255,255,0.35)');
  // Truck cab on right
  const cx0 = x + boxW + 1;
  px(ctx, cx0, y + 5, cabW, h - 9, OL);
  px(ctx, cx0 + 1, y + 6, cabW - 2, h - 11, '#52798c');
  px(ctx, cx0 + 3, y + 8, cabW - 5, 6, '#cfeaf2'); // windshield
  // Wheels
  for (const wx of [x + 6, x + w - 12]) {
    px(ctx, wx, y + h - 7, 7, 7, OL);
    px(ctx, wx + 2, y + h - 5, 3, 3, '#e8e0cf');
  }
  if (label) {
    ctx.font = '700 9px "Chakra Petch", system-ui, sans-serif';
    ctx.textAlign = 'center';
    const tw = Math.min(w + 6, Math.ceil(ctx.measureText(label).width) + 6);
    const lx = Math.round(x + w / 2 - tw / 2);
    px(ctx, lx, y + h + 1, tw, 12, '#1c272e');
    ctx.fillStyle = '#fff7e6';
    ctx.fillText(label, x + w / 2, y + h + 10, w + 4);
  }
}

// ================================================================== 6. CACHED 2X PIXEL-ART VALLEY BACKDROP
let bgCache = null;
let bgKey = '';

function drawPixelPine(ctx, cx, baseY, scale = 1) {
  const h = Math.round(15 * scale);
  px(ctx, cx - 1, baseY - 3, 2, 4, '#5a3e2e');
  for (let y = 0; y < h; y++) {
    const prog = y / h;
    const tier = (y * 3 / h) | 0;
    const w = Math.max(1, Math.round((1 + prog * 6.5 - (tier * 0.7)) * scale));
    for (let dx = -w; dx <= w; dx++) {
      const shade = 0.55 - (dx / (w + 1)) * 0.35 - prog * 0.15;
      px(ctx, cx + dx, baseY - 3 - (h - y), 1, 1, pickRamp(PINE_RAMP, shade, cx + dx, baseY - y));
    }
  }
}

function drawPixelOak(ctx, cx, baseY, scale = 1) {
  px(ctx, cx - 1, baseY - 4, 3, 5, '#5a3e2e');
  px(ctx, cx, baseY - 4, 1, 4, '#7a5440');
  const rx = Math.round(6 * scale), ry = Math.round(5 * scale);
  const cy = baseY - 4 - ry;
  for (let dy = -ry - 1; dy <= ry + 1; dy++) {
    for (let dx = -rx - 1; dx <= rx + 1; dx++) {
      const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (d <= 1.22 && d > 0.92) {
        px(ctx, cx + dx, cy + dy, 1, 1, OL);
      } else if (d <= 0.92) {
        const l = 0.58 - (dx / rx) * 0.28 - (dy / ry) * 0.3;
        px(ctx, cx + dx, cy + dy, 1, 1, pickRamp(OAK_RAMP, l, cx + dx, cy + dy));
      }
    }
  }
}

function getValleyBackdrop(artW, artH, lateSummer) {
  const key = `${artW}x${artH}:${lateSummer ? 1 : 0}`;
  if (bgCache && bgKey === key) return bgCache;

  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (!cv) return null;
  cv.width = artW;
  cv.height = artH;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;

  const horY = Math.round(artH * 0.27);
  const skyRamp = lateSummer ? SKY_LATE : SKY_DAY;

  // 1. Bayer-dithered Sky + glowing pixel Sun (exact mapgen.py style)
  for (let y = 0; y <= horY; y++) {
    const u = Math.pow(y / Math.max(1, horY), 1.1);
    for (let x = 0; x < artW; x++) {
      c.fillStyle = pickRamp(skyRamp, u, x, y);
      c.fillRect(x, y, 1, 1);
    }
  }
  const sx = artW - 22, sy = 13;
  for (let dy = -11; dy <= 11; dy++) {
    for (let dx = -11; dx <= 11; dx++) {
      const r = Math.hypot(dx, dy);
      if (r <= 5.5) {
        c.fillStyle = r < 3.2 ? '#fff3c4' : '#f8d070';
        c.fillRect(sx + dx, sy + dy, 1, 1);
      } else if (r <= 10.5 && bay(sx + dx, sy + dy) < (1 - (r - 5.5) / 5) * 0.65) {
        c.fillStyle = '#fff6d8';
        c.fillRect(sx + dx, sy + dy, 1, 1);
      }
    }
  }

  // 2. Far Snow-Capped Faceted Matese Mountains + Near Foothills
  const peaks = [
    { x: Math.round(artW * 0.14), h: 25, w: 34, far: true },
    { x: Math.round(artW * 0.42), h: 31, w: 42, far: true },
    { x: Math.round(artW * 0.74), h: 27, w: 38, far: true },
    { x: Math.round(artW * 0.94), h: 22, w: 28, far: true },
    { x: Math.round(artW * 0.27), h: 17, w: 30, far: false },
    { x: Math.round(artW * 0.60), h: 18, w: 32, far: false },
  ];
  for (const pk of peaks) {
    const top = horY - pk.h;
    for (let y = top; y < horY; y++) {
      const dy = y - top;
      const span = Math.round((dy / pk.h) * pk.w);
      const ridgeShift = Math.round(Math.sin(dy * 0.35 + pk.x) * 1.5);
      for (let dx = -span; dx <= span; dx++) {
        const px0 = pk.x + dx;
        if (px0 < 0 || px0 >= artW) continue;
        const eastLit = dx >= ridgeShift;
        const snowLine = pk.far ? pk.h * (0.42 + 0.08 * Math.sin(px0 * 0.5)) : 999;
        if (dy < snowLine) {
          c.fillStyle = pickRamp(MFAR_SNOW, eastLit ? 0.85 : 0.25, px0, y);
        } else if (pk.far) {
          c.fillStyle = pickRamp(eastLit ? MFAR_LIT : MFAR_DARK, dy / pk.h, px0, y);
        } else {
          c.fillStyle = pickRamp(eastLit ? MNEAR_LIT : MNEAR_DARK, dy / pk.h, px0, y);
        }
        c.fillRect(px0, y, 1, 1);
      }
    }
  }

  // 3. Horizon Pine Forest Treeline + Soft Dithered Valley Mist
  for (let x = 0; x < artW; x++) {
    const th = 5 + Math.round(vnoise(x * 0.25, 3.1, 5) * 5) + ((x % 5 === 0) ? 2 : 0);
    for (let y = horY - th; y <= horY; y++) {
      const u = (y - (horY - th)) / Math.max(1, th);
      c.fillStyle = pickRamp(PINE_RAMP.slice(0, 4), 0.7 - u * 0.5, x, y);
      c.fillRect(x, y, 1, 1);
    }
  }

  // 4. Value-Noise Bayer-Dithered Valley Meadow + Pebbled Farm Lane
  for (let y = horY + 1; y < artH; y++) {
    const laneHalf = 4.5 + ((y - horY) / Math.max(1, artH - horY)) * 3.5;
    const laneCx = artW * 0.5 + Math.sin((y - horY) * 0.05) * 1.2;
    for (let x = 0; x < artW; x++) {
      const dLane = Math.abs(x - laneCx);
      if (dLane <= laneHalf) {
        const edge = dLane > laneHalf - 1.3 ? -0.22 : 0;
        const pn = vnoise(x * 0.35, y * 0.35, 31);
        c.fillStyle = pickRamp(PATH_RAMP, 0.35 + pn * 0.55 + edge, x, y);
      } else {
        const gn = vnoise(x * 0.09, y * 0.09, 11) * 0.75 + vnoise(x * 0.3, y * 0.3, 23) * 0.25;
        c.fillStyle = pickRamp(GRASS_RAMP, gn, x, y);
      }
      c.fillRect(x, y, 1, 1);
      // Soft valley mist right along treeline foot
      if (y < horY + 5 && bay(x, y) < (1 - (y - horY) / 5) * 0.45) {
        c.fillStyle = '#dcebe6';
        c.fillRect(x, y, 1, 1);
      }
    }
  }

  // Wildflowers & grass blades on meadow margins
  const flowerCols = ['#f27aa0', '#f5ca63', '#ffffff'];
  for (let i = 0; i < 42; i++) {
    const fx = (i * 47 + 13) % artW;
    const fy = horY + 3 + ((i * 29 + 7) % Math.max(8, artH - horY - 6));
    if (Math.abs(fx - artW * 0.5) < 10) continue;
    c.fillStyle = '#4a7c3e';
    c.fillRect(fx, fy, 2, 1);
    if (i % 2 === 0) {
      c.fillStyle = flowerCols[i % 3];
      c.fillRect(fx, fy - 1, 1, 1);
    }
  }

  // Low dry-stone pasture wall along upper meadow
  for (let x = 6; x < artW - 6; x++) {
    if (Math.abs(x - artW * 0.5) < 44) continue;
    const wy = horY + 4;
    c.fillStyle = OL;
    c.fillRect(x, wy - 1, 1, 4);
    c.fillStyle = (x + (wy & 1)) % 3 === 0 ? '#a4a0b0' : '#c2bfcc';
    c.fillRect(x, wy, 1, 2);
  }

  // 5. Cozy Red Barn & Stone Silo (left-rear) + 3/4-View Alpine Farmhouse (center)
  const hx = Math.round(artW * 0.5) - 18;
  const hy = horY - 11;

  // Flanking pine & oak trees
  drawPixelPine(c, hx - 31, hy + 15, 0.9);
  drawPixelOak(c, hx - 21, hy + 16, 0.82);
  drawPixelOak(c, hx + 50, hy + 16, 0.85);
  drawPixelPine(c, hx + 60, hy + 15, 0.95);

  // Red Timber Barn + Stone Silo to the right of farmhouse
  const bx = hx + 33, by = hy + 3;
  px(c, bx + 11, by - 4, 6, 15, OL);
  for (let sy0 = by - 3; sy0 < by + 10; sy0++) {
    px(c, bx + 12, sy0, 4, 1, '#b4b0be');
    px(c, bx + 13, sy0, 2, 1, '#d2cfda');
  }
  px(c, bx + 11, by - 6, 6, 3, OL);
  px(c, bx + 12, by - 5, 4, 2, '#c45842'); // silo red dome
  // Barn walls & slate roof
  px(c, bx - 1, by, 13, 11, OL);
  px(c, bx, by + 1, 11, 9, '#b0443a');
  px(c, bx + 1, by + 1, 9, 8, '#cc5648');
  px(c, bx + 3, by + 5, 5, 5, '#6b362a'); // barn double door
  px(c, bx + 3, by + 5, 5, 1, '#fff7e6'); // white lintel
  for (let r = 0; r < 5; r++) {
    px(c, bx - 2 + r, by - r, 15 - r * 2, 1, OL);
    px(c, bx - 1 + r, by - r, 13 - r * 2, 1, r % 2 ? '#687a8a' : '#8ca0b2');
  }

  // Main 3/4-View Farmhouse (stone base, shaded side gable, cream front facade, terracotta tile roof)
  px(c, hx - 2, hy + 13, 35, 3, 'rgba(28, 48, 32, 0.32)');
  // Stone chimney
  px(c, hx + 23, hy - 8, 5, 8, OL);
  px(c, hx + 24, hy - 7, 3, 6, '#9d98b5');
  px(c, hx + 23, hy - 8, 5, 1, '#cfcae2');
  // Shaded left side wall + sunlit cream front wall
  px(c, hx - 1, hy + 1, 32, 13, OL);
  px(c, hx, hy + 2, 7, 11, '#c4ae8a'); // 3/4 side wall
  px(c, hx + 7, hy + 2, 23, 11, '#f7ebd2'); // front cream wall
  px(c, hx + 7, hy + 2, 23, 1, '#ecdcbc');
  px(c, hx, hy + 11, 30, 2, '#a4a0b0'); // stone foundation plinth
  px(c, hx + 7, hy + 11, 23, 2, '#c2bfcc');
  // Terracotta pitched tile roof with stepped tile courses
  for (let r = 0; r <= 6; r++) {
    const rw = 34 - r * 2;
    const rx0 = hx - 2 + r;
    const ry0 = hy + 1 - r;
    px(c, rx0, ry0, rw, 1, OL);
    if (r < 6) {
      px(c, rx0 + 1, ry0, 5, 1, r % 2 ? '#8c3a2c' : '#a44632'); // shaded roof slope
      px(c, rx0 + 6, ry0, rw - 7, 1, r % 2 ? '#c45842' : '#dc6c52'); // sunlit tiles
    }
  }
  // Arched wooden front door + stone step
  px(c, hx + 16, hy + 6, 5, 7, OL);
  px(c, hx + 17, hy + 7, 3, 6, '#80583e');
  px(c, hx + 19, hy + 10, 1, 1, '#f5ca63');
  // Windows with green shutters & flower boxes!
  for (const wx0 of [hx + 9, hx + 23]) {
    px(c, wx0 - 1, hy + 5, 1, 4, '#3c7838'); // left shutter
    px(c, wx0 + 4, hy + 5, 1, 4, '#3c7838'); // right shutter
    px(c, wx0, hy + 5, 4, 4, OL);
    px(c, wx0 + 1, hy + 6, 2, 2, '#ffe494'); // cozy lit pane
    px(c, wx0, hy + 9, 4, 1, '#3c7838');
    px(c, wx0 + 1, hy + 9, 1, 1, '#f27aa0'); // window flowers
    px(c, wx0 + 3, hy + 9, 1, 1, '#f5ca63');
  }

  bgCache = cv;
  bgKey = key;
  return cv;
}

// ================================================================== 7. MAIN PERSPECTIVE FARMSTEAD SCENE
export function drawFarmsteadScene(canvas, sim, t = 0) {
  if (!canvas || !sim) return [];
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.max(280, Math.round(rect.width || 360));
  const H = Math.max(210, Math.round(rect.height || 320));
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = false;

  const hits = [];
  const prog = sim.progress || 0;
  const artW = Math.ceil(W / 2), artH = Math.ceil(H / 2);
  const bg = getValleyBackdrop(artW, artH, prog > 0.76);
  if (bg) {
    ctx.drawImage(bg, 0, 0, artW * 2, artH * 2);
  }

  const horY = Math.round(artH * 0.27) * 2;
  const houseX = (Math.round(artW * 0.5) - 18) * 2;
  const houseY = (Math.round(artH * 0.27) - 11) * 2;

  // Drifting multi-lobe pixel clouds across the alpine sky
  for (let c = 0; c < 3; c++) {
    const cx = Math.round(((c * 142 + t * (5 + c * 1.4)) % (W + 80)) - 40);
    const cy = 10 + (c % 2) * 14;
    px(ctx, cx + 2, cy + 4, 34, 6, '#9ab6c9');
    px(ctx, cx, cy + 1, 36, 7, '#e6f1f7');
    px(ctx, cx + 6, cy - 3, 22, 6, '#ffffff');
    px(ctx, cx + 14, cy - 5, 10, 4, '#ffffff');
  }

  // Animated pixel chimney smoke puffs
  for (let sp = 0; sp < 4; sp++) {
    const age = (t * 1.2 + sp * 0.68) % 2.7;
    const sx = houseX + 49 + age * 4.5;
    const sy = houseY - 18 - age * 6.5;
    const sz = Math.round(4 + age * 2);
    px(ctx, sx, sy, sz, sz - 1, age < 1.3 ? 'rgba(246,248,250,0.8)' : 'rgba(220,226,232,0.48)');
  }

  // Bouncing Wax-Sealed Consulting Email Notification above Farmhouse!
  if (sim.pendingEmail) {
    const ebob = Math.round(Math.sin(t * 6.5) * 3);
    const ex = houseX + 58, ey = Math.max(6, houseY - 22 + ebob);
    shadowEllipse(ctx, ex + 13, houseY + 4, 10, 3, 0.2);
    px(ctx, ex - 2, ey - 2, 30, 22, OL);
    px(ctx, ex, ey, 26, 18, '#fffaf0');
    px(ctx, ex, ey + 14, 26, 4, '#efe2c9');
    // Pixel envelope flap & crimson wax seal
    for (let i = 0; i < 6; i++) {
      px(ctx, ex + 1 + i * 2, ey + 1 + i * 1.4, 2, 2, '#9e8c72');
      px(ctx, ex + 23 - i * 2, ey + 1 + i * 1.4, 2, 2, '#9e8c72');
    }
    px(ctx, ex + 11, ey + 7, 4, 4, '#c93b2b');
    // Red notification badge with white '!'
    px(ctx, ex + 19, ey - 6, 12, 12, OL);
    px(ctx, ex + 20, ey - 5, 10, 10, '#e63229');
    px(ctx, ex + 24, ey - 4, 2, 5, '#ffffff');
    px(ctx, ex + 24, ey + 2, 2, 2, '#ffffff');
    hits.push({ x: houseX - 6, y: Math.max(0, ey - 10), w: 108, h: 52, kind: 'email' });
  }

  // ---- 4 Perspective Trapezoid Field Plots (2 x 2 grid in front of farmhouse)
  const topY = horY + 12;
  const availH = H - topY - 8;
  const rowGap = 10;
  const r0H = Math.round((availH - rowGap) * 0.45);
  const r1H = availH - rowGap - r0H;
  const nextBuyIdx = sim.fields.findIndex((f) => !f.owned);
  const secondUnlocked = canUnlockAdditionalFields({ totalHarvests: sim.totalHarvests || 0 });

  for (let idx = 0; idx < 4; idx++) {
    const row = idx < 2 ? 0 : 1;
    const col = idx % 2;
    const fy = row === 0 ? topY : topY + r0H + rowGap;
    const fh = row === 0 ? r0H : r1H;

    const topInset = row === 0 ? 22 : 12;
    const botInset = row === 0 ? 13 : 5;
    const midGap = 14;
    const halfTop = (W - topInset * 2 - midGap) / 2;
    const halfBot = (W - botInset * 2 - midGap) / 2;

    const xTL = Math.round(col === 0 ? topInset : topInset + halfTop + midGap);
    const xTR = Math.round(xTL + halfTop);
    const xBL = Math.round(col === 0 ? botInset : botInset + halfBot + midGap);
    const xBR = Math.round(xBL + halfBot);

    const field = sim.fields[idx];
    const rt = sim.runtime ? sim.runtime[idx] : null;
    const isSel = sim.selectedField === idx;

    const mapPt = (u, v) => {
      const lx = xTL + (xBL - xTL) * v;
      const rx = xTR + (xBR - xTR) * v;
      return [lx + (rx - lx) * u, fy + fh * v];
    };
    const bx = Math.min(xTL, xBL), bw = Math.max(xTR, xBR) - bx;

    if (!field || !field.owned) {
      // Unowned meadow plot enclosed by low weathered boundary stones
      ctx.save();
      ctx.strokeStyle = 'rgba(46, 58, 60, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(xTL, fy); ctx.lineTo(xTR, fy); ctx.lineTo(xBR, fy + fh); ctx.lineTo(xBL, fy + fh);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      if (idx === nextBuyIdx) {
        const [cx, cy] = mapPt(0.5, 0.54);
        shadowEllipse(ctx, cx, cy + 16, 26, 5, 0.25);
        // Timber signpost with iron nails & wood grain
        px(ctx, cx - 3, cy - 2, 6, 19, OL);
        px(ctx, cx - 2, cy - 1, 4, 17, '#80583e');
        const sw = 104, sh = 30;
        px(ctx, cx - sw / 2 - 2, cy - 19, sw + 4, sh + 4, OL);
        px(ctx, cx - sw / 2, cy - 17, sw, sh, secondUnlocked ? '#f5deb3' : '#dfd9ce');
        px(ctx, cx - sw / 2, cy - 17, sw, 3, secondUnlocked ? '#fff1d0' : '#f0ece4');
        px(ctx, cx - sw / 2, cy + 10, sw, 3, secondUnlocked ? '#d4b483' : '#bfb8ab');
        px(ctx, cx - sw / 2 + 3, cy - 14, 2, 2, '#5a6b78');
        px(ctx, cx + sw / 2 - 5, cy - 14, 2, 2, '#5a6b78');

        ctx.textAlign = 'center';
        ctx.fillStyle = INK;
        ctx.font = '700 10.5px "Chakra Petch", system-ui, sans-serif';
        ctx.fillText(`+ ${tr('Campo', 'Field')} ${idx + 1}`, cx, cy - 5);
        ctx.fillStyle = secondUnlocked ? '#8f341e' : '#526069';
        ctx.font = '700 9.5px "Chakra Petch", system-ui, sans-serif';
        ctx.fillText(
          secondUnlocked
            ? `${FIELD_COSTS[idx]} ${tr('monete', 'coins')}`
            : tr('Dopo 1 stagione', 'Finish 1 season'),
          cx,
          cy + 7,
        );
        hits.push({ x: bx, y: fy, w: bw, h: fh, kind: 'buy-field', fieldIdx: idx });
      }
      continue;
    }

    // ---- Owned Field: Detailed Pixel Soil, Wooden Fence, Stressors, Multi-Stage Crops & Machines!
    const crop = CROP_BY_ID[field.cropId] || CROP_BY_ID.wheat;
    const up = field.upgrades;
    const damp = rt && rt.waterFx > 0;
    const ripe = !!(rt && rt.harvestReady && !rt.harvested);
    const harvested = !!(rt && rt.harvested);

    // 1. Scanline-filled Pixel Soil Trapezoid (true 2x pixel blocks with perspective furrows & clods!)
    for (let py = fy + 2; py < fy + fh - 2; py += 2) {
      const v = (py - fy) / Math.max(1, fh);
      const lx = Math.round(xTL + (xBL - xTL) * v) + 2;
      const rx = Math.round(xTR + (xBR - xTR) * v) - 2;
      const furrowCycle = (v * 24) % 4;
      const isTrench = furrowCycle < 0.9;
      const isRidge = furrowCycle >= 1.8 && furrowCycle < 2.8;
      for (let px0 = lx; px0 < rx; px0 += 2) {
        const n = hsh(px0 >> 1, py >> 1, idx + 5);
        let col;
        if (damp) {
          col = isTrench ? '#3d281a' : isRidge ? '#63432d' : (n > 0.65 ? '#573b27' : '#4b3221');
        } else {
          col = isTrench ? '#593d29' : isRidge ? '#96704e' : (n > 0.72 ? '#8a6545' : '#76553a');
        }
        ctx.fillStyle = col;
        ctx.fillRect(px0, py, 2, 2);
      }
    }

    // 2. Wooden Post-and-Rail Perimeter Fence (glowing gold highlight when selected or ripe!)
    const borderOuter = ripe ? '#ffbe0b' : isSel ? '#f5ca63' : OL;
    ctx.strokeStyle = borderOuter;
    ctx.lineWidth = (isSel || ripe) ? 3.2 : 2.2;
    ctx.beginPath();
    ctx.moveTo(xTL, fy); ctx.lineTo(xTR, fy); ctx.lineTo(xBR, fy + fh); ctx.lineTo(xBL, fy + fh);
    ctx.closePath();
    ctx.stroke();
    // Timber fence posts along top & bottom rails
    for (let pIdx = 0; pIdx <= 4; pIdx++) {
      const u = pIdx / 4;
      const [tx0, ty0] = mapPt(u, 0.02);
      const [bx0, by0] = mapPt(u, 0.98);
      px(ctx, tx0 - 2, ty0 - 4, 4, 6, OL);
      px(ctx, tx0 - 1, ty0 - 3, 2, 4, '#b8845e');
      px(ctx, bx0 - 2, by0 - 4, 5, 6, OL);
      px(ctx, bx0 - 1, by0 - 3, 3, 4, '#c8966c');
    }

    // 3. Organic Cracked Dry-Earth Patch (rt.dryAlert) — clickable directly!
    if (rt && rt.dryAlert) {
      const dcx = rt.dryCenter?.x ?? 0.36;
      const dcy = rt.dryCenter?.y ?? 0.48;
      const urg = rt.dryUrgency || 0.2;
      const [pxC, pyC] = mapPt(dcx, dcy);
      const rx = Math.round(24 + urg * 8), ry = Math.round(14 + urg * 5);
      for (let dy = -ry; dy <= ry; dy += 2) {
        for (let dx = -rx; dx <= rx; dx += 2) {
          const dist = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
          const jag = vnoise((pxC + dx) * 0.12, (pyC + dy) * 0.12, 71) * 0.35;
          if (dist + jag <= 1.05) {
            const cCol = dist < 0.45 ? '#e6c387' : dist < 0.78 ? '#d4ab6a' : '#ba8e52';
            px(ctx, pxC + dx, pyC + dy, 2, 2, cCol);
          }
        }
      }
      // Jagged dark mud cracks radiating from center
      const cracks = [[-12, -4, -3, 0], [-3, 0, 8, -5], [-3, 0, 4, 7], [4, 7, 13, 4], [-10, 5, -2, 2]];
      ctx.strokeStyle = '#4a2f1b';
      ctx.lineWidth = 1.6;
      for (const [x1, y1, x2, y2] of cracks) {
        ctx.beginPath(); ctx.moveTo(pxC + x1, pyC + y1); ctx.lineTo(pxC + x2, pyC + y2); ctx.stroke();
      }
      // Rising heat-shimmer / water-drop alert icon on patch
      const shimmer = Math.round(Math.sin(t * 5) * 2);
      px(ctx, pxC - 3, pyC - 11 + shimmer, 6, 7, OL);
      px(ctx, pxC - 2, pyC - 10 + shimmer, 4, 5, urg > 0.68 ? '#ff4d4d' : '#4cc9f0');
      hits.push({ x: pxC - rx - 4, y: pyC - ry - 6, w: rx * 2 + 8, h: ry * 2 + 12, kind: 'dry', fieldIdx: idx });
    }

    // 4. Organic Leached Pale-Ash Nutrient Patch (rt.nutAlert) — clickable directly!
    if (rt && rt.nutAlert) {
      const ncx = rt.nutCenter?.x ?? 0.64;
      const ncy = rt.nutCenter?.y ?? 0.62;
      const urg = rt.nutUrgency || 0.2;
      const [pxC, pyC] = mapPt(ncx, ncy);
      const rx = Math.round(22 + urg * 7), ry = Math.round(13 + urg * 4);
      for (let dy = -ry; dy <= ry; dy += 2) {
        for (let dx = -rx; dx <= rx; dx += 2) {
          const dist = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
          const jag = vnoise((pxC + dx) * 0.14, (pyC + dy) * 0.14, 83) * 0.32;
          if (dist + jag <= 1.04) {
            px(ctx, pxC + dx, pyC + dy, 2, 2, dist < 0.5 ? '#d9d29c' : '#b8b07d');
          }
        }
      }
      // Floating mineral-need sparkles
      for (let k = 0; k < 3; k++) {
        const syOff = ((t * 10 + k * 5) % 10);
        px(ctx, pxC - 8 + k * 8, pyC - 2 - syOff, 2, 2, urg > 0.68 ? '#ff595e' : '#ffe066');
      }
      hits.push({ x: pxC - rx - 4, y: pyC - ry - 6, w: rx * 2 + 8, h: ry * 2 + 12, kind: 'nut', fieldIdx: idx });
    }

    // 5. Multi-Stage Crop-Specific Pixel Plants (16 spacious 4x4 spots, plant-by-plant!)
    // Before "Inizia stagione" (sim.phase === 'prep'), there is NOTHING on the field — just bare plowed furrows!
    const isPrep = sim.phase === 'prep';
    const seeded = isPrep ? 0 : (rt ? rt.seededFrac : 1);
    const growth = rt ? rt.growth : 0;
    const rows = 4, cols = 4;
    const totalSpots = rows * cols; // 16 individual plants!

    if (!isPrep && harvested) {
      // Neat golden stubble + 2 packed wooden harvest crates sitting in the field!
      for (let r = 0; r < rows; r++) {
        const v = 0.24 + (r / (rows - 1)) * 0.56;
        for (let c = 0; c < cols; c++) {
          const u = 0.16 + (c / (cols - 1)) * 0.68;
          const [px0, py0] = mapPt(u, v);
          px(ctx, px0 - 2, py0 - 2, 4, 3, '#c9a24b');
        }
      }
      for (const cu of [0.36, 0.64]) {
        const [kx, ky] = mapPt(cu, 0.52);
        shadowEllipse(ctx, kx, ky + 6, 10, 3, 0.28);
        px(ctx, kx - 8, ky - 6, 16, 12, OL);
        px(ctx, kx - 7, ky - 5, 14, 10, '#c89658');
        px(ctx, kx - 7, ky - 1, 14, 1, '#8c5e32');
        px(ctx, kx - 5, ky - 8, 10, 4, crop.color);
      }
    } else if (!isPrep) {
      // Grape vineyard trellis wire along each row once growing
      if (crop.id === 'grape' && seeded > 0 && growth > 0.2) {
        for (let r = 0; r < rows; r++) {
          const v = 0.24 + (r / (rows - 1)) * 0.56;
          const [lx0, ly0] = mapPt(0.11, v);
          const [rx0, ry0] = mapPt(0.89, v);
          px(ctx, lx0 - 1, ly0 - 9, 3, 10, '#5a3e2e');
          px(ctx, rx0 - 1, ry0 - 9, 3, 10, '#5a3e2e');
          ctx.strokeStyle = 'rgba(190, 204, 212, 0.65)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(lx0, ly0 - 6); ctx.lineTo(rx0, ry0 - 6); ctx.stroke();
        }
      }

      const plantedArr = rt && Array.isArray(rt.planted) ? rt.planted : null;
      for (let r = 0; r < rows; r++) {
        const v = 0.24 + (r / (rows - 1)) * 0.56;
        for (let c = 0; c < cols; c++) {
          const idxCell = r * cols + c;
          const u = 0.16 + (c / (cols - 1)) * 0.68;
          const [px0, py0] = mapPt(u, v);
          const isPlanted = plantedArr
            ? !!plantedArr[idxCell]
            : (idxCell < Math.round(seeded * totalSpots));

          if (isPlanted) {
            const sway = Math.round(Math.sin(t * 2.4 + r * 1.1 + c * 0.8) * (growth > 0.4 ? 1.2 : 0.4));
            drawFieldPlantPx(ctx, crop.id, px0, py0, growth, sway);
          } else {
            // Unseeded planting pit waiting to be clicked plant-by-plant!
            px(ctx, px0 - 3, py0 - 1, 6, 3, '#9c7552');
            px(ctx, px0 - 2, py0 - 2, 4, 3, '#3b2618');
            hits.push({ x: px0 - 11, y: py0 - 11, w: 22, h: 22, kind: 'seed-spot', fieldIdx: idx, spotIdx: idxCell });
          }
        }
      }

      // Twinkling golden harvest sparkles when 100% ripe!
      if (ripe) {
        for (let sp = 0; sp < 5; sp++) {
          const blink = Math.sin(t * 6 + sp * 1.7) > 0.2;
          if (!blink) continue;
          const [sx0, sy0] = mapPt(0.2 + ((sp * 0.17) % 0.65), 0.26 + ((sp * 0.23) % 0.5));
          px(ctx, sx0 - 3, sy0 - 8, 6, 2, '#fff3b0');
          px(ctx, sx0 - 1, sy0 - 10, 2, 6, '#ffffff');
        }
      }
    }

    // 6. Creeping Organic Fungal Mycelium & Shaded Spore Caps (rt.fungus) — clickable directly!
    if (!isPrep && rt && rt.fungus) {
      const [fx0, fy0] = mapPt(rt.fungus.x, rt.fungus.y);
      const sev = rt.fungus.severity || 0.3;
      const rx = Math.round(16 + sev * 16), ry = Math.round(11 + sev * 10);
      // Ragged creeping dark blight web
      for (let dy = -ry; dy <= ry; dy += 2) {
        for (let dx = -rx; dx <= rx; dx += 2) {
          const dist = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
          const tendril = Math.sin(Math.atan2(dy, dx) * 5 + rt.fungus.seed) * 0.22;
          if (dist + tendril <= 1.0) {
            const sh = dist < 0.4 ? '#190f21' : dist < 0.75 ? '#2b1938' : '#3f2552';
            px(ctx, fx0 + dx, fy0 + dy, 2, 2, sh);
          }
        }
      }
      // Shaded colored mushroom/spore pustules + drifting spores
      const sCols = [['#d9821e', '#ffb84d'], ['#9338e6', '#d699ff'], ['#1fa863', '#80f5b5']];
      for (let k = 0; k < 7; k++) {
        const ang = k * 1.05 + rt.fungus.seed;
        const rad = (0.2 + (k % 3) * 0.24);
        const sx = fx0 + Math.cos(ang) * rx * rad;
        const sy = fy0 + Math.sin(ang) * ry * rad;
        const [dk, hi] = sCols[k % rt.fungus.strains];
        px(ctx, sx - 3, sy - 3, 6, 5, OL);
        px(ctx, sx - 2, sy - 2, 4, 3, dk);
        px(ctx, sx - 2, sy - 2, 2, 1, hi);
      }
      const drift = (t * 9) % 10;
      px(ctx, fx0 - 5, fy0 - 6 - drift, 2, 2, sCols[0][1]);
      if (rt.fungus.strains > 1) px(ctx, fx0 + 6, fy0 - 3 - ((drift + 5) % 10), 2, 2, sCols[1][1]);
      hits.push({ x: fx0 - rx - 5, y: fy0 - ry - 6, w: rx * 2 + 10, h: ry * 2 + 12, kind: 'fungus', fieldIdx: idx });
    }

    // 7. Installed Field Hardware & Autonomous Farm Machines (hidden during Prep so field is clean & empty before season start!)
    // Field Camera / AI Vision Pod (top-right fencepost)
    if (!isPrep && up.camera >= 1) {
      const [cx0, cy0] = mapPt(0.91, 0.14);
      px(ctx, cx0 - 1, cy0, 3, 9, OL);
      px(ctx, cx0, cy0 + 1, 1, 7, '#80583e');
      px(ctx, cx0 - 5, cy0 - 5, 10, 6, OL);
      px(ctx, cx0 - 4, cy0 - 4, 8, 4, up.camera >= 2 ? '#e3f2f7' : '#8f9ca3');
      px(ctx, cx0 - 5, cy0 - 3, 2, 2, '#182830'); // lens
      if (up.camera >= 2) {
        px(ctx, cx0, cy0 - 8, 1, 3, OL);
        px(ctx, cx0 + 2, cy0 - 3, 2, 2, Math.sin(t * 6) > 0 ? '#5ce6f5' : '#1e7899');
      }
    }

    // Bird Deterrent Hardware (Scarecrow / Sonic Horn / Green Laser Turret / AI Guardian Drone)
    if (!isPrep && up.birdDefense >= 1) {
      const [dx0, dy0] = mapPt(0.11, 0.42);
      const firing = rt && rt.activeFx;
      if (up.birdDefense === 1) {
        // Detailed Plaid Scarecrow with straw hat & straw cuffs!
        const hop = firing?.type === 'scarecrow' ? Math.abs(Math.round(Math.sin(t * 22) * 5)) : 0;
        shadowEllipse(ctx, dx0, dy0 + 6, 6, 2, 0.25);
        px(ctx, dx0 - 1, dy0 - 6 - hop, 3, 12, '#6b4a34');
        px(ctx, dx0 - 8, dy0 - 4 - hop, 17, 3, '#f2cf78'); // straw arms
        px(ctx, dx0 - 5, dy0 - 5 - hop, 11, 7, OL);
        px(ctx, dx0 - 4, dy0 - 4 - hop, 9, 5, '#c94c38'); // red jacket
        px(ctx, dx0 - 3, dy0 - 10 - hop, 7, 6, OL);
        px(ctx, dx0 - 2, dy0 - 9 - hop, 5, 4, '#e6cfa3'); // burlap head
        px(ctx, dx0 - 6, dy0 - 12 - hop, 13, 3, OL);
        px(ctx, dx0 - 5, dy0 - 11 - hop, 11, 2, '#e8c167'); // hat brim
        px(ctx, dx0 - 3, dy0 - 14 - hop, 7, 3, '#d4a64a');
      } else if (up.birdDefense === 2) {
        // Sonic Loudspeaker Mast + Expanding Sound Rings
        shadowEllipse(ctx, dx0, dy0 + 6, 5, 2, 0.25);
        px(ctx, dx0 - 1, dy0 - 4, 3, 10, OL);
        px(ctx, dx0 - 4, dy0 - 10, 10, 7, OL);
        px(ctx, dx0 - 3, dy0 - 9, 5, 5, '#8f9ca3');
        px(ctx, dx0 + 2, dy0 - 11, 5, 9, OL);
        px(ctx, dx0 + 3, dy0 - 10, 3, 7, '#eef2f4');
        px(ctx, dx0 + 5, dy0 - 9, 1, 5, '#d93d32');
        if (firing?.type === 'sound') {
          for (let ring = 0; ring < 2; ring++) {
            const rad = 7 + (((t * 28) + ring * 8) % 16);
            ctx.strokeStyle = 'rgba(255, 240, 140, 0.9)';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(dx0 + 6, dy0 - 6, rad, -0.7, 0.7); ctx.stroke();
          }
        }
      } else if (up.birdDefense >= 3) {
        // Armored Green Laser Dome Turret
        shadowEllipse(ctx, dx0, dy0 + 6, 6, 2.2, 0.28);
        px(ctx, dx0 - 4, dy0, 9, 6, OL);
        px(ctx, dx0 - 3, dy0 + 1, 7, 4, '#6f7f84');
        px(ctx, dx0 - 5, dy0 - 7, 11, 8, OL);
        px(ctx, dx0 - 4, dy0 - 6, 9, 6, '#d0d8dc');
        px(ctx, dx0 - 1, dy0 - 4, 4, 3, '#162b22');
        px(ctx, dx0, dy0 - 3, 2, 2, '#2ee675');
        if (firing?.type === 'laser') {
          const [tx1, ty1] = mapPt(0.68, 0.45);
          ctx.strokeStyle = '#39ff88';
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(dx0 + 2, dy0 - 3); ctx.lineTo(tx1, ty1); ctx.stroke();
          px(ctx, tx1 - 2, ty1 - 2, 5, 5, '#b8ffd4');
        }
      }
      if (up.birdDefense >= 4) {
        // Orbiting Quadcopter AI Guardian Drone (matching valley.js 'drone'!)
        const du = 0.5 + Math.cos(t * 1.9 + idx) * 0.28;
        const dv = 0.36 + Math.sin(t * 2.5 + idx) * 0.16;
        const [qx, qy] = mapPt(du, dv);
        shadowEllipse(ctx, qx, qy + 10, 7, 2.2, 0.2);
        ctx.fillStyle = 'rgba(92, 235, 140, 0.2)';
        ctx.beginPath();
        ctx.moveTo(qx - 2, qy - 5); ctx.lineTo(qx + 2, qy - 5);
        ctx.lineTo(qx + 9, qy + 9); ctx.lineTo(qx - 9, qy + 9);
        ctx.closePath(); ctx.fill();
        const gy = qy - 10;
        px(ctx, qx - 9, gy, 18, 2, OL);
        const rw = (Math.floor(t * 28) % 2 === 0) ? 7 : 5;
        for (const ox of [-8, 8]) {
          px(ctx, qx + ox - rw / 2, gy - 2, rw, 1, 'rgba(235, 250, 255, 0.92)');
        }
        px(ctx, qx - 5, gy - 2, 10, 5, OL);
        px(ctx, qx - 4, gy - 1, 8, 3, '#f2f7f8');
        px(ctx, qx - 1, gy + 1, 2, 2, '#5ce675');
      }
    }

    // Seeder Tractor rolling across rows during seeding!
    if (!isPrep && rt && rt.seedingAnim > 0) {
      const [tx0, ty0] = mapPt(1 - rt.seedingAnim, 0.54);
      shadowEllipse(ctx, tx0, ty0 + 7, 11, 3, 0.28);
      px(ctx, tx0 + 5, ty0 - 11, 2, 6, OL);
      px(ctx, tx0 - 8, ty0 - 4, 17, 7, OL);
      px(ctx, tx0 - 7, ty0 - 3, 15, 5, '#cc3d2d');
      px(ctx, tx0 - 6, ty0 - 9, 8, 6, OL);
      px(ctx, tx0 - 5, ty0 - 8, 6, 4, '#f5e9d3');
      px(ctx, tx0 - 9, ty0, 8, 8, OL);
      px(ctx, tx0 - 7, ty0 + 2, 4, 4, '#f5ca63');
      px(ctx, tx0 + 3, ty0 + 2, 6, 6, OL);
      px(ctx, tx0 + 5, ty0 + 4, 2, 2, '#f5ca63');
    }

    // Autonomous tracked AI Rover when auto-fungicide or auto-fertilizer is installed
    if (!isPrep && (up.fungusLab >= 2 || up.fertilizer >= 2)) {
      const [rx0, ry0] = mapPt(0.5 + Math.sin(t * 1.1 + idx) * 0.3, 0.84);
      shadowEllipse(ctx, rx0, ry0 + 4, 8, 2.2, 0.25);
      px(ctx, rx0 - 7, ry0 - 3, 14, 6, OL);
      px(ctx, rx0 - 6, ry0 - 2, 12, 4, '#e8eef0');
      px(ctx, rx0 - 5, ry0 - 1, 10, 2, '#f0a835');
      px(ctx, rx0 - 4, ry0 - 7, 8, 4, OL);
      px(ctx, rx0 - 2, ry0 - 6, 2, 2, '#6ee8ff');
      px(ctx, rx0 + 1, ry0 - 6, 2, 2, '#6ee8ff');
      px(ctx, rx0 - 8, ry0 + 2, 16, 3, '#36444d');
    }

    // Active water / fertilizer mist sparkles (auto-drip sprinklers when irrigation >= 2!)
    if (!isPrep && rt && rt.waterFx > 0 && up.irrigation >= 2) {
      for (let w = 0; w < 12; w++) {
        const [wx0, wy0] = mapPt(0.14 + ((w * 0.17 + t * 0.8) % 0.72), 0.22 + ((w * 0.23) % 0.6));
        px(ctx, wx0, wy0, 2, 4, '#6ee8ff');
        px(ctx, wx0, wy0, 2, 1, '#ffffff');
      }
    }
    if (!isPrep && rt && rt.fertFx > 0 && up.fertilizer >= 2) {
      for (let f = 0; f < 10; f++) {
        const [fx0, fy0] = mapPt(0.16 + ((f * 0.21 + t * 0.6) % 0.68), 0.24 + ((f * 0.29) % 0.58));
        px(ctx, fx0, fy0, 3, 3, '#b8f25c');
      }
    }

    // 7b. Live Pixel Farmer running around performing MANUAL labor (sowing, chasing birds, watering, fertilizing, spraying)!
    if (!isPrep && rt && rt.farmer && rt.farmer.ttl > 0) {
      const [fpx, fpy] = mapPt(rt.farmer.u, rt.farmer.v);
      drawFieldFarmerPx(ctx, fpx, fpy, rt.farmer, t);
    }

    // 8. Live Birds flying in or pecking on the field (with obvious interactive target reticle & '!' badge!)
    if (!isPrep && rt && Array.isArray(rt.birds)) {
      for (const b of rt.birds) {
        const [bx0, by0] = mapPt(b.u, b.v);
        const flyY = b.state === 'flee' ? by0 - 16 : b.state === 'fly' ? by0 - 9 : by0;
        drawBirdSprite(ctx, bx0, flyY, b.type, b.state !== 'peck', t, 1.15);

        if (b.state !== 'flee') {
          // Pecking seed/crumb particles flying up so players clearly see crop damage!
          if (b.state === 'peck' && Math.sin(t * 14 + b.id) > 0) {
            px(ctx, bx0 + 10, flyY - 1, 2, 2, '#ffe066');
            px(ctx, bx0 + 13, flyY - 4, 2, 2, '#c99b38');
          }
          // Obvious pulsing target corner brackets + red/gold '!' tap callout above the bird!
          const pulse = Math.round(Math.sin(t * 8 + b.id) * 1.5);
          const rx0 = Math.round(bx0 - 15 - pulse), ry0 = Math.round(flyY - 13 - pulse);
          const rw0 = 30 + pulse * 2, rh0 = 23 + pulse * 2;
          const bCol = '#ffbe0b';
          px(ctx, rx0, ry0, 5, 2, bCol); px(ctx, rx0, ry0, 2, 5, bCol);
          px(ctx, rx0 + rw0 - 5, ry0, 5, 2, bCol); px(ctx, rx0 + rw0 - 2, ry0, 2, 5, bCol);
          px(ctx, rx0, ry0 + rh0 - 2, 5, 2, bCol); px(ctx, rx0, ry0 + rh0 - 5, 2, 5, bCol);
          px(ctx, rx0 + rw0 - 5, ry0 + rh0 - 2, 5, 2, bCol); px(ctx, rx0 + rw0 - 2, ry0 + rh0 - 5, 2, 5, bCol);
          // Bouncing '!' badge
          const byBadge = ry0 - 10;
          px(ctx, bx0 - 5, byBadge, 10, 10, OL);
          px(ctx, bx0 - 4, byBadge + 1, 8, 8, '#e63229');
          px(ctx, bx0 - 1, byBadge + 2, 2, 4, '#ffffff');
          px(ctx, bx0 - 1, byBadge + 7, 2, 1, '#ffffff');

          hits.push({ x: bx0 - 20, y: byBadge - 3, w: 40, h: 38, kind: 'bird', fieldIdx: idx, birdId: b.id });
        }
      }
    }

    // 9. Compact Field Header Pill Bar
    const cropName = tr(crop.name, crop.nameEn);
    const pct = harvested ? 100 : !rt ? 0 : rt.seededFrac < 1 ? Math.round(rt.seededFrac * 100) : Math.round(rt.growth * 100);
    const healthPct = rt ? Math.max(10, Math.round(rt.health * 100)) : 100;
    const rightTxt = harvested
      ? tr('Raccolto ✓', 'Harvested ✓')
      : ripe
        ? tr('100% · Pronto!', '100% · Ready!')
        : `${pct}% · ${tr('Sal', 'HP')} ${healthPct}%`;

    px(ctx, xTL + 2, fy + 3, halfTop - 4, 15, 'rgba(24, 36, 42, 0.82)');
    ctx.font = '700 9.5px "Chakra Petch", system-ui, sans-serif';
    const rightW = ctx.measureText(rightTxt).width;
    const maxLeftW = Math.max(42, (xTR - xTL) - rightW - 16);
    ctx.fillStyle = '#fbf7ef';
    ctx.textAlign = 'left';
    ctx.fillText(`#${idx + 1} ${cropName}`, xTL + 5, fy + 14, maxLeftW);
    ctx.textAlign = 'right';
    ctx.fillStyle = ripe ? '#ffe066' : healthPct < 65 ? '#ff8fa3' : '#a8f0b0';
    ctx.fillText(rightTxt, xTR - 5, fy + 14);

    // 10. Direct Stressor / Harvest / Seed Action Badge at bottom of field
    if (rt && !harvested) {
      let alertTxt = '';
      let alertCol = '#e05a2b';
      let alertKind = '';
      if (ripe) {
        alertTxt = tr('Tocca: Raccogli!', 'Tap: Harvest!');
        alertCol = '#d99116';
        alertKind = 'harvest';
      } else if (sim.phase === 'growing' && rt.seededFrac < 1 && up.seeder < 2) {
        alertTxt = up.seeder === 1 ? tr('Avvia trattore!', 'Run tractor!') : tr('Tocca: Semina!', 'Tap: Sow!');
        alertCol = '#c9821e';
        alertKind = 'seed';
      } else if (rt.fungus) {
        alertTxt = tr('Fungo! Apri Lab', 'Fungus! Open Lab');
        alertCol = (rt.fungus.severity || 0) > 0.7 ? '#c92a2a' : '#7b2cbf';
        alertKind = 'fungus';
      } else if (rt.dryAlert) {
        alertTxt = tr('Secco! Irriga', 'Dry! Irrigate');
        alertCol = (rt.dryUrgency || 0) > 0.7 ? '#c92a2a' : '#247ba0';
        alertKind = 'dry';
      } else if (rt.nutAlert) {
        alertTxt = tr('Carente! Concima', 'Low! Fertilize');
        alertCol = (rt.nutUrgency || 0) > 0.7 ? '#c92a2a' : '#588b2e';
        alertKind = 'nut';
      }
      if (alertTxt) {
        const pw = Math.min(bw - 12, 114);
        const pxLeft = Math.round((xBL + xBR) / 2 - pw / 2);
        const pyTop = fy + fh - 20;
        px(ctx, pxLeft - 1, pyTop - 1, pw + 2, 17, OL);
        px(ctx, pxLeft, pyTop, pw, 15, alertCol);
        px(ctx, pxLeft, pyTop, pw, 2, 'rgba(255,255,255,0.28)');
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 10px "Chakra Petch", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(alertTxt, pxLeft + pw / 2, pyTop + 11);
        hits.push({ x: pxLeft - 4, y: pyTop - 4, w: pw + 8, h: 22, kind: alertKind, fieldIdx: idx });
      }
    }

    // Clicking a ripe field harvests it; clicking any other owned field selects it & shows the small Field Info Tab!
    hits.push({
      x: bx, y: fy, w: bw, h: fh,
      kind: ripe ? 'harvest' : 'select-field',
      fieldIdx: idx,
    });
  }

  ctx.restore();
  return hits;
}

// Hand-crafted 4-stage pixel plants for Soft Wheat, Wild Strawberries, Matese Grapes & Alpine Saffron!
function drawFieldPlantPx(ctx, cropId, x, y, growth, sway) {
  const px0 = Math.round(x), py0 = Math.round(y);
  if (growth < 0.18) {
    // Stage 1: tiny cotyledon sprout emerging from furrow
    px(ctx, px0 - 1, py0 - 2, 2, 3, '#3c7638');
    px(ctx, px0 - 2, py0 - 3, 2, 2, '#76b458');
    px(ctx, px0 + 1, py0 - 3, 2, 2, '#a6d278');
    return;
  }
  if (growth < 0.52) {
    // Stage 2: leafy young plant
    shadowEllipse(ctx, px0, py0 + 1, 4, 1.5, 0.22);
    px(ctx, px0 - 3 + sway, py0 - 5, 7, 5, OL);
    px(ctx, px0 - 2 + sway, py0 - 4, 5, 4, '#3c7638');
    px(ctx, px0 - 1 + sway, py0 - 6, 3, 3, '#76b458');
    return;
  }
  const full = growth >= 0.82;
  shadowEllipse(ctx, px0, py0 + 1, 5.5, 2, 0.25);

  if (cropId === 'wheat') {
    // Tall swaying golden/green wheat stalks + braided grain heads
    const stalkCol = full ? '#c99b38' : '#76a84c';
    const earCol = full ? '#f2c94c' : '#b8d462';
    const earHi = full ? '#fff3a8' : '#d9ed8a';
    px(ctx, px0 - 2, py0 - 7, 2, 8, stalkCol);
    px(ctx, px0 + 1, py0 - 6, 2, 7, stalkCol);
    px(ctx, px0 - 3 + sway, py0 - 12, 4, 6, OL);
    px(ctx, px0 - 2 + sway, py0 - 11, 2, 4, earCol);
    px(ctx, px0 - 2 + sway, py0 - 11, 1, 2, earHi);
    px(ctx, px0 + sway, py0 - 10, 4, 6, OL);
    px(ctx, px0 + 1 + sway, py0 - 9, 2, 4, earCol);
  } else if (cropId === 'straw') {
    // Scalloped green berry bush with white blossoms (stage 3) or plump red berries (stage 4)!
    px(ctx, px0 - 5, py0 - 6, 11, 7, OL);
    px(ctx, px0 - 4, py0 - 5, 9, 5, '#2c6b34');
    px(ctx, px0 - 3, py0 - 6, 7, 3, '#55a64e');
    if (full) {
      px(ctx, px0 - 3, py0 - 3, 3, 3, '#e6392f');
      px(ctx, px0 - 3, py0 - 3, 1, 1, '#ff9e94');
      px(ctx, px0 + 1, py0 - 2, 3, 3, '#d62828');
      px(ctx, px0 + 1, py0 - 2, 1, 1, '#ff9e94');
    } else {
      px(ctx, px0 - 3, py0 - 4, 2, 2, '#ffffff');
      px(ctx, px0 + 2, py0 - 3, 2, 2, '#fff3b0');
    }
  } else if (cropId === 'grape') {
    // Climbing vine on wooden stake + hanging purple grape cluster!
    px(ctx, px0 - 1, py0 - 9, 2, 10, '#5a3e2e');
    px(ctx, px0 - 4 + sway, py0 - 10, 9, 6, OL);
    px(ctx, px0 - 3 + sway, py0 - 9, 7, 4, '#3c8544');
    px(ctx, px0 - 2 + sway, py0 - 10, 4, 2, '#6ec067');
    if (full) {
      px(ctx, px0 - 2 + sway, py0 - 5, 5, 5, OL);
      px(ctx, px0 - 1 + sway, py0 - 4, 3, 3, '#7a49a5');
      px(ctx, px0 - 1 + sway, py0 - 4, 1, 1, '#c79ef2');
    } else {
      px(ctx, px0 - 1 + sway, py0 - 4, 3, 3, '#84bd68');
    }
  } else {
    // Alpine Saffron: emerald grass blades + royal lilac crocus chalice + vivid crimson stigmas!
    px(ctx, px0 - 3, py0 - 6, 2, 7, '#2d6a3e');
    px(ctx, px0 + 2, py0 - 6, 2, 7, '#3c8a4e');
    px(ctx, px0 - 4 + sway, py0 - 10, 9, 6, OL);
    px(ctx, px0 - 3 + sway, py0 - 9, 7, 4, full ? '#8e5ce6' : '#6c4ca3');
    px(ctx, px0 - 2 + sway, py0 - 9, 3, 2, '#cbb2ff');
    if (full) {
      px(ctx, px0 - 1 + sway, py0 - 11, 1, 3, '#ff2a2a');
      px(ctx, px0 + 1 + sway, py0 - 11, 1, 3, '#ff5938');
    }
  }
}

// Animated Pixel Farmer sprinting around the field whenever work is still MANUAL!
// farmer: { u, v, tx, ty, task: 'sow'|'chase'|'snap'|'water'|'fert'|'spray', moving, dir, ttl }
function drawFieldFarmerPx(ctx, fx, fy, farmer, t) {
  const x = Math.round(fx), y = Math.round(fy);
  const dir = farmer.dir || 1;
  const runBob = farmer.moving ? Math.abs(Math.round(Math.sin(t * 20) * 2)) : 0;
  const stride = farmer.moving ? Math.round(Math.sin(t * 20) * 3) : 0;
  const by = y - runBob;

  shadowEllipse(ctx, x, y + 5, 7, 2.5, 0.3);

  // Backpack tank if spraying manual fungicide!
  if (farmer.task === 'spray') {
    px(ctx, x - dir * 6 - 2, by - 9, 5, 8, OL);
    px(ctx, x - dir * 6 - 1, by - 8, 3, 6, '#f0a835');
  }

  // Animated running boots/legs
  px(ctx, x - 3 + stride, by + 1, 3, 5, OL);
  px(ctx, x + 1 - stride, by + 1, 3, 5, OL);

  // Red shirt & blue denim overalls
  px(ctx, x - 5, by - 8, 10, 10, OL);
  px(ctx, x - 4, by - 7, 8, 8, '#c94c38');
  px(ctx, x - 3, by - 4, 6, 6, '#3d6b8c');

  // Head & woven straw hat
  px(ctx, x - 4, by - 14, 8, 7, OL);
  px(ctx, x - 3, by - 13, 6, 5, '#f4c7a1');
  px(ctx, x + (dir > 0 ? 1 : -2), by - 12, 1, 2, INK); // eye
  px(ctx, x - 7, by - 16, 14, 3, OL);
  px(ctx, x - 6, by - 15, 12, 2, '#e8c167');
  px(ctx, x - 4, by - 19, 8, 4, OL);
  px(ctx, x - 3, by - 18, 6, 3, '#f5d47e');

  // Task-specific manual tool & action!
  if (farmer.task === 'chase') {
    // Both arms waving wildly overhead to shoo birds away!
    const wave = Math.round(Math.sin(t * 24) * 3);
    px(ctx, x - 8, by - 13 + wave, 4, 3, '#c94c38');
    px(ctx, x + 4, by - 13 - wave, 4, 3, '#c94c38');
    // Sweat drop showing manual effort!
    px(ctx, x - dir * 7, by - 13, 2, 3, '#6ee8ff');
  } else if (farmer.task === 'snap') {
    // Holding camera + bright flash!
    px(ctx, x + dir * 4, by - 11, 5, 4, OL);
    px(ctx, x + dir * 5, by - 10, 3, 2, '#cfd6dc');
    if (Math.sin(t * 28) > -0.2) {
      px(ctx, x + dir * 10, by - 13, 5, 5, '#fff9db');
      px(ctx, x + dir * 11, by - 12, 3, 3, '#ffffff');
    }
  } else if (farmer.task === 'water') {
    // Carrying metal watering can + pouring splash arc of blue droplets!
    const cx0 = x + dir * 7;
    px(ctx, cx0 - 3, by - 6, 7, 6, OL);
    px(ctx, cx0 - 2, by - 5, 5, 4, '#5a94b8');
    px(ctx, cx0 + dir * 3, by - 5, 3, 2, '#9db1bd'); // spout
    for (let d = 0; d < 4; d++) {
      const dropT = ((t * 7 + d * 0.25) % 1);
      px(ctx, cx0 + dir * (5 + dropT * 7), by - 3 + dropT * 8, 2, 2, '#6ee8ff');
    }
  } else if (farmer.task === 'sow') {
    // Seed pouch + golden seeds dropping into soil pit!
    px(ctx, x + dir * 4, by - 6, 5, 5, '#d4b483');
    const drop = Math.round(((t * 9) % 1) * 6);
    px(ctx, x + dir * 6, by - 1 + drop, 2, 2, '#ffe066');
  } else if (farmer.task === 'fert') {
    // Tossing green-gold fertilizer granules by hand!
    for (let d = 0; d < 4; d++) {
      const fT = ((t * 7 + d * 0.25) % 1);
      px(ctx, x + dir * (4 + fT * 8), by - 6 + fT * 8, 2, 2, '#b8f25c');
    }
  } else if (farmer.task === 'spray') {
    // Spraying colored fungicide mist wand!
    px(ctx, x + dir * 4, by - 6, 5, 2, OL);
    for (let d = 0; d < 4; d++) {
      const sT = ((t * 8 + d * 0.25) % 1);
      px(ctx, x + dir * (9 + sT * 8), by - 7 + (d - 1.5) * 2, 2, 2, d % 2 ? '#ffb84d' : '#d699ff');
    }
  }
}

