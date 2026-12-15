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
import { CROP_BY_ID, FIELD_COSTS, MAX_FIELDS, canUnlockAdditionalFields, fmtCoins } from './data.js';
import { tr } from '../i18n.js';
import { resolveFarmerAppearance } from '../profile.js';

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
export function drawWinterOffice(canvas, t = 0, profile = null) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.imageSmoothingEnabled = false;
  const effProf = (profile && typeof profile === 'object' && profile.quizDone === undefined)
    ? { ...profile, quizDone: true }
    : profile;
  const app = resolveFarmerAppearance(effProf);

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

  // Farmer sitting at desk (reflecting player's customized hair, shirt, hat & gadget!)
  const bob = Math.round(Math.sin(t * 4) * 1);
  const fx = 122, fy = H - 56 + bob;
  px(ctx, fx - 13, fy + 7, 7, 26, INK);
  px(ctx, fx - 12, fy + 8, 5, 24, '#4a3222');
  px(ctx, fx - 7, fy + 9, 22, 23, INK);
  px(ctx, fx - 6, fy + 10, 20, 21, app.outfit.shirt);
  px(ctx, fx - 2, fy + 10, 4, 21, app.outfit.overalls);
  px(ctx, fx + 12, fy + 17, 16, 7, INK);
  px(ctx, fx + 12, fy + 18, 15, 5, app.outfit.shirtHi);
  px(ctx, fx + 26, fy + 19, 5, 4, '#f2c6a0');
  // Head + customized hair (tapered crown + Black/Brown/Blonde hairPal) & hat
  const hpW = app.hairPal || { dark: '#3b2313', main: '#5c3820', hi: '#855534' };
  px(ctx, fx - 4, fy - 6, 18, 16, INK);
  px(ctx, fx - 3, fy - 5, 16, 14, '#f2c6a0');
  px(ctx, fx + 7, fy + 2, 5, 3, '#e0a982');
  if (app.hair === 'long') {
    px(ctx, fx - 4, fy - 5, 3, 6, hpW.dark);
    px(ctx, fx - 6, fy + 1, 5, 13, INK);
    px(ctx, fx - 5, fy + 1, 4, 12, hpW.main);
    px(ctx, fx - 4, fy + 2, 2, 9, hpW.hi);
  } else {
    px(ctx, fx - 4, fy - 4, 3, 6, hpW.main);
    px(ctx, fx - 3, fy - 4, 1, 4, hpW.hi);
  }
  const hatCol = app.hatId === 'ethics_emerald' ? '#2d9d6a' : app.hatId === 'red_cap' ? '#d63b2f' : app.hatId === 'solar_hat' ? '#264673' : app.hatId === 'cowboy' ? '#7a4d2c' : app.hatId === 'straw' ? '#e8c167' : '#3b6e8c';
  if (app.hatId === 'none' || app.hatId === 'holo_crown' || app.hatId === 'plasma_crown' || app.hatId === 'singularity_halo') {
    px(ctx, fx - 3, fy - 9, 14, 2, hpW.main);
    px(ctx, fx - 4, fy - 7, 16, 3, hpW.main);
    px(ctx, fx - 2, fy - 8, 8, 2, hpW.hi);
    if (app.hatId === 'holo_crown') {
      px(ctx, fx - 4, fy - 13, 18, 2, '#00e5ff');
    } else if (app.hatId === 'plasma_crown') {
      const fl = Math.round(Math.sin(t * 6) * 1);
      for (const ox of [-2, 4, 10]) {
        px(ctx, fx + ox, fy - 15 + fl, 3, 5, '#f59e0b');
        px(ctx, fx + ox + 1, fy - 17 + fl, 2, 3, '#00f5d4');
      }
    } else if (app.hatId === 'singularity_halo') {
      px(ctx, fx - 6, fy - 14, 22, 2, '#f59e0b');
      px(ctx, fx - 4, fy - 16, 18, 2, '#00f5d4');
      px(ctx, fx + 3, fy - 17, 4, 3, '#ffffff');
    }
  } else if (app.hatId === 'cyber_helm') {
    px(ctx, fx - 5, fy - 12, 20, 8, INK);
    px(ctx, fx - 4, fy - 11, 18, 6, '#f1f5f9');
    px(ctx, fx - 4, fy - 7, 18, 2, '#cbd5e1');
    px(ctx, fx + 2, fy - 10, 12, 3, '#10b981');
    px(ctx, fx + 4, fy - 10, 6, 1, '#a7f3d0');
  } else if (app.hatId === 'cosmic_sovereign') {
    px(ctx, fx - 5, fy - 12, 20, 7, INK);
    px(ctx, fx - 4, fy - 11, 18, 5, '#f59e0b');
    px(ctx, fx - 2, fy - 11, 14, 2, '#fde047');
    // Winged gold-cyan photonic crests
    px(ctx, fx - 10, fy - 15, 6, 5, '#00f5d4');
    px(ctx, fx + 14, fy - 15, 6, 5, '#00f5d4');
    px(ctx, fx - 8, fy - 14, 4, 3, '#ffd43b');
    px(ctx, fx + 14, fy - 14, 4, 3, '#ffd43b');
    px(ctx, fx + 3, fy - 16, 4, 5, '#00f5d4');
  } else {
    px(ctx, fx - 6, fy - 12, 22, 8, INK);
    px(ctx, fx - 5, fy - 11, 20, 6, hatCol);
    if (app.hatId === 'beanie') px(ctx, fx + 1, fy - 16, 6, 4, '#f5ca63');
  }
  if (app.gadgetId === 'ar_visor') {
    px(ctx, fx + 6, fy - 2, 8, 4, '#1ee6a8');
  } else if (app.gadgetId === 'shades') {
    px(ctx, fx + 6, fy - 2, 8, 4, '#11161c');
  } else {
    px(ctx, fx + 9, fy - 1, 2, 3, INK);
  }
  if (app.gadgetId === 'bee_drone') {
    const by = Math.round(Math.sin(t * 7) * 2);
    px(ctx, fx - 14, fy - 12 + by, 6, 4, INK);
    px(ctx, fx - 13, fy - 11 + by, 4, 2, '#ffd43b');
  } else if (app.gadgetId === 'singularity_pack') {
    for (const ph of [0, Math.PI]) {
      const ox = Math.round(Math.cos(t * 4 + ph) * 16);
      const oy = Math.round(Math.sin(t * 4 + ph) * 5);
      px(ctx, fx + 4 + ox - 3, fy - 4 + oy - 3, 6, 6, '#f59e0b');
      px(ctx, fx + 4 + ox - 2, fy - 4 + oy - 2, 4, 4, '#00f5d4');
    }
  } else if (app.gadgetId === 'farm_dog' || app.gadgetId === 'robo_dog' || app.gadgetId === 'plasma_hound') {
    // Cozy companion sitting on the desk/bench right beside the farmer!
    const dx = fx - 24, dy = H - 35;
    const wag = Math.round(Math.sin(t * 10) * 1);
    const bodyCol = app.gadgetId === 'farm_dog' ? '#9c6644' : app.gadgetId === 'robo_dog' ? '#cbd5e1' : '#1e1b2e';
    const accCol = app.gadgetId === 'farm_dog' ? '#fff3e0' : app.gadgetId === 'robo_dog' ? '#00f5d4' : '#f59e0b';
    px(ctx, dx - 6, dy + wag, 4, 3, bodyCol);
    px(ctx, dx - 3, dy, 10, 9, INK);
    px(ctx, dx - 2, dy + 1, 8, 7, bodyCol);
    px(ctx, dx + 2, dy + 3, 4, 5, accCol);
    px(ctx, dx + 1, dy - 6, 9, 7, INK);
    px(ctx, dx + 2, dy - 5, 7, 5, bodyCol);
    if (app.gadgetId === 'farm_dog') {
      px(ctx, dx + 1, dy - 5, 3, 5, '#4a2c18');
      px(ctx, dx + 7, dy - 3, 3, 2, '#fff3e0');
      px(ctx, dx + 6, dy - 4, 2, 2, INK);
    } else {
      px(ctx, dx + 5, dy - 4, 4, 2, '#00f5d4');
      px(ctx, dx + 3, dy - 9, 2, 3, accCol);
    }
  }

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

// ================================================================== 2. NEIGHBOR CONSULTING PROBLEM DIORAMAS & REACTION
export const NEIGHBOR_CELEBRATIONS = ['hearts', 'dance', 'hat_toss', 'trophy_toast', 'star_coins', 'sunflower_rainbow'];
export const NEIGHBOR_ANGER_STYLES = ['storm', 'tantrum_stomp', 'volcano_fist', 'waterfall_heartbreak', 'pitchfork_fume'];

const NEIGHBOR_LOOK_BY_EMAIL = {
  em_termostato:       { shirt: '#c95c48', overalls: '#3d6b8c', hat: '#f5d47e', band: '#b84435', joy: 'dance',             anger: 'storm' },
  em_latte:            { shirt: '#3a8c54', overalls: '#2c4d63', hat: '#e8eef2', band: '#2b9348', joy: 'hearts',            anger: 'tantrum_stomp', longHair: true },
  em_foglia:           { shirt: '#8446b0', overalls: '#4f3a63', hat: '#f2cf78', band: '#7a45b5', joy: 'hat_toss',          anger: 'waterfall_heartbreak', longHair: true },
  em_etichetta:        { shirt: '#2b728e', overalls: '#5c4330', hat: '#d9b382', band: '#1d3557', joy: 'dance',             anger: 'volcano_fist' },
  em_registro:         { shirt: '#d9822b', overalls: '#364958', hat: '#f5d47e', band: '#2f8a52', joy: 'trophy_toast',      anger: 'pitchfork_fume' },
  em_prezzo:           { shirt: '#b83b5e', overalls: '#2d3a4a', hat: '#ffe08a', band: '#b83b5e', joy: 'hat_toss',          anger: 'tantrum_stomp' },
  em_gelata:           { shirt: '#3b6e8c', overalls: '#523a28', hat: '#e8c167', band: '#c94c38', joy: 'hearts',            anger: 'volcano_fist' },
  em_funghi_veleno:    { shirt: '#5b7f3b', overalls: '#4a3525', hat: '#c8966c', band: '#2d6a4f', joy: 'star_coins',        anger: 'waterfall_heartbreak' },
  em_irrigazione_diga: { shirt: '#1e7899', overalls: '#3d5a6c', hat: '#f5d47e', band: '#00b4d8', joy: 'sunflower_rainbow', anger: 'storm', longHair: true },
  em_allergene:        { shirt: '#9c6644', overalls: '#3b4d5e', hat: '#f8f5ec', band: '#c9821e', joy: 'trophy_toast',      anger: 'pitchfork_fume' },
};

