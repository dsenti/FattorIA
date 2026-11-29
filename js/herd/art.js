// Shared detailed pixel-art animal draw helpers for Il pascolo (wolves, sheep, collared sheepdogs).
// Drawn 1:1 on crisp backing pixels inside withPixels(). No emoji.

export function drawDetailedWolf(ctx, cx, by, coat, dir = 'R', sc = 1) {
  const f = dir === 'L' ? -1 : 1;
  const px = (x, y, w = 1, h = 1) => {
    const rx = f === 1 ? cx + x * sc : cx - (x + w) * sc;
    ctx.fillRect(Math.round(rx), Math.round(by + y * sc), Math.ceil(w * sc), Math.ceil(h * sc));
  };
  const body = coat === 'dark' ? '#3d454e' : coat === 'grey' ? '#7b8790' : '#dcd6c8';
  const hi = coat === 'dark' ? '#58626d' : coat === 'grey' ? '#9eaab2' : '#f2ede0';
  const sh = coat === 'dark' ? '#262c34' : coat === 'grey' ? '#545f68' : '#b2aa9a';
  const ruff = coat === 'dark' ? '#6d7782' : coat === 'grey' ? '#cfd7db' : '#fbf7ef';

  // Soft ground shadow
  ctx.fillStyle = 'rgba(20,35,40,0.28)'; px(-13, 0, 26, 2);
  // Dark outline silhouette
  ctx.fillStyle = '#1e282e';
  px(-15, -10, 7, 4); // bushy tail
  px(-10, -13, 18, 8); // torso
  px(4, -15, 7, 7); // neck & chest
  px(6, -20, 8, 7); // head
  px(13, -17, 5, 4); // long snout
  px(7, -23, 3, 4); px(10, -23, 3, 4); // tall pointed ears
  px(-9, -6, 3, 7); px(-5, -5, 3, 6); // hind legs
  px(3, -6, 3, 7); px(7, -5, 3, 6); // front legs

  // Main fur fill
  ctx.fillStyle = body;
  px(-14, -9, 6, 3);
  px(-9, -12, 16, 6);
  px(5, -14, 5, 5);
  px(7, -19, 6, 5);
  px(13, -16, 4, 2);
  px(8, -22, 1, 3); px(11, -22, 1, 3);
  px(-8, -5, 2, 5); px(-4, -4, 2, 4);
  px(4, -5, 2, 5); px(8, -4, 2, 4);

  // Back highlight & shaggy ruff
  ctx.fillStyle = hi;
  px(-8, -12, 13, 2);
  px(8, -19, 4, 1);
  px(-13, -9, 3, 1);
  ctx.fillStyle = ruff;
  px(6, -13, 4, 3); // chest ruff
  px(-14, -8, 2, 1); // tail tip

  // Belly shadow & dark snout tip
  ctx.fillStyle = sh;
  px(-8, -7, 14, 2);
  px(-8, -2, 2, 2); px(4, -2, 2, 2);
  ctx.fillStyle = '#141a1e';
  px(16, -16, 2, 2); // black nose
  ctx.fillStyle = '#c9887a'; px(11, -21, 1, 1); // inner ear hint
  // Fierce amber eye + dark brow
  ctx.fillStyle = '#1e282e'; px(10, -18, 3, 1);
  ctx.fillStyle = '#f5ca63'; px(11, -17, 2, 1);
}

export function drawDetailedSheep(ctx, cx, by, coat, dir = 'R', sc = 1, ribbonCol = null) {
  const f = dir === 'L' ? -1 : 1;
  const px = (x, y, w = 1, h = 1) => {
    const rx = f === 1 ? cx + x * sc : cx - (x + w) * sc;
    ctx.fillRect(Math.round(rx), Math.round(by + y * sc), Math.ceil(w * sc), Math.ceil(h * sc));
  };
  const wool = coat === 'dark' ? '#3d4047' : coat === 'grey' ? '#9aa3a8' : '#f7f2e6';
  const hi = coat === 'dark' ? '#585c66' : coat === 'grey' ? '#bec6ca' : '#ffffff';
  const sh = coat === 'dark' ? '#25282e' : coat === 'grey' ? '#707980' : '#d5cbb6';
  const face = coat === 'dark' ? '#1c2026' : '#3a464e';

  ctx.fillStyle = 'rgba(20,35,40,0.26)'; px(-12, 0, 24, 2);
  // Dark outline (scalloped fluffy silhouette)
  ctx.fillStyle = '#22313a';
  px(-11, -15, 19, 10);
  px(-9, -17, 15, 13);
  px(-13, -12, 3, 5); // tiny fluffy tail
  px(7, -14, 7, 7); // head
  px(6, -13, 3, 4); // drooping ear
  px(-8, -5, 3, 6); px(-4, -5, 3, 6);
  px(2, -5, 3, 6); px(6, -5, 3, 6);

  // Fluffy wool fill
  ctx.fillStyle = wool;
  px(-10, -14, 17, 8);
  px(-8, -16, 13, 11);
  px(-12, -11, 2, 3);
  // Wool puffs highlight
  ctx.fillStyle = hi;
  px(-8, -15, 4, 3); px(-2, -16, 5, 3); px(4, -14, 3, 2);
  px(8, -15, 4, 2); // fluffy forehead tuft
  // Soft wool underbelly shading
  ctx.fillStyle = sh;
  px(-9, -7, 15, 2); px(-6, -10, 2, 2); px(0, -9, 2, 2);
  // Face, ear, eyes & hooves
  ctx.fillStyle = face;
  px(8, -13, 5, 5);
  px(6, -12, 2, 3);
  px(-7, -4, 2, 4); px(-3, -4, 2, 4);
  px(3, -4, 2, 4); px(7, -4, 2, 4);
  ctx.fillStyle = '#fbf7ef'; px(11, -12, 1, 1); // bright eye
  ctx.fillStyle = '#5e6b73'; px(12, -10, 1, 1); // muzzle highlight
  if (ribbonCol) {
    ctx.fillStyle = '#22313a'; px(6, -10, 3, 4);
    ctx.fillStyle = ribbonCol; px(7, -10, 2, 3);
  }
}

