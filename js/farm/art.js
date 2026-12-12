// Pixel-art scenes, perspective farmstead renderer, animated birds (with earmuffs & sunglasses!),
// creeping fungus slime, machines, winter farmhouse computer scene, and neighbor reactions.
// Zero raw emoji. Uses crisp integer pixel rectangles matching FattorIA's style.
import { CROP_BY_ID, FIELD_COSTS } from './data.js';
import { tr } from '../i18n.js';

const INK = '#22313a';

function px(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

// ------------------------------------------------------------------ 1. Winter Farmhouse Office Scene
export function drawWinterOffice(canvas, t = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.imageSmoothingEnabled = false;

  // Warm wooden cabin wall
  px(ctx, 0, 0, W, H, '#6d4c34');
  for (let y = 0; y < H; y += 14) {
    px(ctx, 0, y, W, 1, '#543824');
    px(ctx, 0, y + 1, W, 1, '#825d42');
  }

  // Left window looking out onto snowy winter night / alpine pines
  const wx = 14, wy = 12, ww = 86, wh = 64;
  px(ctx, wx - 4, wy - 4, ww + 8, wh + 8, INK);
  px(ctx, wx - 2, wy - 2, ww + 4, wh + 4, '#b98b5c');
  px(ctx, wx, wy, ww, wh, '#243b55');
  // Distant snowy mountain & snow ground
  px(ctx, wx, wy + 44, ww, 20, '#e8f1f8');
  px(ctx, wx + 10, wy + 34, 28, 12, '#cfddea');
  px(ctx, wx + 16, wy + 26, 16, 10, '#f2f7fc');
  px(ctx, wx + 50, wy + 30, 30, 16, '#c2d4e6');
  px(ctx, wx + 58, wy + 22, 14, 10, '#f2f7fc');
  // Snow-dusted pine tree
  px(ctx, wx + 40, wy + 32, 4, 16, '#4b3322');
  px(ctx, wx + 33, wy + 36, 18, 5, '#2d5a44');
  px(ctx, wx + 35, wy + 30, 14, 6, '#356b51');
  px(ctx, wx + 37, wy + 25, 10, 5, '#eaf4fb');
  // Animated falling snowflakes
  for (let i = 0; i < 16; i++) {
    const sx = wx + 4 + ((i * 19 + Math.floor(t * 14 + i * 3)) % (ww - 8));
    const sy = wy + 3 + ((i * 13 + Math.floor(t * 22)) % (wh - 8));
    px(ctx, sx, sy, 2, 2, '#ffffff');
  }
  // Window mullions & sill snow
  px(ctx, wx + ww / 2 - 1, wy, 3, wh, '#b98b5c');
  px(ctx, wx, wy + wh / 2 - 1, ww, 3, '#b98b5c');
  px(ctx, wx - 3, wy + wh + 1, ww + 6, 3, '#dfeaf2');

  // Desk across bottom
  px(ctx, 0, H - 24, W, 24, '#8b5e3c');
  px(ctx, 0, H - 26, W, 3, INK);
  px(ctx, 0, H - 23, W, 3, '#a97850');

  // Farmer sitting at desk (center-left)
  const bob = Math.round(Math.sin(t * 4) * 1);
  const fx = 122, fy = H - 56 + bob;
  // Chair back
  px(ctx, fx - 12, fy + 8, 6, 26, '#4a3222');
  // Flannel shirt torso + arm reaching to keyboard
  px(ctx, fx - 6, fy + 10, 20, 22, '#c94a38');
  px(ctx, fx - 2, fy + 10, 4, 22, '#912e22');
  px(ctx, fx + 12, fy + 18, 16, 6, '#c94a38');
  px(ctx, fx + 26, fy + 19, 5, 4, '#f2c6a0'); // typing hand
  // Head & cozy winter knit beanie
  px(ctx, fx - 3, fy - 5, 16, 15, '#f2c6a0');
  px(ctx, fx - 5, fy - 11, 20, 7, '#3b6e8c');
  px(ctx, fx - 4, fy - 13, 18, 3, '#558fb0');
  px(ctx, fx + 2, fy - 16, 5, 3, '#f5ca63'); // pom-pom
  px(ctx, fx + 9, fy, 2, 3, INK); // eye looking at monitor

  // Glowing Desktop Computer Monitor (right side)
  const mx = 166, my = H - 72;
  px(ctx, mx - 3, my - 3, 62, 42, INK);
  px(ctx, mx - 1, my - 1, 58, 38, '#cfd6dc');
  px(ctx, mx + 2, my + 2, 52, 30, '#162c36');
  // Monitor stand & keyboard
  px(ctx, mx + 22, my + 37, 12, 7, '#8f9ba3');
  px(ctx, mx + 14, my + 43, 28, 4, INK);
  px(ctx, mx - 18, H - 27, 24, 3, '#d6dde2');

  // Animated data points & step-curve on the monitor screen!
  px(ctx, mx + 6, my + 26, 44, 1, '#3b6778');
  px(ctx, mx + 6, my + 6, 1, 21, '#3b6778');
  const pts = [[10, 22], [16, 19], [22, 14], [28, 13], [35, 16], [42, 10], [47, 9]];
  for (const [dx, dy] of pts) px(ctx, mx + dx, my + dy, 2, 2, '#7ce0a3');
  // Animated orange step-line
  const pulse = Math.sin(t * 3) > 0 ? '#ffb347' : '#ff7b3a';
  px(ctx, mx + 8, my + 21, 11, 2, pulse);
  px(ctx, mx + 19, my + 14, 18, 2, pulse);
  px(ctx, mx + 37, my + 10, 12, 2, pulse);

  // Hot cocoa mug with rising steam
  const cx = 242, cy = H - 36;
  px(ctx, cx, cy, 11, 11, INK);
  px(ctx, cx + 1, cy + 1, 9, 9, '#e86a4a');
  px(ctx, cx + 11, cy + 2, 3, 6, INK);
  const stOff = Math.floor(t * 4) % 4;
  px(ctx, cx + 3, cy - 4 - stOff, 2, 3, 'rgba(255,255,255,0.7)');
  px(ctx, cx + 7, cy - 7 - ((stOff + 2) % 4), 2, 3, 'rgba(255,255,255,0.6)');
}

// ------------------------------------------------------------------ 2. Neighbor Consulting Reaction
// mood: 'ask' | 'love' (heart-eyes + orbiting hearts!) | 'angry' (red face + steam + storm cloud!)
export function drawNeighborReaction(canvas, mood = 'ask', t = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.imageSmoothingEnabled = false;

  const bg = mood === 'love' ? '#fff0ec' : mood === 'angry' ? '#f5deda' : '#eef5e8';
  px(ctx, 0, 0, W, H, bg);
  // Meadow horizon & wooden fence behind neighbor
  px(ctx, 0, H - 22, W, 22, '#9ac77b');
  px(ctx, 0, H - 24, W, 2, '#5a8244');
  for (let x = 8; x < W; x += 22) px(ctx, x, H - 34, 4, 14, '#a67548');
  px(ctx, 0, H - 30, W, 3, '#c28d5c');

  const cx = Math.round(W / 2), cy = Math.round(H / 2) + 6;
  const shakeX = mood === 'angry' ? Math.round(Math.sin(t * 28) * 2) : 0;
  const bobY = mood === 'love' ? Math.round(Math.abs(Math.sin(t * 6)) * -3) : 0;
  const nx = cx + shakeX, ny = cy + bobY;

  // Overalls & shirt
  px(ctx, nx - 16, ny + 8, 32, 22, INK);
  px(ctx, nx - 14, ny + 10, 28, 20, '#4a7a9c');
  px(ctx, nx - 10, ny + 14, 20, 16, '#355c78');
  px(ctx, nx - 9, ny + 10, 4, 8, '#f5ca63');
  px(ctx, nx + 5, ny + 10, 4, 8, '#f5ca63');

  // Head & Straw Hat
  const skin = mood === 'angry' ? '#e86a58' : '#f4c7a1';
  px(ctx, nx - 13, ny - 14, 26, 23, INK);
  px(ctx, nx - 11, ny - 12, 22, 19, skin);
  // Straw hat
  px(ctx, nx - 20, ny - 18, 40, 5, INK);
  px(ctx, nx - 18, ny - 17, 36, 3, '#e8c167');
  px(ctx, nx - 12, ny - 25, 24, 8, INK);
  px(ctx, nx - 10, ny - 23, 20, 6, '#f2cf78');
  px(ctx, nx - 10, ny - 19, 20, 2, '#c94836');

  const drawHeart = (hx, hy, col = '#e63946') => {
    px(ctx, hx - 3, hy - 2, 3, 3, col);
    px(ctx, hx + 1, hy - 2, 3, 3, col);
    px(ctx, hx - 4, hy - 1, 9, 3, col);
    px(ctx, hx - 3, hy + 2, 7, 2, col);
    px(ctx, hx - 1, hy + 4, 3, 2, col);
  };

  if (mood === 'love') {
    // Big heart eyes!
    drawHeart(nx - 5, ny - 4, '#e0243c');
    drawHeart(nx + 6, ny - 4, '#e0243c');
    // Big happy grin
    px(ctx, nx - 5, ny + 2, 10, 3, INK);
    px(ctx, nx - 4, ny + 2, 8, 2, '#ffffff');
    // Orbiting hearts circling around the neighbor's head!
    for (let i = 0; i < 4; i++) {
      const ang = t * 3.2 + (i * Math.PI) / 2;
      const hx = cx + Math.round(Math.cos(ang) * 34);
      const hy = ny - 12 + Math.round(Math.sin(ang) * 14);
      drawHeart(hx, hy, i % 2 === 0 ? '#e63946' : '#ff6b8b');
    }
  } else if (mood === 'angry') {
    // Furious V-eyebrows & glaring eyes
    px(ctx, nx - 8, ny - 8, 5, 2, INK);
    px(ctx, nx - 5, ny - 6, 3, 2, INK);
    px(ctx, nx + 4, ny - 8, 5, 2, INK);
    px(ctx, nx + 2, ny - 6, 3, 2, INK);
    px(ctx, nx - 6, ny - 4, 3, 3, '#ffffff');
    px(ctx, nx + 3, ny - 4, 3, 3, '#ffffff');
    px(ctx, nx - 5, ny - 3, 2, 2, INK);
    px(ctx, nx + 4, ny - 3, 2, 2, INK);
    // Shouting frowning mouth
    px(ctx, nx - 5, ny + 1, 10, 5, INK);
    px(ctx, nx - 3, ny + 2, 6, 3, '#7a1616');
    // Steam puffs shooting from ears!
    const puff = Math.round((t * 18) % 8);
    px(ctx, nx - 22 - puff, ny - 8, 6, 5, '#ffffff');
    px(ctx, nx - 25 - puff, ny - 11, 5, 5, '#e2e8ec');
    px(ctx, nx + 16 + puff, ny - 8, 6, 5, '#ffffff');
    px(ctx, nx + 20 + puff, ny - 11, 5, 5, '#e2e8ec');
    // Dark storm cloud + lightning bolt overhead
    px(ctx, cx - 18, 6, 36, 10, '#44505c');
    px(ctx, cx - 12, 3, 24, 6, '#576574');
    if (Math.sin(t * 14) > -0.2) {
      px(ctx, cx - 1, 16, 4, 4, '#ffd43b');
      px(ctx, cx - 3, 19, 4, 4, '#ffd43b');
    }
  } else {
    // Friendly curious expression
    px(ctx, nx - 6, ny - 5, 3, 3, INK);
    px(ctx, nx + 4, ny - 5, 3, 3, INK);
    px(ctx, nx - 3, ny + 2, 7, 2, INK);
  }
}

// ------------------------------------------------------------------ 3. Bird Sprite & Camera Photo Card
// Draws a crisp bird sprite with optional earmuffs and/or sunglasses!
export function drawBirdSprite(ctx, x, y, type = 'crow', flying = false, t = 0, scale = 1) {
  const s = scale;
  const p = (dx, dy, w, h, c) => px(ctx, x + dx * s, y + dy * s, w * s, h * s, c);
  const bodyCol = type === 'shades' ? '#263442' : type === 'earmuff' ? '#4a3c5c' : type === 'vip' ? '#1c1829' : '#252b30';
  const bellyCol = type === 'shades' ? '#eef3f7' : type === 'vip' ? '#5e4385' : bodyCol;

  // Shadow on soil when perched
  if (!flying) p(-6, 6, 12, 2, 'rgba(20,30,25,0.28)');

  // Body & tail
  p(-7, -2, 13, 7, INK);
  p(-6, -1, 11, 5, bodyCol);
  p(-3, 1, 7, 3, bellyCol);
  p(-10, -1, 4, 3, bodyCol); // tail
  if (!flying) {
    p(-2, 5, 1, 3, '#d98a2b');
    p(2, 5, 1, 3, '#d98a2b');
  }

  // Animated wing
  const flap = flying ? (Math.sin(t * 16 + x) > 0 ? -6 : 1) : -1;
  p(-3, flap, 6, 4, INK);
  p(-2, flap + 1, 4, 2, type === 'shades' ? '#dce6ed' : '#3d4650');

  // Head & beak
  p(3, -6, 7, 6, INK);
  p(4, -5, 5, 4, bodyCol);
  p(10, -4, 4, 3, '#f2a93b'); // beak
  p(7, -4, 1, 1, '#ffffff');  // eye

  // Earmuffs (bright yellow/orange cups + headband!)
  if (type === 'earmuff' || type === 'vip') {
    p(4, -8, 5, 2, '#ff9f1c'); // headband
    p(4, -6, 3, 4, '#ffd166'); // ear cup
    p(5, -5, 1, 2, '#e0392a');
  }

  // Sunglasses (jet-black shades + white reflection pixel!)
  if (type === 'shades' || type === 'vip') {
    p(4, -5, 7, 3, '#0b0f14');
    p(8, -5, 2, 1, '#9be7ff');
  }
}

// Photo card renderer for the Bird Dataset Curation ('Scegli i dati') mini-game
export function drawBirdPhotoCard(canvas, card, t = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.imageSmoothingEnabled = false;

  if (card.bg === 'sky') {
    px(ctx, 0, 0, W, H, '#87c9ee');
    px(ctx, 0, 0, W, 14, '#6eb8e4');
    // Fluffy white clouds
    px(ctx, 10, 12, 22, 7, '#ffffff');
    px(ctx, 15, 8, 12, 5, '#ffffff');
    px(ctx, W - 30, 22, 20, 6, '#eef7fc');
  } else {
    // Rich furrowed brown earth background
    px(ctx, 0, 0, W, H, '#8c623d');
    for (let y = 6; y < H; y += 11) {
      px(ctx, 0, y, W, 3, '#724d2e');
      px(ctx, 0, y + 3, W, 1, '#a4774e');
    }
    // Tiny green crop sprouts
    for (let x = 10; x < W - 8; x += 18) {
      px(ctx, x, H - 14, 2, 6, '#4f9a4c');
      px(ctx, x - 2, H - 15, 2, 2, '#6ec067');
      px(ctx, x + 2, H - 15, 2, 2, '#6ec067');
    }
  }

  if (card.isBird) {
    drawBirdSprite(ctx, Math.round(W / 2) - 2, Math.round(H / 2) + 2, card.species, card.bg === 'sky', t, 2);
  } else if (card.decoy === 'leaf') {
    // Swirling autumn leaves (non-bird decoy!)
    px(ctx, W / 2 - 10, H / 2 - 6, 10, 7, '#d97236');
    px(ctx, W / 2 - 8, H / 2 - 8, 6, 3, '#f09b48');
    px(ctx, W / 2 + 4, H / 2 + 2, 9, 6, '#c85a28');
  } else if (card.decoy === 'tractor') {
    // Red tractor corner (non-bird decoy!)
    px(ctx, W / 2 - 16, H / 2 - 8, 28, 16, '#c93b2b');
    px(ctx, W / 2 - 10, H / 2 - 18, 16, 11, '#e0533f');
    px(ctx, W / 2 - 14, H / 2 + 4, 12, 12, INK);
    px(ctx, W / 2 + 4, H / 2 + 6, 10, 10, INK);
  } else {
    // Scarecrow hat / cloud shadow decoy
    px(ctx, W / 2 - 14, H / 2 - 4, 28, 10, 'rgba(34,49,58,0.35)');
  }
}

// ------------------------------------------------------------------ 4. Main Perspective Farmstead Scene
// Renders the distant farmhouse (with smoking chimney + bouncing email badge) and the 4 perspective
// field plots (owned fields show live crops, dry/nutrient patches, dark fungal slime, birds & machines!).
export function drawFarmsteadScene(canvas, sim, t = 0) {
  if (!canvas || !sim) return [];
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.max(280, Math.round(rect.width || 360));
  const H = Math.max(230, Math.round(rect.height || 320));
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = false;

  const hits = []; // Interactive hit-boxes in CSS px: { x, y, w, h, kind, fieldIdx, birdId }

  // ---- Sky & Alpine Horizon (top 27%)
  const horY = Math.round(H * 0.27);
  const prog = sim.progress || 0;
  // Sky shifts gently from crisp spring blue to warm late-summer gold near harvest
  ctx.fillStyle = prog > 0.78 ? '#9ad0dc' : '#8ac7ea';
  ctx.fillRect(0, 0, W, horY);

  // Sun + drifting clouds
  px(ctx, W - 40, 12, 18, 18, '#ffe07a');
  px(ctx, W - 37, 15, 12, 12, '#fff3b8');
  for (let c = 0; c < 3; c++) {
    const cx = ((c * 130 + Math.floor(t * 7)) % (W + 70)) - 35;
    const cy = 10 + (c % 2) * 14;
    px(ctx, cx, cy, 34, 8, 'rgba(255,255,255,0.86)');
    px(ctx, cx + 7, cy - 4, 18, 5, 'rgba(255,255,255,0.86)');
  }

  // Distant Matese mountains
  ctx.fillStyle = '#6e8fa3';
  ctx.beginPath();
  ctx.moveTo(0, horY);
  ctx.lineTo(W * 0.16, horY - 34);
  ctx.lineTo(W * 0.34, horY - 12);
  ctx.lineTo(W * 0.56, horY - 40);
  ctx.lineTo(W * 0.78, horY - 15);
  ctx.lineTo(W * 0.94, horY - 32);
  ctx.lineTo(W, horY - 18);
  ctx.lineTo(W, horY);
  ctx.closePath();
  ctx.fill();

  // Rolling green meadow & farmstead ground
  px(ctx, 0, horY, W, H - horY, '#7eb364');
  px(ctx, 0, horY, W, 14, '#6da155');
  // Dirt farm lane from farmhouse toward fields
  ctx.fillStyle = '#c8aa7e';
  ctx.beginPath();
  ctx.moveTo(W * 0.46, horY + 6);
  ctx.lineTo(W * 0.54, horY + 6);
  ctx.lineTo(W * 0.57, H);
  ctx.lineTo(W * 0.43, H);
  ctx.closePath();
  ctx.fill();

  // ---- Distant Cozy Farmhouse (top-center)
  const hx = Math.round(W * 0.5) - 34, hy = horY - 26;
  // Chimney + animated smoke puffs
  px(ctx, hx + 50, hy - 10, 8, 14, '#7d5243');
  for (let sp = 0; sp < 3; sp++) {
    const age = ((t * 1.4 + sp * 0.9) % 2.7);
    px(ctx, hx + 52 + age * 4, hy - 14 - age * 6, 5 + age * 2, 4 + age, 'rgba(250,250,252,0.72)');
  }
  // Stone base & cream walls
  px(ctx, hx - 2, hy + 2, 72, 28, INK);
  px(ctx, hx, hy + 20, 68, 8, '#8d969c');
  px(ctx, hx, hy + 4, 68, 17, '#f5ebd6');
  // Red pitched roof
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(hx - 6, hy + 5); ctx.lineTo(hx + 34, hy - 14); ctx.lineTo(hx + 74, hy + 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c94c38';
  ctx.beginPath();
  ctx.moveTo(hx - 3, hy + 4); ctx.lineTo(hx + 34, hy - 12); ctx.lineTo(hx + 71, hy + 4); ctx.closePath(); ctx.fill();
  // Door & glowing windows
  px(ctx, hx + 29, hy + 13, 10, 15, '#6e472b');
  px(ctx, hx + 9, hy + 10, 11, 9, sim.phase === 'winter' ? '#ffe07a' : '#52798c');
  px(ctx, hx + 48, hy + 10, 11, 9, '#ffe07a');
  // Little pine trees flanking farmhouse
  for (const tx of [hx - 22, hx + 82]) {
    px(ctx, tx + 4, hy + 16, 4, 12, '#5a3d28');
    px(ctx, tx - 1, hy + 10, 14, 8, '#3d7049');
    px(ctx, tx + 1, hy + 4, 10, 7, '#4c8859');
  }

  // ---- Bouncing Consulting Email Notification above Farmhouse!
  if (sim.pendingEmail) {
    const ebob = Math.round(Math.sin(t * 7) * 3);
    const ex = hx + 62, ey = hy - 16 + ebob;
    px(ctx, ex - 2, ey - 2, 28, 20, INK);
    px(ctx, ex, ey, 24, 16, '#fffdf7');
    // Envelope flap lines
    px(ctx, ex + 2, ey + 2, 4, 2, '#9aa8b2');
    px(ctx, ex + 6, ey + 4, 4, 2, '#9aa8b2');
    px(ctx, ex + 10, ey + 6, 4, 2, '#9aa8b2');
    px(ctx, ex + 14, ey + 4, 4, 2, '#9aa8b2');
    px(ctx, ex + 18, ey + 2, 4, 2, '#9aa8b2');
    // Red notification badge with white dot
    px(ctx, ex + 17, ey - 6, 11, 11, INK);
    px(ctx, ex + 18, ey - 5, 9, 9, '#e63229');
    px(ctx, ex + 22, ey - 3, 2, 5, '#ffffff');
    hits.push({ x: hx - 8, y: Math.max(0, ey - 10), w: 104, h: 52, kind: 'email' });
  }

  // ---- 4 Perspective Trapezoid Field Plots (2 x 2 grid in front of farmhouse)
  const topY = horY + 14;
  const availH = H - topY - 6;
  const rowGap = 10;
  const r0H = Math.round((availH - rowGap) * 0.44);
  const r1H = availH - rowGap - r0H;
  const nextBuyIdx = sim.fields.findIndex((f) => !f.owned);

  for (let idx = 0; idx < 4; idx++) {
    const row = idx < 2 ? 0 : 1;
    const col = idx % 2;
    const fy = row === 0 ? topY : topY + r0H + rowGap;
    const fh = row === 0 ? r0H : r1H;
    // Perspective: narrower near horizon, wider in foreground!
    const insetTop = row === 0 ? 18 : 10;
    const insetBot = row === 0 ? 10 : 4;
    const midGap = 10;
    const halfTop = (W - insetTop * 2 - midGap) / 2;
    const halfBot = (W - insetBot * 2 - midGap) / 2;

    const xTL = col === 0 ? insetTop : insetTop + halfTop + midGap;
    const xTR = xTL + halfTop;
    const xBL = col === 0 ? insetBot : insetBot + halfBot + midGap;
    const xBR = xBL + halfBot;

    const fState = sim.fields[idx];
    const rt = sim.runtime ? sim.runtime[idx] : null;
    const bx = Math.min(xTL, xBL), bw = Math.max(xTR, xBR) - bx;

    // Draw trapezoid polygon helper
    const fillTrap = (c, pad = 0) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(xTL + pad, fy + pad);
      ctx.lineTo(xTR - pad, fy + pad);
      ctx.lineTo(xBR - pad, fy + fh - pad);
      ctx.lineTo(xBL + pad, fy + fh - pad);
      ctx.closePath();
      ctx.fill();
    };

    if (!fState.owned) {
      // Unowned grassy pasture plot with wooden fence
      fillTrap('#557f42', 0);
      fillTrap('#6ea055', 2);
      if (idx === nextBuyIdx) {
        // Clickable Wooden "Buy Field" Signpost!
        const sx = Math.round((xTL + xTR + xBL + xBR) / 4);
        const sy = Math.round(fy + fh * 0.5);
        px(ctx, sx - 2, sy, 4, 18, '#6b4423');
        px(ctx, sx - 42, sy - 18, 84, 24, INK);
        px(ctx, sx - 40, sy - 16, 80, 20, '#f5deb3');
        ctx.fillStyle = INK;
        ctx.font = '700 10.5px "Chakra Petch", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`+ ${tr('Campo', 'Field')} ${idx + 1}`, sx, sy - 6);
        ctx.fillStyle = '#8f4522';
        ctx.fillText(`${FIELD_COSTS[idx]} ${tr('monete', 'coins')}`, sx, sy + 3);
        hits.push({ x: bx, y: fy, w: bw, h: fh, kind: 'buy-field', fieldIdx: idx });
      }
      continue;
    }

    // ---- Owned Field: Rich plowed soil trapezoid + wooden border
    const selected = sim.selectedField === idx;
    fillTrap(selected ? '#ffe07a' : INK, 0);
    fillTrap('#7c5333', selected ? 2.5 : 2);

    // Perspective bilinear mapper (u in 0..1 across width, v in 0..1 top->bottom)
    const mapPt = (u, v) => {
      const xl = xTL + (xBL - xTL) * v;
      const xr = xTR + (xBR - xTR) * v;
      return [xl + (xr - xl) * u, fy + fh * v];
    };

    // Soil moisture / dryness & low-nutrition visual patches
    if (rt && rt.dryAlert) {
      const [dx, dy] = mapPt(rt.dryCenter.x, rt.dryCenter.y);
      px(ctx, dx - 22, dy - 12, 44, 24, '#bfa06a');
      px(ctx, dx - 16, dy - 8, 32, 16, '#d4b67e');
      // Dryness soil cracks
      px(ctx, dx - 8, dy - 2, 12, 1, '#7a5c34');
      px(ctx, dx + 2, dy - 5, 1, 9, '#7a5c34');
    }
    if (rt && rt.nutAlert) {
      const [nx, ny] = mapPt(rt.nutCenter.x, rt.nutCenter.y);
      px(ctx, nx - 20, ny - 10, 40, 20, '#9e9650');
    }

    // Furrowed crop rows + growing plants
    const crop = CROP_BY_ID[fState.cropId] || CROP_BY_ID.wheat;
    const seededFrac = rt ? rt.seededFrac : 1;
    const gStage = !rt || rt.seededFrac < 1 ? (rt ? 0.5 : 0) : rt.growth; // 0..1

    for (let r = 0; r < 4; r++) {
      const v = 0.24 + r * 0.20;
      const [lx, ly] = mapPt(0.08, v);
      const [rx, ry] = mapPt(0.92, v);
      px(ctx, lx, ly, rx - lx, 3, '#634025');

      const rowSeeded = (r + 1) / 4 <= seededFrac + 0.05;
      if (!rowSeeded) continue;

      for (let c = 0; c < 6; c++) {
        const u = 0.14 + (c / 5) * 0.72;
        const [px0, py0] = mapPt(u, v);
        if (rt && rt.seededFrac < 1) {
          // Newly sown seeds
          px(ctx, px0 - 1, py0 - 1, 3, 2, '#e6c875');
        } else if (gStage < 0.28) {
          // Sprouts
          px(ctx, px0 - 1, py0 - 4, 2, 4, '#62b85b');
          px(ctx, px0 - 3, py0 - 5, 6, 2, '#7ad46e');
        } else {
          // Mature / ripening species-specific pixel plants!
          const tall = Math.round(5 + gStage * 7);
          if (crop.id === 'wheat') {
            const colW = gStage > 0.7 ? '#f0c755' : '#85c455';
            px(ctx, px0 - 1, py0 - tall, 2, tall, colW);
            if (gStage > 0.5) px(ctx, px0 - 2, py0 - tall - 3, 4, 4, '#ffd966');
          } else if (crop.id === 'straw') {
            px(ctx, px0 - 4, py0 - 6, 8, 6, '#3f8f49');
            px(ctx, px0 - 3, py0 - 8, 6, 3, '#58b362');
            if (gStage > 0.55) {
              px(ctx, px0 - 3, py0 - 4, 3, 3, '#e6392e');
              px(ctx, px0 + 1, py0 - 3, 3, 3, '#e6392e');
            }
          } else if (crop.id === 'grape') {
            px(ctx, px0 - 1, py0 - tall, 2, tall, '#5c3c24'); // vine stake
            px(ctx, px0 - 4, py0 - tall + 1, 8, 5, '#489852');
            if (gStage > 0.55) px(ctx, px0 - 2, py0 - tall + 5, 4, 4, '#7a3ea8');
          } else {
            // Alpine Saffron: rich green blades + violet crocus petals + red gold stigma!
            px(ctx, px0 - 2, py0 - 6, 4, 6, '#3e8c4c');
            if (gStage > 0.5) {
              px(ctx, px0 - 4, py0 - 10, 8, 5, '#9d4edd');
              px(ctx, px0 - 1, py0 - 11, 2, 4, '#e62e25');
            }
          }
        }
      }
    }

    // ---- Creeping Dark Fungal Slime Outbreak!
    if (rt && rt.fungus) {
      const [fx, fy0] = mapPt(rt.fungus.x, rt.fungus.y);
      const rad = Math.round(12 + rt.fungus.severity * 12 + Math.sin(t * 4) * 1.5);
      px(ctx, fx - rad, fy0 - rad * 0.55, rad * 2, rad * 1.1, 'rgba(30, 18, 36, 0.84)');
      px(ctx, fx - rad * 0.7, fy0 - rad * 0.75, rad * 1.4, rad * 1.5, 'rgba(42, 24, 52, 0.82)');
      // Colored fungal spore clusters visible right on the slime!
      const strainCols = ['#f4a236', '#b55cff', '#48e582'];
      for (let sp = 0; sp < 9; sp++) {
        const sc = strainCols[sp % rt.fungus.strains];
        const ox = Math.cos(sp * 2.1 + t) * (rad * 0.58);
        const oy = Math.sin(sp * 1.7) * (rad * 0.36);
        px(ctx, fx + ox - 1.5, fy0 + oy - 1.5, 3, 3, sc);
      }
      hits.push({ x: fx - rad - 8, y: fy0 - rad - 8, w: rad * 2 + 16, h: rad * 2 + 16, kind: 'fungus', fieldIdx: idx });
    }

    // ---- Installed Field Hardware & Active Effects
    const up = fState.upgrades;
    // Seeder Tractor or Auto-Seeder Rover during seeding
    if (rt && rt.seedingAnim > 0) {
      const [tx, ty] = mapPt(0.15 + (1 - rt.seedingAnim) * 0.7, 0.55);
      if (up.seeder >= 2) {
        px(ctx, tx - 8, ty - 6, 16, 9, '#e8f4f8');
        px(ctx, tx - 5, ty - 8, 10, 3, '#2ec4b6');
      } else {
        px(ctx, tx - 9, ty - 8, 18, 10, '#d63b2f');
        px(ctx, tx - 7, ty + 1, 5, 5, INK);
        px(ctx, tx + 3, ty + 1, 5, 5, INK);
      }
    }
    // Field Camera on top-left corner post
    if (up.camera >= 1) {
      const [cx, cy] = mapPt(0.06, 0.12);
      px(ctx, cx - 1, cy - 10, 3, 11, '#5a3d28');
      px(ctx, cx - 4, cy - 14, 9, 5, '#dfe6eb');
      px(ctx, cx + 4, cy - 13, 3, 3, up.camera >= 2 && fState.birdModel.trained ? '#2ee6c5' : '#3a4850');
    }
    // Scarecrow (top-center-left)
    if (up.birdDefense >= 1) {
      const [sx, sy] = mapPt(0.28, 0.14);
      const pop = rt && rt.activeFx?.type === 'scarecrow' ? -4 : 0;
      px(ctx, sx - 1, sy - 10 + pop, 2, 12, '#6b4423');
      px(ctx, sx - 7, sy - 8 + pop, 14, 2, '#6b4423');
      px(ctx, sx - 4, sy - 7 + pop, 8, 6, '#d97a36');
      px(ctx, sx - 3, sy - 12 + pop, 6, 5, '#f2cf78');
    }
    // Loudspeaker (top-center-right)
    if (up.birdDefense >= 2) {
      const [lx, ly] = mapPt(0.72, 0.14);
      px(ctx, lx - 1, ly - 10, 2, 11, '#44505c');
      px(ctx, lx - 5, ly - 14, 8, 6, '#f5ca63');
      if (rt && rt.activeFx?.type === 'sound') {
        const rWave = 6 + Math.floor((t * 24) % 12);
        ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(lx, ly - 11, rWave, 0, Math.PI * 2); ctx.stroke();
      }
    }
    // Laser Turret (right edge)
    if (up.birdDefense >= 3) {
      const [zx, zy] = mapPt(0.93, 0.25);
      px(ctx, zx - 4, zy - 9, 8, 9, '#37474f');
      px(ctx, zx - 2, zy - 12, 4, 4, '#39ff5a');
      if (rt && rt.activeFx?.type === 'laser') {
        ctx.strokeStyle = '#39ff5a'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(zx, zy - 11);
        ctx.lineTo(rt.activeFx.tx || (bx + bw * 0.5), rt.activeFx.ty || (fy + fh * 0.5));
        ctx.stroke();
      }
    }
    // Autonomous Guardian Drone patrolling smoothly!
    if (up.birdDefense >= 4) {
      const du = 0.5 + Math.cos(t * 2.1 + idx) * 0.3;
      const dv = 0.35 + Math.sin(t * 4.2 + idx) * 0.16;
      const [dx, dy] = mapPt(du, dv);
      px(ctx, dx - 9, dy - 16, 18, 2, INK);
      px(ctx, dx - 4, dy - 17, 8, 5, '#f5ca63');
      px(ctx, dx - 1, dy - 15, 2, 2, '#2ee6c5');
    }
    // Irrigation & Fertilizer active misting sparkles
    if (rt && rt.waterFx > 0) {
      for (let w = 0; w < 10; w++) {
        const [wx0, wy0] = mapPt(0.15 + ((w * 0.19 + t) % 0.7), 0.25 + ((w * 0.27) % 0.6));
        px(ctx, wx0, wy0, 2, 4, '#4cc9f0');
      }
    }
    if (rt && rt.fertFx > 0) {
      for (let f = 0; f < 8; f++) {
        const [fx0, fy0] = mapPt(0.18 + ((f * 0.23 + t * 0.7) % 0.65), 0.25 + ((f * 0.31) % 0.6));
        px(ctx, fx0, fy0, 3, 3, '#aacc00');
      }
    }

    // ---- Live Birds on / above the field
    if (rt && Array.isArray(rt.birds)) {
      for (const b of rt.birds) {
        const [bx0, by0] = mapPt(b.u, b.v);
        const flyY = b.state === 'flee' ? by0 - 16 : b.state === 'fly' ? by0 - 10 : by0;
        drawBirdSprite(ctx, bx0, flyY, b.type, b.state !== 'peck', t, 1.15);
        if (b.state !== 'flee') {
          hits.push({ x: bx0 - 16, y: flyY - 16, w: 32, h: 30, kind: 'bird', fieldIdx: idx, birdId: b.id });
        }
      }
    }

    // ---- Compact Field Header & Status Pill Bar
    const cropName = isEnCrop(crop);
    const pct = !rt ? 0 : rt.seededFrac < 1 ? Math.round(rt.seededFrac * 100) : Math.round(rt.growth * 100);
    const healthPct = rt ? Math.max(10, Math.round(rt.health * 100)) : 100;
    const rightTxt = `${pct}% · ${tr('Sal', 'HP')} ${healthPct}%`;

    px(ctx, xTL + 2, fy + 3, halfTop - 4, 15, 'rgba(24, 36, 42, 0.78)');
    ctx.font = '700 9.5px "Chakra Petch", system-ui, sans-serif';
    const rightW = ctx.measureText(rightTxt).width;
    const maxLeftW = Math.max(44, (xTR - xTL) - rightW - 18);
    ctx.fillStyle = '#fbf7ef';
    ctx.textAlign = 'left';
    ctx.fillText(`#${idx + 1} ${cropName}`, xTL + 5, fy + 14, maxLeftW);
    ctx.textAlign = 'right';
    ctx.fillStyle = healthPct < 65 ? '#ff8fa3' : '#a8f0b0';
    ctx.fillText(rightTxt, xTR - 5, fy + 14);

    // Action prompt badge at bottom of field if manual intervention is waiting!
    if (rt) {
      let alertTxt = '';
      let alertCol = '#e05a2b';
      let alertKind = 'select-field';
      if (sim.phase === 'growing' && rt.seededFrac < 1 && up.seeder < 2) {
        alertTxt = up.seeder === 1 ? tr('Avvia trattore!', 'Run tractor!') : tr('Tocca: Semina!', 'Tap: Sow!');
        alertCol = '#d89628';
        alertKind = 'seed';
      } else if (rt.fungus) {
        alertTxt = tr('Fungo! Apri Lab', 'Fungus! Open Lab');
        alertCol = '#8e3ab8';
        alertKind = 'fungus';
      } else if (rt.dryAlert) {
        alertTxt = tr('Secco! Campiona', 'Dry! Sample soil');
        alertCol = '#2b86ab';
        alertKind = 'dry';
      } else if (rt.nutAlert) {
        alertTxt = tr('Nutrienti! Suolo', 'Hungry! Sample');
        alertCol = '#588b2e';
        alertKind = 'nut';
      } else if (rt.birds && rt.birds.some((b) => b.state !== 'flee')) {
        alertTxt = up.camera >= 1 ? tr('Foto / Scaccia!', 'Snap / Shoo!') : tr('Scaccia uccelli!', 'Shoo birds!');
        alertCol = '#c93f32';
      }
      if (alertTxt) {
        const pw = Math.min(bw - 12, 114);
        const pxLeft = Math.round((xBL + xBR) / 2 - pw / 2);
        const pyTop = fy + fh - 20;
        px(ctx, pxLeft - 1, pyTop - 1, pw + 2, 17, INK);
        px(ctx, pxLeft, pyTop, pw, 15, alertCol);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 10px "Chakra Petch", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(alertTxt, pxLeft + pw / 2, pyTop + 11);
        hits.push({ x: pxLeft - 4, y: pyTop - 4, w: pw + 8, h: 22, kind: alertKind, fieldIdx: idx });
      }
    }

    // Fallback field selection hitbox (placed after specific alert/bird hitboxes so priority items win first!)
    hits.push({ x: bx, y: fy, w: bw, h: fh, kind: 'select-field', fieldIdx: idx });
  }

  ctx.restore();
  return hits;
}

function isEnCrop(crop) {
  return tr(crop.name, crop.nameEn);
}