export function drawNeighborReaction(canvas, mood = 'ask', t = 0, emailId = '', styleOverride = '') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.imageSmoothingEnabled = false;

  const isNight = emailId === 'em_gelata';
  const bgTop = isNight
    ? '#18263b'
    : mood === 'love' ? '#ffe6e0' : mood === 'angry' ? '#ebd0cb' : '#cde4f2';
  const bgBot = isNight
    ? '#283d59'
    : mood === 'love' ? '#fff4f0' : mood === 'angry' ? '#f7e4e0' : '#e8f5ec';
  px(ctx, 0, 0, W, H * 0.54, bgTop);
  px(ctx, 0, H * 0.54, W, H * 0.46, bgBot);

  if (isNight) {
    // Twinkling stars & crescent moon for the night frost scenario
    for (let i = 0; i < 9; i++) {
      const sx0 = 14 + ((i * 33) % (W - 24));
      const sy0 = 7 + ((i * 17) % 28);
      if (Math.sin(t * 4 + i) > -0.4) px(ctx, sx0, sy0, 2, 2, '#fff8d6');
    }
    px(ctx, W - 26, 10, 9, 9, '#fff3b0');
    px(ctx, W - 22, 10, 7, 7, bgTop);
  }

  // Meadow & rustic fence across bottom
  px(ctx, 0, H - 22, W, 22, isNight ? '#355446' : '#7fb267');
  px(ctx, 0, H - 24, W, 2, isNight ? '#263d33' : '#5f9450');
  for (let x = 10; x < W; x += 26) {
    px(ctx, x - 1, H - 35, 6, 14, INK);
    px(ctx, x, H - 34, 4, 12, '#a87452');
  }
  px(ctx, 0, H - 30, W, 4, INK);
  px(ctx, 0, H - 29, W, 2, '#c8966c');

  // ---- RIGHT STAGE: Animated Pixel-Art Problem Diorama (like Stakes & Loss / La Piazza on the map!)
  const hasScene = W >= 240 && !!emailId;
  if (hasScene) {
    const sx = 106, sy = 10, sw = W - 116, sh = H - 20;
    // Framed diorama stage card
    px(ctx, sx - 2, sy - 2, sw + 4, sh + 4, INK);
    px(ctx, sx, sy, sw, sh, isNight ? '#1c304a' : '#fbf7ef');
    px(ctx, sx, sy + sh - 18, sw, 18, isNight ? '#2c473e' : '#d9cfb8');
    px(ctx, sx, sy + sh - 19, sw, 1, INK);

    if (emailId === 'em_termostato') {
      // Chicken coop wall: climbing mercury thermometer (>29°C) -> mechanical switch -> spinning exhaust fan + hen!
      const hot = (Math.sin(t * 2.2) + 1) * 0.5; // 0..1
      const isOn = mood === 'angry' ? false : (hot > 0.35 || mood === 'love');
      // Thermometer on left
      px(ctx, sx + 14, sy + 12, 10, 44, INK);
      px(ctx, sx + 16, sy + 14, 6, 40, '#eef5f8');
      const mercH = Math.round(14 + hot * 24);
      px(ctx, sx + 17, sy + 52 - mercH, 4, mercH, isOn ? '#e6392f' : '#ff8c42');
      px(ctx, sx + 12, sy + 49, 14, 11, INK);
      px(ctx, sx + 14, sy + 51, 10, 7, '#e6392f');
      px(ctx, sx + 25, sy + 24, 9, 2, '#d92b2b'); // 29°C threshold tick!
      ctx.fillStyle = INK; ctx.font = '700 8px "Chakra Petch", sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('29°C', sx + 26, sy + 22);
      // Wire + mechanical toggle switch in middle
      px(ctx, sx + 24, sy + 36, 30, 2, INK);
      px(ctx, sx + 52, sy + 27, 16, 18, INK);
      px(ctx, sx + 54, sy + 29, 12, 14, '#cfd8dc');
      px(ctx, sx + 58, isOn ? sy + 30 : sy + 36, 4, 6, isOn ? '#2f9e44' : '#c93429');
      px(ctx, sx + 68, sy + 36, 26, 2, INK);
      // Spinning coop fan + little white hen on right
      const fx0 = sx + 108, fy0 = sy + 34;
      px(ctx, fx0 - 15, fy0 - 15, 30, 30, INK);
      px(ctx, fx0 - 13, fy0 - 13, 26, 26, '#526570');
      const phase = isOn ? Math.floor(t * 16) % 2 : 0;
      if (phase === 0) {
        px(ctx, fx0 - 10, fy0 - 2, 20, 4, '#cfeaf2');
        px(ctx, fx0 - 2, fy0 - 10, 4, 20, '#cfeaf2');
      } else {
        for (let k = -7; k <= 7; k += 2) {
          px(ctx, fx0 + k - 1, fy0 + k - 1, 3, 3, '#cfeaf2');
          px(ctx, fx0 + k - 1, fy0 - k - 1, 3, 3, '#cfeaf2');
        }
      }
      px(ctx, fx0 - 3, fy0 - 3, 6, 6, '#ffd43b');
      if (isOn) {
        const wOff = Math.round((t * 24) % 14);
        px(ctx, fx0 + 18 + wOff, fy0 - 6, 9, 2, '#7ce8ff');
        px(ctx, fx0 + 16 + ((wOff + 6) % 14), fy0 + 4, 9, 2, '#7ce8ff');
      }
      // Little white hen on floor
      const hx0 = sx + sw - 26, hy0 = sy + sh - 22;
      px(ctx, hx0 - 6, hy0 - 5, 13, 9, INK);
      px(ctx, hx0 - 5, hy0 - 4, 11, 7, '#ffffff');
      px(ctx, hx0 + 3, hy0 - 8, 4, 3, '#e6392f'); // comb
      px(ctx, hx0 + 6, hy0 - 4, 3, 2, '#f5b700'); // beak
    } else if (emailId === 'em_latte') {
      // Spotted dairy cow chewing grass -> animated regression screen & rising graduated milk liter cylinder!
      const chew = Math.round(Math.sin(t * 7));
      const cx0 = sx + 28, cy0 = sy + sh - 26;
      // Green grass tuft
      px(ctx, cx0 - 18, cy0 + 2, 8, 6, '#3c8f4a');
      px(ctx, cx0 - 16, cy0 - 1, 4, 4, '#6fd468');
      // Spotted cow
      px(ctx, cx0 - 10, cy0 - 12, 26, 15, INK);
      px(ctx, cx0 - 8, cy0 - 10, 22, 11, '#ffffff');
      px(ctx, cx0 - 4, cy0 - 9, 7, 5, '#2b2d30');
      px(ctx, cx0 + 6, cy0 - 6, 5, 4, '#2b2d30');
      px(ctx, cx0 - 8, cy0 + 2, 3, 6, INK);
      px(ctx, cx0 + 9, cy0 + 2, 3, 6, INK);
      px(ctx, cx0 - 15, cy0 - 15 + chew, 11, 10, INK);
      px(ctx, cx0 - 14, cy0 - 14 + chew, 9, 8, '#ffffff');
      px(ctx, cx0 - 15, cy0 - 9 + chew, 6, 4, '#ffb3c1'); // pink muzzle
      // Data flow dots -> Monitor + Graduated Milk Cylinder
      const dotX = sx + 54 + Math.round(((t * 26) % 24));
      px(ctx, dotX, cy0 - 10, 4, 3, '#3b82f6');
      // Regression plot screen
      px(ctx, sx + 82, sy + 14, 44, 34, INK);
      px(ctx, sx + 84, sy + 16, 40, 30, '#162c38');
      for (let i = 0; i < 6; i++) px(ctx, sx + 88 + i * 6, sy + 39 - i * 3 - (i % 2) * 2, 2, 2, '#7ce0a3');
      ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(sx + 87, sy + 41); ctx.lineTo(sx + 121, sy + 21); ctx.stroke();
      // Graduated milk cylinder filling to predicted liters (24.5 L)
      const mx0 = sx + sw - 32, my0 = sy + 14;
      px(ctx, mx0, my0, 18, 52, INK);
      px(ctx, mx0 + 2, my0 + 2, 14, 48, '#d8f3ff');
      const milkH = Math.round(28 + Math.sin(t * 2.4) * 6);
      px(ctx, mx0 + 2, my0 + 50 - milkH, 14, milkH, '#ffffff');
      for (let ty = my0 + 10; ty < my0 + 48; ty += 8) px(ctx, mx0 + 2, ty, 5, 1, '#52798c');
      ctx.fillStyle = INK; ctx.font = '700 8px "Chakra Petch", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('24.5L', mx0 + 9, my0 + 61);
    } else if (emailId === 'em_foglia') {
      // Grape leaf scanned by phone camera laser -> 4 classification disease cards lighting up!
      const lx0 = sx + 30, ly0 = sy + 40;
      px(ctx, lx0 - 14, ly0 - 13, 28, 26, INK);
      px(ctx, lx0 - 12, ly0 - 11, 24, 22, '#3c8f4a');
      px(ctx, lx0 - 8, ly0 - 15, 16, 6, '#59b868');
      px(ctx, lx0 - 6, ly0 - 5, 5, 4, '#b86f28'); // disease spots on leaf
      px(ctx, lx0 + 3, ly0 + 1, 6, 5, '#b86f28');
      px(ctx, lx0 - 1, ly0 + 13, 3, 7, '#5a3e2e');
      // Moving green scanner laser bar across leaf
      const scanY = ly0 - 13 + Math.round(((Math.sin(t * 3.5) + 1) * 0.5) * 26);
      px(ctx, lx0 - 18, scanY, 36, 2, '#39ff88');
      // 4 discrete category tiles on right (one highlighted!)
      const activeCat = mood === 'angry' ? 3 : 1;
      for (let k = 0; k < 4; k++) {
        const cx0 = sx + 82 + (k % 2) * 46;
        const cy0 = sy + 13 + Math.floor(k / 2) * 30;
        const hi = k === activeCat;
        px(ctx, cx0 - 2, cy0 - 2, 40, 24, hi ? '#2f9e44' : INK);
        px(ctx, cx0, cy0, 36, 20, hi ? '#dff5e3' : '#ece6d8');
        const dotCols = ['#59b868', '#b86f28', '#8e5ce6', '#e6392f'];
        px(ctx, cx0 + 5, cy0 + 5, 10, 10, dotCols[k]);
        px(ctx, cx0 + 19, cy0 + 8, 12, 4, hi ? '#2f9e44' : '#8d99ae');
      }
    } else if (emailId === 'em_etichetta') {
      // Text prompt bar + AI magic paintbrush painting a brand-new sunset vineyard label on a wine bottle!
      px(ctx, sx + 10, sy + 10, 92, 16, INK);
      px(ctx, sx + 12, sy + 12, 88, 12, '#ffffff');
      const typedW = 14 + Math.round(((t * 22) % 68));
      px(ctx, sx + 15, sy + 16, typedW, 4, '#4c778a');
      // Canvas easel painting a sunset hill + sun + vines
      const ex = sx + 22, ey = sy + 32;
      px(ctx, ex - 2, ey - 2, 66, 42, INK);
      px(ctx, ex, ey, 62, 38, '#ff9e6d'); // sunset sky
      px(ctx, ex, ey + 10, 62, 10, '#ffd166');
      px(ctx, ex + 40, ey + 7, 10, 10, '#fff3b0'); // setting sun
      px(ctx, ex, ey + 20, 62, 18, '#4a7c44'); // vineyard hills
      for (let r = 0; r < 5; r++) px(ctx, ex + 6 + r * 11, ey + 23, 3, 12, '#2d5429');
      // Animated floating AI brush painting across the label
      const bx0 = ex + 14 + Math.round(Math.sin(t * 3.6) * 20);
      const by0 = ey + 14 + Math.round(Math.cos(t * 3.6) * 8);
      px(ctx, bx0, by0 - 10, 4, 10, '#c9935b');
      px(ctx, bx0 - 1, by0, 6, 5, '#e63946');
      // Dark green wine bottle on right wearing the freshly generated label!
      const wx0 = sx + sw - 34, wy0 = sy + 18;
      px(ctx, wx0, wy0 + 14, 20, 42, INK);
      px(ctx, wx0 + 2, wy0 + 16, 16, 38, '#234d36');
      px(ctx, wx0 + 6, wy0, 8, 16, INK);
      px(ctx, wx0 + 7, wy0 + 2, 6, 12, '#9e2a2b');
      px(ctx, wx0 + 3, wy0 + 26, 14, 18, '#ff9e6d');
      px(ctx, wx0 + 3, wy0 + 36, 14, 8, '#4a7c44');
    } else if (emailId === 'em_registro') {
      // Stacked harvested wheat sacks + fixed spreadsheet table summing rows (12 + 15 + 14 = 41)
      for (let s = 0; s < 3; s++) {
        const kx = sx + 16 + (s % 2) * 18, ky = sy + sh - 34 - Math.floor(s / 2) * 16;
        px(ctx, kx, ky, 16, 16, INK);
        px(ctx, kx + 2, ky + 2, 12, 12, '#e6cfa3');
        px(ctx, kx + 3, ky + 5, 10, 2, '#c93f32');
      }
      // Spreadsheet grid on right
      const gx = sx + 68, gy = sy + 10;
      px(ctx, gx - 2, gy - 2, 98, 62, INK);
      px(ctx, gx, gy, 94, 58, '#ffffff');
      px(ctx, gx, gy, 94, 13, '#3c7852'); // green spreadsheet header!
      for (let r = 1; r <= 3; r++) px(ctx, gx, gy + r * 13, 94, 1, '#cbd5e1');
      px(ctx, gx + 44, gy, 1, 58, '#cbd5e1');
      const activeRow = Math.floor(t * 2) % 3;
      px(ctx, gx + 1, gy + 14 + activeRow * 13, 92, 11, '#fff3bf');
      ctx.fillStyle = INK; ctx.font = '700 8.5px "Chakra Petch", sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(tr('Giorno 1', 'Day 1'), gx + 4, gy + 23); ctx.fillText('12', gx + 54, gy + 23);
      ctx.fillText(tr('Giorno 2', 'Day 2'), gx + 4, gy + 36); ctx.fillText('15', gx + 54, gy + 36);
      ctx.fillText(tr('SOMMA =', 'SUM ='), gx + 4, gy + 51); ctx.fillText('27', gx + 54, gy + 51);
    } else if (emailId === 'em_prezzo') {
      // Strawberry crate + sun/cloud -> 10-year price chart predicting continuous EUR/kg!
      px(ctx, sx + 12, sy + 14, 12, 12, '#ffd43b'); // sun
      px(ctx, sx + 20, sy + 20, 16, 8, '#90caf9');  // raincloud
      // Berry crate
      px(ctx, sx + 12, sy + 44, 26, 20, INK);
      px(ctx, sx + 14, sy + 46, 22, 16, '#c89658');
      px(ctx, sx + 16, sy + 40, 8, 7, '#e6392f');
      px(ctx, sx + 25, sy + 40, 8, 7, '#e6392f');
      // Market price chart + pulsing predicted EUR/kg tag
      const cx0 = sx + 52, cy0 = sy + 12;
      px(ctx, cx0 - 2, cy0 - 2, 118, 58, INK);
      px(ctx, cx0, cy0, 114, 54, '#182834');
      const pts = [[6, 40], [20, 35], [34, 38], [48, 27], [62, 30], [76, 20], [92, 16]];
      ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 2;
      ctx.beginPath();
      pts.forEach(([dx, dy], i) => { if (i === 0) ctx.moveTo(cx0 + dx, cy0 + dy); else ctx.lineTo(cx0 + dx, cy0 + dy); });
      ctx.stroke();
      const pulse = Math.round(Math.sin(t * 5) * 2);
      px(ctx, cx0 + 90, cy0 + 14 + pulse, 6, 6, '#ffd43b');
      ctx.fillStyle = '#a8f0b0'; ctx.font = '700 9px "Chakra Petch", sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('4.35 EUR/kg', cx0 + 110, cy0 + 48);
    } else if (emailId === 'em_gelata') {
      // Freezing night apple-blossom orchard: multi-lobe blossom tree, sub-zero sensor, snowflakes & heater glow!
      const tx0 = sx + 56, ty0 = sy + sh - 18;
      const frozen = mood === 'angry';
      // Sub-zero orchard thermometer on left (-2°C!)
      px(ctx, sx + 12, sy + 20, 8, 34, INK);
      px(ctx, sx + 14, sy + 22, 4, 30, '#d8f3ff');
      px(ctx, sx + 14, sy + 40, 4, 12, '#38bdf8');
      px(ctx, sx + 11, sy + 48, 10, 8, INK);
      px(ctx, sx + 13, sy + 50, 6, 4, '#38bdf8');
      ctx.fillStyle = '#caf0f8'; ctx.font = '700 7.5px "Chakra Petch", sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('-2°C', sx + 8, sy + 17);
      // Trunk + multi-lobe rounded apple canopy
      px(ctx, tx0 - 4, ty0 - 22, 9, 23, INK);
      px(ctx, tx0 - 3, ty0 - 21, 7, 22, '#6b4732');
      const leafMain = frozen ? '#648fa8' : '#3a7d44';
      const leafHi = frozen ? '#9bc2d9' : '#57a85c';
      for (const [lx, ly, lw, lh] of [[-22, -42, 22, 20], [0, -43, 23, 21], [-14, -53, 28, 20]]) {
        px(ctx, tx0 + lx - 2, ty0 + ly - 2, lw + 4, lh + 4, INK);
      }
      for (const [lx, ly, lw, lh] of [[-22, -42, 22, 20], [0, -43, 23, 21], [-14, -53, 28, 20]]) {
        px(ctx, tx0 + lx, ty0 + ly, lw, lh, leafMain);
        px(ctx, tx0 + lx + 2, ty0 + ly + 2, lw - 8, 4, leafHi);
      }
      // Delicate pink-white 5-petal apple blossoms (turn icy crystal blue if angry/missed frost!)
      for (const [bx, by] of [[-14, -38], [5, -39], [-3, -48], [10, -30], [-16, -29], [-1, -33]]) {
        px(ctx, tx0 + bx, ty0 + by, 5, 5, frozen ? '#a5f3fc' : '#ff9ebb');
        px(ctx, tx0 + bx + 1, ty0 + by + 1, 3, 3, '#ffffff');
        if (!frozen) px(ctx, tx0 + bx + 2, ty0 + by + 2, 1, 1, '#ffd43b');
      }
      // Falling night frost snowflakes
      for (let s = 0; s < 8; s++) {
        const fx0 = sx + 10 + ((s * 22) % (sw - 20));
        const fy0 = sy + 6 + Math.round(((t * 18 + s * 13) % (sh - 26)));
        px(ctx, fx0, fy0, 3, 3, '#e0f7ff');
      }
      // Orchard smudge-pot heater on right with warm radiant halo
      const hx0 = sx + sw - 34, hy0 = ty0;
      if (!frozen) {
        px(ctx, hx0 - 16, hy0 - 40, 32, 26, 'rgba(255, 145, 40, 0.22)');
      }
      px(ctx, hx0 - 9, hy0 - 15, 18, 15, INK);
      px(ctx, hx0 - 7, hy0 - 13, 14, 12, '#6c757d');
      px(ctx, hx0 - 3, hy0 - 23, 6, 8, INK);
      if (!frozen) {
        const fl = Math.round(Math.sin(t * 16) * 2);
        px(ctx, hx0 - 5, hy0 - 33 + fl, 10, 10, '#ff6d00');
        px(ctx, hx0 - 3, hy0 - 30 + fl, 6, 7, '#ffd43b');
        px(ctx, hx0 - 1, hy0 - 27 + fl, 2, 4, '#ffffff');
      }
    } else if (emailId === 'em_funghi_veleno') {
      // Forest Market conveyor scanner: safe brown porcino vs red-white spotted toxic Amanita toadstool!
      px(ctx, sx + 8, sy + sh - 28, sw - 16, 10, INK);
      px(ctx, sx + 10, sy + sh - 26, sw - 20, 6, '#5c6770');
      const roll = Math.round((t * 22) % 18);
      for (let rx = sx + 14 + roll; rx < sx + sw - 16; rx += 18) px(ctx, rx, sy + sh - 24, 4, 2, '#cfd8dc');
      // Safe brown Porcino on left
      const p1 = sx + 34, py0 = sy + sh - 28;
      px(ctx, p1 - 4, py0 - 10, 9, 10, INK);
      px(ctx, p1 - 3, py0 - 9, 7, 9, '#f2e2c4');
      px(ctx, p1 - 9, py0 - 17, 19, 9, INK);
      px(ctx, p1 - 8, py0 - 16, 17, 7, '#8c5832');
      // Toxic Red-Spotted Mushroom under AI Scanner Arch!
      const p2 = sx + 96;
      px(ctx, sx + 78, sy + 10, 36, 10, INK);
      px(ctx, sx + 80, sy + 12, 32, 6, '#3b5bdb');
      // Laser fan
      ctx.fillStyle = mood === 'angry' ? 'rgba(230,57,47,0.22)' : 'rgba(57,255,136,0.24)';
      ctx.beginPath(); ctx.moveTo(p2 - 6, sy + 20); ctx.lineTo(p2 + 6, sy + 20);
      ctx.lineTo(p2 + 18, py0); ctx.lineTo(p2 - 18, py0); ctx.closePath(); ctx.fill();
      // Toxic red cap with white dots
      px(ctx, p2 - 3, py0 - 10, 7, 10, '#f5efe0');
      px(ctx, p2 - 9, py0 - 17, 19, 8, INK);
      px(ctx, p2 - 8, py0 - 16, 17, 6, '#e02424');
      px(ctx, p2 - 5, py0 - 15, 3, 2, '#ffffff');
      px(ctx, p2 + 2, py0 - 14, 3, 2, '#ffffff');
      if (mood === 'love') {
        // Big red X reject shield blocking toxic mushroom from basket!
        px(ctx, p2 + 14, py0 - 24, 3, 24, '#e02424');
      }
      // Market basket on far right
      px(ctx, sx + sw - 34, py0 - 14, 24, 14, INK);
      px(ctx, sx + sw - 32, py0 - 12, 20, 11, '#c89658');
    } else if (emailId === 'em_irrigazione_diga') {
      // Drought sun + tall Emergency Fire-Reserve Water Tank at critical low level + valve pipe!
      px(ctx, sx + sw - 26, sy + 10, 14, 14, '#ff9f1c');
      px(ctx, sx + sw - 24, sy + 12, 10, 10, '#ffd43b');
      // Emergency Water Reserve Tower
      const tx0 = sx + 22, ty0 = sy + 12;
      px(ctx, tx0, ty0, 44, 54, INK);
      px(ctx, tx0 + 2, ty0 + 2, 40, 50, '#d8ecf7');
      const drained = mood === 'angry';
      const wLv = drained ? 3 : 14; // critically low emergency reserve!
      px(ctx, tx0 + 2, ty0 + 52 - wLv, 40, wLv, '#219ebc');
      // Red fire-shield badge on tank
      px(ctx, tx0 + 15, ty0 + 12, 14, 14, INK);
      px(ctx, tx0 + 17, ty0 + 14, 10, 10, '#e6392f');
      px(ctx, tx0 + 20, ty0 + 16, 4, 6, '#ffd43b');
      // Outlet pipe + motorized valve
      px(ctx, tx0 + 44, ty0 + 42, 48, 8, INK);
      px(ctx, tx0 + 44, ty0 + 44, 46, 4, '#8d99ae');
      px(ctx, tx0 + 62, ty0 + 34, 12, 14, INK);
      px(ctx, tx0 + 64, ty0 + 36, 8, 10, drained ? '#e6392f' : '#2f9e44');
      if (drained) {
        // Gushing wasted reserve water!
        const sp = Math.round((t * 20) % 10);
        px(ctx, tx0 + 94 + sp, ty0 + 44, 8, 6, '#4cc9f0');
        px(ctx, tx0 + 102 + sp, ty0 + 50, 8, 6, '#4cc9f0');
      }
    } else {
      // em_allergene: San Rocco Mill 'Gluten-Free' flour sacks passing X-ray sensor catching wheat contamination!
      px(ctx, sx + 8, sy + sh - 26, sw - 16, 8, INK);
      px(ctx, sx + 10, sy + sh - 24, sw - 20, 4, '#6c757d');
      // Clean sack on left + X-ray arch over center sack revealing hidden golden wheat spike!
      for (const [ox, dirty] of [[24, false], [92, true], [148, false]]) {
        if (ox > sw - 18) continue;
        const kx = sx + ox, ky = sy + sh - 52;
        px(ctx, kx - 11, ky, 22, 26, INK);
        px(ctx, kx - 9, ky + 2, 18, 22, '#f8f5ec');
        px(ctx, kx - 7, ky + 6, 14, 3, '#2b9348'); // green 'GF' band
        if (dirty) {
          // Scanner frame & revealed wheat gluten contaminant inside sack!
          px(ctx, kx - 19, sy + 10, 38, 64, 'rgba(59, 130, 246, 0.18)');
          px(ctx, kx - 19, sy + 10, 38, 5, INK);
          px(ctx, kx - 3, ky + 11, 6, 10, '#e09f1f'); // glowing wheat ear!
          if (Math.sin(t * 10) > 0) px(ctx, kx + 12, sy + 14, 6, 6, '#e6392f'); // alarm LED
        }
      }
    }
  }

  // ---- LEFT STAGE: Expressive Neighbor Farmer with 6 joyful celebrations & 5 distinct angry animations!
  const look = NEIGHBOR_LOOK_BY_EMAIL[emailId] || NEIGHBOR_LOOK_BY_EMAIL.em_termostato;
  const joyStyle = (mood === 'love' && styleOverride) ? styleOverride : look.joy;
  const angerStyle = (mood === 'angry' && styleOverride) ? styleOverride : look.anger;

  const cx = hasScene ? 52 : Math.round(W / 2);
  const cy = Math.round(H / 2) + 12;

  let dxPose = 0;
  let dyPose = 0;
  if (mood === 'love') {
    if (joyStyle === 'dance') {
      dxPose = Math.round(Math.sin(t * 9) * 7);
      dyPose = Math.round(Math.abs(Math.cos(t * 9)) * -5);
    } else if (joyStyle === 'hat_toss' || joyStyle === 'star_coins') {
      dyPose = Math.round(Math.abs(Math.sin(t * 8)) * -8);
    } else {
      dyPose = Math.round(Math.abs(Math.sin(t * 6)) * -3);
    }
  } else if (mood === 'angry') {
    if (angerStyle === 'tantrum_stomp') {
      dyPose = Math.round(Math.abs(Math.sin(t * 18)) * -6);
      dxPose = Math.round(Math.sin(t * 9) * 3);
    } else {
      dxPose = Math.round(Math.sin(t * 28) * 2);
    }
  }
  const nx = cx + dxPose, ny = cy + dyPose;

  // Rainbow backdrop behind neighbor for 'sunflower_rainbow' celebration!
  if (mood === 'love' && joyStyle === 'sunflower_rainbow') {
    const rCols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4'];
    rCols.forEach((rc, ri) => {
      ctx.strokeStyle = rc;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, ny - 2, 34 - ri * 3, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    });
  }

  // Dancing / jumping legs when leaping or stomping!
  if ((mood === 'love' && (joyStyle === 'dance' || joyStyle === 'star_coins')) || (mood === 'angry' && angerStyle === 'tantrum_stomp')) {
    const kick = Math.round(Math.sin(t * 14) * 5);
    px(ctx, nx - 11 - Math.max(0, kick), ny + 29, 7, 6, INK);
    px(ctx, nx + 4 + Math.max(0, -kick), ny + 29, 7, 6, INK);
  }

  // Overalls & neighbor-colored shirt
  px(ctx, nx - 17, ny + 8, 34, 24, INK);
  px(ctx, nx - 15, ny + 10, 30, 22, look.shirt);
  px(ctx, nx - 11, ny + 13, 22, 19, look.overalls);
  px(ctx, nx - 10, ny + 10, 4, 8, look.overalls);
  px(ctx, nx + 6, ny + 10, 4, 8, look.overalls);
  px(ctx, nx - 9, ny + 14, 2, 2, '#f5ca63');
  px(ctx, nx + 7, ny + 14, 2, 2, '#f5ca63');

  // Gesturing / celebrating / raging arms
  if (hasScene && mood === 'ask') {
    const pointBob = Math.round(Math.sin(t * 5) * 1.5);
    px(ctx, nx + 16, ny + 11 + pointBob, 15, 7, INK);
    px(ctx, nx + 16, ny + 12 + pointBob, 11, 5, look.shirt);
    px(ctx, nx + 27, ny + 12 + pointBob, 5, 4, '#f4c7a1');
  } else if (mood === 'love' && (joyStyle === 'dance' || joyStyle === 'hat_toss' || joyStyle === 'star_coins')) {
    const wave = joyStyle === 'dance' ? Math.round(Math.sin(t * 9) * 6) : -5;
    px(ctx, nx - 24, ny + 2 + wave, 8, 12, INK);
    px(ctx, nx - 23, ny + 3 + wave, 6, 10, look.shirt);
    px(ctx, nx + 16, ny + 2 - wave, 8, 12, INK);
    px(ctx, nx + 17, ny + 3 - wave, 6, 10, look.shirt);
  } else if (mood === 'angry' && angerStyle === 'volcano_fist') {
    const shake = Math.round(Math.sin(t * 24) * 4);
    px(ctx, nx + 16, ny - 2 + shake, 8, 14, INK);
    px(ctx, nx + 17, ny - 1 + shake, 6, 10, look.shirt);
    px(ctx, nx + 16, ny - 6 + shake, 7, 6, '#e66353'); // shaking raised fist!
  }

  // Head (+ optional long hair locks!)
  const skin = mood === 'angry' ? (angerStyle === 'waterfall_heartbreak' ? '#f4c7a1' : '#e66353') : '#f4c7a1';
  const skinSh = mood === 'angry' && angerStyle !== 'waterfall_heartbreak' ? '#c94738' : '#dba881';
  if (look.longHair) {
    px(ctx, nx - 16, ny - 10, 5, 21, INK);
    px(ctx, nx + 11, ny - 10, 5, 21, INK);
    px(ctx, nx - 15, ny - 9, 4, 19, '#593720');
    px(ctx, nx + 11, ny - 9, 4, 19, '#593720');
  }
  px(ctx, nx - 13, ny - 14, 26, 23, INK);
  px(ctx, nx - 11, ny - 12, 22, 19, skin);
  px(ctx, nx - 11, ny + 3, 22, 4, skinSh);

  // Hat (tossed high in the air on 'hat_toss', knocked onto ground on 'tantrum_stomp', popped off by flames on 'volcano_fist'!)
  const drawHatAt = (hx0, hy0) => {
    px(ctx, hx0 - 21, hy0, 42, 5, INK);
    px(ctx, hx0 - 19, hy0 + 1, 38, 3, look.hat);
    px(ctx, hx0 - 13, hy0 - 8, 26, 9, INK);
    px(ctx, hx0 - 11, hy0 - 6, 22, 7, look.hat);
    px(ctx, hx0 - 11, hy0 - 1, 22, 2, look.band);
  };
  if (mood === 'love' && joyStyle === 'hat_toss') {
    const tossH = 14 + Math.round(Math.abs(Math.sin(t * 8)) * 16);
    drawHatAt(nx + Math.round(Math.sin(t * 6) * 4), Math.max(8, ny - 18 - tossH));
  } else if (mood === 'angry' && angerStyle === 'tantrum_stomp') {
    // Hat lying knocked over on the grass while neighbor stomps!
    drawHatAt(cx - 20, H - 16);
  } else if (!(mood === 'angry' && angerStyle === 'volcano_fist')) {
    drawHatAt(nx, ny - 18);
  }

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
    // Beaming smile on all celebrations
    px(ctx, nx - 6, ny + 1, 12, 4, INK);
    px(ctx, nx - 5, ny + 1, 10, 3, '#ffffff');

    if (joyStyle === 'hearts') {
      // 1. Classic Heart-Eyes & Orbiting Hearts!
      drawHeart(nx - 5, ny - 4, '#e0243c');
      drawHeart(nx + 6, ny - 4, '#e0243c');
      for (let i = 0; i < 4; i++) {
        const ang = t * 3.2 + (i * Math.PI) / 2;
        drawHeart(cx + Math.round(Math.cos(ang) * 32), ny - 14 + Math.round(Math.sin(ang) * 13), i % 2 === 0 ? '#e63946' : '#ff6b8b');
      }
    } else {
      // Happy '^ ^' crescent eyes for dancing / cheering celebrations!
      px(ctx, nx - 7, ny - 6, 5, 2, INK);
      px(ctx, nx - 8, ny - 4, 2, 2, INK);
      px(ctx, nx - 3, ny - 4, 2, 2, INK);
      px(ctx, nx + 3, ny - 6, 5, 2, INK);
      px(ctx, nx + 2, ny - 4, 2, 2, INK);
      px(ctx, nx + 7, ny - 4, 2, 2, INK);
      // Rosy happy cheeks
      px(ctx, nx - 9, ny - 1, 3, 2, '#ff8fab');
      px(ctx, nx + 7, ny - 1, 3, 2, '#ff8fab');
    }

    if (joyStyle === 'dance') {
      // 2. Joyful Folk Jig Dance + Floating Pixel Musical Notes!
      const nCols = ['#ff006e', '#3a86ff', '#ffbe0b', '#06d6a0'];
      for (let i = 0; i < 4; i++) {
        const prog = ((t * 1.1 + i * 0.25) % 1);
        const mx = cx + (i % 2 === 0 ? -28 : 26) + Math.round(Math.sin(t * 6 + i) * 4);
        const my = ny + 4 - Math.round(prog * 36);
        const mc = nCols[i];
        px(ctx, mx, my, 5, 4, mc);
        px(ctx, mx + 3, my - 8, 2, 9, mc);
        px(ctx, mx + 3, my - 8, 5, 2, mc);
      }
    } else if (joyStyle === 'hat_toss') {
      // 3. Hat Toss + Falling Colorful Confetti Shower!
      const cCols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#ff70a6'];
      for (let i = 0; i < 14; i++) {
        const fx0 = Math.max(4, cx - 38 + ((i * 13) % 78));
        const fy0 = 4 + Math.round(((t * 32 + i * 11) % (H - 16)));
        px(ctx, fx0, fy0, 3, 3, cCols[i % cCols.length]);
      }
    } else if (joyStyle === 'trophy_toast') {
      // 4. Hoisting Gleaming Golden Harvest Trophy Cup + Starburst Fireworks!
      const tx0 = nx + 22, ty0 = ny - 8 + Math.round(Math.sin(t * 7) * 2);
      px(ctx, nx + 15, ny + 6, 8, 5, look.shirt);
      px(ctx, tx0 - 6, ty0 - 10, 13, 10, INK);
      px(ctx, tx0 - 5, ty0 - 9, 11, 8, '#ffd43b');
      px(ctx, tx0 - 3, ty0 - 8, 3, 5, '#fff3b0');
      px(ctx, tx0 - 2, ty0, 5, 4, '#e09f1f');
      px(ctx, tx0 - 5, ty0 + 4, 11, 3, INK);
      // Popping starburst fireworks
      const fwPhase = (t * 2.2) % 1;
      const fwR = 4 + fwPhase * 12;
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        px(ctx, cx - 26 + Math.cos(a) * fwR, 18 + Math.sin(a) * fwR, 3, 3, k % 2 ? '#ffd43b' : '#ff4d6d');
      }
    } else if (joyStyle === 'star_coins') {
      // 5. High Star-Jumps + Parabolic Spinning Gold Coins Fountain!
      for (let i = 0; i < 6; i++) {
        const p = ((t * 1.4 + i * 0.17) % 1);
        const dirC = i % 2 === 0 ? -1 : 1;
        const gx = cx + dirC * Math.round(10 + p * 28);
        const gy = (ny - 18) - Math.round(Math.sin(p * Math.PI) * 20) + Math.round(p * 24);
        const cw = Math.max(2, Math.round(Math.abs(Math.cos(t * 10 + i)) * 6));
        px(ctx, gx - cw / 2 - 1, gy - 4, cw + 2, 8, INK);
        px(ctx, gx - cw / 2, gy - 3, cw, 6, '#ffd43b');
      }
    } else if (joyStyle === 'sunflower_rainbow') {
      // 6. Waving Two Blooming Golden Sunflowers under Rainbow Arc!
      const sway = Math.round(Math.sin(t * 8) * 3);
      for (const side of [-1, 1]) {
        const sx0 = nx + side * 24 + sway * side;
        const sy0 = ny - 6;
        px(ctx, sx0 - 1, sy0 + 4, 3, 14, '#2d6a4f');
        px(ctx, sx0 - 6, sy0 - 6, 13, 12, '#ffbe0b');
        px(ctx, sx0 - 3, sy0 - 3, 7, 6, '#5c3a21');
      }
    }
  } else if (mood === 'angry') {
    // Furrowed angry V-brows & eyes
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

    if (angerStyle === 'storm') {
      // 1. Ear-Steam + Overhead Thundercloud & Lightning!
      const puff = Math.round((t * 18) % 8);
      px(ctx, nx - 23 - puff, ny - 8, 6, 5, '#ffffff');
      px(ctx, nx + 17 + puff, ny - 8, 6, 5, '#ffffff');
      px(ctx, cx - 19, 4, 38, 10, INK);
      px(ctx, cx - 18, 5, 36, 8, '#44505c');
      if (Math.sin(t * 14) > -0.2) {
        px(ctx, cx - 1, 14, 4, 4, '#ffd43b');
        px(ctx, cx - 3, 17, 4, 4, '#fff07c');
      }
    } else if (angerStyle === 'tantrum_stomp') {
      // 2. Hat-on-Ground Stomping Tantrum + Kicked-Up Dust Puffs & Scribble Tornado!
      for (let d = 0; d < 4; d++) {
        const sp = ((t * 14 + d * 2) % 10);
        px(ctx, nx - 18 - sp + (d % 2) * (36 + sp * 2), H - 14 - (d % 2) * 3, 5, 4, '#d9c7a8');
      }
      // Chaotic dark scribble cloud spinning above head
      for (let s = 0; s < 7; s++) {
        const a = t * 10 + s * 1.1;
        px(ctx, nx + Math.cos(a) * 11, ny - 31 + Math.sin(a * 1.7) * 4, 4, 3, INK);
      }
    } else if (angerStyle === 'volcano_fist') {
      // 3. Erupting Cartoon Head-Flames Volcano + Shaking Fist!
      const fl = Math.round(Math.sin(t * 22) * 3);
      px(ctx, nx - 11, ny - 26 + fl, 22, 12, '#d90429');
      px(ctx, nx - 8, ny - 32 - fl, 16, 14, '#f77f00');
      px(ctx, nx - 4, ny - 35 + fl, 8, 12, '#fcbf49');
    } else if (angerStyle === 'waterfall_heartbreak') {
      // 4. Cartoon Sideways Tear-Fountains + Splitting Broken Pixel Heart!
      for (let w = 0; w < 5; w++) {
        const p = ((t * 4 + w * 0.2) % 1);
        const wx0 = Math.round(6 + p * 18);
        const wy0 = Math.round(p * p * 16);
        px(ctx, nx - 6 - wx0, ny - 3 + wy0, 4, 3, '#4cc9f0');
        px(ctx, nx + 5 + wx0, ny - 3 + wy0, 4, 3, '#4cc9f0');
      }
      // Cracked split heart above head
      const split = 2 + Math.round(Math.abs(Math.sin(t * 6)) * 3);
      px(ctx, nx - 7 - split, 10, 6, 8, '#e0243c');
      px(ctx, nx + 1 + split, 10, 6, 8, '#e0243c');
      px(ctx, nx - 1, 9, 2, 10, '#ffffff');
    } else if (angerStyle === 'pitchfork_fume') {
      // 5. Brandishing Wooden Pitchfork + Pulsing Crimson Comic Anger-Marks!
      const jab = Math.round(Math.abs(Math.sin(t * 14)) * -7);
      const pxF = nx + 23, pyF = ny + 18 + jab;
      px(ctx, pxF, pyF - 24, 3, 30, '#7f5539'); // wooden handle
      px(ctx, pxF - 5, pyF - 26, 13, 3, '#6c757d'); // steel crossbar
      px(ctx, pxF - 5, pyF - 34, 2, 9, '#adb5bd');
      px(ctx, pxF, pyF - 35, 3, 10, '#adb5bd');
      px(ctx, pxF + 6, pyF - 34, 2, 9, '#adb5bd');
      // Comic pulsing crimson vein-cross mark
      if (Math.sin(t * 16) > -0.3) {
        const vx = nx - 23, vy = ny - 26;
        px(ctx, vx, vy, 3, 8, '#e63946');
        px(ctx, vx - 3, vy + 3, 8, 3, '#e63946');
      }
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

// ================================================================== 5. HD CROP HARVEST ITEMS & SORTING TRUCKS
function hpx(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  const rx = Math.round(x * 2) / 2;
  const ry = Math.round(y * 2) / 2;
  const rw = Math.max(0.5, Math.round(w * 2) / 2);
  const rh = Math.max(0.5, Math.round(h * 2) / 2);
  ctx.fillRect(rx, ry, rw, rh);
}

// Draws a crop-specific harvested item at (cx, cy) inside the HD Lo smistamento-style Harvest Decision Tree!
export function drawCropHarvestItemPx(ctx, cropId, item, cx, cy, scale = 1) {
  const s = scale;
  const p = (dx, dy, w, h, c) => hpx(ctx, cx + dx * s, cy + dy * s, w * s, h * s, c);
  const trt = item?.traits || {};

  if (cropId === 'wheat') {
    const big = trt.q_big !== false;
    const pale = !!trt.q_pale;
    const shortStalk = !!trt.q_straw;
    const dry = trt.q_dry !== false;
    const gold = pale ? '#f0df96' : '#df9b28';
    const hi = pale ? '#fffbe3' : '#ffd86b';
    const sh = pale ? '#c4ae5e' : '#9e6214';
    // Stalk (short trimmed vs tall stalk with side leaf)
    const stalkLen = shortStalk ? 3.5 : 8.5;
    p(-1, 2, 2, stalkLen, '#8c6520');
    p(-0.5, 2, 1, stalkLen, '#b88a32');
    if (!shortStalk) {
      p(-3.5, 5.5, 2.5, 1.5, '#7da346');
      p(1, 6.5, 2.5, 1.5, '#7da346');
    }
    // Braided wheat ear (large plump vs small compact, single vs V-twin double spike)
    const hw = big ? 4.2 : 2.6;
    const hh = big ? 8.5 : 5.2;
    const drawEar = (ox, oy, wFactor = 1) => {
      const ew = hw * wFactor;
      p(ox - ew - 1, oy - hh + 2, ew * 2 + 2, hh + 2, OL);
      p(ox - ew, oy - hh + 3, ew * 2, hh, gold);
      p(ox - ew + 0.5, oy - hh + 3, Math.max(1, ew - 0.8), hh - 1, hi);
      p(ox + 0.5, oy - hh + 3.5, Math.max(1, ew - 0.5), hh - 1, sh);
      // Chevron kernel ribs
      for (let ry = -hh + 4.5; ry < 1.5; ry += 2) {
        p(ox - ew + 0.5, oy + ry, ew * 2 - 1, 0.5, sh);
      }
      // Awns / whiskers
      p(ox - 1.5, oy - hh, 0.8, 2, '#c9972c');
      p(ox + 0.8, oy - hh, 0.8, 2, '#c9972c');
    };
    if (trt.q_twin) {
      drawEar(-2.8, 0.5, 0.78);
      drawEar(2.8, 0.5, 0.78);
    } else {
      drawEar(0, 0, 1);
    }
    // Blue moisture dew droplet when damp (!q_dry)
    if (!dry) {
      p(hw - 0.5, -3.5, 3.5, 4, OL);
      p(hw, -3, 2.5, 3, '#4cc9f0');
      p(hw + 0.5, -2.5, 1, 1, '#ffffff');
    }
  } else if (cropId === 'straw') {
    const intact = trt.q_intact !== false;
    const ripe = trt.q_ripe !== false;
    const big = trt.q_big !== false;
    const hasLeaf = trt.q_leaf !== false;
    const isRound = trt.q_round !== false;
    const col = ripe ? '#de352c' : '#8bbf4b';
    const hi = ripe ? '#ff8578' : '#c2eb83';
    const sh = ripe ? '#9e1c18' : '#588526';
    const rw = (big ? 5.2 : 3.6) * (isRound ? 1.05 : 0.85);
    const rh = isRound ? 7.5 : 9.5;
    // Berry body (plump round vs pointed conical)
    p(-rw - 1, -3.5, rw * 2 + 2, rh + 1.5, OL);
    p(-rw, -2.5, rw * 2, rh - 0.5, col);
    p(-rw + 1, -2, 2, rh * 0.55, hi);
    p(1, -2, Math.max(1, rw - 1), rh - 1.5, sh);
    if (!isRound) {
      p(-rw * 0.55, rh - 3, rw * 1.1, 2.5, col);
      p(-1.5, rh - 1, 3, 2, col);
    } else {
      p(-rw + 1.5, rh - 3.5, rw * 2 - 3, 2, col);
    }
    // Tiny achene seeds
    p(-2, 0, 1, 1, '#ffe680');
    p(1.2, 2, 1, 1, '#ffe680');
    p(-0.2, -1, 1, 1, '#ffe680');
    // Green leafy calyx cap vs bare plucked stem
    if (hasLeaf) {
      p(-4.5, -5.5, 9, 3, OL);
      p(-3.5, -4.5, 7, 2, '#3d8a3e');
      p(-2, -4.5, 3, 1, '#7ad66f');
      p(-1, -7, 2, 2.5, '#2d6330');
    } else {
      p(-1, -5.5, 2, 2, '#7a5a3a');
    }
    // Bite / peck notch if damaged (!intact)
    if (!intact) {
      p(rw - 2.2, -1, 4, 4, '#fbf7ef');
      p(rw - 3, 0, 2, 2, '#6e3229');
    }
  } else if (cropId === 'grape') {
    const clean = trt.q_clean !== false;
    const sweet = !!trt.q_sweet;
    const firm = trt.q_firm !== false;
    const dark = trt.q_dark !== false;
    const big = !!trt.q_big;
    const seedless = !!trt.q_seedless;
    const main = dark ? '#6c3a9e' : '#7bbd52';
    const hi = dark ? '#b98ef0' : '#c6f099';
    const sh = dark ? '#451f6b' : '#4b822c';
    // Stem & vine leaf
    p(-1, -8.5, 2, 4, '#5a3e2e');
    p(-5, -7.5, 4, 2.8, '#4ca35b');
    // Golden sugar-brix drop badge when high-sugar (q_sweet)
    if (sweet) {
      p(2.5, -8, 3.5, 3.5, OL);
      p(3, -7.5, 2.5, 2.5, '#ffd43b');
      p(3, -7.5, 1, 1, '#ffffff');
    }
    // Clustered grape berries (long 4-row cluster if q_big, compact 2-row if !q_big)
    const orbs = big
      ? [[-3.2, -4.5], [0.8, -4.5], [-5.2, -1.5], [-1.2, -1.5], [2.8, -1.5], [-3.2, 1.5], [0.8, 1.5], [-1.2, 4.5], [-0.8, 7.0]]
      : [[-3.2, -3.5], [1.0, -3.5], [-4.5, -0.5], [-0.8, -0.5], [2.6, -0.5], [-1.0, 2.4]];
    orbs.forEach(([ox, oy], oi) => {
      const squish = firm ? 3.8 : 2.6;
      p(ox - 1, oy - 1, 4.8, squish + 1.2, OL);
      p(ox, oy, 3, squish - 0.6, main);
      if (firm) p(ox + 0.3, oy + 0.3, 1.1, 1.1, hi);
      p(ox + 1.8, oy + 1, 1, 1, sh);
      if (!seedless && oi % 2 === 1) {
        p(ox + 1.1, oy + 1.1, 1, 1, '#23160e');
      }
    });
    // Mold / rot spots if !clean
    if (!clean) {
      p(-2.5, -1.5, 3.2, 3, '#d5decb');
      p(1, 1.5, 3, 2.2, '#8b997e');
    }
  } else {
    // Alpine Saffron: crimson 3-thread stigma bundle (q_pure, q_long, q_dry, q_aroma, q_petal, q_thick)
    const pure = trt.q_pure !== false;
    const dry = trt.q_dry !== false;
    const longT = trt.q_long !== false;
    const aroma = !!trt.q_aroma;
    const hasPetal = trt.q_petal !== false;
    const thick = !!trt.q_thick;
    const len = longT ? 8.5 : 4.5;
    const tw = thick ? 2.0 : 1.0;
    // Lilac crocus petal cup at base (only when q_petal is true; otherwise golden twine tie!)
    if (hasPetal) {
      p(-4.5, 2, 9.5, 5, OL);
      p(-3.5, 3, 7.5, 3, '#8f62c9');
      p(-2.5, 3, 3, 2, '#cbb0f5');
    } else {
      p(-2.5, 2.5, 5.5, 2.5, OL);
      p(-2, 3, 4.5, 1.5, '#c99738');
    }
    // 3 precious crimson saffron stigma threads fanning upward
    p(-4.2, 2 - len, tw + 1.8, len + 1, OL);
    p(-1.0, 1 - len, tw + 1.8, len + 2, OL);
    p(2.2, 2 - len, tw + 1.8, len + 1, OL);
    p(-3.4, 2.8 - len, tw, len, '#d92323');
    p(-0.2, 1.8 - len, tw, len + 1, '#ff5e4d');
    p(3.0, 2.8 - len, tw, len, '#d92323');
    // Yellow pollen dust clump if impure (!q_pure)
    if (!pure) {
      p(-2.5, -0.5, 5.5, 3, OL);
      p(-2, 0, 4.5, 2, '#ffd43b');
    }
    // Dew droplet if not dried (!q_dry)
    if (!dry) {
      p(3.2, -3.5, 3.2, 3.5, OL);
      p(3.7, -3, 2.2, 2.5, '#4cc9f0');
      p(3.9, -2.8, 0.9, 0.9, '#ffffff');
    }
    // Warm golden aroma wave pixels if rich aroma (q_aroma)
    if (aroma) {
      p(-2, -len - 2.5, 1.4, 2, '#ffb703');
      p(0.8, -len - 3.2, 1.4, 2.4, '#ffe066');
    }
  }
}

// ================================================================== 5B. HD LO SMISTAMENTO HARVEST TRUCK & GATE NODE ICONS
// Draws a crisp HD product/category icon (used inside truck cargo emblems AND hopper item label pills!).
export function drawHarvestCategoryIconPx(ctx, cropId, outId, cx, cy, scale = 1) {
  const s = scale;
  const p = (dx, dy, w, h, col) => hpx(ctx, cx + dx * s, cy + dy * s, w * s, h * s, col);

  switch (outId) {
    case 'compost':
      p(-5, -1, 11, 7, OL);
      p(-4, 0, 9, 5, '#8a6240');
      p(-4, 2, 9, 1, '#5e4028');
      p(-3, -2, 7, 2, '#4a382b');
      p(-1, -5, 2, 4, '#3c8a45');
      p(-3, -5, 2, 2, '#6fd468');
      p(1, -6, 2, 2, '#6fd468');
      return;
    case 'silo':
      // Tall silver-blue Dry Grain Silo tower with conical dome
      p(-4, -3, 8, 9, OL);
      p(-3, -2, 6, 7, '#5c9ec4');
      p(-2, -2, 2, 7, '#9fd4f0');
      p(-5, -5, 10, 3, OL);
      p(-4, -4, 8, 2, '#d8e6ee');
      p(-2, -6, 4, 2, '#d8e6ee');
      return;
    case 'dryer':
      // Warm orange Thermal Dryer drum with heat waves
      p(-5, -2, 10, 8, OL);
      p(-4, -1, 8, 6, '#d97236');
      p(-2, 0, 4, 4, '#ffd166');
      p(-3, -5, 1.5, 2.5, '#e63946');
      p(0, -6, 1.5, 3, '#ff7b29');
      p(3, -5, 1.5, 2.5, '#e63946');
      return;
    case 'semolina':
      // Golden pasta / semolina sheaf bowl
      p(-5, 0, 10, 5, OL);
      p(-4, 1, 8, 3, '#3b719f');
      p(-4, -3, 8, 4, OL);
      p(-3, -2, 6, 2.5, '#f5d76e');
      p(-2, -3, 4, 1.5, '#fff6cc');
      return;
    case 'rustic':
      // Scored dark-crust Rustic Country Loaf
      p(-5.5, -1, 11, 6, OL);
      p(-4.5, -3, 9, 7, OL);
      p(-3.5, -2, 7, 5, '#9c6234');
      p(-2.5, -1.5, 2, 1.5, '#e8c28e');
      p(0.5, -1.5, 2, 1.5, '#e8c28e');
      return;
    case 'seedbank':
      // Emerald Seed Packet with golden double sprout emblem
      p(-4.5, -4.5, 9, 10, OL);
      p(-3.5, -3.5, 7, 8, '#3f9658');
      p(-2.5, -2, 5, 5, '#f5f0dc');
      p(-1.5, -1, 1.2, 3.2, '#d49a2a');
      p(0.5, -1, 1.2, 3.2, '#d49a2a');
      return;
    case 'compact':
      // Golden grain crate with compact down-arrow stamp
      p(-5, -2, 10, 7.5, OL);
      p(-4, -1, 8, 5.5, '#d99b38');
      p(-3, 0, 6, 1, '#fff0b8');
      p(-1, -5, 2, 3, '#2f8a52');
      return;
    case 'bale':
      // Tied cylindrical golden Straw Bale
      p(-5.5, -3, 11, 8, OL);
      p(-4.5, -2, 9, 6, '#cbb35c');
      p(-4.5, -1, 9, 1.5, '#e8d682');
      p(-2.5, -2, 1, 6, '#8c5828');
      p(1.5, -2, 1, 6, '#8c5828');
      return;
    case 'pastry':
      // White cream cake slice topped with giant ruby strawberry
      p(-5, 0, 10, 5.5, OL);
      p(-4, 1, 8, 3.5, '#fff6eb');
      p(-4, 2.5, 8, 1, '#e66c84');
      p(-2, -4.5, 4.5, 5, OL);
      p(-1, -3.5, 2.5, 3, '#e03131');
      return;
    case 'mini':
      // Light-blue Mini Berry Cup with petite berries
      p(-4, 0, 8, 5.5, OL);
      p(-3, 1, 6, 3.5, '#64b5f6');
      p(-3, -2.5, 2.5, 2.5, '#e6392f');
      p(0.5, -2.5, 2.5, 2.5, '#ff6b6b');
      return;
    case 'gift':
      // Woven Gift Basket with ribbon bow & capped berries
      p(-5, 0, 10, 5.5, OL);
      p(-4, 1, 8, 3.5, '#c28b4e');
      p(-1, 0, 2, 4.5, '#d93829');
      p(-3.5, -3.5, 7, 3.5, '#e03131');
      p(-2.5, -4.5, 5, 1.2, '#4ca362');
      return;
    case 'smoothie':
      // Pink Smoothie glass with straw
      p(-3.5, -3, 7, 8.5, OL);
      p(-2.5, -2, 5, 6.5, '#f071a8');
      p(-1.5, -1.5, 1.5, 5, '#ffb3d1');
      p(1, -6, 1.5, 4, '#4cc9f0');
      return;
    case 'pickle':
      // Green Preserve glass jar
      p(-4, -3, 8.5, 8.5, OL);
      p(-3, -2, 6.5, 6.5, '#72ad44');
      p(-2, 0, 4.5, 2.5, '#f7f3e3');
      p(-4.5, -5, 9.5, 2.5, OL);
      p(-3.5, -4, 7.5, 1.2, '#d4a359');
      return;
    case 'gelato':
      // Waffle cone with pink strawberry gelato scoop
      p(-3, 1, 6, 5, OL);
      p(-2, 1.5, 4, 3.5, '#d4944a');
      p(-4, -4, 8, 5.5, OL);
      p(-3, -3, 6, 4, '#f2648d');
      p(-2, -2.5, 2, 1.5, '#ffc2d4');
      return;
    case 'slice':
      // Fruit Salad bowl with orange/red berry cuts
      p(-5.5, 0, 11, 5.5, OL);
      p(-4.5, 1, 9, 3.5, '#ffffff');
      p(-3.5, -2.5, 3, 2.5, '#e6392f');
      p(0, -3, 3.5, 3, '#f59f00');
      return;
    case 'table':
      // Wooden market crate overflowing with fresh green/purple table grapes
      p(-5.5, 0, 11, 5.5, OL);
      p(-4.5, 1, 9, 3.5, '#c99b5e');
      p(-3.5, -3.5, 7, 4, OL);
      p(-2.5, -2.5, 5, 2.8, '#57ab62');
      p(-1.5, -2, 2, 1.5, '#a3eb9d');
      return;
    case 'grappa':
      // Copper alembic Pomace Still flask
      p(-4, -1, 8, 6.5, OL);
      p(-3, 0, 6, 4.5, '#c87a4b');
      p(-2, 0.5, 2, 3, '#f2b183');
      p(-1.5, -5, 3, 4, OL);
      p(-0.5, -4.5, 1.2, 3.5, '#c87a4b');
      p(1.5, -4.5, 3, 1.5, '#c87a4b');
      return;
    case 'export':
      // Blue Export Shipping Crate with globe/arrow stripe
      p(-5.5, -3, 11, 8.5, OL);
      p(-4.5, -2, 9, 6.5, '#3a7ca5');
      p(-4.5, 0.5, 9, 1.5, '#ffd43b');
      p(-1.5, -1.5, 3, 5.5, '#8ecae6');
      return;
    case 'raisin':
      // Sun-dried Raisins pouch with top seal, golden sun & dark raisins
      p(-4.5, -3.5, 9, 9, OL);
      p(-3.5, -2.5, 7, 7, '#d98c2b');
      p(-3.5, -2.5, 7, 1.5, '#f2b84b');
      p(-1.5, -0.8, 3, 2.5, '#fff3b0');
      p(-2.5, 2, 1.8, 1.8, '#4a2511');
      p(0.8, 2, 1.8, 1.8, '#4a2511');
      return;
    case 'youngred':
      // Ruby Wine Glass
      p(-3.5, -4.5, 7, 6, OL);
      p(-2.5, -3.5, 5, 4, '#c9345a');
      p(-2.5, -4, 5, 1.2, '#f0e6ef');
      p(-0.8, 1.5, 1.6, 3, OL);
      p(-2.5, 4, 5, 1.5, OL);
      return;
    case 'whitewine':
      // Tall golden Crisp White Wine bottle
      p(-3, -2, 6.5, 8, OL);
      p(-2, -1, 4.5, 6, '#b89e28');
      p(-1.2, -1, 1.2, 5, '#f2df74');
      p(-1, -6, 2.5, 4.5, OL);
      p(-2, 1, 4.5, 2.5, '#fff9db');
      return;
    case 'risotto':
      // Saffron Risotto skillet with golden rice mound
      p(-5.5, 0.5, 10, 4.5, OL);
      p(-4.5, 1.5, 8, 2.5, '#3b4852');
      p(4.5, 1, 3, 1.5, OL);
      p(-4, -2.5, 7, 3.5, OL);
      p(-3, -1.8, 5, 2.5, '#f7c948');
      p(-1, -2.2, 2, 1, '#d92323');
      return;
    case 'extract':
      // Amber glass Spice Extract dropper bottle
      p(-3.5, -1.5, 7, 7, OL);
      p(-2.5, -0.5, 5, 5, '#c94a38');
      p(-1.5, 0.5, 3, 2.5, '#ffe8cc');
      p(-1.5, -5.5, 3, 4, OL);
      p(-0.8, -4.8, 1.6, 2.5, '#495057');
      return;
    case 'floral':
      // Blossom Infusion / Saffron Honey jar with violet petal
      p(-4, -2.5, 8, 8, OL);
      p(-3, -1.5, 6, 6, '#e0a82e');
      p(-1.5, 0, 3, 2.5, '#8e5ce6');
      p(-3.5, -4.5, 7, 2, '#6c45b8');
      return;
    case 'elixir':
      // Faceted magenta Apothecary Elixir potion vial
      p(-4.5, -0.5, 9, 6, OL);
      p(-3.5, 0.5, 7, 4, '#c22984');
      p(-2, 1, 2, 2.5, '#ff85ca');
      p(-1.5, -5, 3, 4.5, OL);
      p(-0.8, -5.8, 1.6, 1.5, '#e0a82e');
      return;
    default:
      break;
  }

  if (cropId === 'wheat') {
    if (outId === 'prime') {
      p(-4, -3, 9, 9, OL);
      p(-3, -2, 7, 7, '#f5ebd6');
      p(-2, -5, 5, 2, OL);
      p(-1, -5, 3, 2, '#e8d5b0');
      p(-3, -3, 7, 1, '#c93f32');
      p(-1, 0, 3, 3, '#e8b948');
      p(0, -1, 1, 5, '#c48f24');
    } else {
      p(-6, 0, 12, 5, OL);
      p(-5, 1, 10, 3, '#a87544');
      p(-4, -2, 8, 3, '#7a5230');
      p(-2, -3, 4, 2, '#c2925e');
    }
  } else if (cropId === 'straw') {
    if (outId === 'prime') {
      p(-5, 0, 11, 6, OL);
      p(-4, 1, 9, 4, '#4b8ec2');
      p(-3, 2, 7, 2, '#7bc0eb');
      p(-4, -3, 4, 4, OL);
      p(0, -4, 5, 5, OL);
      p(-3, -2, 3, 3, '#e6392f');
      p(1, -3, 3, 3, '#ff594d');
      p(-2, -4, 2, 1, '#4ca362');
      p(2, -5, 2, 1, '#4ca362');
    } else {
      p(-4, -3, 9, 9, OL);
      p(-3, -2, 7, 7, '#d94136');
      p(-2, 0, 5, 3, '#fff6e0');
      p(-1, 1, 3, 1, '#e6392f');
      p(-5, -5, 11, 3, OL);
      p(-4, -4, 9, 2, '#f26a5e');
      p(-2, -4, 2, 2, '#ffffff');
      p(2, -4, 2, 2, '#ffffff');
    }
  } else if (cropId === 'grape') {
    if (outId === 'reserve') {
      p(-3, -2, 7, 8, OL);
      p(-2, -1, 5, 6, '#274c35');
      p(-1, -1, 1, 5, '#598c68');
      p(-1, -6, 3, 5, OL);
      p(0, -5, 1, 3, '#c93429');
      p(-2, 1, 5, 3, '#f5d47e');
    } else if (outId === 'juice') {
      p(-4, -4, 8, 10, OL);
      p(-3, -3, 6, 3, '#d9f0ff');
      p(-3, 0, 6, 5, '#6b4ca8');
      p(-2, 0, 2, 4, '#9b7be0');
      p(4, -2, 2, 5, OL);
    } else {
      p(-4, -4, 9, 10, OL);
      p(-3, -3, 7, 8, '#b86843');
      p(-2, -3, 2, 8, '#d98a64');
      p(-4, -2, 9, 1, '#3b4852');
      p(-4, 2, 9, 1, '#3b4852');
    }
  } else {
    if (outId === 'gold') {
      p(-5, -4, 11, 10, OL);
      p(-4, -3, 9, 8, '#d93829');
      p(-4, -3, 9, 2, '#ffd43b');
      p(-4, 3, 9, 2, '#ffd43b');
      p(-2, -1, 5, 4, '#fff3c4');
      p(-1, -1, 1, 3, '#d92323');
      p(1, -1, 1, 3, '#d92323');
    } else if (outId === 'culinary') {
      p(-5, -1, 11, 7, OL);
      p(-4, 0, 9, 5, '#d9822b');
      p(-3, 1, 3, 3, '#f7b257');
      p(-7, 0, 2, 2, OL);
      p(6, 0, 2, 2, OL);
      p(-4, -2, 9, 2, '#ffd43b');
      p(-2, -5, 1, 2, '#e59a38');
      p(1, -6, 1, 3, '#e59a38');
    } else {
      p(-5, 3, 11, 2, OL);
      p(-4, 3, 9, 1, '#ffffff');
      p(-4, -2, 8, 6, OL);
      p(-3, -1, 6, 4, '#f5effa');
      p(-3, -1, 6, 2, '#9c59b6');
      p(4, -1, 2, 3, OL);
      p(-1, -5, 1, 2, '#b47ede');
      p(1, -6, 1, 2, '#b47ede');
    }
  }
}

// Helper: Lo smistamento-style paint bucket + dipped paintbrush icon
function drawPaintBucketBrushPx(p, paintCol, hiCol) {
  p(-7, -3, 7, 9, OL);
  p(-6, -1, 5, 6, '#cfd8dc');
  p(-5, 0, 2, 5, '#eef3f5');
  p(-7, -4, 7, 3, OL);
  p(-6, -3, 5, 2, paintCol);
  p(-4, -1, 2, 2, paintCol);
  p(-5, -3, 2, 1, hiCol);
  p(3, -6, 3, 7, OL);
  p(4, -5, 1, 5, '#c9935b');
  p(2, 0, 5, 2, '#90a4ae');
  p(2, 2, 5, 4, OL);
  p(3, 2, 3, 3, paintCol);
  p(3, 2, 1, 2, hiCol);
}

// Draws a crisp HD pixel-art question icon for every decision-tree gate & picker tile!
export function drawHarvestQuestionIconPx(ctx, qId, cx, cy, scale = 1) {
  const s = scale;
  const p = (dx, dy, w, h, col) => hpx(ctx, cx + dx * s, cy + dy * s, w * s, h * s, col);

  switch (qId) {
    case 'q_pale':
      drawPaintBucketBrushPx(p, '#f5dfa3', '#fff8e0');
      break;
    case 'q_ripe':
      drawPaintBucketBrushPx(p, '#e6392f', '#ff9b94');
      break;
    case 'q_dark':
      drawPaintBucketBrushPx(p, '#5b2e91', '#a57be0');
      break;
    case 'q_big':
      p(-1, -6, 2, 12, OL);
      p(-5, 5, 10, 2, OL);
      p(-6, -4, 12, 2, OL);
      p(-8, -1, 5, 5, OL);
      p(-7, 0, 3, 3, '#e8b948');
      p(4, -3, 3, 3, OL);
      p(5, -2, 1, 1, '#9db1bd');
      break;
    case 'q_straw':
      p(-5, -6, 3, 12, OL);
      p(-4, -5, 1, 10, '#fff3c4');
      p(-3, -4, 2, 1, OL);
      p(-3, 0, 2, 1, OL);
      p(-3, 4, 2, 1, OL);
      p(2, -1, 3, 7, OL);
      p(3, 0, 1, 5, '#e8b948');
      p(0, -3, 7, 1, '#c93429');
      break;
    case 'q_twin':
      for (const ox of [-4, 2]) {
        p(ox, -5, 4, 8, OL);
        p(ox + 1, -4, 2, 6, '#f2c94c');
        p(ox + 1, 2, 2, 4, '#9c7a2e');
      }
      break;
    case 'q_intact':
      p(-6, -4, 8, 8, OL);
      p(-5, -3, 6, 6, '#e6392f');
      p(-4, -2, 2, 2, '#ff9e94');
      p(-4, -6, 4, 2, '#4ca362');
      p(1, 0, 6, 6, OL);
      p(2, 1, 4, 4, '#2f9e44');
      p(3, 3, 1, 1, '#ffffff');
      p(4, 2, 2, 1, '#ffffff');
      break;
    case 'q_leaf':
      p(-6, 0, 13, 4, OL);
      p(-3, -4, 7, 5, OL);
      p(-1, -6, 3, 3, OL);
      p(-5, 1, 11, 2, '#3c8f4a');
      p(-2, -3, 5, 4, '#59b868');
      p(0, -5, 1, 3, '#9be89d');
      break;
    case 'q_round':
      p(-5, -5, 10, 10, OL);
      p(-4, -4, 8, 8, '#7cc6e8');
      p(-2, -2, 4, 4, '#fff8e6');
      p(-1, -1, 2, 2, OL);
      break;
    case 'q_clean':
      p(-6, -6, 9, 9, OL);
      p(-5, -5, 7, 7, '#d8f3ff');
      p(-3, -4, 1, 5, '#2b9348');
      p(-5, -2, 5, 1, '#2b9348');
      p(2, 2, 2, 2, OL);
      p(3, 3, 4, 4, OL);
      p(4, 4, 2, 2, '#8c5e32');
      break;
    case 'q_sweet':
      p(-6, -1, 6, 6, OL);
      p(-5, 0, 4, 4, '#ffffff');
      p(-1, -5, 6, 6, OL);
      p(0, -4, 4, 4, '#fff9db');
      p(2, 1, 4, 5, OL);
      p(3, 2, 2, 3, '#f5b700');
      break;
    case 'q_firm':
      p(-4, -1, 8, 7, OL);
      p(-3, 0, 6, 5, '#7a49a5');
      p(-2, 1, 2, 2, '#c8a6eb');
      p(-1, -7, 2, 5, '#c93429');
      p(-3, -4, 6, 2, '#c93429');
      break;
    case 'q_seedless':
      p(-3, -5, 6, 9, OL);
      p(-2, -4, 4, 7, '#d9c59a');
      for (let i = -5; i <= 4; i++) {
        p(i, i, 2, 2, '#d92b2b');
      }
      break;
    case 'q_pure':
      p(-6, -6, 9, 9, OL);
      p(-5, -5, 7, 7, '#fff6e0');
      p(-4, -4, 2, 2, '#f5c400');
      p(-1, -2, 2, 2, '#f5c400');
      for (let i = -5; i <= 1; i++) p(i, -6 - i + 1, 2, 1, '#d92b2b');
      p(2, 2, 4, 4, OL);
      break;
    case 'q_long':
      p(-5, -6, 3, 12, OL);
      p(-4, -5, 1, 10, '#fff3c4');
      p(-3, -4, 2, 1, OL);
      p(-3, 0, 2, 1, OL);
      p(-3, 4, 2, 1, OL);
      p(1, -6, 4, 12, OL);
      p(2, -5, 2, 10, '#e02828');
      break;
    case 'q_dry':
      p(-7, -5, 6, 6, OL);
      p(-6, -4, 4, 4, '#ffd43b');
      p(1, -2, 5, 7, OL);
      p(2, -1, 3, 5, '#4cc9f0');
      for (let i = 0; i <= 5; i++) p(i, -2 + i, 2, 2, '#d92b2b');
      break;
    case 'q_aroma':
      p(-6, 0, 9, 5, OL);
      p(-5, 1, 7, 3, '#f5e8cf');
      p(-5, -4, 2, 3, '#e09f1f');
      p(-2, -5, 2, 4, '#e09f1f');
      p(2, -6, 5, 4, '#e63946');
      p(3, -2, 3, 2, '#e63946');
      break;
    case 'q_petal':
      p(-5, -4, 10, 8, OL);
      p(-4, -3, 8, 6, '#8e5ce6');
      p(-2, -2, 3, 3, '#d4bfff');
      p(-1, 4, 2, 3, '#3c8a4e');
      break;
    case 'q_thick':
    default:
      p(-3, -6, 6, 12, OL);
      p(-2, -5, 4, 10, '#d92323');
      p(-1, -5, 1, 10, '#ff7b6b');
      p(-7, -1, 3, 2, OL);
      p(4, -1, 3, 2, OL);
      break;
  }
}

// Draws an HD Lo smistamento-style delivery truck at (x, y, w, h) with ribbed cargo box, buyer livery stripe,
// white rounded emblem badge, detailed cab, rubber tires + alloy hubs, and sharp vector destination plate!
export function drawHarvestTruckPx(ctx, x, y, w, h, color, label, cropId = null, outId = null) {
  const cabW = Math.max(14, Math.round(w * 0.27));
  const boxW = w - cabW - 1;
  // Ground contact shadow
  hpx(ctx, x + 2, y + h - 2, w - 2, 3.5, 'rgba(15, 25, 32, 0.32)');

  // Ribbed cargo container with buyer-colored top livery stripe & roof cap
  hpx(ctx, x, y, boxW, h - 4, OL);
  hpx(ctx, x + 1.5, y + 1.5, boxW - 3, h - 7, '#e4c797');
  hpx(ctx, x + 1.5, y + 1.5, boxW - 3, 3.5, color); // buyer livery header band!
  hpx(ctx, x + 1.5, y + 1.5, boxW - 3, 1, 'rgba(255,255,255,0.35)');
  hpx(ctx, x + 1.5, y + h - 7.5, boxW - 3, 2, '#bfa06e');
  // Subtle vertical cargo ribs
  for (let rx = x + 6; rx < x + boxW - 5; rx += 7) {
    hpx(ctx, rx, y + 5.5, 1, h - 13.5, 'rgba(130, 96, 54, 0.28)');
  }

  // Crisp white rounded emblem badge centered on cargo box with HD category icon inside
  const ew = Math.min(boxW - 6, 25);
  const eh = Math.min(h - 9, 20);
  const ex = Math.round((x + (boxW - ew) / 2) * 2) / 2;
  const ey = Math.round((y + 2 + (h - 7 - eh) / 2) * 2) / 2;
  hpx(ctx, ex - 1, ey - 1, ew + 2, eh + 2, OL);
  hpx(ctx, ex, ey, ew, eh, '#ffffff');
  hpx(ctx, ex, ey + eh - 2.5, ew, 2.5, color);
  if (cropId && outId) {
    drawHarvestCategoryIconPx(ctx, cropId, outId, ex + ew / 2, ey + eh / 2 - 1, 1.05);
  } else {
    hpx(ctx, ex + 3, ey + 3, ew - 6, eh - 6, color);
  }

  // Detailed truck cab on right (roof visor, panoramic windshield + sky reflection, door handle & headlight)
  const cx0 = x + boxW;
  hpx(ctx, cx0, y + 3.5, cabW, h - 7.5, OL);
  hpx(ctx, cx0 + 1, y + 4.5, cabW - 2.5, h - 9.5, '#49798f');
  hpx(ctx, cx0 + 1, y + 4.5, cabW - 3, 2, '#71a3ba'); // cab roof highlight
  // Windshield with diagonal reflection
  const ww = Math.max(5, cabW - 5.5);
  hpx(ctx, cx0 + 2.5, y + 7, ww + 1, 7, OL);
  hpx(ctx, cx0 + 3, y + 7.5, ww, 6, '#d4eff7');
  hpx(ctx, cx0 + 4, y + 8, 2, 5, '#ffffff');
  // Door seam + handle + warm headlight + chrome bumper
  hpx(ctx, cx0 + 3, y + 15.5, 3, 1, '#dce8ed');
  hpx(ctx, cx0 + cabW - 2.5, y + h - 10, 2, 2.5, '#ffe066');
  hpx(ctx, x - 0.5, y + h - 6, w + 1.5, 2.5, '#26343b');
  hpx(ctx, cx0 + cabW - 2, y + h - 5.5, 2.5, 1.5, '#cfd8dc');

  // Smooth round rubber wheels + alloy hubs
  for (const wx of [x + 8.5, x + w - 8.5]) {
    ctx.fillStyle = OL;
    ctx.beginPath(); ctx.arc(wx, y + h - 3.5, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3b464d';
    ctx.beginPath(); ctx.arc(wx, y + h - 3.5, 3.0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ece4d3';
    ctx.beginPath(); ctx.arc(wx, y + h - 3.5, 1.5, 0, Math.PI * 2); ctx.fill();
  }

  // Razor-sharp vector buyer nameplate below truck
  if (label) {
    ctx.font = '700 9.5px "Chakra Petch", system-ui, sans-serif';
    ctx.textAlign = 'center';
    const tw = Math.min(w + 10, Math.ceil(ctx.measureText(label).width) + 8);
    const lx = x + w / 2 - tw / 2;
    hpx(ctx, lx, y + h + 1.5, tw, 13, '#18232a');
    hpx(ctx, lx, y + h + 1.5, tw, 2, color);
    ctx.fillStyle = '#fff9eb';
    ctx.fillText(label, x + w / 2, y + h + 11.2, w + 8);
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

// ================================================================== 7. MAIN PERSPECTIVE FARMSTEAD SCENE (2-FIELD LAYOUT)
export function fieldRect(W, H, fieldIdx) {
  const artH = Math.ceil(H / 2);
  const horY = Math.round(artH * 0.27) * 2;
  const meadowH = Math.max(80, H - horY);
  const fy = horY + Math.max(20, Math.round(meadowH * 0.12));
  const fh = Math.max(64, Math.min(H - fy - 34, Math.round(meadowH * 0.56)));
  const col = fieldIdx % 2 === 0 ? 0 : 1;

  const topInset = Math.max(18, Math.round(W * 0.062));
  const botInset = Math.max(8, Math.round(W * 0.026));
  const midGapTop = Math.max(18, Math.round(W * 0.052));
  const midGapBot = Math.max(24, Math.round(W * 0.070));

  const cx = W * 0.5;
  const xTL = col === 0 ? topInset : Math.round(cx + midGapTop * 0.5);
  const xTR = col === 0 ? Math.round(cx - midGapTop * 0.5) : (W - topInset);
  const xBL = col === 0 ? botInset : Math.round(cx + midGapBot * 0.5);
  const xBR = col === 0 ? Math.round(cx - midGapBot * 0.5) : (W - botInset);
  const halfTop = xTR - xTL;
  const bx = Math.min(xTL, xBL);
  const bw = Math.max(xTR, xBR) - bx;
  return { col, fy, fh, xTL, xTR, xBL, xBR, halfTop, bx, bw, x: bx, y: fy, w: bw, h: fh };
}

export function fieldUVToNorm(W, H, fieldIdx, u, v) {
  const { fy, fh, xTL, xTR, xBL, xBR } = fieldRect(W, H, fieldIdx);
  const lx = xTL + (xBL - xTL) * v;
  const rx = xTR + (xBR - xTR) * v;
  return {
    nx: (lx + (rx - lx) * u) / Math.max(1, W),
    ny: (fy + fh * v) / Math.max(1, H),
  };
}

// Exact normalized coordinates of the distant 3/4-view farmhouse front door sill at the top of the central lane!
export function farmhouseDoorNorm(W, H) {
  const artW = Math.ceil(W / 2);
  const artH = Math.ceil(H / 2);
  const doorX = (Math.round(artW * 0.5) + 0.5) * 2;
  const doorY = (Math.round(artH * 0.27) + 2) * 2;
  return {
    nx: doorX / Math.max(1, W),
    ny: doorY / Math.max(1, H),
  };
}

// Exact normalized coordinates of the Central Field Computer Desk on the central lane below Field #1 & Field #2!
export function getComputerDeskNorm(W, H) {
  const { fy, fh } = fieldRect(W, H, 0);
  const fieldBotY = fy + fh;
  const remH = Math.max(20, H - fieldBotY);
  const deskX = Math.round(W * 0.50);
  const deskY = Math.min(H - 14, Math.round(fieldBotY + Math.max(17, remH * 0.44)));
  return {
    nx: deskX / Math.max(1, W),
    ny: (deskY + 5) / Math.max(1, H),
    deskX,
    deskY,
  };
}

// Charming pixel-art wooden desk with glowing PC monitor, keyboard, field telemetry antenna, and wooden stool!
export function drawCentralComputerDeskPx(ctx, deskX, deskY, active = false, t = 0) {
  const x = Math.round(deskX);
  const y = Math.round(deskY);

  // Soft contact shadow on the central crossroads lane
  shadowEllipse(ctx, x, y + 6, 15, 4.5, 0.28);

  // Field telemetry whip antenna + blinking status LED on right rear corner of desk
  px(ctx, x + 9, y - 16, 2, 11, OL);
  px(ctx, x + 8, y - 18, 4, 3, OL);
  const ledOn = active || Math.sin(t * 5) > -0.2;
  px(ctx, x + 9, y - 17, 2, 2, active ? '#39ff88' : (ledOn ? '#5ce6f5' : '#1e7899'));
  if (ledOn && ctx.beginPath && ctx.arc) {
    const wave = (t * (active ? 2.4 : 1.1)) % 1;
    if (ctx.save) ctx.save();
    ctx.strokeStyle = `rgba(92, 230, 245, ${0.75 * (1 - wave)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x + 10, y - 17, 3 + wave * 7, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    if (ctx.restore) ctx.restore();
  }

  // Sturdy rustic wooden desk legs & tabletop
  px(ctx, x - 11, y - 2, 4, 8, OL);
  px(ctx, x - 10, y - 1, 2, 6, '#6e472b');
  px(ctx, x + 7, y - 2, 4, 8, OL);
  px(ctx, x + 8, y - 1, 2, 6, '#6e472b');
  px(ctx, x - 13, y - 6, 26, 7, OL);
  px(ctx, x - 12, y - 5, 24, 5, '#a8744c');
  px(ctx, x - 12, y - 5, 24, 2, '#d4a376'); // sunlit top plank edge
  px(ctx, x - 12, y - 1, 24, 1, '#7a5032');

  // PC Monitor stand & glowing screen on desk
  px(ctx, x - 4, y - 7, 6, 2, OL);
  px(ctx, x - 9, y - 17, 16, 11, OL);
  px(ctx, x - 8, y - 16, 14, 9, '#d6dee3');
  px(ctx, x - 8, y - 16, 14, 1, '#f2f7fa');
  px(ctx, x - 7, y - 15, 12, 7, active ? '#0f3342' : '#142630');
  // Animated glowing AI telemetry chart & scatter dots on screen
  const scanCol = active ? '#39ff88' : '#5ce6f5';
  px(ctx, x - 6, y - 10, 10, 1, '#2d586b');
  px(ctx, x - 6, y - 14, 1, 5, '#2d586b');
  const step = Math.floor(t * 5) % 3;
  px(ctx, x - 4, y - 11 - (step === 0 ? 1 : 0), 2, 1, scanCol);
  px(ctx, x - 1, y - 13, 2, 1, '#7ce0a3');
  px(ctx, x + 2, y - 14 + (step === 2 ? 1 : 0), 2, 1, '#ffd43b');
  if (active) {
    px(ctx, x - 6, y - 15 + (Math.floor(t * 10) % 6), 10, 1, 'rgba(92, 230, 245, 0.45)');
  }

  // Mini tactile keyboard + mouse on desk front
  px(ctx, x - 7, y - 5, 10, 3, OL);
  px(ctx, x - 6, y - 4, 8, 2, '#eef3f6');
  px(ctx, x - 5, y - 4, 2, 1, '#7a8b96');
  px(ctx, x - 1, y - 4, 2, 1, '#7a8b96');
  px(ctx, x + 5, y - 4, 2, 2, '#eef3f6'); // mouse

  // Little round-topped wooden stool right in front of the desk
  px(ctx, x - 4, y + 4, 2, 4, OL);
  px(ctx, x + 2, y + 4, 2, 4, OL);
  px(ctx, x - 5, y + 2, 10, 4, OL);
  px(ctx, x - 4, y + 3, 8, 2, '#c89263');
  px(ctx, x - 3, y + 3, 6, 1, '#e6b88a');
}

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

  // ---- 2 Spacious Perspective Trapezoid Field Plots (Field #1 left, Field #2 right of central lane)
  const fieldCount = Math.min(MAX_FIELDS, Array.isArray(sim.fields) ? sim.fields.length : MAX_FIELDS);
  const nextBuyIdx = sim.fields.findIndex((f, i) => i < MAX_FIELDS && !f.owned);
  const secondUnlocked = canUnlockAdditionalFields({ totalHarvests: sim.totalHarvests || 0 });

  for (let idx = 0; idx < fieldCount; idx++) {
    const { col, fy, fh, xTL, xTR, xBL, xBR, halfTop, bx, bw } = fieldRect(W, H, idx);

    const field = sim.fields[idx];
    const rt = sim.runtime ? sim.runtime[idx] : null;
    const isSel = sim.selectedField === idx;

    const mapPt = (u, v) => {
      const lx = xTL + (xBL - xTL) * v;
      const rx = xTR + (xBR - xTR) * v;
      return [lx + (rx - lx) * u, fy + fh * v];
    };

    if (!field || !field.owned) {
      // Unowned Field #2 meadow plot enclosed by low weathered boundary stones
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
        const sw = 108, sh = 30;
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
            ? `${fmtCoins(FIELD_COSTS[idx])} ${tr('monete', 'coins')}`
            : tr('Dopo 1 stagione', 'Finish 1 season'),
          cx,
          cy + 7,
        );
        hits.push({ x: bx, y: fy, w: bw, h: fh, kind: 'buy-field', fieldIdx: idx });
      }
      continue;
    }

    // ---- Owned Field: Detailed Pixel Soil, Wooden Fence, Stressors, Multi-Stage Crops & Machines!
    const crop = CROP_BY_ID[rt?.cropId || field.cropId] || CROP_BY_ID.wheat;
    const up = field.upgrades;
    const damp = rt && rt.waterFx > 0;
    const ripe = !!(rt && rt.harvestReady && !rt.harvested);
    const harvested = !!(rt && rt.harvested);

    // 1. Scattered Random Stressor Soil Spots (a few random purple / light-brown / pale patches here and there!)
    const isPrep = sim.phase === 'prep';
    const ruined = !!(rt && rt.ruined);
    const hasFung = !!(rt && !isPrep && !ruined && rt.fungus);
    const hasDry = !!(rt && !isPrep && !ruined && rt.dryAlert);
    const hasNut = !!(rt && !isPrep && !ruined && rt.nutAlert);

    const makeScatteredSpots = (seedBase, urg, maxN = 5, spotScale = 1) => {
      if (spotScale <= 0.03) return [];
      const nSpots = Math.min(maxN, 3 + Math.floor(clampNum(urg, 0, 1) * 2.5));
      const arr = [];
      for (let k = 0; k < nSpots; k++) {
        // Stratified across quadrants + jitter so spots appear naturally "here and there" across the field!
        const qU = (k % 2) * 0.42;
        const qV = (Math.floor(k / 2) % 2) * 0.34;
        const u = clampNum(0.16 + qU + hsh(k * 3 + 1, idx + 7, seedBase) * 0.30, 0.14, 0.86);
        const v = clampNum(0.22 + qV + hsh(k * 5 + 2, idx + 13, seedBase + 19) * 0.26, 0.20, 0.84);
        const ru = (0.068 + hsh(k, 9, seedBase + 3) * 0.032 + urg * 0.016) * spotScale;
        const rv = (0.058 + hsh(k, 17, seedBase + 7) * 0.028 + urg * 0.014) * spotScale;
        arr.push({ u, v, ru, rv });
      }
      return arr;
    };

    const fungSpots = hasFung ? makeScatteredSpots((rt.fungus.seed || 41) % 97, rt.fungus.severity || 0.25, 5, rt.fungus.spotScale ?? 1) : [];
    const drySpots = hasDry ? makeScatteredSpots(53 + (rt.dryWavesDone || 0) * 17, rt.dryUrgency || 0.25, 5, rt.drySpotScale ?? 1) : [];
    const nutSpots = hasNut ? makeScatteredSpots(79 + (rt.nutWavesDone || 0) * 23, rt.nutUrgency || 0.25, 4, rt.nutSpotScale ?? 1) : [];

    const inSpots = (spots, u0, v0, jitter) => {
      for (let i = 0; i < spots.length; i++) {
        const s = spots[i];
        const du = (u0 - s.u) / s.ru;
        const dv = (v0 - s.v) / s.rv;
        if (du * du + dv * dv + jitter <= 1.0) return true;
      }
      return false;
    };

    // Scanline-filled Pixel Soil Trapezoid with scattered purple (fungus) / light-brown (dry) / bleached (nutrient) patches!
    for (let py = fy + 2; py < fy + fh - 2; py += 2) {
      const v = (py - fy) / Math.max(1, fh);
      const lx = Math.round(xTL + (xBL - xTL) * v) + 2;
      const rx = Math.round(xTR + (xBR - xTR) * v) - 2;
      const rowSpan = Math.max(1, rx - lx);
      const furrowCycle = (v * 24) % 4;
      const isTrench = furrowCycle < 0.9;
      const isRidge = furrowCycle >= 1.8 && furrowCycle < 2.8;
      for (let px0 = lx; px0 < rx; px0 += 2) {
        const n = hsh(px0 >> 1, py >> 1, idx + 5);
        const uCell = (px0 - lx) / rowSpan;
        const jit = (n - 0.5) * 0.58;
        let col;
        if (hasFung && inSpots(fungSpots, uCell, v, jit)) {
          // Weird moldy purple soil patches scattered here and there!
          col = isTrench ? '#492b5e' : isRidge ? '#81559c' : (n > 0.6 ? '#6f468a' : '#5c3875');
        } else if (hasDry && inSpots(drySpots, uCell, v, jit)) {
          // Parched light-brown / dusty sandy dry patches scattered here and there!
          col = isTrench ? '#9c784c' : isRidge ? '#dfc08e' : (n > 0.6 ? '#cfa974' : '#be9863');
        } else if (hasNut && inSpots(nutSpots, uCell, v, jit)) {
          // Faded pale yellowish-brown nutrient-poor patches scattered here and there!
          col = isTrench ? '#8a845a' : isRidge ? '#cfc995' : '#b5af7c';
        } else if (damp) {
          col = isTrench ? '#3d281a' : isRidge ? '#63432d' : (n > 0.65 ? '#573b27' : '#4b3221');
        } else {
          col = isTrench ? '#593d29' : isRidge ? '#96704e' : (n > 0.72 ? '#8a6545' : '#76553a');
        }
        ctx.fillStyle = col;
        ctx.fillRect(px0, py, 2, 2);
      }
    }

    // Subtle hairline cracks on a few dry spots & tiny spore flecks on a few purple fungus spots
    if (hasDry) {
      ctx.strokeStyle = '#5c3c22';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < Math.min(4, drySpots.length); i++) {
        const [cx0, cy0] = mapPt(drySpots[i].u, drySpots[i].v);
        ctx.beginPath();
        ctx.moveTo(cx0 - 5, cy0 - 1); ctx.lineTo(cx0, cy0 + 1); ctx.lineTo(cx0 + 5, cy0 - 2);
        ctx.stroke();
      }
    }
    if (hasFung) {
      const sCols = ['#ffb84d', '#d699ff', '#80f5b5'];
      const nStrains = rt.fungus.strains || 1;
      for (let i = 0; i < Math.min(5, fungSpots.length); i++) {
        const [sx0, sy0] = mapPt(fungSpots[i].u, fungSpots[i].v);
        px(ctx, sx0 - 2, sy0 - 1, 3, 2, sCols[i % nStrains]);
        px(ctx, sx0 + 3, sy0 + 1, 2, 2, sCols[(i + 1) % nStrains]);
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
    for (let pIdx = 0; pIdx <= 4; pIdx++) {
      const u = pIdx / 4;
      const [tx0, ty0] = mapPt(u, 0.02);
      const [bx0, by0] = mapPt(u, 0.98);
      px(ctx, tx0 - 2, ty0 - 4, 4, 6, OL);
      px(ctx, tx0 - 1, ty0 - 3, 2, 4, '#b8845e');
      px(ctx, bx0 - 2, by0 - 4, 5, 6, OL);
      px(ctx, bx0 - 1, by0 - 3, 3, 4, '#c8966c');
    }

    // 5. Multi-Stage Crop-Specific Pixel Plants (16 spacious 4x4 spots; some droop down when stressors hit!)
    const seeded = isPrep ? 0 : (rt ? rt.seededFrac : 1);
    const growth = rt ? rt.growth : 0;
    const rows = 4, cols = 4;
    const totalSpots = rows * cols; // 16 individual plants!

    if (!isPrep && harvested) {
      for (let r = 0; r < rows; r++) {
        const v = 0.24 + (r / (rows - 1)) * 0.56;
        for (let c = 0; c < cols; c++) {
          const u = 0.16 + (c / (cols - 1)) * 0.68;
          const [px0, py0] = mapPt(u, v);
          px(ctx, px0 - 2, py0 - 2, 4, 3, ruined ? '#635346' : '#c9a24b');
        }
      }
      const crateN = typeof rt?.fieldCrates === 'number' ? rt.fieldCrates : 0;
      if (!ruined && crateN > 0) {
        const baseU = col === 0 ? 0.72 : 0.28;
        const offsets = crateN === 1
          ? [[0, 0, 0]]
          : crateN === 2
            ? [[-0.08, 0.02, 0], [0.08, -0.02, 0]]
            : [[-0.08, 0.03, 0], [0.08, 0.01, 0], [0, 0.01, -9]];
        for (const [du, dv, liftY] of offsets) {
          const [kx, ky0] = mapPt(baseU + du, 0.56 + dv);
          const ky = ky0 + liftY;
          if (liftY === 0) shadowEllipse(ctx, kx, ky + 6, 9, 2.8, 0.28);
          px(ctx, kx - 7, ky - 5, 14, 10, OL);
          px(ctx, kx - 6, ky - 4, 12, 8, '#c89658');
          px(ctx, kx - 6, ky - 4, 12, 1, '#e6bc82');
          px(ctx, kx - 6, ky - 1, 12, 1, '#8c5e32');
          px(ctx, kx - 4, ky - 7, 8, 3, OL);
          px(ctx, kx - 3, ky - 6, 6, 2, crop.color);
        }
      }
    } else if (!isPrep && ruined) {
      for (let r = 0; r < rows; r++) {
        const v = 0.24 + (r / (rows - 1)) * 0.56;
        for (let c = 0; c < cols; c++) {
          const u = 0.16 + (c / (cols - 1)) * 0.68;
          const [px0, py0] = mapPt(u, v);
          px(ctx, px0 - 2, py0 - 4, 2, 5, '#4a3b2e');
          px(ctx, px0, py0 - 3, 3, 2, '#69533f');
        }
      }
    } else if (!isPrep) {
      if (crop.id === 'grape' && seeded > 0 && growth > 0.15) {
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
      const queuedArr = rt && Array.isArray(rt.queuedSpots) ? rt.queuedSpots : null;
      const spotGrowthArr = rt && Array.isArray(rt.spotGrowth) ? rt.spotGrowth : null;
      const spotStateArr = rt && Array.isArray(rt.spotState) ? rt.spotState : null;
      const spotFxArr = rt && Array.isArray(rt.spotFx) ? rt.spotFx : null;
      for (let r = 0; r < rows; r++) {
        const v = 0.24 + (r / (rows - 1)) * 0.56;
        for (let c = 0; c < cols; c++) {
          const idxCell = r * cols + c;
          const u = 0.16 + (c / (cols - 1)) * 0.68;
          const [px0, py0] = mapPt(u, v);
          const isPlanted = plantedArr
            ? !!plantedArr[idxCell]
            : (idxCell < Math.round(seeded * totalSpots));
          const pState = spotStateArr ? spotStateArr[idxCell] : 'ok';
          const fxObj = spotFxArr ? spotFxArr[idxCell] : null;

          if (isPlanted) {
            const spotG = spotGrowthArr ? spotGrowthArr[idxCell] : growth;
            if (pState === 'dead') {
              shadowEllipse(ctx, px0, py0 + 1, 4, 1.5, 0.22);
              px(ctx, px0 - 2, py0 - 4, 2, 5, '#3b2b20');
              px(ctx, px0, py0 - 3, 3, 2, '#634b39');
              px(ctx, px0 - 4, py0 - 1, 2, 2, '#755a44');
            } else {
              // Determine if this random plant is "feeling bad with a bit down" from active fungus/dryness/nutrients or overspray!
              let plantMood = pState; // 'ok' | 'waterlogged' | 'burned'
              if (plantMood === 'ok' && !ripe) {
                if (hasFung && hsh(idxCell + 3, idx + 5, rt.fungus.seed || 17) < 0.44) plantMood = 'fungus';
                else if (hasDry && hsh(idxCell + 7, idx + 11, 37) < 0.44) plantMood = 'dry';
                else if (hasNut && hsh(idxCell + 13, idx + 19, 61) < 0.40) plantMood = 'nut';
              }
              if (pState === 'waterlogged') {
                px(ctx, px0 - 5, py0 - 1, 10, 3, 'rgba(62, 166, 230, 0.65)');
              } else if (pState === 'burned') {
                px(ctx, px0 - 5, py0 - 1, 10, 3, 'rgba(217, 152, 38, 0.55)');
              }
              const sway = plantMood !== 'ok'
                ? 0
                : Math.round(Math.sin(t * 2.4 + r * 1.1 + c * 0.8) * (spotG > 0.4 ? 1.2 : 0.4));
              drawFieldPlantPx(ctx, crop.id, px0, py0, spotG, sway, plantMood);
              if (pState === 'waterlogged') {
                const drip = Math.round((t * 6 + idxCell) % 4);
                px(ctx, px0 - 4, py0 - 5 + drip, 2, 2, '#4cc9f0');
              } else if (pState === 'burned') {
                const wisp = Math.round((t * 5 + idxCell) % 4);
                px(ctx, px0 + 2, py0 - 7 - wisp, 2, 2, '#ff9f1c');
              }
            }
          } else {
            px(ctx, px0 - 3, py0 - 1, 6, 3, '#9c7552');
            px(ctx, px0 - 2, py0 - 2, 4, 3, '#3b2618');
            if (queuedArr && queuedArr[idxCell]) {
              px(ctx, px0 - 1, py0 - 2, 2, 2, '#ffd43b');
            }
            hits.push({ x: px0 - 11, y: py0 - 11, w: 22, h: 22, kind: 'seed-spot', fieldIdx: idx, spotIdx: idxCell });
          }

          // Per-plant kill / sickness animation burst!
          if (fxObj && fxObj.ttl > 0) {
            const p = 1 - clampNum(fxObj.ttl / Math.max(0.1, fxObj.maxTtl || 1.3), 0, 1);
            if (fxObj.kind === 'bird-kill') {
              for (let k = 0; k < 4; k++) {
                const ang = k * 1.57 + 0.4;
                const sx = px0 + Math.cos(ang) * (3 + p * 11);
                const sy = py0 - 5 + Math.sin(ang) * (2 + p * 8) - (1 - p) * 3;
                px(ctx, sx, sy, 2, 2, k % 2 ? '#6ab04c' : '#e8c167');
              }
              const by = Math.round(py0 - 11 - p * 10);
              px(ctx, px0 - 6, by - 6, 13, 9, OL);
              px(ctx, px0 - 5, by - 5, 11, 7, '#d92b2b');
              ctx.fillStyle = '#ffffff';
              ctx.font = '700 7.5px "Chakra Petch", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('-1', px0, by + 1);
            } else if (fxObj.kind === 'fungus-kill') {
              for (let k = 0; k < 5; k++) {
                const ang = p * 5 + k * 1.25;
                const sx = px0 + Math.cos(ang) * (2 + p * 10);
                const sy = py0 - 4 - p * 13 + Math.sin(ang) * 3;
                px(ctx, sx - 1, sy - 1, 3, 3, k % 2 ? '#9d4edd' : '#f08c00');
              }
              const by = Math.round(py0 - 11 - p * 10);
              px(ctx, px0 - 6, by - 6, 13, 9, OL);
              px(ctx, px0 - 5, by - 5, 11, 7, '#5a189a');
              ctx.fillStyle = '#ffd43b';
              ctx.font = '700 7.5px "Chakra Petch", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('-1', px0, by + 1);
            } else if (fxObj.kind === 'waterlogged' || fxObj.kind === 'burned') {
              const col = fxObj.kind === 'waterlogged' ? '#4cc9f0' : '#ff9f1c';
              for (let k = 0; k < 4; k++) {
                const sx = px0 + (k - 1.5) * (3 + p * 3);
                const sy = py0 - 5 - p * 9 + (k % 2) * 3;
                px(ctx, sx, sy, 2, 2, col);
              }
            }
          }
        }
      }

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

    // 7. Installed Field Hardware & Autonomous Farm Machines (hidden during Prep so field is clean & empty before season start!)
    // Integrated AI Vision Camera Pod (automatically installed with Bird Deterrent Lv 2+!)
    if (!isPrep && up.birdDefense >= 2) {
      const [cx0, cy0] = mapPt(0.91, 0.14);
      const cooling = (rt?.turretCooldown || 0) > 0;
      px(ctx, cx0 - 1, cy0, 3, 9, OL);
      px(ctx, cx0, cy0 + 1, 1, 7, '#80583e');
      px(ctx, cx0 - 5, cy0 - 5, 10, 6, OL);
      px(ctx, cx0 - 4, cy0 - 4, 8, 4, cooling ? '#f5c26b' : '#e3f2f7');
      px(ctx, cx0 - 5, cy0 - 3, 2, 2, '#182830'); // lens
      px(ctx, cx0, cy0 - 8, 1, 3, OL);
      const ledCol = cooling
        ? (Math.sin(t * 14) > 0 ? '#ff6b35' : '#7a2e14')
        : (Math.sin(t * 6) > 0 ? '#5ce6f5' : '#1e7899');
      px(ctx, cx0 + 2, cy0 - 3, 2, 2, ledCol);
    }

    // Unified Bird Deterrent Hardware (Lv 1 Scarecrow / Lv 2 AI Sonic / Lv 3 Dual Laser-Sonic / Lv 4 Pre-Landing Sky Radar / Lv 5 Guardian Drone)
    if (!isPrep && up.birdDefense >= 1) {
      const [dx0, dy0] = mapPt(0.11, 0.42);
      const firing = rt && rt.activeFx;
      if (up.birdDefense === 1) {
        // Digital Pop-up Scarecrow (1-click manual remote!)
        const hop = firing?.type === 'scarecrow' ? Math.abs(Math.round(Math.sin(t * 22) * 5)) : 0;
        shadowEllipse(ctx, dx0, dy0 + 6, 6, 2, 0.25);
        px(ctx, dx0 - 1, dy0 - 6 - hop, 3, 12, '#6b4a34');
        px(ctx, dx0 - 8, dy0 - 4 - hop, 17, 3, '#f2cf78');
        px(ctx, dx0 - 5, dy0 - 5 - hop, 11, 7, OL);
        px(ctx, dx0 - 4, dy0 - 4 - hop, 9, 5, '#c94c38');
        px(ctx, dx0 - 3, dy0 - 10 - hop, 7, 6, OL);
        px(ctx, dx0 - 2, dy0 - 9 - hop, 5, 4, '#e6cfa3');
        px(ctx, dx0 - 6, dy0 - 12 - hop, 13, 3, OL);
        px(ctx, dx0 - 5, dy0 - 11 - hop, 11, 2, '#e8c167');
        px(ctx, dx0 - 3, dy0 - 14 - hop, 7, 3, '#d4a64a');
      } else if (up.birdDefense === 2) {
        // AI Sonic Loudspeaker Mast + Expanding Sound Rings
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
            ctx.strokeStyle = firing.falseAlarm ? 'rgba(255, 136, 56, 0.92)' : 'rgba(255, 240, 140, 0.9)';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(dx0 + 6, dy0 - 6, rad, -0.7, 0.7); ctx.stroke();
          }
        }
      } else if (up.birdDefense >= 3) {
        // Dual Laser-Sonic Turret (Lv 3) or Pre-Landing Sky Radar Dish Turret (Lv 4+)
        shadowEllipse(ctx, dx0, dy0 + 6, 6, 2.2, 0.28);
        px(ctx, dx0 - 4, dy0, 9, 6, OL);
        px(ctx, dx0 - 3, dy0 + 1, 7, 4, '#6f7f84');
        px(ctx, dx0 - 5, dy0 - 7, 11, 8, OL);
        px(ctx, dx0 - 4, dy0 - 6, 9, 6, up.birdDefense >= 4 ? '#c7e9f5' : '#d0d8dc');
        px(ctx, dx0 - 1, dy0 - 4, 4, 3, '#162b22');
        px(ctx, dx0, dy0 - 3, 2, 2, up.birdDefense >= 4 ? '#00e5ff' : '#2ee675');
        if (up.birdDefense >= 4) {
          // Rotating sky-radar dish atop turret
          const sweep = Math.round(Math.sin(t * 4.5 + idx) * 2);
          px(ctx, dx0 - 4 + sweep, dy0 - 11, 8, 3, OL);
          px(ctx, dx0 - 3 + sweep, dy0 - 10, 6, 2, '#7ce8ff');
          px(ctx, dx0, dy0 - 13, 1, 3, '#00e5ff');
        }
        if (firing && (firing.type === 'laser' || firing.type === 'sky_interceptor' || firing.type === 'sound')) {
          const [tx1, ty1] = mapPt(firing.targetU ?? 0.68, firing.targetV ?? 0.45);
          ctx.strokeStyle = firing.falseAlarm ? '#ff7b29' : (firing.type === 'sky_interceptor' ? '#00e5ff' : '#39ff88');
          ctx.lineWidth = firing.type === 'sky_interceptor' ? 2.8 : 2.4;
          ctx.beginPath(); ctx.moveTo(dx0 + 2, dy0 - 4); ctx.lineTo(tx1, ty1 - 6); ctx.stroke();
          px(ctx, tx1 - 3, ty1 - 9, 7, 7, firing.falseAlarm ? '#ffd8a8' : '#b8ffd4');
        }
      }
      if (up.birdDefense >= 5) {
        // Orbiting Quadcopter Autonomous Foundation-Model Guardian Drone!
        const intercepting = firing?.type === 'drone' && typeof firing.targetU === 'number';
        const du = intercepting ? firing.targetU : (0.5 + Math.cos(t * 1.9 + idx) * 0.28);
        const dv = intercepting ? Math.max(0.10, (firing.targetV ?? 0.36) - 0.12) : (0.36 + Math.sin(t * 2.5 + idx) * 0.16);
        const [qx, qy] = mapPt(du, dv);
        shadowEllipse(ctx, qx, qy + 10, 7, 2.2, 0.2);
        ctx.fillStyle = intercepting ? 'rgba(57, 255, 136, 0.42)' : 'rgba(92, 235, 140, 0.2)';
        ctx.beginPath();
        ctx.moveTo(qx - 2, qy - 5); ctx.lineTo(qx + 2, qy - 5);
        ctx.lineTo(qx + (intercepting ? 12 : 9), qy + (intercepting ? 16 : 9));
        ctx.lineTo(qx - (intercepting ? 12 : 9), qy + (intercepting ? 16 : 9));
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

    // Seeder Tractor snaking row-by-row (0 -> 1 -> 2 -> 3) past ALL 16 plant spots!
    if (!isPrep && rt && rt.seedingAnim > 0 && up.seeder === 1) {
      const tp = tractorSeedPose(rt.seedingAnim);
      const [tx0, ty0] = mapPt(tp.u, tp.v);
      const d = tp.dir; // +1 driving right, -1 driving left
      shadowEllipse(ctx, tx0, ty0 + 7, 11, 3, 0.28);
      // Exhaust pipe & little smoke puff at front hood
      px(ctx, d > 0 ? tx0 + 5 : tx0 - 7, ty0 - 11, 2, 6, OL);
      const puff = Math.round((t * 14) % 5);
      px(ctx, d > 0 ? tx0 + 5 : tx0 - 7, ty0 - 14 - puff, 3, 2, 'rgba(235,240,245,0.78)');
      // Red tractor hood & chassis
      px(ctx, tx0 - 8, ty0 - 4, 17, 7, OL);
      px(ctx, tx0 - 7, ty0 - 3, 15, 5, '#cc3d2d');
      // Cream cab at rear
      const cabX = d > 0 ? tx0 - 6 : tx0 - 1;
      px(ctx, cabX, ty0 - 9, 8, 6, OL);
      px(ctx, cabX + 1, ty0 - 8, 6, 4, '#f5e9d3');
      // Rear big wheel + front steering wheel + trailing seed drill!
      const bigWX = d > 0 ? tx0 - 9 : tx0 + 2;
      const smWX = d > 0 ? tx0 + 3 : tx0 - 8;
      px(ctx, bigWX, ty0, 8, 8, OL);
      px(ctx, bigWX + 2, ty0 + 2, 4, 4, '#f5ca63');
      px(ctx, smWX, ty0 + 2, 6, 6, OL);
      px(ctx, smWX + 2, ty0 + 4, 2, 2, '#f5ca63');
      // Trailing golden seed drill dropping seeds into each pit!
      const drillX = d > 0 ? tx0 - 13 : tx0 + 10;
      px(ctx, drillX, ty0 + 1, 4, 5, '#526069');
      px(ctx, drillX + 1, ty0 + 6, 2, 2, '#ffe066');
    }

    // Autonomous tracked AI Rover — sweeps actively through the crop rows whenever spraying fungus or dosing nutrients!
    if (!isPrep && (up.fungusLab >= 2 || up.fertilizer >= 2)) {
      const roverTreating = !!(rt && ((rt.fungusFx > 0 && up.fungusLab >= 2) || (rt.fertFx > 0 && up.fertilizer >= 2)));
      const rvU = roverTreating
        ? (0.5 + Math.sin(t * 4.2 + idx) * 0.34)
        : (0.5 + Math.sin(t * 1.1 + idx) * 0.30);
      const rvV = roverTreating
        ? (0.52 + Math.cos(t * 2.4 + idx) * 0.24)
        : 0.84;
      const [rx0, ry0] = mapPt(rvU, rvV);
      shadowEllipse(ctx, rx0, ry0 + 4, 8, 2.2, 0.25);
      px(ctx, rx0 - 7, ry0 - 3, 14, 6, OL);
      px(ctx, rx0 - 6, ry0 - 2, 12, 4, '#e8eef0');
      px(ctx, rx0 - 5, ry0 - 1, 10, 2, '#f0a835');
      px(ctx, rx0 - 4, ry0 - 7, 8, 4, OL);
      px(ctx, rx0 - 2, ry0 - 6, 2, 2, '#6ee8ff');
      px(ctx, rx0 + 1, ry0 - 6, 2, 2, '#6ee8ff');
      px(ctx, rx0 - 8, ry0 + 2, 16, 3, '#36444d');
      if (roverTreating) {
        const mistCol = (rt.fungusFx > 0 && up.fungusLab >= 2) ? '#d699ff' : '#b8f25c';
        const mistCol2 = (rt.fungusFx > 0 && up.fungusLab >= 2) ? '#80ffdb' : '#ffe066';
        for (let m = 0; m < 6; m++) {
          const side = m % 2 === 0 ? -1 : 1;
          const dist = 8 + ((t * 28 + m * 5) % 14);
          px(ctx, rx0 + side * dist, ry0 - 2 - (m % 3) * 2, 3, 3, m % 2 ? mistCol : mistCol2);
        }
      }
    }

    // Active water / fungicide / fertilizer field-wide treatment sprays!
    if (!isPrep && rt && rt.waterFx > 0) {
      // Pop-up pixel drip-sprinkler nozzles + arching cyan-white water jets quenching dry patches!
      const nozzles = [[0.26, 0.34], [0.74, 0.34], [0.26, 0.68], [0.74, 0.68]];
      if (up.irrigation >= 2) {
        for (const [nu, nv] of nozzles) {
          const [nx0, ny0] = mapPt(nu, nv);
          px(ctx, nx0 - 1, ny0 - 5, 3, 6, OL);
          px(ctx, nx0, ny0 - 4, 1, 4, '#90a4ae');
          px(ctx, nx0 - 2, ny0 - 6, 5, 2, '#4cc9f0');
          for (let j = 0; j < 4; j++) {
            const ph = ((t * 6 + j * 0.25) % 1);
            const dirJ = j % 2 === 0 ? -1 : 1;
            const jx = nx0 + dirJ * (3 + ph * 13);
            const jy = ny0 - 6 - Math.sin(ph * Math.PI) * 7 + ph * 4;
            px(ctx, jx, jy, 2, 2, j < 2 ? '#6ee8ff' : '#ffffff');
          }
        }
      }
      for (let w = 0; w < 10; w++) {
        const [wx0, wy0] = mapPt(0.14 + ((w * 0.17 + t * 0.8) % 0.72), 0.22 + ((w * 0.23) % 0.6));
        px(ctx, wx0, wy0, 2, 3, '#6ee8ff');
      }
    }
    if (!isPrep && rt && rt.fungusFx > 0) {
      for (let f = 0; f < 12; f++) {
        const [fx0, fy0] = mapPt(0.15 + ((f * 0.19 + t * 0.7) % 0.70), 0.22 + ((f * 0.23) % 0.58));
        px(ctx, fx0, fy0, 3, 3, f % 2 ? '#d699ff' : '#80ffdb');
      }
    }
    if (!isPrep && rt && rt.fertFx > 0) {
      for (let f = 0; f < 10; f++) {
        const [fx0, fy0] = mapPt(0.16 + ((f * 0.21 + t * 0.6) % 0.68), 0.24 + ((f * 0.29) % 0.58));
        px(ctx, fx0, fy0, 3, 3, f % 3 === 0 ? '#ffe066' : '#b8f25c');
      }
    }

    // 8. Live Birds (with small/large scale, left/right direction, '?' AI-unrecognized badge) & Harmless Visitors (with orange FALSE ALARM! badge!)
    if (!isPrep && rt && Array.isArray(rt.birds)) {
      for (const b of rt.birds) {
        const [bx0, by0] = mapPt(b.u, Math.max(0.02, b.v));
        const hopY = b.beingShooed ? Math.abs(Math.round(Math.sin(t * 21 + b.id) * 5.5)) : 0;
        const shakeX = b.state === 'deterred' ? Math.round(Math.sin(t * 38 + b.id) * 2.5) : 0;
        const flyY = (b.state === 'flee' ? by0 - 16 : b.state === 'deterred' ? by0 - 11 : b.state === 'fly' ? by0 - 9 : by0) - hopY;
        const bScale = b.scale === 'small' ? 0.94 : 1.22;
        if (b.facing === -1 && ctx.save && ctx.translate && ctx.scale) {
          ctx.save();
          ctx.translate(Math.round(bx0 + shakeX), Math.round(flyY));
          ctx.scale(-1, 1);
          drawBirdSprite(ctx, 0, 0, b.type, b.state !== 'peck' || b.beingShooed, t, bScale);
          ctx.restore();
        } else {
          drawBirdSprite(ctx, bx0 + shakeX, flyY, b.type, b.state !== 'peck' || b.beingShooed, t, bScale);
        }
        if (b.beingShooed && b.state === 'peck') {
          const flSide = -(b.facing || 1);
          px(ctx, bx0 + flSide * 13, flyY - 6, 3, 2, '#fff3b0');
          if (Math.sin(t * 18 + b.id) > 0) {
            px(ctx, bx0 + flSide * 10, flyY - 11, 2, 2, '#6ee8ff');
          }
        }

        if (b.state === 'deterred') {
          const p = 1 - clampNum((b.deterTtl ?? 0.5) / Math.max(0.1, b.deterMax || 0.95), 0, 1);
          const tool = b.deterTool || 'scarecrow';
          if (tool === 'sound') {
            for (let r = 0; r < 2; r++) {
              ctx.strokeStyle = 'rgba(255, 224, 102, 0.95)';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.arc(bx0, flyY - 4, 8 + ((p * 16 + r * 7) % 15), 0, Math.PI * 2);
              ctx.stroke();
            }
          } else if (tool === 'laser' || tool === 'sky_interceptor') {
            for (let k = 0; k < 4; k++) {
              const ang = t * 10 + k * 1.57;
              px(ctx, bx0 + Math.cos(ang) * 10 - 1, flyY - 4 + Math.sin(ang) * 7 - 1, 3, 3, tool === 'sky_interceptor' ? '#00e5ff' : '#39ff88');
            }
          } else if (tool === 'drone') {
            ctx.strokeStyle = '#5ce6f5';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(bx0, flyY - 3, 11 + Math.sin(t * 20) * 2, 0, Math.PI * 2);
            ctx.stroke();
          }
          for (let fIdx = 0; fIdx < 3; fIdx++) {
            const ang = -2.3 + fIdx * 0.75;
            px(ctx, bx0 + Math.cos(ang) * (5 + p * 12), flyY - 4 + Math.sin(ang) * (5 + p * 10), 3, 2, fIdx % 2 ? '#ffe066' : '#3a4850');
          }
          px(ctx, bx0 - 6, flyY - 23, 12, 10, OL);
          px(ctx, bx0 - 5, flyY - 22, 10, 8, '#2ecc71');
          px(ctx, bx0 - 3, flyY - 21, 2, 4, '#ffffff');
          px(ctx, bx0 + 1, flyY - 21, 2, 4, '#ffffff');
          px(ctx, bx0 - 3, flyY - 16, 2, 1, '#ffffff');
          px(ctx, bx0 + 1, flyY - 16, 2, 1, '#ffffff');
        } else if (b.state !== 'flee') {
          if (b.state === 'peck' && !b.beingShooed && Math.sin(t * 14 + b.id) > 0) {
            px(ctx, bx0 + 10, flyY - 1, 2, 2, '#ffe066');
            px(ctx, bx0 + 13, flyY - 4, 2, 2, '#c99b38');
          }
          if (!b.beingShooed) {
            const isUnrecognized = Boolean(up.birdDefense >= 2 && b.aiMissed);
            const bCol = isUnrecognized ? '#00e5ff' : '#ffbe0b';
            // Urgent pulsing alert ring & attention halo around attacking/unrecognized bird
            if (ctx.beginPath && ctx.arc) {
              const pulseR = 12 + ((t * 18 + (b.id || 0) * 3) % 10);
              ctx.strokeStyle = isUnrecognized ? 'rgba(0, 229, 255, 0.85)' : 'rgba(255, 190, 11, 0.88)';
              ctx.lineWidth = 1.7;
              ctx.beginPath();
              ctx.arc(bx0, flyY - 2, pulseR, 0, Math.PI * 2);
              ctx.stroke();
            }
            const pulse = Math.round(Math.sin(t * 8 + b.id) * 1.5);
            const rx0 = Math.round(bx0 - 15 - pulse), ry0 = Math.round(flyY - 13 - pulse);
            const rw0 = 30 + pulse * 2, rh0 = 23 + pulse * 2;
            px(ctx, rx0, ry0, 5, 2, bCol); px(ctx, rx0, ry0, 2, 5, bCol);
            px(ctx, rx0 + rw0 - 5, ry0, 5, 2, bCol); px(ctx, rx0 + rw0 - 2, ry0, 2, 5, bCol);
            px(ctx, rx0, ry0 + rh0 - 2, 5, 2, bCol); px(ctx, rx0, ry0 + rh0 - 5, 2, 5, bCol);
            px(ctx, rx0 + rw0 - 5, ry0 + rh0 - 2, 5, 2, bCol); px(ctx, rx0 + rw0 - 2, ry0 + rh0 - 5, 2, 5, bCol);
            const byBadge = ry0 - 11;
            if (isUnrecognized) {
              // Cyan-blue '?' AI Unrecognized badge -> tap to add snapshot to Training Set!
              px(ctx, bx0 - 6, byBadge, 12, 11, OL);
              px(ctx, bx0 - 5, byBadge + 1, 10, 9, '#0077b6');
              px(ctx, bx0 - 2, byBadge + 2, 5, 1, '#ffffff');
              px(ctx, bx0 + 1, byBadge + 3, 2, 2, '#ffffff');
              px(ctx, bx0 - 1, byBadge + 5, 2, 2, '#ffffff');
              px(ctx, bx0 - 1, byBadge + 8, 2, 1, '#ffe066');
            } else {
              px(ctx, bx0 - 5, byBadge, 10, 10, OL);
              px(ctx, bx0 - 4, byBadge + 1, 8, 8, '#e63229');
              px(ctx, bx0 - 1, byBadge + 2, 2, 4, '#ffffff');
              px(ctx, bx0 - 1, byBadge + 7, 2, 1, '#ffffff');
            }

            hits.push({ x: bx0 - 22, y: byBadge - 4, w: 44, h: 42, kind: 'bird', fieldIdx: idx, birdId: b.id });
          }
        }
      }
    }

    // 8B. Harmless Farm Visitors (Blowing Leaves / Pollinating Bee / Friendly Hedgehog) & Urgent Bird-Style FALSE ALARM! Alert
    if (!isPrep && rt && Array.isArray(rt.visitors)) {
      for (const v of rt.visitors) {
        const [vx0, vy0] = mapPt(v.u, v.v);
        const vyDraw = v.bg === 'sky' ? vy0 - 11 + Math.round(Math.sin(t * 7 + (v.id || 0)) * 2.5) : vy0;
        const vHit = drawFieldVisitorPx(ctx, vx0, vyDraw, v, t);
        if (vHit) {
          hits.unshift({ ...vHit, kind: 'visitor', fieldIdx: idx, visitorId: v.id });
        }
      }
    }

    // 9. Compact Field Header Pill Bar
    const cropName = tr(crop.name, crop.nameEn);
    const growthPct = rt ? Math.round((rt.growth || 0) * 100) : 0;
    const sownCount = rt && Array.isArray(rt.planted) ? rt.planted.filter(Boolean).length : 0;
    const healthPct = ruined ? 0 : rt ? Math.max(0, Math.round(rt.health * 100)) : 100;
    const rightTxt = harvested
      ? tr('Fine ✓', 'Done ✓')
      : ruined
        ? tr('Perso 0%', 'Lost 0%')
        : ripe
          ? (growthPct >= 99 ? tr('100% · Pronto!', '100% · Ready!') : `${growthPct}% · ${tr('Raccogli!', 'Harvest!')}`)
          : (rt && rt.seededFrac < 1 && growthPct < 8)
            ? `${sownCount}/16 · ${tr('Sal', 'HP')} ${healthPct}%`
            : `${growthPct}% · ${tr('Sal', 'HP')} ${healthPct}%`;

    px(ctx, xTL + 2, fy + 3, halfTop - 4, 15, 'rgba(24, 36, 42, 0.84)');
    ctx.font = '700 9.5px "Chakra Petch", system-ui, sans-serif';
    const rightW = ctx.measureText(rightTxt).width;
    const maxLeftW = Math.max(42, (xTR - xTL) - rightW - 16);
    ctx.fillStyle = '#fbf7ef';
    ctx.textAlign = 'left';
    ctx.fillText(`#${idx + 1} ${cropName}`, xTL + 5, fy + 14, maxLeftW);
    ctx.textAlign = 'right';
    ctx.fillStyle = ruined ? '#ff595e' : ripe ? '#ffe066' : healthPct < 55 ? '#ff8fa3' : '#a8f0b0';
    ctx.fillText(rightTxt, xTR - 5, fy + 14);

    // 9B. BIG PIXEL-ART WARNING & SHUTDOWN SIGNS ABOVE THE FIELD for Fungus, Irrigation (Dryness) & Nutrients!
    if (rt && !harvested && !ruined && !ripe) {
      const warnings = [];
      if (rt.dryAlert && !rt.dryPending) {
        const treating = rt.autoDry?.stage === 'treating';
        warnings.push({
          kind: 'dry',
          treating: Boolean(treating),
          urg: treating ? 0 : (rt.dryUrgency || 0.18),
          lbl: treating ? tr('IRRIGA ✓', 'WATER ✓') : tr('IRRIGA!', 'WATER!'),
          col: treating ? '#1f8a5b' : '#1b769e',
          interactive: !rt.autoDry,
        });
      }
      if (rt.fungus && !rt.fungusPending) {
        const treating = rt.fungus.autoStage === 'treating';
        warnings.push({
          kind: 'fungus',
          treating: Boolean(treating),
          urg: treating ? 0 : (rt.fungus.severity || 0.18),
          lbl: treating ? tr('SPRAY ✓', 'SPRAY ✓') : tr('FUNGO!', 'FUNGUS!'),
          col: treating ? '#1f8a5b' : '#7b2cbf',
          interactive: !rt.fungus.autoStage,
        });
      }
      if (rt.nutAlert && !rt.nutPending) {
        const treating = rt.autoNut?.stage === 'treating';
        warnings.push({
          kind: 'nut',
          treating: Boolean(treating),
          urg: treating ? 0 : (rt.nutUrgency || 0.18),
          lbl: treating ? tr('NUTRE ✓', 'FEED ✓') : tr('CONCIMA!', 'FEED!'),
          col: treating ? '#1f8a5b' : '#4f8228',
          interactive: !rt.autoNut,
        });
      }
      if (warnings.length > 0) {
        const bias = col === 0 ? 0.43 : 0.57;
        const topCx = Math.round(xTL + (xTR - xTL) * bias);
        const signW = warnings.length >= 3 ? 44 : warnings.length === 2 ? 52 : 62;
        const gap = 5;
        const totalW = warnings.length * signW + (warnings.length - 1) * gap;
        const startX = clampNum(Math.round(topCx - totalW / 2), 4, W - totalW - 4) + Math.round(signW / 2);
        const baseWy = fy - 35;
        warnings.forEach((w, wi) => {
          const bob = Math.round(Math.sin(t * 6.5 + wi * 1.4) * 2);
          const wx = startX + wi * (signW + gap);
          const wy = Math.max(4, baseWy + bob);
          drawFieldWarningSignPx(ctx, wx, wy, signW, w, t);
          if (w.interactive) {
            hits.unshift({ x: wx - signW / 2 - 4, y: wy - 3, w: signW + 8, h: 38, kind: w.kind, fieldIdx: idx });
          }
        });
      }
    }

    // 10. Bottom Action Pill for Sowing / Ripe Harvest / Clear Lost Crop
    if (rt && !harvested) {
      let alertTxt = '';
      let alertCol = '#e05a2b';
      let alertKind = '';
      if (ruined) {
        alertTxt = tr('Perso! Pulisci (0)', 'Crop lost! Clear');
        alertCol = '#7a1f1f';
        alertKind = 'clear-ruined';
      } else if (ripe) {
        alertTxt = tr('Tocca: Raccogli!', 'Tap: Harvest!');
        alertCol = '#d99116';
        alertKind = 'harvest';
      } else if (sim.phase === 'growing' && rt.seededFrac < 1 && up.seeder < 2 && rt.seedingAnim <= 0) {
        alertTxt = up.seeder === 1 ? tr('Avvia trattore!', 'Run tractor!') : tr('Tocca: Semina!', 'Tap: Sow!');
        alertCol = '#c9821e';
        alertKind = 'seed';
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

    hits.push({
      x: bx, y: fy, w: bw, h: fh,
      kind: ruined ? 'clear-ruined' : ripe ? 'harvest' : 'select-field',
      fieldIdx: idx,
    });
  }

  // ---- 10B. Central Crossroads Field Computer Desk (between top fields #0/#1 and bottom fields #2/#3!)
  const deskInfo = getComputerDeskNorm(W, H);
  const deskActive = Boolean(
    sim.farmer && !sim.farmer.inHouse && (
      sim.farmer.job?.type === 'computer' ||
      Math.hypot(sim.farmer.nx - deskInfo.nx, sim.farmer.ny - deskInfo.ny) < 0.035
    ),
  );
  drawCentralComputerDeskPx(ctx, deskInfo.deskX, deskInfo.deskY, deskActive, t);

  // ---- 11. Single Physical Farmstead Farmer (growing chores + end-of-season crate hauling & farmhouse visit!)
  if (sim.phase !== 'prep' && sim.farmer && !sim.farmer.inHouse) {
    const fm = sim.farmer;
    const fx = fm.nx * W, fy = fm.ny * H;
    const pScale = fm.perspScale ?? 1;

    if (fm.waypoints && fm.waypoints.length > 0 && sim.phase === 'growing') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 243, 176, 0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(fx, fy + 2);
      for (const wp of fm.waypoints) ctx.lineTo(wp.nx * W, wp.ny * H + 2);
      ctx.stroke();
      ctx.restore();
    }

    if (fm.moving) {
      for (let d = 0; d < 2; d++) {
        const age = ((t * 5 + d * 0.5) % 1);
        const dustSz = Math.max(2, Math.round(3 * pScale));
        px(ctx, fx - (fm.dir || 1) * (6 + age * 8) * pScale, fy + 2 - age * 3 * pScale, dustSz, dustSz, 'rgba(235, 216, 184, 0.72)');
      }
    }

    const activeTask = (fm.carriedCrates || 0) > 0
      ? 'haul'
      : fm.job
        ? (fm.job.arrived ? fm.job.type : 'run')
        : (fm.moving ? 'run' : 'idle');

    drawFieldFarmerPx(ctx, fx, fy, {
      dir: fm.facing || fm.dir || 1,
      moving: !!fm.moving,
      task: activeTask,
      busyFlash: fm.busyFlash || 0,
      busyPulse: fm.busyPulse || 0,
      carriedCrates: fm.carriedCrates || 0,
      crateColors: fm.crateColors || null,
      perspScale: pScale,
      canvasW: W,
    }, t, sim.profile);

    // Allow clicking directly on the busy farmer to trigger the pulsating red OCCUPATO! / BUSY! banner!
    if (fm.job) {
      const farmerHit = { x: fx - 16, y: fy - 26, w: 32, h: 34, kind: 'farmer' };
      const selIdx = hits.findIndex((h) => h.kind === 'select-field');
      if (selIdx >= 0) hits.splice(selIdx, 0, farmerHit);
      else hits.push(farmerHit);
    }

    // Active Task Progress Bar above the farmer (replaced cleanly by the red OCCUPATO! / BUSY! banner while busyFlash > 0)
    if (fm.job && !(fm.busyFlash > 0)) {
      const lbl = fm.job.statusText || '';
      const prog = fm.job.arrived && fm.job.workTotal > 0
        ? 1 - (fm.job.workLeft / fm.job.workTotal)
        : 0;
      ctx.font = '700 8.5px "Chakra Petch", system-ui, sans-serif';
      const tw = Math.max(46, Math.ceil(ctx.measureText(lbl).width) + 8);
      const bx0 = clampNum(Math.round(fx - tw / 2), 4, W - tw - 4);
      const by0 = Math.max(6, Math.round(fy - 36));
      px(ctx, bx0 - 1, by0 - 1, tw + 2, 17, OL);
      px(ctx, bx0, by0, tw, 15, '#1d2c36');
      if (fm.job.arrived) {
        const barCol = fm.job.type === 'water' ? '#4cc9f0' : fm.job.type === 'spray' ? '#c77dff' : fm.job.type === 'fert' ? '#aacc00' : '#ffd43b';
        px(ctx, bx0 + 2, by0 + 11, Math.max(2, Math.round((tw - 4) * clampNum(prog, 0, 1))), 2, barCol);
      }
      ctx.fillStyle = '#fff7e6';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, bx0 + tw / 2, by0 + 9);
    }
  }

  ctx.restore();
  return hits;
}

// Pure boustrophedon (row-by-row S-curve) pose for the Seeder Tractor so it passes every single one of the 16 plants!
export function tractorSeedPose(seedingAnim) {
  const prog = clampNum(1 - seedingAnim, 0, 1);
  const rowFloat = Math.min(3.9999, prog * 4);
  const row = Math.floor(rowFloat);
  const rowFrac = rowFloat - row;
  const even = (row % 2) === 0;
  const u = even ? (0.08 + rowFrac * 0.84) : (0.92 - rowFrac * 0.84);
  const rowV = 0.24 + (row / 3) * 0.56;
  const prevV = row > 0 ? (0.24 + ((row - 1) / 3) * 0.56) : rowV;
  const v = (row > 0 && rowFrac < 0.14) ? (prevV + (rowV - prevV) * (rowFrac / 0.14)) : rowV;
  return { prog, row, rowFrac, even, u, v, dir: even ? 1 : -1 };
}

// Crisp custom pixel-art Warning Sign floating above the field:
//   - dry: blue water drop + top-right ! / red ! / red !!
//   - nut: green nutrient drop + top-right ! / red ! / red !!
//   - fungus: purple spotted mushroom + top-right ! / red ! / red !!
//   - bird: dark bird silhouette + top-right ! / red ! / red !!
//   - treating: emerald checkmark badge instead of !
export function drawFieldWarningSignPx(ctx, cx, topY, signW, w, t = 0) {
  const isTreating = Boolean(w.treating || (typeof w.lbl === 'string' && w.lbl.includes('✓')));
  const urg = isTreating ? 0 : (w.urg ?? 0);
  const stage = urg >= 0.75 ? 3 : urg >= 0.42 ? 2 : 1;
  const pulseCrit = stage === 3 && Math.sin(t * 11) > 0;
  const barCol = isTreating ? '#1f8a5b' : (pulseCrit ? '#c92a2a' : (w.col || '#1b769e'));

  // Soft ground shadow floating over the field
  shadowEllipse(ctx, cx, topY + 34, signW * 0.44, 3, 0.28);

  // Symbol center slightly left of cx so top-right '!' / '!!' badge sits balanced over the label pill
  const sx = Math.round(cx - (stage === 3 ? 5 : 3));
  const sy = Math.round(topY);

  if (w.kind === 'dry' || w.kind === 'nut') {
    const isWater = w.kind === 'dry';
    const shCol = isWater ? '#14649c' : '#1f6e32';
    const mainCol = isWater ? '#2696e8' : '#3eb54a';
    const hiCol = isWater ? '#6ce0ff' : '#8ce868';
    // Outlined plump pixel teardrop (height 18px, width 14px)
    const rows = [
      [0, 2], [1, 4], [2, 6], [3, 6], [4, 8], [5, 10],
      [6, 12], [7, 12], [8, 14], [9, 14], [10, 14], [11, 14],
      [12, 12], [13, 10], [14, 6],
    ];
    for (const [ry, rw] of rows) {
      px(ctx, sx - rw / 2 - 1, sy + 2 + ry, rw + 2, 1, OL);
    }
    px(ctx, sx - 1, sy + 1, 2, 1, OL);
    px(ctx, sx - 3, sy + 17, 6, 1, OL);
    for (const [ry, rw] of rows) {
      px(ctx, sx - rw / 2, sy + 2 + ry, rw, 1, mainCol);
      if (rw >= 6) {
        px(ctx, sx + rw / 2 - 2, sy + 2 + ry, 2, 1, shCol);
      }
    }
    // Inner light curve & crisp white specular droplet glint
    px(ctx, sx - 4, sy + 8, 2, 5, hiCol);
    px(ctx, sx - 3, sy + 6, 2, 2, hiCol);
    px(ctx, sx - 3, sy + 9, 2, 2, '#ffffff');
  } else if (w.kind === 'fungus') {
    // Crisp pixel-art purple mushroom (spotted dome cap + sturdy cream stem)
    // Stem
    px(ctx, sx - 4, sy + 11, 8, 7, OL);
    px(ctx, sx - 3, sy + 11, 6, 6, '#f5ebd6');
    px(ctx, sx + 1, sy + 11, 2, 6, '#cbbba0');
    // Mushroom dome cap
    const capRows = [
      [0, 6], [1, 10], [2, 14], [3, 16], [4, 16], [5, 18], [6, 18], [7, 16],
    ];
    px(ctx, sx - 3, sy + 2, 6, 1, OL);
    for (const [ry, rw] of capRows) {
      px(ctx, sx - rw / 2 - 1, sy + 3 + ry, rw + 2, 1, OL);
      px(ctx, sx - rw / 2, sy + 3 + ry, rw, 1, '#7b2cbf');
      if (rw >= 10) {
        px(ctx, sx + rw / 2 - 3, sy + 3 + ry, 3, 1, '#4a1478');
      }
    }
    px(ctx, sx - 8, sy + 11, 16, 1, OL);
    // Violet sheen & contrasting spore spots on cap
    px(ctx, sx - 6, sy + 5, 3, 2, '#a65be8');
    px(ctx, sx - 5, sy + 7, 3, 2, '#f3d9fa');
    px(ctx, sx + 1, sy + 5, 3, 2, '#ffd875');
    px(ctx, sx + 3, sy + 8, 2, 2, '#f3d9fa');
  } else {
    // Dark bird silhouette (kind === 'bird')
    px(ctx, sx - 7, sy + 7, 12, 7, OL);
    px(ctx, sx - 6, sy + 8, 10, 5, '#222c36');
    px(ctx, sx - 4, sy + 4, 6, 5, OL);
    px(ctx, sx - 3, sy + 5, 4, 4, '#455869');
    px(ctx, sx + 2, sy + 4, 6, 6, OL);
    px(ctx, sx + 3, sy + 5, 4, 4, '#222c36');
    px(ctx, sx + 7, sy + 6, 3, 2, '#f5b038');
    px(ctx, sx + 5, sy + 6, 1, 1, '#ffffff');
  }

  // Top-right badge: emerald checkmark when treating, else 3-stage escalating '!' / red '!' / red '!!'
  const bxBadge = sx + 7;
  const byBadge = sy + (pulseCrit ? 0 : 1);
  if (isTreating) {
    px(ctx, bxBadge - 1, byBadge, 11, 11, OL);
    px(ctx, bxBadge, byBadge + 1, 9, 9, '#1f9d62');
    // Crisp white pixel checkmark
    px(ctx, bxBadge + 1, byBadge + 5, 2, 2, '#ffffff');
    px(ctx, bxBadge + 3, byBadge + 7, 2, 2, '#ffffff');
    px(ctx, bxBadge + 5, byBadge + 5, 2, 2, '#ffffff');
    px(ctx, bxBadge + 7, byBadge + 3, 1, 2, '#ffffff');
  } else if (stage === 1) {
    // Stage 1 (mild / fresh, urg < 0.42): single NON-RED dark charcoal/navy '!' on warm cream/amber halo
    px(ctx, bxBadge - 1, byBadge - 1, 9, 14, '#1b2631');
    px(ctx, bxBadge, byBadge, 7, 12, '#fff3c4');
    px(ctx, bxBadge, byBadge + 10, 7, 2, '#e6c86e');
    px(ctx, bxBadge + 2, byBadge + 2, 3, 5, '#1b2631');
    px(ctx, bxBadge + 2, byBadge + 9, 3, 2, '#1b2631');
  } else if (stage === 2) {
    // Stage 2 (moderate, 0.42 <= urg < 0.75): single bright RED '!' (#e52521) with crisp white & dark outline
    px(ctx, bxBadge - 1, byBadge - 1, 9, 14, OL);
    px(ctx, bxBadge, byBadge, 7, 12, '#ffffff');
    px(ctx, bxBadge + 2, byBadge + 1, 3, 6, '#e52521');
    px(ctx, bxBadge + 2, byBadge + 9, 3, 2, '#e52521');
  } else {
    // Stage 3 (heavy / long untreated, urg >= 0.75): TWO bright RED '!!' side-by-side with subtle pulse
    px(ctx, bxBadge - 1, byBadge - 1, 14, 14, OL);
    px(ctx, bxBadge, byBadge, 12, 12, pulseCrit ? '#fff3b0' : '#ffffff');
    px(ctx, bxBadge + 2, byBadge + 1, 3, 6, '#e52521');
    px(ctx, bxBadge + 2, byBadge + 9, 3, 2, '#e52521');
    px(ctx, bxBadge + 7, byBadge + 1, 3, 6, '#e52521');
    px(ctx, bxBadge + 7, byBadge + 9, 3, 2, '#e52521');
  }

  // Attached wide action placard pill underneath symbol
  const bx = Math.round(cx - signW / 2);
  const by = topY + 19;
  px(ctx, bx - 1, by - 1, signW + 2, 15, OL);
  px(ctx, bx, by, signW, 13, barCol);
  px(ctx, bx, by, signW, 2, 'rgba(255,255,255,0.32)');
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 9px "Chakra Petch", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(w.lbl, cx, by + 10, signW - 4);
}

function clampNum(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

// Hand-crafted 4-stage pixel plants for Soft Wheat, Wild Strawberries, Matese Grapes & Alpine Saffron!
// Supports mood !== 'ok' ('dry' | 'fungus' | 'nut' | 'waterlogged' | 'burned') where the plant droops down a bit!
function drawFieldPlantPx(ctx, cropId, x, y, growth, sway, mood = 'ok') {
  const bad = mood !== 'ok';
  const lean = bad ? ((Math.round(x) & 2) ? 2 : -2) : sway;
  const px0 = Math.round(x), py0 = Math.round(y) + (bad ? 2 : 0);

  if (growth < 0.18) {
    px(ctx, px0 - 1, py0 - 2, 2, 3, bad ? '#787a42' : '#3c7638');
    px(ctx, px0 - 2 + (bad ? 1 : 0), py0 - 3, 2, 2, bad ? '#9e9c56' : '#76b458');
    px(ctx, px0 + 1, py0 - 3 + (bad ? 1 : 0), 2, 2, bad ? '#b0ab68' : '#a6d278');
    return;
  }
  if (growth < 0.52) {
    shadowEllipse(ctx, px0, py0 + 1, 4, 1.5, 0.22);
    const c1 = mood === 'fungus' ? '#5e526e' : bad ? '#7c7d42' : '#3c7638';
    const c2 = mood === 'fungus' ? '#8b79a3' : bad ? '#a8a358' : '#76b458';
    px(ctx, px0 - 3 + lean, py0 - 4, 7, 4, OL);
    px(ctx, px0 - 2 + lean, py0 - 3, 5, 3, c1);
    px(ctx, px0 - 1 + lean, py0 - 5, 3, 2, c2);
    return;
  }
  const full = growth >= 0.82;
  shadowEllipse(ctx, px0, py0 + 1, 5.5, 2, 0.25);

  if (cropId === 'wheat') {
    const stalkCol = mood === 'fungus' ? '#7a6885' : bad ? '#a6924e' : (full ? '#c99b38' : '#76a84c');
    const earCol = mood === 'fungus' ? '#a58cb5' : bad ? '#c7b06b' : (full ? '#f2c94c' : '#b8d462');
    const earHi = bad ? '#ded09b' : (full ? '#fff3a8' : '#d9ed8a');
    px(ctx, px0 - 2, py0 - 6, 2, 7, stalkCol);
    px(ctx, px0 + 1, py0 - 5, 2, 6, stalkCol);
    px(ctx, px0 - 3 + lean, py0 - 10, 4, 5, OL);
    px(ctx, px0 - 2 + lean, py0 - 9, 2, 3, earCol);
    px(ctx, px0 - 2 + lean, py0 - 9, 1, 2, earHi);
    px(ctx, px0 + lean, py0 - 9, 4, 5, OL);
    px(ctx, px0 + 1 + lean, py0 - 8, 2, 3, earCol);
  } else if (cropId === 'straw') {
    const bushDk = mood === 'fungus' ? '#534563' : bad ? '#6e7339' : '#2c6b34';
    const bushHi = mood === 'fungus' ? '#7d6b91' : bad ? '#989c54' : '#55a64e';
    px(ctx, px0 - 5 + (bad ? 1 : 0), py0 - 5, 11, 6, OL);
    px(ctx, px0 - 4 + (bad ? 1 : 0), py0 - 4, 9, 4, bushDk);
    px(ctx, px0 - 3 + (bad ? 1 : 0), py0 - 5, 7, 2, bushHi);
    if (full) {
      const bCol = bad ? '#b85d48' : '#e6392f';
      px(ctx, px0 - 3, py0 - 2, 3, 3, bCol);
      px(ctx, px0 + 1, py0 - 1, 3, 3, bCol);
    } else {
      px(ctx, px0 - 3, py0 - 3, 2, 2, '#ffffff');
      px(ctx, px0 + 2, py0 - 2, 2, 2, '#fff3b0');
    }
  } else if (cropId === 'grape') {
    const vDk = mood === 'fungus' ? '#5c4d6e' : bad ? '#787d42' : '#3c8544';
    const vHi = mood === 'fungus' ? '#87749e' : bad ? '#a1a35d' : '#6ec067';
    px(ctx, px0 - 1, py0 - 8, 2, 9, '#5a3e2e');
    px(ctx, px0 - 4 + lean, py0 - 9, 9, 6, OL);
    px(ctx, px0 - 3 + lean, py0 - 8, 7, 4, vDk);
    px(ctx, px0 - 2 + lean, py0 - 9, 4, 2, vHi);
    if (full) {
      px(ctx, px0 - 2 + lean, py0 - 4, 5, 5, OL);
      px(ctx, px0 - 1 + lean, py0 - 3, 3, 3, bad ? '#6a5678' : '#7a49a5');
    } else {
      px(ctx, px0 - 1 + lean, py0 - 3, 3, 3, vHi);
    }
  } else {
    const bladeCol = bad ? '#757a44' : '#3c8a4e';
    px(ctx, px0 - 3, py0 - 5, 2, 6, bladeCol);
    px(ctx, px0 + 2, py0 - 5, 2, 6, bladeCol);
    px(ctx, px0 - 4 + lean, py0 - 9, 9, 6, OL);
    px(ctx, px0 - 3 + lean, py0 - 8, 7, 4, bad ? '#78668f' : (full ? '#8e5ce6' : '#6c4ca3'));
    px(ctx, px0 - 2 + lean, py0 - 8, 3, 2, '#cbb2ff');
    if (full) {
      px(ctx, px0 - 1 + lean, py0 - 10, 1, 3, '#ff2a2a');
      px(ctx, px0 + 1 + lean, py0 - 10, 1, 3, '#ff5938');
    }
  }
}

// Draws a harmless field visitor ('bee' | 'leaves' | 'hedgehog') and, when misfiring (v.falseAlarm / v.misfire),
// renders the exact same urgent pulsing alert rings, attention halo, 4-corner targeting brackets, and floating
// bird-alert icon badge ('!' / '?' + bird/siren pixel badge) as an attacking/unrecognized bird, plus the clickable FALSE ALARM! pill!
export function drawFieldVisitorPx(ctx, vx0, vyDraw, v, t = 0) {
  const isMisfire = Boolean(v?.falseAlarm || v?.misfire);

  if (isMisfire && ctx.beginPath && ctx.arc) {
    // Urgent attention halo & dual pulsing bird-style alert rings
    if (ctx.save) ctx.save();
    ctx.fillStyle = 'rgba(255, 190, 11, 0.20)';
    ctx.beginPath();
    ctx.arc(vx0, vyDraw - 1, 16 + Math.sin(t * 14) * 2.5, 0, Math.PI * 2);
    ctx.fill();
    for (let ring = 0; ring < 2; ring++) {
      const pulseR = 10 + ((t * 20 + ring * 6) % 13);
      ctx.strokeStyle = ring === 0 ? 'rgba(255, 190, 11, 0.94)' : 'rgba(230, 50, 41, 0.90)';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(vx0, vyDraw - 1, pulseR, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ctx.restore) ctx.restore();
  }

  // Harmless visitor sprite
  if (v?.visitor === 'bee') {
    px(ctx, vx0 - 3, vyDraw - 5, 3, 3, '#ffffff');
    px(ctx, vx0 + 1, vyDraw - 6, 3, 4, '#e0f7ff');
    px(ctx, vx0 - 5, vyDraw - 2, 10, 6, OL);
    px(ctx, vx0 - 4, vyDraw - 1, 8, 4, '#ffd43b');
    px(ctx, vx0 - 2, vyDraw - 1, 2, 4, OL);
    px(ctx, vx0 + 1, vyDraw - 1, 2, 4, OL);
  } else if (v?.visitor === 'leaves') {
    px(ctx, vx0 - 6, vyDraw - 3, 7, 5, OL);
    px(ctx, vx0 - 5, vyDraw - 2, 5, 3, '#e37830');
    px(ctx, vx0 + 1, vyDraw, 6, 5, OL);
    px(ctx, vx0 + 2, vyDraw + 1, 4, 3, '#c95328');
  } else {
    // Friendly farm hedgehog trotting across the earth
    shadowEllipse(ctx, vx0, vyDraw + 4, 6, 2, 0.22);
    px(ctx, vx0 - 6, vyDraw - 3, 11, 6, OL);
    px(ctx, vx0 - 5, vyDraw - 4, 9, 5, '#5c3c24');
    px(ctx, vx0 - 4, vyDraw, 9, 3, '#cfa57e');
    px(ctx, vx0 + 5, vyDraw, 2, 2, '#1a1f24');
  }

  if (!isMisfire) return null;

  // Exact same pulsing 4-corner bird-alert targeting brackets around the visitor!
  const pulse = Math.round(Math.sin(t * 10 + (v.id || 0)) * 1.6);
  const rx0 = Math.round(vx0 - 15 - pulse), ry0 = Math.round(vyDraw - 13 - pulse);
  const rw0 = 30 + pulse * 2, rh0 = 23 + pulse * 2;
  const flashCyan = Math.sin(t * 16 + (v.id || 0)) > 0.25;
  const bCol = flashCyan ? '#00e5ff' : '#ffbe0b';
  px(ctx, rx0, ry0, 5, 2, bCol); px(ctx, rx0, ry0, 2, 5, bCol);
  px(ctx, rx0 + rw0 - 5, ry0, 5, 2, bCol); px(ctx, rx0 + rw0 - 2, ry0, 2, 5, bCol);
  px(ctx, rx0, ry0 + rh0 - 2, 5, 2, bCol); px(ctx, rx0, ry0 + rh0 - 5, 2, 5, bCol);
  px(ctx, rx0 + rw0 - 5, ry0 + rh0 - 2, 5, 2, bCol); px(ctx, rx0 + rw0 - 2, ry0 + rh0 - 5, 2, 5, bCol);

  // Floating bird-alert icon badge cluster ('!' + bird/siren pixel badge + '?') right above targeting brackets!
  const byBadge = ry0 - 12;
  // Red '!' bird-alert badge (left)
  px(ctx, vx0 - 17, byBadge, 10, 10, OL);
  px(ctx, vx0 - 16, byBadge + 1, 8, 8, '#e63229');
  px(ctx, vx0 - 13, byBadge + 2, 2, 4, '#ffffff');
  px(ctx, vx0 - 13, byBadge + 7, 2, 1, '#ffffff');
  // Center mini bird + flashing siren badge
  const sirenOn = Math.sin(t * 18) > 0;
  px(ctx, vx0 - 6, byBadge - 1, 12, 11, OL);
  px(ctx, vx0 - 5, byBadge, 10, 9, sirenOn ? '#ffbe0b' : '#fff3c4');
  px(ctx, vx0 - 4, byBadge + 4, 6, 3, '#222c36'); // mini bird body
  px(ctx, vx0 + 1, byBadge + 2, 3, 3, '#222c36'); // mini bird head
  px(ctx, vx0 + 3, byBadge + 3, 2, 1, '#eb5e28'); // mini beak
  px(ctx, vx0 - 2, byBadge + 1, 3, 2, sirenOn ? '#e63229' : '#0077b6'); // flashing siren strobe
  // Cyan '?' AI-camera badge (right)
  px(ctx, vx0 + 7, byBadge, 11, 10, OL);
  px(ctx, vx0 + 8, byBadge + 1, 9, 8, '#0077b6');
  px(ctx, vx0 + 10, byBadge + 2, 5, 1, '#ffffff');
  px(ctx, vx0 + 13, byBadge + 3, 2, 2, '#ffffff');
  px(ctx, vx0 + 11, byBadge + 5, 2, 1, '#ffffff');
  px(ctx, vx0 + 11, byBadge + 7, 2, 1, '#ffe066');

  // Clickable "FALSO ALLARME! / FALSE ALARM!" pill banner right above the bird-alert badge
  const faTxt = tr('FALSO ALLARME!', 'FALSE ALARM!');
  ctx.font = '800 8.5px "Chakra Petch", system-ui, sans-serif';
  const tw = Math.ceil((ctx.measureText ? ctx.measureText(faTxt).width : faTxt.length * 5.5)) + 10;
  const bxF = Math.round(vx0 - tw / 2);
  const byF = Math.max(4, Math.round(byBadge - 14));
  px(ctx, bxF - 1, byF - 1, tw + 2, 13, OL);
  px(ctx, bxF, byF, tw, 11, sirenOn ? '#e63229' : '#eb5e28');
  px(ctx, bxF, byF, tw, 2, 'rgba(255,255,255,0.32)');
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(faTxt, vx0, byF + 8.5);

  const hitW = Math.max(tw + 14, 48);
  const hitTop = Math.min(byF - 4, byBadge - 4);
  const hitBot = Math.max(vyDraw + 14, ry0 + rh0 + 4);
  return { x: Math.round(vx0 - hitW / 2), y: hitTop, w: hitW, h: hitBot - hitTop };
}

function drawFollowerDogPx(ctx, x, y, dir, moving, gadgetId, t) {
  const dogDist = gadgetId === 'plasma_hound' ? 11 : 10;
  const dx = x - dir * dogDist;
  const trotBob = moving ? Math.abs(Math.round(Math.sin(t * 22 + 0.7) * 1.6)) : 0;
  const legA = moving ? Math.round(Math.sin(t * 22) * 2) : 0;
  const legB = -legA;
  const wag = Math.round(Math.sin(t * (moving ? 24 : 12)) * 1.5);
  const dy = y - trotBob;

  shadowEllipse(ctx, dx, y + 5, 5.5, 1.8, 0.25);

  if (gadgetId === 'farm_dog') {
    // Loyal Shepherd Farm Dog: brown (#9c6644) & cream-white (#fff3e0) puppy with dark floppy ears & wagging tail!
    // Wagging tail behind
    px(ctx, dx - dir * 5 - 1, dy - 5 + wag, 3, 2, OL);
    px(ctx, dx - dir * 5, dy - 5 + wag, 2, 2, '#9c6644');
    px(ctx, dx - dir * 6, dy - 6 + wag, 2, 1, '#fff3e0');
    // Animated 4-leg trotting cycle
    px(ctx, dx - 3 + legA, dy + 2, 2, 3, OL);
    px(ctx, dx - 1 + legB, dy + 2, 2, 3, '#7f4f24');
    px(ctx, dx + 1 + legA, dy + 2, 2, 3, OL);
    px(ctx, dx + 3 + legB, dy + 2, 2, 3, '#7f4f24');
    px(ctx, dx - 3 + legA, dy + 4, 2, 1, '#fff3e0');
    px(ctx, dx + 3 + legB, dy + 4, 2, 1, '#fff3e0');
    // Plump outlined shepherd body
    px(ctx, dx - 4, dy - 3, 9, 6, OL);
    px(ctx, dx - 3, dy - 2, 7, 4, '#9c6644');
    px(ctx, dx - 2, dy - 2, 4, 1, '#b87d56');
    // Cream-white chest & belly patch
    px(ctx, dir > 0 ? dx + 1 : dx - 3, dy - 1, 3, 3, '#fff3e0');
    // Puppy head facing `dir` + cream muzzle + dark floppy shepherd ears
    const hx = dx + dir * 3;
    px(ctx, hx - 3, dy - 7, 6, 5, OL);
    px(ctx, hx - 2, dy - 6, 4, 3, '#9c6644');
    px(ctx, dir > 0 ? hx + 1 : hx - 3, dy - 5, 3, 2, '#fff3e0'); // cream snout
    px(ctx, dir > 0 ? hx + 3 : hx - 3, dy - 5, 1, 1, '#1b2631'); // wet nose
    px(ctx, dir > 0 ? hx : hx - 1, dy - 6, 1, 1, INK); // bright eye
    // Dark floppy ear
    const earFlop = moving ? Math.round(Math.sin(t * 22) * 0.7) : 0;
    px(ctx, hx - dir * 2 - 1, dy - 6 + earFlop, 2, 4, '#4a2c18');
  } else if (gadgetId === 'robo_dog') {
    // AI Robot Dog (Cyber-Hound): metallic silver (#cbd5e1 / #475569), articulated legs, glowing cyan (#00f5d4) visor & radar antenna!
    // 4 articulated metallic legs
    px(ctx, dx - 3 + legA, dy + 1, 2, 4, '#475569');
    px(ctx, dx - 1 + legB, dy + 2, 2, 3, '#cbd5e1');
    px(ctx, dx + 1 + legA, dy + 1, 2, 4, '#475569');
    px(ctx, dx + 3 + legB, dy + 2, 2, 3, '#cbd5e1');
    // Tiny rear radar whip antenna + pulsing cyan tip
    px(ctx, dx - dir * 3, dy - 7, 1, 4, '#475569');
    px(ctx, dx - dir * 3, dy - 8, 2, 2, '#00f5d4');
    // Metallic silver-slate quadruped chassis
    px(ctx, dx - 4, dy - 3, 9, 5, OL);
    px(ctx, dx - 3, dy - 2, 7, 3, '#cbd5e1');
    px(ctx, dx - 3, dy, 7, 1, '#475569');
    px(ctx, dx - 1, dy - 1, 3, 1, '#00f5d4'); // cyan telemetry core stripe
    // Sleek cyber sensor head + glowing cyan optical visor
    const hx = dx + dir * 4;
    px(ctx, hx - 3, dy - 6, 6, 4, OL);
    px(ctx, hx - 2, dy - 5, 4, 2, '#cbd5e1');
    px(ctx, dir > 0 ? hx : hx - 2, dy - 5, 3, 2, '#00f5d4');
    px(ctx, dir > 0 ? hx + 1 : hx - 1, dy - 5, 1, 1, '#ffffff');
  } else if (gadgetId === 'plasma_hound') {
    // Golden Plasma Mecha-Hound: obsidian (#1e1b2e) & gold (#f59e0b) cyber-wolf with cyan/magenta core & photonic trail sparks!
    if (moving) {
      for (let s = 0; s < 3; s++) {
        const sp = Math.round(((t * 18 + s * 1.7) % 6));
        const sc = s === 0 ? '#00f5d4' : s === 1 ? '#f59e0b' : '#ec4899';
        px(ctx, dx - dir * (5 + sp), dy - 1 - (s % 2) * 2, 2, 2, sc);
      }
    }
    // Plasma tail blade
    px(ctx, dx - dir * 5 - 1, dy - 5 + wag, 3, 2, '#f59e0b');
    px(ctx, dx - dir * 6, dy - 6 + wag, 2, 2, '#00f5d4');
    // 4 obsidian-gold articulated wolf legs
    px(ctx, dx - 3 + legA, dy + 1, 2, 4, '#1e1b2e');
    px(ctx, dx - 3 + legA, dy + 4, 2, 1, '#f59e0b');
    px(ctx, dx - 1 + legB, dy + 2, 2, 3, '#f59e0b');
    px(ctx, dx + 1 + legA, dy + 1, 2, 4, '#1e1b2e');
    px(ctx, dx + 3 + legB, dy + 2, 2, 3, '#f59e0b');
    // Obsidian & gold armored chassis + cyan/magenta plasma core
    px(ctx, dx - 5, dy - 4, 10, 6, '#1e1b2e');
    px(ctx, dx - 4, dy - 3, 8, 2, '#f59e0b');
    px(ctx, dx - 1, dy - 2, 2, 2, '#00f5d4');
    px(ctx, dx + 1, dy - 2, 1, 2, '#ec4899');
    // Cyber-wolf head with golden pointed ears & cyan visor
    const hx = dx + dir * 4;
    px(ctx, hx - 3, dy - 7, 6, 5, '#1e1b2e');
    px(ctx, hx - 2, dy - 9, 2, 2, '#f59e0b');
    px(ctx, hx + 1, dy - 9, 2, 2, '#fde047');
    px(ctx, hx - 2, dy - 6, 4, 2, '#f59e0b');
    px(ctx, dir > 0 ? hx : hx - 2, dy - 5, 3, 2, '#00f5d4');
  }
}

function drawQuantumSpherePx(ctx, sx, sy) {
  px(ctx, sx - 2, sy - 2, 5, 5, '#1e1b2e');
  px(ctx, sx - 2, sy - 1, 5, 3, '#f59e0b');
  px(ctx, sx - 1, sy - 2, 3, 5, '#f59e0b');
  px(ctx, sx - 1, sy - 1, 3, 3, '#00f5d4');
  px(ctx, sx, sy, 1, 1, '#ffffff');
}

// Animated Pixel Farmer sprinting around the field — reflects player's customized hair, clothes, hat & futuristic gadgets!
// Supports perspective scaling (farmer.perspScale), stacked carried harvest crates (farmer.carriedCrates),
// and pulsating red OCCUPATO! / BUSY! banner (farmer.busyFlash & farmer.busyPulse).
export function drawFieldFarmerPx(ctx, fx, fy, farmer, t, profile = null) {
  const pScale = clampNum(farmer.perspScale ?? 1, 0.3, 1.5);
  const useTransform = Math.abs(pScale - 1) > 0.005 && ctx.save && ctx.translate && ctx.scale;
  let x = Math.round(fx);
  let y = Math.round(fy);
  if (useTransform) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pScale, pScale);
    x = 0;
    y = 0;
  }

  const dir = farmer.dir || 1;
  const runBob = farmer.moving ? Math.abs(Math.round(Math.sin(t * 20) * 2)) : 0;
  const stride = farmer.moving ? Math.round(Math.sin(t * 20) * 3) : 0;
  const by = y - runBob;
  const effProf = (profile && typeof profile === 'object' && profile.quizDone === undefined)
    ? { ...profile, quizDone: true }
    : profile;
  const app = resolveFarmerAppearance(effProf);
  const shirtCol = app.outfit.shirt;
  const overCol = app.outfit.overalls;

  // Follower Dogs ('farm_dog', 'robo_dog', 'plasma_hound') trotting right behind/beside the farmer!
  if (app.gadgetId === 'farm_dog' || app.gadgetId === 'robo_dog' || app.gadgetId === 'plasma_hound') {
    drawFollowerDogPx(ctx, x, y, dir, !!farmer.moving, app.gadgetId, t);
  }

  // Rear Orbital Quantum Sphere ('singularity_pack') when behind farmer (sin < 0)
  if (app.gadgetId === 'singularity_pack') {
    for (const ph of [0, Math.PI]) {
      const sOrb = Math.sin(t * 4 + ph);
      if (sOrb < 0) {
        const ox = Math.round(Math.cos(t * 4 + ph) * 10);
        const oy = Math.round(sOrb * 3.5);
        drawQuantumSpherePx(ctx, x + ox, by - 9 + oy);
      }
    }
  }

  shadowEllipse(ctx, x, y + 5, 7, 2.5, 0.3);

  // Futuristic Solar Hover-Pack ('jet_cape') on back + photonic hover sparks while running!
  if (app.gadgetId === 'jet_cape') {
    px(ctx, x - dir * 5 - 2, by - 9, 5, 8, OL);
    px(ctx, x - dir * 5 - 1, by - 8, 3, 6, '#90a4ae');
    px(ctx, x - dir * 5, by - 7, 1, 4, '#5ce6f5');
    if (farmer.moving) {
      const sp = Math.round((t * 16) % 5);
      px(ctx, x - dir * (6 + sp), by + 1, 2, 2, '#5ce6f5');
      px(ctx, x - dir * (8 + sp), by - 1, 2, 2, '#80ffdb');
    }
  }

  // Backpack tank if spraying manual fungicide!
  if (farmer.task === 'spray') {
    px(ctx, x - dir * 6 - 2, by - 9, 5, 8, OL);
    px(ctx, x - dir * 6 - 1, by - 8, 3, 6, '#f0a835');
  }

  // Animated running boots/legs
  px(ctx, x - 3 + stride, by + 1, 3, 5, OL);
  px(ctx, x + 1 - stride, by + 1, 3, 5, OL);

  // Customized shirt & overalls
  px(ctx, x - 5, by - 8, 10, 10, OL);
  px(ctx, x - 4, by - 7, 8, 8, shirtCol);
  px(ctx, x - 3, by - 4, 6, 6, overCol);
  if (app.outfit.badge) {
    px(ctx, x + (dir > 0 ? 1 : -2), by - 3, 2, 2, app.outfit.badge);
  }

  // Head & customized hair (tapered crown, flush upper temples, flowing shoulder locks + Black/Brown/Blonde hairPal!)
  const hp = app.hairPal || { dark: '#3b2313', main: '#5c3820', hi: '#855534' };
  px(ctx, x - 4, by - 14, 8, 7, OL);
  px(ctx, x - 3, by - 13, 6, 5, '#f4c7a1');
  if (app.hair === 'long') {
    // Upper temple stays strictly flush with 8px head (x-4..x+3), flaring gently onto shoulders at by-10..by-4!
    px(ctx, x - 4, by - 13, 1, 4, hp.dark);
    px(ctx, x + 3, by - 13, 1, 4, hp.dark);
    px(ctx, x - 5, by - 10, 2, 6, hp.dark);
    px(ctx, x + 3, by - 10, 2, 6, hp.dark);
    px(ctx, x - 4, by - 10, 1, 5, hp.main);
    px(ctx, x + 3, by - 10, 1, 5, hp.main);
    px(ctx, x - (dir > 0 ? 4 : -3), by - 9, 1, 3, hp.hi);
  } else {
    px(ctx, x - dir * 3, by - 13, 2, 3, hp.main);
    px(ctx, x - dir * 3, by - 13, 1, 2, hp.hi);
  }

  // Eyes or Eye Gadget ('shades' / 'ar_visor')
  if (app.gadgetId === 'ar_visor') {
    px(ctx, x - 3, by - 12, 6, 2, '#1ee6a8');
    px(ctx, x + (dir > 0 ? 1 : -2), by - 12, 2, 1, '#ffffff');
  } else if (app.gadgetId === 'shades') {
    px(ctx, x - 3, by - 12, 6, 2, '#11161c');
  } else {
    px(ctx, x + (dir > 0 ? 1 : -2), by - 12, 1, 2, INK);
  }

  // Customized Hat (12 styles incl. 'cyber_helm', 'plasma_crown', 'singularity_halo', 'cosmic_sovereign'!)
  if (app.hatId === 'none' || app.hatId === 'holo_crown' || app.hatId === 'plasma_crown' || app.hatId === 'singularity_halo') {
    px(ctx, x - 3, by - 16, 6, 1, OL);
    px(ctx, x - 4, by - 15, 8, 2, OL);
    px(ctx, x - 3, by - 15, 6, 2, hp.main);
    px(ctx, x - 2, by - 15, 3, 1, hp.hi);
    if (app.hatId === 'holo_crown') {
      px(ctx, x - 5, by - 19, 10, 2, '#00e5ff');
      px(ctx, x - 3, by - 19, 6, 1, '#ffd43b');
    } else if (app.hatId === 'plasma_crown') {
      const fl = Math.round(Math.sin(t * 6) * 0.7);
      for (const [ox, hgt] of [[-4, 3], [-1, 4], [3, 3]]) {
        px(ctx, x + ox, by - 17 - hgt + fl, 2, hgt, '#f59e0b');
        px(ctx, x + ox, by - 18 - hgt + fl, 2, 2, '#00f5d4');
      }
    } else if (app.hatId === 'singularity_halo') {
      px(ctx, x - 6, by - 19, 12, 2, '#f59e0b');
      px(ctx, x - 5, by - 21, 10, 2, '#00f5d4');
      px(ctx, x - 3, by - 20, 6, 1, '#fde047');
      px(ctx, x - 1, by - 22, 2, 2, '#ffffff');
    }
  } else if (app.hatId === 'cyber_helm') {
    // White titanium helmet + glowing emerald holographic visor crest
    px(ctx, x - 5, by - 19, 10, 6, OL);
    px(ctx, x - 4, by - 18, 8, 4, '#f8fafc');
    px(ctx, x - 4, by - 15, 8, 1, '#cbd5e1');
    px(ctx, dir > 0 ? x - 2 : x - 4, by - 16, 6, 2, '#10b981');
    px(ctx, dir > 0 ? x : x - 2, by - 16, 2, 1, '#a7f3d0');
  } else if (app.hatId === 'cosmic_sovereign') {
    // Winged gold-cyan sovereign crest
    px(ctx, x - 5, by - 19, 10, 5, '#1e1b2e');
    px(ctx, x - 4, by - 18, 8, 3, '#f59e0b');
    px(ctx, x - 2, by - 18, 4, 2, '#fde047');
    px(ctx, x - 8, by - 20, 3, 3, '#00f5d4');
    px(ctx, x - 7, by - 21, 2, 2, '#ffd43b');
    px(ctx, x + 5, by - 20, 3, 3, '#00f5d4');
    px(ctx, x + 5, by - 21, 2, 2, '#ffd43b');
    px(ctx, x - 1, by - 21, 2, 3, '#00f5d4');
  } else if (app.hatId === 'ethics_emerald') {
    px(ctx, x - 7, by - 16, 14, 3, OL);
    px(ctx, x - 6, by - 15, 12, 2, '#1f8a5b');
    px(ctx, x - 4, by - 19, 8, 4, OL);
    px(ctx, x - 3, by - 18, 6, 3, '#34b87a');
    px(ctx, x - 3, by - 16, 6, 1, '#ffd43b');
  } else if (app.hatId === 'red_cap') {
    px(ctx, x - 4, by - 18, 8, 4, OL);
    px(ctx, x - 3, by - 17, 6, 3, '#d63b2f');
    px(ctx, dir > 0 ? x - 3 : x - 6, by - 15, 9, 2, '#b0251b');
  } else if (app.hatId === 'beanie') {
    px(ctx, x - 4, by - 18, 8, 4, OL);
    px(ctx, x - 3, by - 17, 6, 3, '#2b6cb0');
    px(ctx, x - 1, by - 20, 3, 2, '#ffd43b');
  } else if (app.hatId === 'cowboy') {
    px(ctx, x - 8, by - 16, 16, 3, OL);
    px(ctx, x - 7, by - 15, 14, 2, '#6e472b');
    px(ctx, x - 4, by - 19, 8, 4, OL);
    px(ctx, x - 3, by - 18, 6, 3, '#8c5a36');
  } else if (app.hatId === 'solar_hat') {
    px(ctx, x - 7, by - 16, 14, 3, OL);
    px(ctx, x - 6, by - 15, 12, 2, '#1d3557');
    px(ctx, x - 4, by - 19, 8, 4, OL);
    px(ctx, x - 3, by - 18, 6, 3, '#4cc9f0');
  } else {
    // Classic straw hat
    px(ctx, x - 7, by - 16, 14, 3, OL);
    px(ctx, x - 6, by - 15, 12, 2, '#e8c167');
    px(ctx, x - 4, by - 19, 8, 4, OL);
    px(ctx, x - 3, by - 18, 6, 3, '#f5d47e');
  }

  // Head/Companion Gadgets ('sprout_link', 'holo_wrist', 'bee_drone', front 'singularity_pack' sphere)
  if (app.gadgetId === 'sprout_link') {
    px(ctx, x, by - 22, 1, 3, '#2d6a4f');
    px(ctx, x - 2, by - 23, 2, 2, '#52b788');
    px(ctx, x + 1, by - 23, 2, 2, '#80ffdb');
  } else if (app.gadgetId === 'holo_wrist') {
    const hb = Math.round(Math.sin(t * 7) * 1.5);
    px(ctx, x + dir * 7 - 1, by - 10 + hb, 4, 4, '#00b4d8');
    px(ctx, x + dir * 7, by - 9 + hb, 2, 2, '#caf0f8');
  } else if (app.gadgetId === 'bee_drone') {
    const bb = Math.round(Math.sin(t * 9) * 2);
    const bxB = x - dir * 10;
    const byB = by - 15 + bb;
    px(ctx, bxB - 2, byB, 5, 3, OL);
    px(ctx, bxB - 1, byB + 1, 3, 1, '#ffd43b');
    px(ctx, bxB - 1, byB - 1, 2, 1, '#caf0f8');
    px(ctx, bxB + 1, byB - 1, 2, 1, '#caf0f8');
  } else if (app.gadgetId === 'singularity_pack') {
    for (const ph of [0, Math.PI]) {
      const sOrb = Math.sin(t * 4 + ph);
      if (sOrb >= 0) {
        const ox = Math.round(Math.cos(t * 4 + ph) * 10);
        const oy = Math.round(sOrb * 3.5);
        drawQuantumSpherePx(ctx, x + ox, by - 9 + oy);
      }
    }
  }

  // Stacked teetering tower of wooden harvest crates carried to the distant farmhouse!
  const crateCount = Math.max(0, Math.round(farmer.carriedCrates || 0));
  if (crateCount > 0 || farmer.task === 'haul') {
    // Raised arms holding the stacked crate tower above head
    px(ctx, x - 8, by - 18, 3, 10, OL);
    px(ctx, x - 7, by - 17, 2, 8, shirtCol);
    px(ctx, x - 8, by - 20, 3, 3, '#f4c7a1');
    px(ctx, x + 5, by - 18, 3, 10, OL);
    px(ctx, x + 5, by - 17, 2, 8, shirtCol);
    px(ctx, x + 5, by - 20, 3, 3, '#f4c7a1');

    const colors = Array.isArray(farmer.crateColors) ? farmer.crateColors : [];
    for (let i = 0; i < crateCount; i++) {
      const sway = Math.round(Math.sin(t * 9.5 + i * 0.65) * Math.min(3.5, 0.5 + i * 0.45));
      const cxCrate = x + sway;
      const cyCrate = by - 22 - i * 8;
      const pCol = colors[i] || '#e5be52';
      // Produce mound peeking over top of crate
      px(ctx, cxCrate - 5, cyCrate - 8, 10, 3, OL);
      px(ctx, cxCrate - 4, cyCrate - 7, 8, 2, pCol);
      // Wooden crate body with planks & nails
      px(ctx, cxCrate - 7, cyCrate - 6, 14, 7, OL);
      px(ctx, cxCrate - 6, cyCrate - 5, 12, 5, '#c89658');
      px(ctx, cxCrate - 6, cyCrate - 5, 12, 1, '#e6bc82');
      px(ctx, cxCrate - 6, cyCrate - 3, 12, 1, '#8c5e32');
    }
  } else if (farmer.task === 'chase') {
    // Expressive two-handed shooing: both arms & hands waving wide up and down around head + whoosh arcs & sweat drops!
    const wave = Math.round(Math.sin(t * 20) * 4);
    const wave2 = Math.round(Math.cos(t * 20) * 4);
    // Left waving arm + hand
    px(ctx, x - 9, by - 11 + wave, 5, 3, OL);
    px(ctx, x - 8, by - 10 + wave, 4, 2, shirtCol);
    px(ctx, x - 11, by - 12 + wave, 3, 3, '#f4c7a1');
    // Right waving arm + hand
    px(ctx, x + 4, by - 11 + wave2, 5, 3, OL);
    px(ctx, x + 4, by - 10 + wave2, 4, 2, shirtCol);
    px(ctx, x + 8, by - 12 + wave2, 3, 3, '#f4c7a1');
    // Motion-whoosh arcs & sweat droplet
    px(ctx, x - 13, by - 14 + wave, 2, 4, '#fff3b0');
    px(ctx, x + 11, by - 14 + wave2, 2, 4, '#fff3b0');
    if (Math.sin(t * 14) > 0) {
      px(ctx, x + dir * 7, by - 17, 3, 2, '#ffbe0b');
    }
    px(ctx, x - dir * 7, by - 14, 2, 3, '#6ee8ff');
  } else if (farmer.task === 'snap') {
    px(ctx, x + dir * 4, by - 11, 5, 4, OL);
    px(ctx, x + dir * 5, by - 10, 3, 2, '#cfd6dc');
    if (Math.sin(t * 28) > -0.2) {
      px(ctx, x + dir * 10, by - 13, 5, 5, '#fff9db');
      px(ctx, x + dir * 11, by - 12, 3, 3, '#ffffff');
    }
  } else if (farmer.task === 'water') {
    const cx0 = x + dir * 7;
    px(ctx, cx0 - 3, by - 6, 7, 6, OL);
    px(ctx, cx0 - 2, by - 5, 5, 4, '#5a94b8');
    px(ctx, cx0 + dir * 3, by - 5, 3, 2, '#9db1bd');
    for (let d = 0; d < 4; d++) {
      const dropT = ((t * 7 + d * 0.25) % 1);
      px(ctx, cx0 + dir * (5 + dropT * 7), by - 3 + dropT * 8, 2, 2, '#6ee8ff');
    }
  } else if (farmer.task === 'sow') {
    px(ctx, x + dir * 4, by - 6, 5, 5, '#d4b483');
    const drop = Math.round(((t * 9) % 1) * 6);
    px(ctx, x + dir * 6, by - 1 + drop, 2, 2, '#ffe066');
  } else if (farmer.task === 'fert') {
    for (let d = 0; d < 4; d++) {
      const fT = ((t * 7 + d * 0.25) % 1);
      px(ctx, x + dir * (4 + fT * 8), by - 6 + fT * 8, 2, 2, '#b8f25c');
    }
  } else if (farmer.task === 'spray') {
    px(ctx, x + dir * 4, by - 6, 5, 2, OL);
    for (let d = 0; d < 4; d++) {
      const sT = ((t * 8 + d * 0.25) % 1);
      px(ctx, x + dir * (9 + sT * 8), by - 7 + (d - 1.5) * 2, 2, 2, d % 2 ? '#ffb84d' : '#d699ff');
    }
  } else if (farmer.task === 'run') {
    const swing = Math.round(Math.sin(t * 20) * 3);
    px(ctx, x - 6 + swing, by - 6, 3, 4, shirtCol);
    px(ctx, x + 4 - swing, by - 6, 3, 4, shirtCol);
    px(ctx, x - dir * 7, by - 13, 2, 3, '#6ee8ff');
  }

  if (useTransform) {
    ctx.restore();
  }

  // Prominent pulsating red OCCUPATO! / BUSY! banner above the farmer (replaces dark task bar while busyFlash > 0!)
  if ((farmer.busyFlash || 0) > 0) {
    const txt = tr('OCCUPATO!', 'BUSY!');
    const bp = clampNum(farmer.busyPulse || 0, 0, 1.2);
    const wave = Math.sin(t * 15) * 0.08;
    const scale = 1 + bp * 0.28 + wave;
    const popY = Math.round(bp * 5 + Math.abs(Math.sin(t * 12)) * 2);
    ctx.font = '700 9.5px "Chakra Petch", system-ui, sans-serif';
    const baseTw = Math.ceil((ctx.measureText ? ctx.measureText(txt).width : txt.length * 6)) + 14;
    const cW = farmer.canvasW || 360;
    const halfSpan = Math.ceil((baseTw * scale) / 2) + 4;
    const anchorX = clampNum(Math.round(fx), halfSpan, Math.max(halfSpan, cW - halfSpan));
    const anchorY = Math.max(15, Math.round(fy - 30 * pScale - popY));
    const mainRed = bp > 0.3 ? '#ff2525' : '#e02424';

    if (ctx.save && ctx.translate && ctx.scale) {
      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.scale(scale, scale);
      px(ctx, -baseTw / 2 - 2, -10, baseTw + 4, 19, OL);
      if (bp > 0.15) px(ctx, -baseTw / 2 - 1, -9, baseTw + 2, 17, '#fff3b0');
      px(ctx, -baseTw / 2, -8, baseTw, 15, mainRed);
      px(ctx, -baseTw / 2, -8, baseTw, 2, 'rgba(255,255,255,0.38)');
      px(ctx, -3, 7, 6, 3, OL);
      px(ctx, -2, 7, 4, 2, mainRed);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(txt, 0, 3);
      ctx.restore();
    } else {
      const tw = Math.round(baseTw * scale);
      const bh = Math.round(15 * scale);
      px(ctx, anchorX - tw / 2 - 1, anchorY - bh / 2 - 1, tw + 2, bh + 2, OL);
      px(ctx, anchorX - tw / 2, anchorY - bh / 2, tw, bh, mainRed);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(txt, anchorX, anchorY + 3);
    }
  }
}

// Live 64x64 scaled preview of the tiny running field farmer inside the Profile Wardrobe!
export function drawTinyFarmerPreviewCanvas(canvas, profile, t = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width || 64;
  const H = canvas.height || 64;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);

  const effProf = (profile && typeof profile === 'object' && profile.quizDone === undefined)
    ? { ...profile, quizDone: true }
    : profile;
  const app = resolveFarmerAppearance(effProf);
  const hasDog = app.gadgetId === 'farm_dog' || app.gadgetId === 'robo_dog' || app.gadgetId === 'plasma_hound';

  ctx.save();
  ctx.scale(2, 2);
  // Sunny valley meadow tile background (32x32 logical px)
  px(ctx, 1, 1, 30, 30, OL);
  px(ctx, 2, 2, 28, 12, '#95c6de');
  px(ctx, 2, 14, 28, 16, '#74a85f');
  px(ctx, 2, 22, 28, 8, '#76553a'); // furrow strip
  drawFieldFarmerPx(ctx, hasDog ? 20 : 16, 24, { dir: 1, moving: true, task: 'run' }, t, profile);
  ctx.restore();
}

// High-DPI 28x28 CSS px shop item icon illustrating every upgrade track (9) and crop (4)!
export function drawShopItemIcon(canvas, key) {
  if (!canvas) return;
  const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
  const S = 28;
  const targetPx = Math.round(S * dpr);
  if (canvas.width !== targetPx || canvas.height !== targetPx) {
    canvas.width = targetPx;
    canvas.height = targetPx;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  if (ctx.save) ctx.save();
  if (ctx.scale) ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = false;
  if (ctx.clearRect) ctx.clearRect(0, 0, S, S);

  // Subtle warm parchment tile backdrop + top inner highlight
  px(ctx, 0, 0, S, S, '#f7f1e3');
  px(ctx, 1, 1, S - 2, 2, '#ffffff');

  switch (key) {
    case 'seeder': {
      // Rich plowed soil strip + golden seed + vibrant two-leaf sprout & seeder wheel accent
      px(ctx, 2, 20, 24, 6, OL);
      px(ctx, 3, 21, 22, 4, '#6b4c35');
      px(ctx, 5, 22, 4, 2, '#ffd43b');
      // Lush sprout rising from soil
      px(ctx, 13, 11, 2, 10, OL);
      px(ctx, 13, 12, 2, 9, '#2f8a4c');
      px(ctx, 7, 8, 6, 5, OL);
      px(ctx, 8, 9, 5, 3, '#52b765');
      px(ctx, 9, 9, 3, 1, '#9be89d');
      px(ctx, 15, 6, 7, 5, OL);
      px(ctx, 15, 7, 6, 3, '#52b765');
      px(ctx, 17, 7, 3, 1, '#9be89d');
      // Mini red seeder wheel on right
      px(ctx, 19, 16, 6, 6, OL);
      px(ctx, 20, 17, 4, 4, '#cc3d2d');
      px(ctx, 21, 18, 2, 2, '#ffd43b');
      break;
    }
    case 'camera': {
      // Crisp field camera body + top flash prism + cyan optical lens
      px(ctx, 9, 5, 10, 4, OL);
      px(ctx, 10, 6, 8, 2, '#8f9ca3');
      px(ctx, 4, 8, 20, 15, OL);
      px(ctx, 5, 9, 18, 13, '#3b4b56');
      px(ctx, 5, 9, 18, 2, '#627684');
      px(ctx, 19, 10, 3, 2, '#ffd43b'); // flash
      // Multi-ring glass lens
      px(ctx, 9, 11, 10, 10, OL);
      px(ctx, 10, 12, 8, 8, '#cfd8dc');
      px(ctx, 11, 13, 6, 6, '#1a5f82');
      px(ctx, 12, 14, 4, 4, '#4cc9f0');
      px(ctx, 12, 14, 2, 2, '#ffffff');
      break;
    }
    case 'birdDefense': {
      // Dark bird silhouette on left + deterrent sonic/shield waves on right
      px(ctx, 3, 12, 10, 7, OL);
      px(ctx, 4, 13, 8, 5, '#25323d');
      px(ctx, 5, 9, 5, 4, '#455a6b');
      px(ctx, 10, 9, 5, 5, OL);
      px(ctx, 11, 10, 3, 3, '#25323d');
      px(ctx, 14, 11, 2, 2, '#f5b038');
      px(ctx, 12, 10, 1, 1, '#ffffff');
      // Radiant emerald/gold deterrent wave arcs
      px(ctx, 18, 9, 2, 10, '#1f9d62');
      px(ctx, 17, 7, 2, 2, '#1f9d62');
      px(ctx, 17, 19, 2, 2, '#1f9d62');
      px(ctx, 22, 7, 2, 14, '#f0a835');
      px(ctx, 21, 5, 2, 2, '#f0a835');
      px(ctx, 21, 21, 2, 2, '#f0a835');
      break;
    }
    case 'fungicide': {
      // Purple spotted fungus on lower-left + cyan/emerald spray droplet from upper-right
      px(ctx, 8, 17, 6, 7, OL);
      px(ctx, 9, 17, 4, 6, '#f5ebd6');
      px(ctx, 4, 11, 14, 7, OL);
      px(ctx, 5, 12, 12, 5, '#7b2cbf');
      px(ctx, 7, 13, 2, 2, '#f3d9fa');
      px(ctx, 12, 14, 2, 2, '#ffd875');
      // Spray drop + mist dots
      px(ctx, 19, 4, 4, 2, OL);
      px(ctx, 18, 6, 6, 6, OL);
      px(ctx, 19, 6, 4, 5, '#38d9a9');
      px(ctx, 19, 7, 2, 2, '#ffffff');
      px(ctx, 16, 9, 2, 2, '#6ce0ff');
      px(ctx, 17, 13, 2, 2, '#38d9a9');
      break;
    }
    case 'fungusLab': {
      // Lab microscope / scanner frame on left + 3 colored spore cluster dots on right
      px(ctx, 4, 22, 12, 3, OL);
      px(ctx, 6, 13, 3, 9, OL);
      px(ctx, 7, 14, 2, 7, '#6c7a86');
      px(ctx, 8, 6, 6, 9, OL);
      px(ctx, 9, 7, 4, 7, '#cfd8dc');
      px(ctx, 9, 17, 6, 2, '#38d9a9'); // sample slide
      // 3 separated spore clusters (amber, violet, emerald)
      px(ctx, 18, 5, 5, 5, OL);
      px(ctx, 19, 6, 3, 3, '#ffb84d');
      px(ctx, 20, 12, 5, 5, OL);
      px(ctx, 21, 13, 3, 3, '#9d4edd');
      px(ctx, 17, 18, 5, 5, OL);
      px(ctx, 18, 19, 3, 3, '#2ecc71');
      break;
    }
    case 'soilProbe': {
      // Soil base + twin steel prongs + IoT sensor stake with solar cap & radio wave
      px(ctx, 2, 21, 24, 5, OL);
      px(ctx, 3, 22, 22, 3, '#6b4c35');
      px(ctx, 10, 17, 2, 5, '#b8c7cf');
      px(ctx, 16, 17, 2, 5, '#b8c7cf');
      px(ctx, 8, 9, 12, 9, OL);
      px(ctx, 9, 10, 10, 7, '#e8f1f5');
      px(ctx, 10, 12, 5, 3, '#18303b');
      px(ctx, 16, 12, 2, 2, '#2ecc71');
      px(ctx, 7, 7, 14, 3, OL);
      px(ctx, 8, 8, 12, 2, '#1e5799');
      px(ctx, 13, 3, 2, 4, OL);
      px(ctx, 17, 3, 3, 2, '#4cc9f0');
      px(ctx, 19, 5, 2, 2, '#4cc9f0');
      break;
    }
    case 'irrigation': {
      // Crisp blue water drop + water ripples at base
      const rows = [[0, 2], [1, 4], [2, 6], [3, 8], [4, 10], [5, 12], [6, 12], [7, 14], [8, 14], [9, 12], [10, 10], [11, 6]];
      for (const [ry, rw] of rows) {
        px(ctx, 14 - rw / 2 - 1, 5 + ry, rw + 2, 1, OL);
        px(ctx, 14 - rw / 2, 5 + ry, rw, 1, '#2696e8');
        if (rw >= 6) px(ctx, 14 + rw / 2 - 2, 5 + ry, 2, 1, '#14649c');
      }
      px(ctx, 13, 4, 2, 1, OL);
      px(ctx, 11, 17, 6, 1, OL);
      px(ctx, 10, 10, 2, 4, '#6ce0ff');
      px(ctx, 11, 11, 2, 2, '#ffffff');
      px(ctx, 6, 21, 16, 2, '#6ce0ff');
      px(ctx, 9, 24, 10, 1, '#2696e8');
      break;
    }
    case 'fertilizer': {
      // Crisp green nutrient drop + golden vitality sparkles
      const rows = [[0, 2], [1, 4], [2, 6], [3, 8], [4, 10], [5, 12], [6, 12], [7, 14], [8, 14], [9, 12], [10, 10], [11, 6]];
      for (const [ry, rw] of rows) {
        px(ctx, 14 - rw / 2 - 1, 6 + ry, rw + 2, 1, OL);
        px(ctx, 14 - rw / 2, 6 + ry, rw, 1, '#3eb54a');
        if (rw >= 6) px(ctx, 14 + rw / 2 - 2, 6 + ry, 2, 1, '#1f6e32');
      }
      px(ctx, 13, 5, 2, 1, OL);
      px(ctx, 11, 18, 6, 1, OL);
      px(ctx, 10, 11, 2, 4, '#8ce868');
      px(ctx, 11, 12, 2, 2, '#ffffff');
      // Vitality sparkles
      px(ctx, 5, 6, 3, 3, '#f0a835');
      px(ctx, 21, 7, 3, 3, '#8ce868');
      px(ctx, 21, 19, 2, 2, '#f0a835');
      break;
    }
    case 'autoSorter': {
      // Decision-tree gate splitting left/right into sorted wooden crate
      px(ctx, 10, 3, 8, 6, OL);
      px(ctx, 11, 4, 6, 4, '#ffd43b');
      // Left NO branch & Right YES branch
      px(ctx, 6, 9, 5, 2, '#e05319');
      px(ctx, 6, 11, 2, 4, '#e05319');
      px(ctx, 17, 9, 5, 2, '#2f9e44');
      px(ctx, 20, 11, 2, 4, '#2f9e44');
      // Sorted produce crate below
      px(ctx, 7, 16, 14, 9, OL);
      px(ctx, 8, 17, 12, 7, '#c89658');
      px(ctx, 8, 17, 12, 1, '#e6bc82');
      px(ctx, 8, 20, 12, 1, '#8c5e32');
      px(ctx, 10, 14, 8, 3, '#2f9e44');
      break;
    }
    case 'wheat': {
      // Golden braided wheat ear + awns + stalk & leaf
      px(ctx, 13, 17, 2, 8, '#8c6520');
      px(ctx, 9, 20, 4, 2, '#55a64e');
      px(ctx, 15, 21, 4, 2, '#55a64e');
      px(ctx, 9, 6, 10, 12, OL);
      px(ctx, 10, 7, 8, 10, '#df9b28');
      px(ctx, 10, 7, 3, 9, '#ffd86b');
      px(ctx, 15, 8, 3, 9, '#9e6214');
      for (let ry = 9; ry <= 15; ry += 3) px(ctx, 10, ry, 8, 1, '#9e6214');
      px(ctx, 11, 3, 1, 3, '#c9972c');
      px(ctx, 14, 2, 1, 4, '#c9972c');
      px(ctx, 16, 3, 1, 3, '#c9972c');
      break;
    }
    case 'straw': {
      // Ruby-red strawberry + golden seeds + lush green leafy cap
      px(ctx, 7, 9, 14, 13, OL);
      px(ctx, 8, 10, 12, 10, '#de352c');
      px(ctx, 10, 20, 8, 3, OL);
      px(ctx, 11, 20, 6, 2, '#de352c');
      px(ctx, 9, 11, 3, 6, '#ff8578');
      px(ctx, 16, 11, 4, 9, '#9e1c18');
      px(ctx, 11, 13, 2, 2, '#ffe680');
      px(ctx, 15, 15, 2, 2, '#ffe680');
      px(ctx, 12, 17, 2, 2, '#ffe680');
      // Green calyx cap
      px(ctx, 8, 6, 12, 4, OL);
      px(ctx, 9, 7, 10, 2, '#3d8a3e');
      px(ctx, 11, 7, 4, 1, '#7ad66f');
      px(ctx, 13, 4, 2, 3, '#2d6330');
      break;
    }
    case 'grape': {
      // Matese purple grape cluster + woody stem + green vine leaf
      px(ctx, 13, 3, 2, 5, '#5a3e2e');
      px(ctx, 7, 4, 6, 4, OL);
      px(ctx, 8, 5, 5, 2, '#52b765');
      const berries = [[9, 8], [15, 8], [6, 12], [12, 12], [18, 12], [9, 16], [15, 16], [12, 20]];
      for (const [bx, by] of berries) {
        px(ctx, bx - 1, by - 1, 6, 6, OL);
        px(ctx, bx, by, 4, 4, '#6c3a9e');
        px(ctx, bx, by, 2, 2, '#b98ef0');
        px(ctx, bx + 2, by + 2, 2, 2, '#451f6b');
      }
      break;
    }
    case 'saffron':
    default: {
      // Purple crocus flower cup + 3 vivid red saffron stigma threads fanning out
      px(ctx, 13, 20, 2, 5, '#3c8a4e');
      px(ctx, 6, 12, 16, 9, OL);
      px(ctx, 7, 13, 14, 7, '#8f62c9');
      px(ctx, 8, 13, 4, 4, '#cbb0f5');
      px(ctx, 16, 14, 4, 5, '#5e389c');
      // 3 crimson saffron threads rising from the crocus cup
      px(ctx, 8, 4, 3, 10, OL);
      px(ctx, 12, 3, 4, 11, OL);
      px(ctx, 17, 4, 3, 10, OL);
      px(ctx, 9, 5, 2, 9, '#d92323');
      px(ctx, 13, 4, 2, 10, '#ff4d3d');
      px(ctx, 17, 5, 2, 9, '#d92323');
      break;
    }
  }

  if (ctx.restore) ctx.restore();
}