export function drawDetailedDog(ctx, cx, by, coat, dir = 'R', sc = 1) {
  const f = dir === 'L' ? -1 : 1;
  const px = (x, y, w = 1, h = 1) => {
    const rx = f === 1 ? cx + x * sc : cx - (x + w) * sc;
    ctx.fillRect(Math.round(rx), Math.round(by + y * sc), Math.ceil(w * sc), Math.ceil(h * sc));
  };
  const body = coat === 'dark' ? '#464d55' : coat === 'grey' ? '#869199' : '#efe7d6';
  const hi = coat === 'dark' ? '#636c75' : coat === 'grey' ? '#aeb8bf' : '#ffffff';
  const sh = coat === 'dark' ? '#2c3238' : coat === 'grey' ? '#5e6870' : '#cbbda4';

  ctx.fillStyle = 'rgba(20,35,40,0.26)'; px(-12, 0, 24, 2);
  ctx.fillStyle = '#1e282e';
  px(-14, -16, 4, 8); // happy curled tail UP
  px(-10, -13, 17, 8);
  px(5, -18, 8, 8); // head
  px(12, -14, 4, 3); // friendly snout
  px(-8, -5, 3, 6); px(-4, -5, 3, 6);
  px(2, -5, 3, 6); px(6, -5, 3, 6);

  ctx.fillStyle = body;
  px(-13, -15, 2, 6);
  px(-9, -12, 15, 6);
  px(6, -17, 6, 6);
  px(12, -13, 3, 2);
  px(-7, -4, 2, 4); px(-3, -4, 2, 4);
  px(3, -4, 2, 4); px(7, -4, 2, 4);

  ctx.fillStyle = hi;
  px(-8, -12, 11, 2); px(7, -17, 4, 1);
  ctx.fillStyle = sh;
  px(-8, -7, 13, 2);
  // Floppy folded ear (distinct from wolf's tall pointed ears!)
  ctx.fillStyle = '#2c333a'; px(6, -16, 3, 5);
  // Bright red collar + gold bell tag!
  ctx.fillStyle = '#22313a'; px(5, -12, 5, 4);
  ctx.fillStyle = '#e05344'; px(6, -11, 4, 2);
  ctx.fillStyle = '#f5ca63'; px(9, -9, 2, 2);
  // Friendly dark eye & nose
  ctx.fillStyle = '#1e282e'; px(10, -15, 1, 1); px(14, -13, 1, 1);
}

// Explicit, high-contrast pixel-art directional arrow (shaft + crisp arrowhead with dark outline).
export function drawPolicyArrow(ctx, cx, cy, dx, dy, sz = 11, fill = '#fbf7ef') {
  const px = -dy, py = dx; // perpendicular vector
  const put = (u, v, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(cx + dx * u + px * v), Math.round(cy + dy * u + py * v), 1, 1);
  };
  const half = Math.max(4, Math.min(8, Math.round(sz * 0.48)));
  const headStart = 0;
  const headTip = half + 1;
  const maxHeadW = Math.max(3, Math.min(5, Math.round(half * 0.72)));
  const cells = [];
  // Shaft (width 3: v in -1..1)
  for (let u = -half; u <= headStart; u++) {
    for (let v = -1; v <= 1; v++) cells.push([u, v]);
  }
  // Crisp triangular arrowhead
  const headLen = headTip - headStart;
  for (let u = headStart; u <= headTip; u++) {
    const w = Math.max(0, Math.round(((headTip - u) / Math.max(1, headLen)) * maxHeadW));
    for (let v = -w; v <= w; v++) cells.push([u, v]);
  }
  // 1px dark outline around all arrow pixels
  const filled = new Set(cells.map(([u, v]) => `${u},${v}`));
  for (const [u, v] of cells) {
    for (const [ou, ov] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!filled.has(`${u + ou},${v + ov}`)) put(u + ou, v + ov, '#1e282e');
    }
  }
  // Crisp bright fill + subtle highlight core
  for (const [u, v] of cells) put(u, v, fill);
  const hi = fill === '#f5ca63' ? '#fff3c4' : '#ffffff';
  for (let u = -half + 1; u <= headTip - 2; u++) put(u, 0, hi);
}

