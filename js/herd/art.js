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