// Detailed organic pixel-art mud puddle with multi-lobe rim, wet sheen, bubbles, splashes & grass tufts.
export function drawMudTile(ctx, px, py, cs, seed = 0) {
  const cx = px + Math.round(cs / 2), cy = py + Math.round(cs / 2);
  const rx = Math.max(6, Math.round(cs * 0.44)), ry = Math.max(5, Math.round(cs * 0.37));
  const flip = seed % 2 === 0 ? 1 : -1;
  const ellipse = (ox, oy, a, b, col) => {
    ctx.fillStyle = col;
    for (let y = -b; y <= b; y++) {
      const span = Math.round(Math.sqrt(Math.max(0, 1 - (y / (b + 0.45)) ** 2)) * a);
      ctx.fillRect(cx + ox - span, cy + oy + y, span * 2 + 1, 1);
    }
  };
  // Damp grass halo around puddle
  ellipse(0, 1, Math.min(Math.floor(cs * 0.48), rx + 1), Math.min(Math.floor(cs * 0.44), ry + 1), '#5c8c46');
  // Multi-lobe dark squelchy outer mud bank
  ellipse(0, 1, rx, ry, '#362013');
  ellipse(flip * Math.round(rx * 0.34), -Math.round(ry * 0.28), Math.round(rx * 0.62), Math.round(ry * 0.56), '#362013');
  ellipse(-flip * Math.round(rx * 0.3), Math.round(ry * 0.26), Math.round(rx * 0.54), Math.round(ry * 0.48), '#362013');
  // Warm wet clay mid-layer
  ellipse(0, 1, rx - 1, ry - 1, '#6d482d');
  ellipse(flip * Math.round(rx * 0.32), -Math.round(ry * 0.25), Math.round(rx * 0.54), Math.round(ry * 0.48), '#6d482d');
  ellipse(-flip * Math.round(rx * 0.28), Math.round(ry * 0.24), Math.round(rx * 0.46), Math.round(ry * 0.4), '#6d482d');
  // Deeper glossy mud center
  ellipse(0, 2, Math.max(3, rx - 3), Math.max(2, ry - 3), '#52341f');
  ellipse(flip * Math.round(rx * 0.22), -Math.round(ry * 0.12), Math.max(2, Math.round(rx * 0.36)), Math.max(2, Math.round(ry * 0.3)), '#5a3a23');
  // Wet puddle sky-reflection ripples + bright specular glints
  ctx.fillStyle = '#9e7854';
  ctx.fillRect(cx - Math.round(rx * 0.48), cy - Math.round(ry * 0.24), Math.max(4, Math.round(rx * 0.5)), 1);
  ctx.fillRect(cx + 1, cy + Math.round(ry * 0.22), Math.max(3, Math.round(rx * 0.35)), 1);
  ctx.fillStyle = '#d8bc96';
  ctx.fillRect(cx - Math.round(rx * 0.42), cy - Math.round(ry * 0.24), 3, 1);
  ctx.fillRect(cx + 2, cy + Math.round(ry * 0.22), 2, 1);
  // Cute mud bubble (dark rim + highlight)
  const bx = cx + flip * Math.round(rx * 0.28), by = cy - Math.round(ry * 0.1);
  ctx.fillStyle = '#362013'; ctx.fillRect(bx, by, 3, 3);
  ctx.fillStyle = '#8a6242'; ctx.fillRect(bx + 1, by + 1, 1, 1);
  ctx.fillStyle = '#e5cfa8'; ctx.fillRect(bx, by, 1, 1);
  // Mud splash specks & grass tufts at rim
  ctx.fillStyle = '#4c301c';
  ctx.fillRect(px + 2, py + 2, 2, 1); ctx.fillRect(px + cs - 4, py + cs - 3, 2, 1);
  ctx.fillRect(px + cs - 3, py + 2, 1, 1);
  ctx.fillStyle = '#43783d';
  ctx.fillRect(px + 2, py + cs - 5, 1, 3); ctx.fillRect(px + 3, py + cs - 4, 1, 2);
  ctx.fillRect(px + cs - 4, py + 2, 1, 3); ctx.fillRect(px + cs - 3, py + 3, 1, 2);
  ctx.fillStyle = '#8bc46c';
  ctx.fillRect(px + 2, py + cs - 5, 1, 1); ctx.fillRect(px + cs - 4, py + 2, 1, 1);
}

// Sculpted organic alpine boulder cluster with craggy silhouette, shadow, crack, and moss.
export function drawRockTile(ctx, px, py, cs, seed = 0) {
  const cx = px + Math.round(cs / 2), cy = py + Math.round(cs * 0.56);
  const rx = Math.max(5, Math.round(cs * 0.37)), ry = Math.max(4, Math.round(cs * 0.31));
  const flip = seed % 2 === 0 ? 1 : -1;
  const dome = (ox, oy, a, b, col) => {
    ctx.fillStyle = col;
    for (let y = -b; y <= Math.round(b * 0.65); y++) {
      const t = y < 0 ? y / (b + 0.3) : (y / (b * 0.85)) * 0.55;
      const span = Math.max(0, Math.round(Math.sqrt(Math.max(0, 1 - t * t)) * a));
      ctx.fillRect(cx + ox - span, cy + oy + y, span * 2 + 1, 1);
    }
  };
  // Soft ground shadow beneath boulders
  ctx.fillStyle = 'rgba(22, 36, 30, 0.34)';
  ctx.fillRect(cx - rx - 1, cy + Math.round(ry * 0.55), rx * 2 + 3, 3);
  // Main boulder + companion side stone outline
  dome(-flip * 1, 0, rx, ry, '#22313a');
  dome(flip * Math.round(rx * 0.55), Math.round(ry * 0.25), Math.round(rx * 0.52), Math.round(ry * 0.55), '#22313a');
  // Deep shadow stone
  dome(-flip * 1, 0, rx - 1, ry - 1, '#4b5c66');
  dome(flip * Math.round(rx * 0.55), Math.round(ry * 0.25), Math.max(2, Math.round(rx * 0.52) - 1), Math.max(2, Math.round(ry * 0.55) - 1), '#52646e');
  // Mid sunlit limestone face
  dome(-flip * 2, -1, Math.max(3, rx - 2), Math.max(3, ry - 2), '#758891');
  dome(flip * Math.round(rx * 0.52), Math.round(ry * 0.18), Math.max(2, Math.round(rx * 0.38)), Math.max(1, Math.round(ry * 0.35)), '#7f939c');
  // Bright upper facet & crisp top highlight
  dome(-flip * 2, -Math.round(ry * 0.35), Math.max(2, Math.round(rx * 0.58)), Math.max(2, Math.round(ry * 0.42)), '#a4b5bc');
  ctx.fillStyle = '#d3e0e3';
  ctx.fillRect(cx - flip * 2 - Math.round(rx * 0.3), cy - ry + 2, Math.max(3, Math.round(rx * 0.55)), 1);
  ctx.fillRect(cx - flip * 2 - Math.round(rx * 0.18), cy - ry + 3, Math.max(2, Math.round(rx * 0.32)), 1);
  // Stone fissure crack
  ctx.fillStyle = '#34424a';
  ctx.fillRect(cx + flip * 1, cy - 2, 1, 4);
  ctx.fillRect(cx + flip * 2, cy + 1, 2, 1);
  // Alpine moss cushion & grass tufts hugging base
  ctx.fillStyle = '#437c42';
  ctx.fillRect(cx - rx + 1, cy + Math.round(ry * 0.28), Math.max(4, Math.round(rx * 0.65)), 2);
  ctx.fillStyle = '#76b562';
  ctx.fillRect(cx - rx + 2, cy + Math.round(ry * 0.28) - 1, Math.max(3, Math.round(rx * 0.42)), 1);
  ctx.fillStyle = '#4f8c49';
  ctx.fillRect(cx + rx - 2, cy + Math.round(ry * 0.45), 1, 2);
  ctx.fillRect(cx + rx, cy + Math.round(ry * 0.52), 1, 2);
}

// Murky dusk forest bog tile with organic rim, reeds, lily pad, and surface glints.
export function drawBogTile(ctx, px, py, cs, seed = 0) {
  const cx = px + Math.round(cs / 2), cy = py + Math.round(cs / 2);
  const rx = Math.max(6, Math.round(cs * 0.43)), ry = Math.max(5, Math.round(cs * 0.36));
  const flip = seed % 2 === 0 ? 1 : -1;
  const ellipse = (ox, oy, a, b, col) => {
    ctx.fillStyle = col;
    for (let y = -b; y <= b; y++) {
      const span = Math.round(Math.sqrt(Math.max(0, 1 - (y / (b + 0.45)) ** 2)) * a);
      ctx.fillRect(cx + ox - span, cy + oy + y, span * 2 + 1, 1);
    }
  };
  ellipse(0, 1, rx, ry, '#182829');
  ellipse(flip * Math.round(rx * 0.28), -Math.round(ry * 0.22), Math.round(rx * 0.58), Math.round(ry * 0.5), '#182829');
  ellipse(0, 1, rx - 1, ry - 1, '#2b4f52');
  ellipse(flip * Math.round(rx * 0.26), -Math.round(ry * 0.2), Math.round(rx * 0.5), Math.round(ry * 0.44), '#2b4f52');
  ellipse(0, 2, Math.max(3, rx - 3), Math.max(2, ry - 3), '#203c40');
  // Surface shimmer + lily pad with tiny flower bud
  ctx.fillStyle = '#6da8a3';
  ctx.fillRect(cx - Math.round(rx * 0.46), cy - Math.round(ry * 0.22), Math.max(3, Math.round(rx * 0.45)), 1);
  ctx.fillStyle = '#a8d6cf';
  ctx.fillRect(cx - Math.round(rx * 0.38), cy - Math.round(ry * 0.22), 2, 1);
  ctx.fillStyle = '#4e8f5b';
  const lx = flip > 0 ? cx + 2 : cx - 5, ly = cy + 1;
  ctx.fillRect(lx, ly, 5, 3); ctx.fillRect(lx + 1, ly - 1, 3, 5);
  ctx.fillStyle = '#84c27f'; ctx.fillRect(lx + 1, ly, 2, 1);
  if (seed % 3 === 0) {
    ctx.fillStyle = '#f2b8c6'; ctx.fillRect(lx + 2, ly - 1, 2, 1);
  }
  // Cattail reeds on bank
  ctx.fillStyle = '#3c7048';
  ctx.fillRect(px + 3, py + 2, 1, 5); ctx.fillRect(px + 5, py + 3, 1, 4);
  ctx.fillStyle = '#6b472d';
  ctx.fillRect(px + 3, py + 2, 1, 2);
}

// Golden dog-bone treat icon for RL reward shaping.
export function drawBiscuit(ctx, cx, cy) {
  ctx.fillStyle = '#22313a';
  ctx.fillRect(cx - 6, cy - 3, 3, 6); ctx.fillRect(cx + 3, cy - 3, 3, 6);
  ctx.fillRect(cx - 4, cy - 2, 8, 4);
  ctx.fillStyle = '#e5b248';
  ctx.fillRect(cx - 5, cy - 2, 2, 4); ctx.fillRect(cx + 3, cy - 2, 2, 4);
  ctx.fillRect(cx - 3, cy - 1, 6, 2);
  ctx.fillStyle = '#fbe3a0';
  ctx.fillRect(cx - 4, cy - 1, 7, 1);
}

// Seamless connected pixel-art mud puddles ('mud') or woodland bogs ('bog').
// Orthogonally adjacent tiles merge into one continuous organic lake with no internal seams.
export function drawConnectedPuddles(ctx, grid, chTarget, variant, ox, oy, cell, k) {
  const H = grid.length, W = grid[0].length;
  const isT = (x, y) => x >= 0 && x < W && y >= 0 && y < H && grid[y][x] === chTarget;
  const cells = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!isT(x, y)) continue;
      const px = Math.round((ox + x * cell) * k);
      const py = Math.round((oy + y * cell) * k);
      const cs = Math.ceil(cell * k);
      cells.push({
        x, y, px, py, cs,
        cx: px + Math.round(cs / 2), cy: py + Math.round(cs / 2),
        n: isT(x, y - 1), e: isT(x + 1, y), s: isT(x, y + 1), w: isT(x - 1, y),
        se: isT(x + 1, y + 1),
        seed: x * 13 + y * 29,
      });
    }
  }
  if (!cells.length) return;

  const pal = variant === 'bog'
    ? { halo: '#244538', rim: '#162628', mid: '#2b5054', deep: '#1f3b40', sheen: '#6da8a3', glint: '#b2dfd8' }
    : { halo: '#5b8c45', rim: '#362013', mid: '#6d482d', deep: '#52341f', sheen: '#9e7854', glint: '#dfc49f' };

  const ellipse = (cx, cy, a, b, col) => {
    if (a <= 0 || b <= 0) return;
    ctx.fillStyle = col;
    for (let dy = -b; dy <= b; dy++) {
      const span = Math.round(Math.sqrt(Math.max(0, 1 - (dy / (b + 0.45)) ** 2)) * a);
      ctx.fillRect(cx - span, cy + dy, span * 2 + 1, 1);
    }
  };

  // Helper to paint one connected layer with inset `ins` from exposed edges
  const paintLayer = (ins, col) => {
    ctx.fillStyle = col;
    for (const c of cells) {
      const rx = Math.max(2, Math.round(c.cs * 0.44) - ins);
      const ry = Math.max(2, Math.round(c.cs * 0.40) - ins);
      const flip = c.seed % 2 === 0 ? 1 : -1;
      // Organic base blob + subtle secondary lobe for natural shoreline
      ellipse(c.cx, c.cy, rx, ry, col);
      ellipse(c.cx + flip * Math.round(rx * 0.22), c.cy - Math.round(ry * 0.16), Math.max(2, Math.round(rx * 0.65)), Math.max(2, Math.round(ry * 0.58)), col);
      // Horizontal bridge to East neighbor
      if (c.e) {
        const halfH = Math.max(2, ry - 1);
        ctx.fillRect(c.cx, c.cy - halfH, c.cs + 1, halfH * 2 + 1);
      }
      // Vertical bridge to South neighbor
      if (c.s) {
        const halfW = Math.max(2, rx - 1);
        ctx.fillRect(c.cx - halfW, c.cy, halfW * 2 + 1, c.cs + 1);
      }
      // Solid center fill for 2x2 connected blocks
      if (c.e && c.s && c.se) {
        ctx.fillRect(c.cx, c.cy, c.cs + 1, c.cs + 1);
      }
    }
  };

  // Layered passes: halo -> dark bank -> wet clay/water -> deep glossy center
  paintLayer(-1, pal.halo);
  paintLayer(0, pal.rim);
  paintLayer(1, pal.mid);
  paintLayer(3, pal.deep);

  // Pass 5: Ripples, bubbles/lily-pads, and exposed-bank grass/reeds
  for (const c of cells) {
    const rx = Math.max(4, Math.round(c.cs * 0.42)), ry = Math.max(4, Math.round(c.cs * 0.36));
    const flip = c.seed % 2 === 0 ? 1 : -1;
    // Wet reflection ripple
    ctx.fillStyle = pal.sheen;
    ctx.fillRect(c.cx - Math.round(rx * 0.46), c.cy - Math.round(ry * 0.24), Math.max(3, Math.round(rx * 0.48)), 1);
    if ((c.x + c.y) % 2 === 0) {
      ctx.fillRect(c.cx + 1, c.cy + Math.round(ry * 0.24), Math.max(2, Math.round(rx * 0.32)), 1);
    }
    ctx.fillStyle = pal.glint;
    ctx.fillRect(c.cx - Math.round(rx * 0.4), c.cy - Math.round(ry * 0.24), 2, 1);

    if (variant === 'bog') {
      if (c.seed % 2 === 0) {
        const lx = flip > 0 ? c.cx + 2 : c.cx - 5, ly = c.cy + 1;
        ctx.fillStyle = '#4e8f5b';
        ctx.fillRect(lx, ly, 5, 3); ctx.fillRect(lx + 1, ly - 1, 3, 5);
        ctx.fillStyle = '#84c27f'; ctx.fillRect(lx + 1, ly, 2, 1);
        if (c.seed % 3 === 0) { ctx.fillStyle = '#f2b8c6'; ctx.fillRect(lx + 2, ly - 1, 2, 1); }
      }
      if (!c.n && !c.w) {
        ctx.fillStyle = '#3c7048'; ctx.fillRect(c.px + 2, c.py + 1, 1, 5); ctx.fillRect(c.px + 4, c.py + 2, 1, 4);
        ctx.fillStyle = '#6b472d'; ctx.fillRect(c.px + 2, c.py + 1, 1, 2);
      }
    } else {
      // Cute mud bubble on alternating tiles
      if ((c.x + c.y) % 2 === 0) {
        const bx = c.cx + flip * Math.round(rx * 0.24), by = c.cy - Math.round(ry * 0.08);
        ctx.fillStyle = '#362013'; ctx.fillRect(bx, by, 3, 3);
        ctx.fillStyle = '#8a6242'; ctx.fillRect(bx + 1, by + 1, 1, 1);
        ctx.fillStyle = '#e8d2ac'; ctx.fillRect(bx, by, 1, 1);
      }
      // Edge grass tufts & splashes ONLY on exposed outer banks
      if (!c.s && !c.w) {
        ctx.fillStyle = '#43783d'; ctx.fillRect(c.px + 2, c.py + c.cs - 4, 1, 3); ctx.fillRect(c.px + 3, c.py + c.cs - 3, 1, 2);
        ctx.fillStyle = '#8bc46c'; ctx.fillRect(c.px + 2, c.py + c.cs - 4, 1, 1);
      }
      if (!c.n && !c.e) {
        ctx.fillStyle = '#43783d'; ctx.fillRect(c.px + c.cs - 3, c.py + 2, 1, 3);
        ctx.fillStyle = '#8bc46c'; ctx.fillRect(c.px + c.cs - 3, c.py + 2, 1, 1);
      }
      if (!c.n && !c.w) {
        ctx.fillStyle = '#4c301c'; ctx.fillRect(c.px + 2, c.py + 2, 2, 1);
      }
    }
  }
}

// Draw a visual curiosity / exploration radius ring around a tile (in CSS pixel space).
export function drawCuriosityAura(ctx, cx, cy, radiusPx, strength = 0.35, color = '#49a6c8', label = '') {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radiusPx, 0, Math.PI * 2);
  ctx.fillStyle = color === '#f5ca63'
    ? `rgba(245, 202, 99, ${0.14 * strength})`
    : `rgba(116, 204, 232, ${0.16 * strength})`;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = color === '#f5ca63'
    ? `rgba(245, 202, 99, ${Math.min(1, 0.95 * strength)})`
    : `rgba(251, 247, 239, ${Math.min(1, 0.92 * strength)})`;
  ctx.stroke();
  ctx.setLineDash([]);
  if (label && strength > 0.35) {
    ctx.font = '700 12px "Chakra Petch", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const cw = ctx.canvas.clientWidth || 320;
    const lx = Math.max(58, Math.min(cw - 58, cx));
    const ly = Math.max(18, cy - radiusPx - 4);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = `rgba(30, 40, 46, ${Math.min(1, strength)})`;
    ctx.strokeText(label, lx, ly);
    ctx.fillStyle = `rgba(251, 247, 239, ${Math.min(1, strength)})`;
    ctx.fillText(label, lx, ly);
  }
  ctx.restore();
}

// Draw rising visual reward/punishment popups ('-2', '-6', '-18', '+20', '+3') in CSS pixel space.
export function drawFloatingPopups(ctx, popups, now, ox, oy, cell) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cw = ctx.canvas.clientWidth || 320;
  for (const p of popups) {
    const t = Math.min(1, (now - p.t0) / p.dur);
    if (t >= 1) continue;
    const ease = 1 - (1 - t) * (1 - t);
    const alpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
    const x = Math.max(38, Math.min(cw - 46, ox + (p.gx + 0.5) * cell));
    const y = Math.max(14, oy + (p.gy + 0.32) * cell - ease * 26);
    const big = p.big ? 16 : 13.5;
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${big}px "Chakra Petch", system-ui, sans-serif`;
    const fill = p.kind === 'bad' ? '#ff6454'
      : p.kind === 'good' ? '#6be07d'
        : p.kind === 'amber' ? '#f5ca63'
          : '#d6dde0';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1e282e';
    ctx.strokeText(p.text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(p.text, x, y);
  }
  ctx.restore();
}

// Cute autonomous farm robot leading a lost fluffy sheep on a leash!
// Supports visual states during Prova:
//   state.muddy      -> sheep & robot turn muddy brown with splashes + sad amber eyes
//   state.wolfCaught -> sheep disappears (eaten by wolf!), snapped empty leash + red alarm eyes
//   state.delivered  -> sheep is safely inside the barn; robot stands solo & cheering next to barn!
export function drawRobotWithSheep(ctx, cx, by, dir = 'R', sc = 1, state = {}) {
  const { muddy = false, wolfCaught = false, delivered = false } = state;
  const s = (v) => Math.round(v * sc);
  const fl = dir === 'L' ? -1 : 1;
  const px = (x, y, w, h) => {
    const rx = Math.round(cx + fl * x * sc);
    const rw = Math.max(1, s(w));
    const rh = Math.max(1, s(h));
    ctx.fillRect(fl < 0 ? rx - rw : rx, Math.round(by + y * sc), rw, rh);
  };

  if (delivered) {
    // Happy little solo robot cheering next to the barn! (centered around x = -5..+5)
    ctx.fillStyle = 'rgba(20, 35, 28, 0.34)';
    px(-5, -1, 10, 2);
    // Treads
    ctx.fillStyle = '#1e282e'; px(-5, -3, 10, 3);
    ctx.fillStyle = '#6f858f'; px(-4, -2, 2, 1); px(-1, -2, 2, 1); px(2, -2, 2, 1);
    // Raised little cheering arms!
    ctx.fillStyle = '#1e282e';
    px(-7, -11, 2, 4); px(5, -11, 2, 4);
    ctx.fillStyle = '#f5ca63';
    px(-7, -12, 2, 2); px(5, -12, 2, 2);
    // Rounded chassis
    ctx.fillStyle = '#1e282e'; px(-5, -12, 10, 9); px(-4, -13, 8, 11);
    ctx.fillStyle = '#4f8f99'; px(-4, -6, 8, 3);
    ctx.fillStyle = '#f4ecd8'; px(-4, -12, 8, 6);
    ctx.fillStyle = '#ffffff'; px(-3, -12, 6, 1);
    // Visor with happy ^ ^ eyes!
    ctx.fillStyle = '#1c2b33'; px(-3, -11, 7, 4);
    ctx.fillStyle = '#6ee3f5';
    px(-2, -10, 2, 1); px(-3, -9, 1, 1); px(0, -9, 1, 1);
    px(1, -10, 2, 1); px(1, -9, 1, 1); px(3, -9, 1, 1);
    ctx.fillStyle = '#ffffff';
    px(-2, -10, 1, 1); px(2, -10, 1, 1);
    // Antenna glowing green-gold + tiny celebration sparkle!
    ctx.fillStyle = '#22313a'; px(-1, -15, 2, 2);
    ctx.fillStyle = '#6be07d'; px(-2, -17, 4, 2);
    ctx.fillStyle = '#fff5cc'; px(-1, -17, 2, 1);
    ctx.fillStyle = '#f5ca63'; px(-6, -15, 1, 1); px(6, -15, 1, 1);
    return;
  }

  // Soft ground shadow
  ctx.fillStyle = 'rgba(20, 35, 28, 0.34)';
  px(wolfCaught ? 0 : -12, -1, wolfCaught ? 13 : 24, 2);

  if (wolfCaught) {
    // Sheep was caught by the wolf! Snapped slack leash + 2 stray wool tufts left behind
    ctx.fillStyle = '#fbf7ef';
    px(-9, -4, 3, 2); px(-5, -2, 2, 2);
    ctx.fillStyle = '#d8e0e4';
    px(-8, -3, 2, 1);
    ctx.fillStyle = '#3b2416';
    px(-2, -4, 4, 2); px(0, -6, 2, 2);
    ctx.fillStyle = '#f5ca63';
    px(-2, -4, 3, 1); px(0, -6, 2, 1);
  } else {
    // ---- Trailing lost sheep (left side, x = -13..-2) ----
    ctx.fillStyle = muddy ? '#362013' : '#22313a';
    px(-11, -3, 2, 3); px(-7, -3, 2, 3);
    // Fluffy wool outline & body (turns muddy brown if it walked through mud!)
    ctx.fillStyle = '#22313a';
    px(-13, -10, 10, 7); px(-12, -11, 8, 9);
    ctx.fillStyle = muddy ? '#52341f' : '#d8e0e4';
    px(-12, -9, 8, 5);
    ctx.fillStyle = muddy ? '#7b5334' : '#fbf7ef';
    px(-12, -10, 7, 4); px(-11, -11, 5, 2);
    ctx.fillStyle = muddy ? '#9e7450' : '#ffffff';
    px(-10, -10, 4, 1);
    if (muddy) {
      // Extra dark mud drips on the wool & legs
      ctx.fillStyle = '#3d2415';
      px(-11, -6, 3, 2); px(-7, -8, 2, 2); px(-12, -8, 2, 1);
    }
    // Cute dark head looking eagerly toward robot + red collar
    ctx.fillStyle = '#22313a';
    px(-5, -10, 4, 4); px(-6, -9, 2, 2);
    ctx.fillStyle = muddy ? '#f5ca63' : '#fbf7ef';
    px(-3, -9, 1, 1);
    ctx.fillStyle = '#e05344';
    px(-5, -6, 3, 2);

    // ---- Taut rope leash connecting sheep collar to robot back ----
    ctx.fillStyle = '#3b2416';
    px(-2, -6, 5, 2);
    ctx.fillStyle = muddy ? '#9e7450' : '#f5ca63';
    px(-2, -6, 2, 1); px(0, -5, 2, 1); px(1, -6, 2, 1);
  }

  // ---- Cute little autonomous farm robot (right side, x = +2..+12) ----
  // Chunky dark rubber treads + wheel hubs (mud-caked if muddy)
  ctx.fillStyle = muddy ? '#362013' : '#1e282e';
  px(2, -3, 10, 3);
  ctx.fillStyle = muddy ? '#8a6242' : '#6f858f';
  px(3, -2, 2, 1); px(6, -2, 2, 1); px(9, -2, 2, 1);
  // Rounded retro farm-bot chassis
  ctx.fillStyle = '#1e282e';
  px(2, -12, 10, 9); px(3, -13, 8, 11);
  // Lower bumper + body (splattered brown if muddy)
  ctx.fillStyle = muddy ? '#5e3d25' : '#4f8f99';
  px(3, -6, 8, 3);
  ctx.fillStyle = muddy ? '#9c7350' : '#f4ecd8';
  px(3, -12, 8, 6);
  ctx.fillStyle = muddy ? '#c29c78' : '#ffffff';
  px(4, -12, 6, 1);
  if (muddy) {
    ctx.fillStyle = '#4c301c';
    px(3, -7, 3, 2); px(8, -6, 3, 2); px(4, -12, 2, 1);
  }
  // Little red leash hook on back
  ctx.fillStyle = '#e05344';
  px(2, -7, 1, 2);
  // Visor screen + expressive eyes
  ctx.fillStyle = '#1c2b33';
  px(4, -11, 7, 4);
  if (wolfCaught) {
    // Shocked red alarm eyes!
    ctx.fillStyle = '#ff5244';
    px(5, -10, 2, 2); px(8, -10, 2, 2);
    ctx.fillStyle = '#ffd0c8';
    px(5, -10, 1, 1); px(9, -9, 1, 1);
  } else if (muddy) {
    // Squinting sad amber eyes
    ctx.fillStyle = '#f5a643';
    px(5, -9, 2, 1); px(8, -9, 2, 1);
    ctx.fillStyle = '#ffe5a8';
    px(5, -10, 1, 1); px(9, -10, 1, 1);
  } else {
    // Happy glowing cyan pixel eyes
    ctx.fillStyle = '#6ee3f5';
    px(5, -10, 2, 2); px(8, -10, 2, 2);
    ctx.fillStyle = '#ffffff';
    px(5, -10, 1, 1); px(8, -10, 1, 1);
  }
  // Top antenna + beacon bobble (flashes red on danger)
  ctx.fillStyle = '#22313a';
  px(6, -15, 2, 2);
  ctx.fillStyle = wolfCaught ? '#e05344' : '#f5ca63';
  px(5, -17, 4, 2);
  ctx.fillStyle = wolfCaught ? '#ff988a' : '#ff6454';
  px(6, -17, 2, 1);
}

// Crisp red circular X punishment badge drawn in CSS pixel space over failed tiles / agent.
export function drawFailBadge(ctx, cx, cy, r = 9) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#e0483a';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1e282e';
  ctx.stroke();
  ctx.strokeStyle = '#fbf7ef';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  const d = r * 0.44;
  ctx.beginPath();
  ctx.moveTo(cx - d, cy - d); ctx.lineTo(cx + d, cy + d);
  ctx.moveTo(cx + d, cy - d); ctx.lineTo(cx - d, cy + d);
  ctx.stroke();
  ctx.restore();
}

// Cozy alpine wooden barn (ovile) with the herd of sheep peeking out waiting at home!
// When delivered=true, the reunited lost sheep (with its red collar) looks happily out from the middle of the barn door!
export function drawBarnWithHerd(ctx, px, py, cs, delivered = false) {
  const cx = px + Math.round(cs / 2);
  const bw = Math.max(16, Math.round(cs * 0.84));
  const bh = Math.max(15, Math.round(cs * 0.80));
  const x0 = cx - Math.round(bw / 2);
  const y0 = py + Math.max(1, cs - bh - 2);
  const roofH = Math.max(6, Math.round(bh * 0.42));
  const wallY = y0 + roofH;
  const wallH = bh - roofH;

  // Warm welcoming home glow
  ctx.fillStyle = delivered ? 'rgba(245, 224, 130, 0.46)' : 'rgba(255, 245, 200, 0.36)';
  ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
  // Ground shadow
  ctx.fillStyle = 'rgba(22, 36, 28, 0.34)';
  ctx.fillRect(x0 - 1, y0 + bh - 1, bw + 2, 3);

  // Barn red-timber walls with dark outline & cream corner beams
  ctx.fillStyle = '#22313a';
  ctx.fillRect(x0, wallY - 1, bw, wallH + 1);
  ctx.fillStyle = '#b84a39';
  ctx.fillRect(x0 + 1, wallY, bw - 2, wallH - 1);
  ctx.fillStyle = '#d45d48';
  ctx.fillRect(x0 + 2, wallY, bw - 4, Math.max(2, wallH - 3));
  // Cream corner timber posts
  ctx.fillStyle = '#f2e3c2';
  ctx.fillRect(x0 + 1, wallY, 2, wallH - 1);
  ctx.fillRect(x0 + bw - 3, wallY, 2, wallH - 1);

  // Steep alpine gable roof (layered horizontal spans)
  for (let r = 0; r < roofH; r++) {
    const frac = (r + 1) / roofH;
    const span = Math.min(bw + 4, Math.max(4, Math.round(frac * (bw + 4))));
    const rx = cx - Math.round(span / 2);
    ctx.fillStyle = '#22313a';
    ctx.fillRect(rx - 1, y0 + r, span + 2, 1);
    ctx.fillStyle = r < 2 ? '#8f3a2a' : r % 2 === 0 ? '#783024' : '#63261d';
    ctx.fillRect(rx, y0 + r, span, 1);
  }
  // Golden hayloft window peeking under gable
  ctx.fillStyle = '#22313a';
  ctx.fillRect(cx - 2, y0 + Math.max(2, roofH - 3), 4, 3);
  ctx.fillStyle = '#f5ca63';
  ctx.fillRect(cx - 1, y0 + Math.max(2, roofH - 2), 2, 2);

  // Open arched barn doorway with warm straw inside
  const dw = Math.max(10, Math.round(bw * 0.62));
  const dh = Math.max(7, wallH - 2);
  const dx = cx - Math.round(dw / 2);
  const dy = y0 + bh - dh - 1;
  ctx.fillStyle = '#2b1b12';
  ctx.fillRect(dx, dy, dw, dh);
  ctx.fillStyle = '#472d1d';
  ctx.fillRect(dx + 1, dy + 1, dw - 2, dh - 1);
  ctx.fillStyle = '#d8b56c';
  ctx.fillRect(dx + 1, dy + dh - 2, dw - 2, 2);

  // Two waiting herd sheep on the left & right of the barn doorway
  const sy = dy + dh - 5;
  ctx.fillStyle = '#22313a'; ctx.fillRect(dx, sy - 1, 5, 5);
  ctx.fillStyle = '#fbf7ef'; ctx.fillRect(dx + 1, sy, 3, 3);
  ctx.fillStyle = '#22313a'; ctx.fillRect(dx + 2, sy + 1, 2, 2);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(dx + 3, sy + 1, 1, 1);

  const rx2 = dx + dw - 5;
  ctx.fillStyle = '#22313a'; ctx.fillRect(rx2, sy - 1, 5, 5);
  ctx.fillStyle = '#fbf7ef'; ctx.fillRect(rx2 + 1, sy, 3, 3);
  ctx.fillStyle = '#22313a'; ctx.fillRect(rx2 + 1, sy + 1, 2, 2);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(rx2 + 1, sy + 1, 1, 1);

  // When safely delivered: the lost sheep (with its red collar!) looks happily out right in the middle!
  if (delivered) {
    const mx = cx - 4, my = dy + dh - 7;
    // Fluffy white wool puff peeking forward
    ctx.fillStyle = '#22313a';
    ctx.fillRect(mx, my, 8, 6); ctx.fillRect(mx + 1, my - 1, 6, 8);
    ctx.fillStyle = '#fbf7ef';
    ctx.fillRect(mx + 1, my, 6, 5); ctx.fillRect(mx + 2, my - 1, 4, 1);
    // Cute front-facing sheep face with two bright happy eyes & tiny ears!
    ctx.fillStyle = '#22313a';
    ctx.fillRect(mx + 2, my + 1, 4, 4);
    ctx.fillRect(mx + 1, my + 2, 1, 2); ctx.fillRect(mx + 6, my + 2, 1, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx + 2, my + 2, 1, 1); ctx.fillRect(mx + 5, my + 2, 1, 1);
    // Its signature red collar!
    ctx.fillStyle = '#e05344';
    ctx.fillRect(mx + 2, my + 5, 4, 1);
    // Tiny warm sparkles above roof
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(cx - 5, y0 - 1, 1, 1); ctx.fillRect(cx + 5, y0, 1, 1);
    ctx.fillStyle = '#f5ca63';
    ctx.fillRect(cx, y0 - 2, 2, 1);
  }
}

// Golden waypoint guide flag for RL reward shaping (guiding the farm robot).
export function drawGuideFlag(ctx, cx, cy) {
  ctx.fillStyle = 'rgba(20, 35, 28, 0.3)';
  ctx.fillRect(cx - 4, cy + 5, 8, 2);
  // Stake
  ctx.fillStyle = '#22313a';
  ctx.fillRect(cx - 3, cy - 6, 3, 12);
  ctx.fillStyle = '#8b6446';
  ctx.fillRect(cx - 2, cy - 5, 1, 10);
  // Golden pennant flag
  ctx.fillStyle = '#22313a';
  ctx.fillRect(cx - 1, cy - 6, 8, 6);
  ctx.fillRect(cx + 6, cy - 5, 2, 4);
  ctx.fillStyle = '#f5ca63';
  ctx.fillRect(cx - 1, cy - 5, 7, 4);
  ctx.fillRect(cx + 5, cy - 4, 2, 2);
  ctx.fillStyle = '#fff3c4';
  ctx.fillRect(cx, cy - 5, 5, 1);
  // Tiny glowing cyan beacon tip
  ctx.fillStyle = '#6ee3f5';
  ctx.fillRect(cx - 2, cy - 7, 2, 2);
}


