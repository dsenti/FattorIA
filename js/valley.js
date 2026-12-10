// "La mia valle" — 20 detailed, high-craft pixel-art farm decorations, smart agri-tech,
// futuristic machines, and unaffordable dream monuments rendered live at 2x resolution
// (520 x 934) onto the valley map!
// Coordinates (x, y) use the map's 260 x 467 reference grid and are carefully placed on
// open grass, cultivated fields, river water, and sky — clear of trees and buildings.

export const VALLEY_ITEMS = [
  // ---- Tier 1: Cozy farm life (15 - 120) ----
  {
    id: 'girasoli', name: 'Campo di girasoli', cost: 15, tier: 'Fattoria',
    desc: 'Una distesa di girasoli dorati che dondolano al sole nella valle.',
    x: 46, y: 188,
  },
  {
    id: 'anatre', name: 'Anatre nel fiume', cost: 25, tier: 'Fattoria',
    desc: 'Mamma anatra e tre anatroccoli che nuotano lungo il torrente del Matese.',
    x: 104, y: 396,
  },
  {
    id: 'galline', name: 'Pollaio all\'aperto', cost: 40, tier: 'Fattoria',
    desc: 'Un pollaio in legno con galline curiose che razzolano sul prato.',
    x: 84, y: 352,
  },
  {
    id: 'lanterne', name: 'Lanterne sul sentiero', cost: 60, tier: 'Fattoria',
    desc: 'Lampioni in ferro battuto lungo i sentieri: di notte illuminano la valle!',
    x: 136, y: 320,
  },
  {
    id: 'pecorelle', name: 'Gregge sul prato', cost: 85, tier: 'Fattoria',
    desc: 'Un allegro gregge di pecore soffici che pascola nel prato aperto.',
    x: 140, y: 276,
  },
  {
    id: 'api', name: 'Arnie e api', cost: 120, tier: 'Fattoria',
    desc: 'Tre arnie in legno con api laboriose che impollinano il frutteto.',
    x: 142, y: 434,
  },

  // ---- Tier 2: Classic farm landmarks (160 - 420) ----
  {
    id: 'cane', name: 'Cane pastore', cost: 160, tier: 'Campagna',
    desc: 'Un fedele cane da pastore che corre felice lungo il sentiero del ponte.',
    x: 148, y: 314,
  },
  {
    id: 'mulino', name: 'Mulino a vento', cost: 220, tier: 'Campagna',
    desc: 'Un mulino alpino in pietra e legno con grandi pale che girano al vento.',
    x: 46, y: 158,
  },
  {
    id: 'trattore', name: 'Trattore rosso', cost: 300, tier: 'Campagna',
    desc: 'Un trattore d\'epoca sbuffante che lavora nel campo di grano.',
    x: 196, y: 368,
  },
  {
    id: 'serra', name: 'Serra di vetro', cost: 420, tier: 'Campagna',
    desc: 'Una serra luminosa con ortaggi rigogliosi coltivati tutto l\'anno.',
    x: 184, y: 344,
  },

  // ---- Tier 3: Modern smart agri-tech (550 - 1500) ----
  {
    id: 'pannelli', name: 'Pannelli solari', cost: 550, tier: 'Agri-Tech',
    desc: 'Energia pulita dal sole del Matese per alimentare tutte le stazioni IA.',
    x: 182, y: 206,
  },
  {
    id: 'sensori', name: 'Sensori IoT nei campi', cost: 720, tier: 'Agri-Tech',
    desc: 'Stazioni wireless nei campi che misurano umidità e suolo in tempo reale.',
    x: 196, y: 322,
  },
  {
    id: 'drone', name: 'Drone agricolo', cost: 950, tier: 'Agri-Tech',
    desc: 'Un quadricottero autonomo con scanner ottico che sorvola i prati.',
    x: 138, y: 244,
  },
  {
    id: 'robot_campo', name: 'Rover raccoglitore', cost: 1200, tier: 'Agri-Tech',
    desc: 'Un rover cingolato con braccio robotico che ispeziona la fattoria.',
    x: 34, y: 360,
  },
  {
    id: 'eolico', name: 'Turbina eolica', cost: 1500, tier: 'Agri-Tech',
    desc: 'Una grande pala eolica moderna che sfrutta il vento delle vette.',
    x: 128, y: 148,
  },

  // ---- Tier 4: Futuristic agri-tech (2000 - 3800) ----
  {
    id: 'trattore_futuro', name: 'Trattore levitante', cost: 2000, tier: 'Futuro',
    desc: 'Trattore antigravità a propulsori ciano: ara i campi senza toccare terra!',
    x: 206, y: 448,
  },
  {
    id: 'sciame_droni', name: 'Sciame di droni IA', cost: 2800, tier: 'Futuro',
    desc: 'Cinque micro-droni in rete che pattugliano la valle in formazione.',
    x: 158, y: 128,
  },
  {
    id: 'cupola', name: 'Cupola idroponica', cost: 3800, tier: 'Futuro',
    desc: 'Una cupola geodetica futuristica con torri verticali illuminate a LED.',
    x: 144, y: 404,
  },

  // ---- Tier 5: Super fancy / practically unaffordable! (6500 - 12000) ----
  {
    id: 'dirigibile', name: 'Dirigibile solare', cost: 6500, tier: 'Leggenda',
    desc: 'Un maestoso dirigibile dorato fotovoltaico sopra le vette del Matese.',
    x: 172, y: 82,
  },
  {
    id: 'satellite', name: 'Stazione orbitale FattorIA', cost: 12000, tier: 'Leggenda',
    desc: 'Una stazione orbitale dorata che proietta un\'aurora sui raccolti!',
    x: 88, y: 28,
  },

  // ---- Tier 6: Special Station Milestones (unlocked to buy after finishing each station!) ----
  {
    id: 'statua_piazza', name: 'Fontana della Piazza', cost: 1200, tier: 'Speciale', requiresStation: 'quiz',
    desc: 'Sbloccata completando La piazza! Una fontana in pietra con zampilli scintillanti.',
    x: 92, y: 224,
  },
  {
    id: 'bilancia_oro', name: 'Silo dorato', cost: 1600, tier: 'Speciale', requiresStation: 'weigh',
    desc: 'Sbloccato dopo La pesatura! Un silo dorato splendente con banderuola rotante.',
    x: 52, y: 312,
  },
  {
    id: 'mulino_smist', name: 'Mulino ad acqua', cost: 2100, tier: 'Speciale', requiresStation: 'sort',
    desc: 'Sbloccato completando Lo smistamento! Una ruota ad acqua gira lungo il torrente.',
    x: 118, y: 356,
  },
  {
    id: 'mongolfiera', name: 'Mongolfiera delle nuvole', cost: 2600, tier: 'Speciale', requiresStation: 'lab',
    desc: 'Sbloccata completando Il campionamento! Una mongolfiera colorata vola sulle nuvole.',
    x: 68, y: 112,
  },
  {
    id: 'torre_robot', name: 'Faro del pastore', cost: 3200, tier: 'Speciale', requiresStation: 'herd',
    desc: 'Sbloccato completando L\'addestramento! Una torre in pietra con faro dorato che veglia sul gregge.',
    x: 34, y: 256,
  },
  {
    id: 'osservatorio', name: 'Osservatorio alpino', cost: 4200, tier: 'Speciale', requiresStation: 'forest',
    desc: 'Sbloccato completando La taratura! Una cupola in ottone sulle vette per studiare il cielo.',
    x: 204, y: 158,
  },
];

export const VALLEY_IDS = new Set(VALLEY_ITEMS.map((it) => it.id));
export const STATION_MONUMENTS = Object.fromEntries(
  VALLEY_ITEMS.filter((it) => it.requiresStation).map((it) => [it.requiresStation, it]),
);

const INK = '#22313a';

// Draw a detailed 2x pixel-art valley item centered at (cx, cy) on a 520x934 canvas (or 88x60 preview).
export function drawValleyItem(ctx, id, cx, cy, t = 0, night = false, preview = false) {
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const shadow = (x, y, rx, ry, a = 0.24) => {
    ctx.save();
    ctx.fillStyle = `rgba(22, 34, 42, ${a})`;
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  const glow = (x, y, r, rgba) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  switch (id) {
    // 1. Campo di girasoli — lush 5-flower patch with layered petals & leaves
    case 'girasoli': {
      const spots = [[-13, 3], [-6, -2], [1, 4], [8, -1], [14, 3]];
      shadow(cx, cy + 7, 19, 4, 0.2);
      for (let i = 0; i < spots.length; i++) {
        const [ox, oy] = spots[i];
        const sway = Math.round(Math.sin(t * 2.2 + i * 1.1) * 1.2);
        const fx = cx + ox + sway;
        const fy = cy + oy;
        // Stem + leaves
        px(cx + ox, fy + 2, 2, 8, '#2d6330');
        px(cx + ox + 1, fy + 2, 1, 7, '#4fa14c');
        px(cx + ox - 3, fy + 5, 3, 2, '#3d823b');
        px(cx + ox + 2, fy + 6, 3, 2, '#5cb553');
        // Dark outline around head
        px(fx - 3, fy - 4, 8, 8, INK);
        // Outer golden petals
        px(fx - 2, fy - 4, 6, 8, '#f5b82e');
        px(fx - 3, fy - 3, 8, 6, '#f7ce46');
        px(fx - 1, fy - 3, 4, 1, '#fff099');
        // Brown seed disc
        px(fx - 1, fy - 2, 4, 4, '#5e351e');
        px(fx, fy - 1, 2, 2, '#3d2011');
        px(fx, fy - 2, 1, 1, '#8a5534');
      }
      break;
    }

    // 2. Anatre nel fiume — detailed mallard mother + 3 ducklings + water ripples
    case 'anatre': {
      const swim = Math.sin(t * 1.3) * (preview ? 4 : 7);
      const bob = Math.round(Math.sin(t * 3.5) * 1);
      // Mother mallard
      const mx = cx - 4 + swim, my = cy - 2 + bob;
      ctx.fillStyle = 'rgba(235, 252, 255, 0.55)';
      ctx.fillRect(Math.round(mx - 8), Math.round(my + 5), 16, 1);
      ctx.fillRect(Math.round(mx - 6), Math.round(my + 7), 12, 1);
      // Body
      px(mx - 6, my, 11, 5, INK);
      px(mx - 5, my + 1, 9, 3, '#c7b8a3');
      px(mx - 4, my + 2, 6, 2, '#8c694b');
      px(mx - 6, my, 2, 2, '#5c4330'); // tail
      // Neck & emerald head
      px(mx + 3, my - 4, 5, 6, INK);
      px(mx + 4, my - 3, 3, 3, '#2d7a4f');
      px(mx + 4, my, 3, 1, '#fbf7ef'); // white ring
      px(mx + 6, my - 2, 1, 1, '#111'); // eye
      px(mx + 7, my - 2, 3, 2, '#f29f24'); // bill
      // Three ducklings trailing behind
      const kids = [[-14, 4], [-2, 8], [10, 6]];
      for (let i = 0; i < kids.length; i++) {
        const [ox, oy] = kids[i];
        const kx = cx + ox + swim * 0.85, ky = cy + oy + Math.round(Math.sin(t * 4 + i * 2) * 1);
        ctx.fillStyle = 'rgba(235, 252, 255, 0.45)';
        ctx.fillRect(Math.round(kx - 4), Math.round(ky + 3), 8, 1);
        px(kx - 3, ky - 1, 6, 4, INK);
        px(kx - 2, ky, 4, 2, '#f7d54a');
        px(kx + 1, ky - 2, 3, 3, '#ffe46b');
        px(kx + 4, ky - 1, 2, 1, '#eb8928');
      }
      break;
    }

    // 3. Pollaio all'aperto — cozy timber coop + 4 detailed pecking hens
    case 'galline': {
      // Wooden chicken coop hutch
      const hx = cx - 10, hy = cy - 4;
      shadow(hx + 6, hy + 11, 10, 3, 0.22);
      px(hx - 1, hy - 5, 16, 6, INK);
      px(hx, hy - 4, 14, 4, '#b84c35');
      px(hx + 1, hy - 3, 12, 1, '#d9694c');
      px(hx, hy + 1, 14, 9, INK);
      px(hx + 1, hy + 2, 12, 7, '#c79658');
      px(hx + 1, hy + 4, 12, 1, '#a67740');
      px(hx + 5, hy + 4, 4, 5, '#3b2416'); // coop door
      px(hx + 4, hy + 9, 6, 2, '#d4a66a'); // ramp
      // 4 detailed hens around coop
      const hens = [[8, 6, '#fbf7ef', 1], [15, 2, '#e39a54', -1], [-15, 7, '#fbf7ef', 1], [1, 10, '#d97a4a', -1]];
      for (let i = 0; i < hens.length; i++) {
        const [ox, oy, col, dir] = hens[i];
        const peck = Math.sin(t * 4.2 + i * 1.9) > 0.55 ? 1 : 0;
        const gx = cx + ox, gy = cy + oy;
        px(gx - 3, gy - 1, 7, 5, INK);
        px(gx - 2, gy, 5, 3, col);
        px(gx + (dir > 0 ? 2 : -4), gy - 3 + peck, 3, 3, col); // head
        px(gx + (dir > 0 ? 3 : -3), gy - 4 + peck, 2, 1, '#d93d32'); // red comb
        px(gx + (dir > 0 ? 5 : -5), gy - 2 + peck, 2, 1, '#f0a629'); // beak
        px(gx - 1, gy + 4, 1, 2, '#e38f24');
        px(gx + 1, gy + 4, 1, 2, '#e38f24');
      }
      break;
    }

    // 4. Lanterne sul sentiero — ornate wrought-iron village streetlamps
    case 'lanterne': {
      const pts = preview ? [[cx, cy + 4]] : [[84 * 2, 246 * 2], [136 * 2, 320 * 2], [160 * 2, 356 * 2]];
      for (let i = 0; i < pts.length; i++) {
        const [lx, ly] = pts[i];
        const flicker = 0.85 + 0.15 * Math.sin(t * 5.2 + i * 2.1);
        shadow(lx, ly + 2, 4, 2, 0.25);
        if (night) glow(lx, ly - 17, 22 * flicker, 'rgba(255, 218, 108, 0.58)');
        else glow(lx, ly - 17, 10, 'rgba(255, 232, 148, 0.26)');
        // Iron post & base
        px(lx - 2, ly - 2, 5, 3, INK);
        px(lx - 1, ly - 14, 3, 12, '#3a4a54');
        px(lx, ly - 14, 1, 12, '#627682');
        // Ornate bracket + lantern cage
        px(lx - 3, ly - 15, 7, 2, INK);
        px(lx - 3, ly - 21, 7, 7, INK);
        px(lx - 2, ly - 20, 5, 5, night ? '#fff3a8' : '#fae29c');
        px(lx - 1, ly - 19, 3, 3, '#ffffff');
        // Pointed iron cap
        px(lx - 4, ly - 22, 9, 2, '#2d3b45');
        px(lx - 2, ly - 24, 5, 2, '#2d3b45');
        px(lx, ly - 26, 1, 2, '#5a6e7a');
      }
      break;
    }

    // 5. Gregge sul prato — 4 adorable fluffy shaded sheep + wooden pasture fence post
    case 'pecorelle': {
      // Miniature rustic fence behind flock
      px(cx - 18, cy - 8, 36, 2, '#6e472b');
      px(cx - 18, cy - 4, 36, 2, '#8c5d3a');
      for (const fx of [-16, 0, 16]) {
        px(cx + fx, cy - 10, 3, 10, INK);
        px(cx + fx + 1, cy - 9, 1, 8, '#a6744c');
      }
      const sheep = [[-12, 3, 1], [0, -1, -1], [12, 4, 1], [-2, 8, 1]];
      for (let i = 0; i < sheep.length; i++) {
        const [ox, oy, dir] = sheep[i];
        const munch = Math.sin(t * 2.5 + i * 1.7) > 0.35 ? 1 : 0;
        const sx = cx + ox, sy = cy + oy;
        shadow(sx, sy + 5, 7, 2.5, 0.22);
        // Legs
        px(sx - 4, sy + 2, 2, 4, '#2b3238');
        px(sx + 2, sy + 2, 2, 4, '#2b3238');
        // Fluffy wool body
        px(sx - 6, sy - 4, 12, 8, INK);
        px(sx - 5, sy - 3, 10, 6, '#e8e0cf');
        px(sx - 4, sy - 4, 8, 4, '#fbf7ef');
        px(sx - 2, sy - 3, 5, 2, '#ffffff');
        // Head + ears
        const hx = sx + (dir > 0 ? 4 : -8);
        px(hx, sy - 2 + munch, 5, 5, INK);
        px(hx + 1, sy - 1 + munch, 3, 3, '#3c454d');
        px(hx + (dir > 0 ? 2 : 1), sy + munch, 1, 1, '#fff'); // tiny eye highlight
        px(hx + (dir > 0 ? 0 : 4), sy - 2 + munch, 2, 1, '#222'); // ear
      }
      break;
    }

    // 6. Arnie e api — 3 detailed Langstroth beehives + buzzing striped bees
    case 'api': {
      const hives = [[-11, 2], [0, -1], [11, 3]];
      for (let i = 0; i < hives.length; i++) {
        const [ox, oy] = hives[i];
        const hx = cx + ox, hy = cy + oy;
        shadow(hx, hy + 8, 6, 2.5, 0.22);
        // Stand legs
        px(hx - 4, hy + 5, 2, 3, '#5c3c24');
        px(hx + 2, hy + 5, 2, 3, '#5c3c24');
        // Stacked wooden brood boxes
        px(hx - 5, hy - 4, 10, 10, INK);
        px(hx - 4, hy - 3, 8, 8, '#ebb95b');
        px(hx - 4, hy - 3, 8, 2, '#f7d27c');
        px(hx - 4, hy, 8, 1, '#c48d37');
        px(hx - 4, hy + 3, 8, 1, '#c48d37');
        px(hx - 2, hy + 3, 4, 2, '#3d2514'); // entrance slot
        // Pitched terracotta roof
        px(hx - 6, hy - 6, 12, 3, INK);
        px(hx - 5, hy - 5, 10, 2, '#cc6243');
        px(hx - 3, hy - 6, 6, 1, '#e3805f');
      }
      // 6 animated striped bees orbiting the hives
      for (let b = 0; b < 6; b++) {
        const ang = t * 3.8 + b * 1.1;
        const bx = cx + Math.cos(ang) * 16 + Math.sin(ang * 2) * 3;
        const by = cy - 8 + Math.sin(ang * 1.7) * 5;
        px(bx - 1, by, 3, 2, '#f7d53b');
        px(bx, by, 1, 2, '#222');
        px(bx, by - 1, 2, 1, 'rgba(255,255,255,0.85)'); // wings
      }
      break;
    }

    // 7. Cane pastore — detailed trotting chestnut sheepdog with red collar & wagging tail
    case 'cane': {
      const phase = t * 1.4;
      const runX = preview ? Math.sin(phase) * 4 : Math.sin(phase) * 16;
      const dir = Math.cos(phase) >= 0 ? 1 : -1;
      const dx = cx + runX;
      const dy = cy + Math.round(Math.abs(Math.sin(t * 7)) * -2);
      const stride = Math.round(Math.sin(t * 11) * 2);
      shadow(dx, cy + 7, 10, 3, 0.24);
      // Animated paws
      px(dx - 5 + stride, dy + 3, 2, 5, '#6e4526');
      px(dx - 2 - stride, dy + 3, 2, 5, '#8f5d36');
      px(dx + 2 - stride, dy + 3, 2, 5, '#6e4526');
      px(dx + 5 + stride, dy + 3, 2, 5, '#8f5d36');
      // Body
      px(dx - 7, dy - 3, 14, 7, INK);
      px(dx - 6, dy - 2, 12, 5, '#b87a46');
      px(dx - 5, dy - 2, 10, 2, '#d99a5e');
      px(dx - 3, dy + 1, 6, 2, '#f5e4c8'); // cream belly
      // Wagging tail
      const wag = Math.round(Math.sin(t * 14) * 2);
      const tx = dx + (dir > 0 ? -9 : 7);
      px(tx, dy - 5 + wag, 3, 4, INK);
      px(tx + 1, dy - 4 + wag, 1, 2, '#d99a5e');
      // Red collar
      px(dx + (dir > 0 ? 4 : -6), dy - 3, 2, 5, '#d94136');
      // Head + snout + floppy ear
      const hx = dx + (dir > 0 ? 5 : -11);
      px(hx, dy - 8, 7, 7, INK);
      px(hx + 1, dy - 7, 5, 5, '#c7874e');
      px(hx + (dir > 0 ? 4 : 0), dy - 5, 3, 3, '#f5e4c8'); // muzzle
      px(hx + (dir > 0 ? 6 : 0), dy - 5, 1, 1, '#111'); // nose
      px(hx + (dir > 0 ? 4 : 2), dy - 6, 1, 1, '#111'); // eye
      px(hx + (dir > 0 ? 1 : 4), dy - 7, 2, 4, '#6e4526'); // floppy ear
      break;
    }

    // 8. Mulino a vento — detailed stone-and-timber alpine windmill with latticed rotating sails
    case 'mulino': {
      shadow(cx, cy + 12, 13, 4, 0.26);
      // Stone base + timber upper tower (tapered)
      px(cx - 8, cy + 1, 16, 11, INK);
      px(cx - 7, cy + 2, 14, 9, '#c9bda8');
      px(cx - 7, cy + 2, 6, 9, '#ded4c1');
      px(cx - 2, cy + 5, 4, 6, '#5e3820'); // arched wooden door
      px(cx - 1, cy + 4, 2, 1, '#5e3820');
      // Timber upper story
      px(cx - 7, cy - 9, 14, 11, INK);
      px(cx - 6, cy - 8, 12, 9, '#b8834d');
      px(cx - 6, cy - 8, 5, 9, '#d19b60');
      // Lit window
      px(cx - 2, cy - 5, 4, 4, INK);
      px(cx - 1, cy - 4, 2, 2, night ? '#ffe88a' : '#4a6e82');
      // Conical red-tiled roof cap
      px(cx - 8, cy - 11, 16, 3, INK);
      px(cx - 7, cy - 10, 14, 2, '#b84a35');
      px(cx - 5, cy - 14, 10, 3, '#cc5c43');
      px(cx - 2, cy - 16, 4, 2, '#e07255');
      // 4 detailed rotating latticed sails
      const hx = cx, hy = cy - 7;
      const ang = t * 1.15;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(ang);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        // Sail spar
        ctx.fillStyle = INK;
        ctx.fillRect(-1, -18, 2, 18);
        // Canvas sail panel with lattice rungs
        ctx.fillStyle = '#fbf7ef';
        ctx.fillRect(1, -17, 5, 13);
        ctx.fillStyle = '#d9ccb4';
        ctx.fillRect(1, -17, 5, 1);
        ctx.fillRect(1, -13, 5, 1);
        ctx.fillRect(1, -9, 5, 1);
        ctx.fillRect(1, -5, 5, 1);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1;
        ctx.strokeRect(1, -17, 5, 13);
      }
      ctx.restore();
      px(hx - 2, hy - 2, 4, 4, INK);
      px(hx - 1, hy - 1, 2, 2, '#f5ca63');
      break;
    }

    // 9. Trattore rosso — detailed vintage red tractor with smoke rings & treaded wheels
    case 'trattore': {
      const chug = Math.sin(t * 0.9) * (preview ? 3 : 8);
      const vib = Math.round(Math.sin(t * 18) * 0.6);
      const tx = cx + chug, ty = cy + vib;
      shadow(tx, cy + 9, 15, 4, 0.25);
      // Animated exhaust smoke puffs
      for (let p = 0; p < 3; p++) {
        const age = (t * 1.6 + p * 0.33) % 1;
        const sx = tx + 8 - age * 8, sy = ty - 11 - age * 10;
        const r = 2 + age * 2.5;
        ctx.fillStyle = `rgba(245, 243, 236, ${Math.max(0, 0.7 - age * 0.7)})`;
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      }
      // Exhaust stack
      px(tx + 7, ty - 11, 3, 7, INK);
      px(tx + 8, ty - 10, 1, 5, '#596a73');
      // Cab roof & frame
      px(tx - 10, ty - 11, 11, 3, INK);
      px(tx - 9, ty - 10, 9, 2, '#f5e9d3');
      px(tx - 9, ty - 8, 2, 6, INK);
      px(tx - 1, ty - 8, 2, 6, INK);
      // Steering wheel & seat
      px(tx - 6, ty - 4, 3, 2, '#477a43');
      px(tx - 2, ty - 6, 2, 2, INK);
      // Engine hood (bright crimson + specular highlight + grille)
      px(tx - 10, ty - 3, 22, 8, INK);
      px(tx - 9, ty - 2, 20, 6, '#cc3d2d');
      px(tx - 8, ty - 2, 18, 2, '#eb5b49');
      px(tx + 8, ty - 1, 3, 4, '#d9d3c5'); // silver grille
      px(tx + 11, ty - 2, 2, 2, night ? '#fff394' : '#f7d863'); // headlight
      if (night) glow(tx + 18, ty, 12, 'rgba(255, 240, 140, 0.4)');
      // Big treaded rear wheel
      px(tx - 11, ty - 1, 11, 11, INK);
      px(tx - 10, ty, 9, 9, '#2b353b');
      px(tx - 8, ty + 2, 5, 5, '#f5ca63'); // yellow rim
      px(tx - 6, ty + 4, 1, 1, INK);
      // Smaller front wheel
      px(tx + 5, ty + 3, 7, 7, INK);
      px(tx + 6, ty + 4, 5, 5, '#2b353b');
      px(tx + 7, ty + 5, 3, 3, '#f5ca63');
      break;
    }

    // 10. Serra di vetro — detailed Victorian glass greenhouse with plants inside
    case 'serra': {
      shadow(cx, cy + 10, 18, 4.5, 0.25);
      // Stone foundation plinth
      px(cx - 16, cy + 5, 32, 5, INK);
      px(cx - 15, cy + 6, 30, 3, '#b5a78f');
      px(cx - 15, cy + 6, 30, 1, '#d9ccb4');
      // Glass walls & pitched roof
      px(cx - 16, cy - 6, 32, 12, INK);
      px(cx - 15, cy - 5, 30, 10, night ? '#73d4ba' : '#a8e2eb');
      // Pitched roof trapezoid (narrow ridge at top, wide eaves at bottom)
      for (let dy = 0; dy < 7; dy++) {
        const hw = 4 + dy * 2;
        px(cx - hw - 1, cy - 12 + dy, hw * 2 + 2, 1, INK);
        px(cx - hw, cy - 12 + dy, hw * 2, 1, night ? '#94f0d8' : '#c9f2f7');
      }
      px(cx - 5, cy - 13, 10, 1, INK);
      px(cx - 4, cy - 12, 8, 1, '#eef7f8');
      // Roof iron ribs
      px(cx - 1, cy - 12, 2, 7, '#eef7f8');
      px(cx - 8, cy - 9, 1, 4, '#eef7f8');
      px(cx + 8, cy - 9, 1, 4, '#eef7f8');
      // Lush plants & red tomatoes visible inside!
      for (let gx = -12; gx <= 10; gx += 5) {
        px(cx + gx, cy, 4, 5, '#3b8c42');
        px(cx + gx + 1, cy - 1, 2, 3, '#63c458');
        px(cx + gx + 2, cy + 1, 1, 1, '#e0483a');
      }
      // Crisp white iron mullions & arched double door
      for (const mx of [-15, -8, -1, 1, 8, 14]) px(cx + mx, cy - 5, 1, 10, '#eef7f8');
      px(cx - 15, cy - 5, 30, 1, '#eef7f8');
      px(cx - 15, cy, 30, 1, 'rgba(238, 247, 248, 0.7)');
      // Diagonal glass shine
      px(cx - 6, cy - 10, 2, 2, '#ffffff');
      px(cx - 9, cy - 8, 2, 2, '#ffffff');
      px(cx + 4, cy - 10, 2, 2, '#ffffff');
      if (night) glow(cx, cy, 22, 'rgba(138, 245, 210, 0.35)');
      break;
    }

    // 11. Pannelli solari — twin gleaming photovoltaic arrays with sunlight sweep
    case 'pannelli': {
      const glint = Math.floor((t * 14) % 24);
      for (const ox of [-10, 10]) {
        const sx = cx + ox, sy = cy;
        shadow(sx, sy + 9, 10, 3, 0.25);
        // Steel mount pedestal
        px(sx - 2, sy + 4, 4, 5, INK);
        px(sx - 1, sy + 4, 2, 4, '#8fa3ad');
        px(sx - 5, sy + 8, 10, 2, '#5a6d78');
        // Angled solar panel frame
        px(sx - 9, sy - 7, 18, 12, INK);
        px(sx - 8, sy - 6, 16, 10, '#c8d6de');
        px(sx - 7, sy - 5, 14, 8, '#1e4a80');
        // Grid cells
        for (let gx = -4; gx <= 4; gx += 3) px(sx + gx, sy - 5, 1, 8, '#4e8ac4');
        px(sx - 7, sy - 1, 14, 1, '#4e8ac4');
        // Sweeping sun glint
        if (glint < 14) {
          px(sx - 7 + glint, sy - 5, 2, 8, 'rgba(190, 238, 255, 0.65)');
        }
        // Green status LED
        px(sx + 5, sy + 4, 2, 2, Math.sin(t * 4) > 0 ? '#5ce675' : '#2a753a');
      }
      break;
    }

    // 12. Sensori IoT nei campi — 3 wireless smart soil probes with pulsing cyan arcs
    case 'sensori': {
      const pts = preview ? [[cx, cy + 4]] : [[196 * 2, 322 * 2], [130 * 2, 388 * 2], [32 * 2, 434 * 2]];
      for (let i = 0; i < pts.length; i++) {
        const [sx, sy] = pts[i];
        shadow(sx, sy + 5, 5, 2, 0.22);
        // Metal stake + soil sensor tip
        px(sx - 1, sy - 6, 3, 12, INK);
        px(sx, sy - 5, 1, 10, '#9db1bd');
        // Sensor housing box
        px(sx - 4, sy - 11, 9, 6, INK);
        px(sx - 3, sy - 10, 7, 4, '#eef4f5');
        px(sx - 2, sy - 9, 3, 2, '#3d8fa3'); // tiny screen
        px(sx + 2, sy - 9, 2, 2, Math.sin(t * 5 + i) > 0 ? '#5ce675' : '#2e6e3c');
        // Mini solar cap & antenna
        px(sx - 5, sy - 13, 11, 2, '#224f82');
        px(sx, sy - 17, 1, 4, INK);
        px(sx - 1, sy - 18, 3, 2, '#5ce6f5');
        // Expanding wireless radio wave arcs
        const wave = (t * 1.4 + i * 0.35) % 1;
        ctx.strokeStyle = `rgba(92, 230, 245, ${0.9 * (1 - wave)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy - 17, 4 + wave * 12, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
      break;
    }

    // 13. Drone agricolo — detailed sleek quadcopter with blurred rotors & green NDVI scan cone
    case 'drone': {
      const ox = Math.sin(t * 1.1) * (preview ? 6 : 18);
      const oy = Math.cos(t * 2.2) * (preview ? 2.5 : 4.5);
      const dx = cx + ox, dy = cy + oy;
      // Ground shadow far below
      if (!preview) shadow(dx, dy + 22, 10, 3, 0.18);
      // Sweeping emerald NDVI scan cone
      const scan = Math.sin(t * 3.5) * 3;
      ctx.fillStyle = night ? 'rgba(92, 240, 145, 0.32)' : 'rgba(92, 230, 130, 0.24)';
      ctx.beginPath();
      ctx.moveTo(dx - 3, dy + 4);
      ctx.lineTo(dx + 3, dy + 4);
      ctx.lineTo(dx + 14 + scan, dy + 22);
      ctx.lineTo(dx - 14 + scan, dy + 22);
      ctx.closePath();
      ctx.fill();
      // Carbon arms
      px(dx - 13, dy - 1, 26, 3, INK);
      px(dx - 12, dy, 24, 1, '#586e7a');
      // 4 spinning rotor blurs
      const rotW = (Math.floor(t * 28) % 2 === 0) ? 9 : 6;
      for (const rx of [-12, 12]) {
        px(dx + rx - 1, dy - 4, 3, 4, INK);
        px(dx + rx - rotW / 2, dy - 5, rotW, 2, 'rgba(230, 248, 255, 0.92)');
        px(dx + rx - 1, dy - 5, 2, 1, '#5ce6f5');
      }
      // Sleek white-and-teal chassis + optical camera pod
      px(dx - 7, dy - 4, 14, 7, INK);
      px(dx - 6, dy - 3, 12, 5, '#f2f7f8');
      px(dx - 4, dy - 2, 8, 2, '#3d8fa3');
      px(dx - 2, dy + 2, 4, 4, INK);
      px(dx - 1, dy + 3, 2, 2, '#5ce675'); // scanner lens
      // Red/green nav LEDs
      px(dx - 13, dy + 1, 2, 2, '#ff4d4d');
      px(dx + 11, dy + 1, 2, 2, '#5ce675');
      break;
    }

    // 14. Rover raccoglitore — detailed autonomous tracked rover with stereo eyes & picking arm
    case 'robot_campo': {
      const patrol = Math.sin(t * 0.8) * (preview ? 4 : 11);
      const rx = cx + patrol, ry = cy;
      shadow(rx, ry + 10, 14, 3.5, 0.25);
      // Robotic picking arm on right
      const armBob = Math.round(Math.sin(t * 3.5) * 1.5);
      px(rx + 8, ry - 4, 5, 3, INK);
      px(rx + 11, ry - 8 + armBob, 3, 6, INK);
      px(rx + 12, ry - 7 + armBob, 1, 4, '#d9b159');
      px(rx + 13, ry - 9 + armBob, 3, 3, '#e05843'); // gripper claw
      // Articulated head with twin glowing cyan camera eyes
      px(rx - 5, ry - 11, 10, 6, INK);
      px(rx - 4, ry - 10, 8, 4, '#243540');
      px(rx - 3, ry - 9, 2, 2, '#6ee8ff');
      px(rx + 1, ry - 9, 2, 2, '#6ee8ff');
      // Blinking antenna
      px(rx, ry - 15, 1, 4, INK);
      px(rx - 1, ry - 16, 3, 2, Math.sin(t * 6) > 0 ? '#5ce675' : '#2a753a');
      // Solar-topped chassis
      px(rx - 10, ry - 5, 20, 10, INK);
      px(rx - 9, ry - 4, 18, 8, '#e8eef0');
      px(rx - 8, ry - 3, 16, 2, '#2d5c94'); // solar strip
      px(rx - 7, ry, 14, 3, '#f0a835'); // safety stripe
      // Heavy caterpillar treads
      px(rx - 12, ry + 4, 24, 6, INK);
      px(rx - 11, ry + 5, 22, 4, '#36444d');
      for (let wx = -9; wx <= 9; wx += 4) {
        px(rx + wx, ry + 6, 2, 2, (Math.floor(t * 10 + wx) % 2 === 0) ? '#8fa3ad' : '#586a75');
      }
      break;
    }

    // 15. Turbina eolica — tall sleek white wind turbine with 3 long smoothly rotating blades
    case 'eolico': {
      const baseY = cy + (preview ? 18 : 16);
      const topY = cy - (preview ? 6 : 22);
      const h = baseY - topY;
      shadow(cx, baseY + 1, 8, 2.5, 0.22);
      // Tapered white tower with shaded edge
      for (let i = 0; i < h; i++) {
        const w = Math.max(3, Math.round(6 - (i / h) * 3));
        const x0 = cx - Math.floor(w / 2);
        px(x0 - 1, baseY - i, w + 2, 1, INK);
        px(x0, baseY - i, w, 1, '#f5f8fa');
        px(x0 + w - 1, baseY - i, 1, 1, '#c8d6de');
      }
      // Nacelle + red aviation beacon
      px(cx - 4, topY - 3, 9, 5, INK);
      px(cx - 3, topY - 2, 7, 3, '#ffffff');
      px(cx + 2, topY - 4, 2, 2, Math.sin(t * 4) > 0 ? '#ff4a4a' : '#7a1f1f');
      // 3 aerodynamic sweeping blades
      const bLen = preview ? 15 : 22;
      const ang = t * 1.9;
      ctx.save();
      ctx.translate(cx, topY);
      ctx.rotate(ang);
      for (let i = 0; i < 3; i++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.lineTo(2, 0);
        ctx.lineTo(0.8, -bLen);
        ctx.lineTo(-0.8, -bLen);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-1, -1);
        ctx.lineTo(1, -1);
        ctx.lineTo(0.4, -(bLen - 1));
        ctx.lineTo(-0.4, -(bLen - 1));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      px(cx - 2, topY - 2, 4, 4, INK);
      px(cx - 1, topY - 1, 2, 2, '#d6e3eb');
      break;
    }

    // 16. Trattore levitante — futuristic white & neon-cyan anti-gravity hover-tractor
    case 'trattore_futuro': {
      const glide = Math.sin(t * 1.1) * (preview ? 4 : 12);
      const hov = Math.sin(t * 4.5) * 2;
      const hx = cx + glide, hy = cy + hov;
      // Glowing cyan anti-gravity pools on ground
      glow(hx - 8, cy + 11, 10, 'rgba(92, 235, 255, 0.55)');
      glow(hx + 8, cy + 11, 10, 'rgba(92, 235, 255, 0.55)');
      // Thruster plasma beams
      for (const ox of [-9, 9]) {
        px(hx + ox - 3, hy + 5, 6, 3, INK);
        px(hx + ox - 2, hy + 6, 4, 2, '#5ceeff');
        px(hx + ox - 1, hy + 8, 2, 3, 'rgba(180, 252, 255, 0.85)');
      }
      // Sleek curved cockpit dome
      px(hx - 10, hy - 10, 14, 7, INK);
      px(hx - 9, hy - 9, 12, 5, '#1d5269');
      px(hx - 8, hy - 8, 10, 3, '#68e8fa');
      px(hx - 7, hy - 8, 5, 1, '#e8fcff'); // glass highlight
      // Futuristic white & titanium hull
      px(hx - 14, hy - 4, 28, 10, INK);
      px(hx - 13, hy - 3, 26, 8, '#f0f7fa');
      px(hx - 12, hy - 3, 24, 2, '#ffffff');
      px(hx - 11, hy + 1, 22, 3, '#3896b3'); // neon trim
      px(hx + 11, hy - 1, 3, 2, '#fff5a3'); // laser headlight
      px(hx - 13, hy + 2, 4, 2, '#ff6859'); // rear tail light
      break;
    }

    // 17. Sciame di droni IA — 5 micro-droni in coordinated formation with mesh-network beams
    case 'sciame_droni': {
      const form = [[-16, -6], [0, -11], [16, -5], [-9, 5], [10, 6]];
      const pts = form.map(([ox, oy], i) => [
        cx + ox + Math.sin(t * 1.9 + i * 0.9) * (preview ? 2.5 : 5),
        cy + oy + Math.cos(t * 2.4 + i * 1.2) * (preview ? 2 : 3.5),
      ]);
      // Mesh-network communication beams connecting the swarm
      ctx.strokeStyle = night ? 'rgba(110, 240, 255, 0.55)' : 'rgba(80, 215, 240, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const [a, b] of [[0, 1], [1, 2], [0, 3], [3, 4], [4, 2], [1, 3], [1, 4]]) {
        ctx.moveTo(pts[a][0], pts[a][1]);
        ctx.lineTo(pts[b][0], pts[b][1]);
      }
      ctx.stroke();
      // Draw each sleek micro-drone
      for (let i = 0; i < pts.length; i++) {
        const [dx, dy] = pts[i];
        px(dx - 5, dy - 1, 10, 2, INK);
        px(dx - 4, dy - 3, 3, 1, 'rgba(235, 250, 255, 0.9)');
        px(dx + 1, dy - 3, 3, 1, 'rgba(235, 250, 255, 0.9)');
        px(dx - 3, dy - 2, 6, 4, INK);
        px(dx - 2, dy - 1, 4, 2, '#ffffff');
        px(dx - 1, dy - 1, 2, 2, i % 2 === 0 ? '#5ceeff' : '#6ef596');
      }
      break;
    }

    // 18. Cupola idroponica — gleaming geodesic glass dome with glowing vertical plant towers
    case 'cupola': {
      shadow(cx, cy + 11, 20, 5, 0.26);
      const pulse = 0.78 + 0.22 * Math.sin(t * 2.8);
      if (night) glow(cx, cy - 2, 28 * pulse, 'rgba(110, 245, 225, 0.45)');
      // Brushed steel base ring
      px(cx - 18, cy + 5, 36, 6, INK);
      px(cx - 17, cy + 6, 34, 4, '#8fa3ad');
      px(cx - 17, cy + 6, 34, 1, '#d6e4eb');
      // Dome glass silhouette
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy + 5, 17, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = night ? '#358c9c' : '#7ddae8';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.clip();
      // Glowing vertical hydroponic plant towers inside the dome!
      for (const tx of [-9, 0, 9]) {
        px(cx + tx - 2, cy - 9, 4, 14, '#e6f5f7');
        for (let ty = -7; ty <= 2; ty += 3) {
          px(cx + tx - 3, cy + ty, 6, 2, '#4ce072');
          px(cx + tx - 2, cy + ty - 1, 4, 1, '#e68aff'); // LED grow strip
        }
      }
      // Geodesic glass facet ribs
      ctx.strokeStyle = 'rgba(235, 252, 255, 0.72)';
      ctx.lineWidth = 1;
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
        ctx.beginPath();
        ctx.moveTo(cx + Math.sin(a) * 17, cy + 5);
        ctx.lineTo(cx, cy - 12);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(cx - 17, cy - 1); ctx.lineTo(cx + 17, cy - 1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 13, cy - 6); ctx.lineTo(cx + 13, cy - 6); ctx.stroke();
      ctx.restore();
      // Airlock entrance arch
      px(cx - 4, cy + 2, 8, 9, INK);
      px(cx - 3, cy + 3, 6, 7, '#dce8ed');
      px(cx - 2, cy + 4, 4, 5, '#42768c');
      break;
    }

    // 19. Dirigibile solare — majestic detailed golden solar airship with gondola & fins
    case 'dirigibile': {
      const drift = preview ? Math.sin(t * 0.9) * 3 : Math.sin(t * 0.35) * 44;
      const bob = Math.sin(t * 1.8) * (preview ? 1.5 : 3);
      const dx = cx + drift, dy = cy + bob;
      // Crimson tail fins
      px(dx - 23, dy - 9, 8, 18, INK);
      px(dx - 22, dy - 8, 6, 16, '#cc4335');
      px(dx - 21, dy - 7, 4, 4, '#eb6554');
      // Spinning rear propeller
      const propH = (Math.floor(t * 24) % 2 === 0) ? 8 : 4;
      px(dx - 25, dy - propH / 2, 2, propH, '#eef7fa');
      // Sleek elliptical golden hull
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(dx, dy, 21, 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f5c756';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.clip();
      // Photovoltaic sapphire solar cells along the upper hull
      px(dx - 16, dy - 10, 32, 6, '#1f4e8c');
      for (let sx = -12; sx <= 12; sx += 4) px(dx + sx, dy - 10, 1, 6, '#5ca2e6');
      // Cream & crimson racing stripe
      px(dx - 22, dy - 2, 44, 3, '#fff6d6');
      px(dx - 22, dy + 2, 44, 2, '#d4513d');
      // Shaded golden underside
      px(dx - 22, dy + 5, 44, 6, '#c9932e');
      ctx.restore();
      // Brass nose cone
      px(dx + 19, dy - 2, 4, 4, INK);
      px(dx + 20, dy - 1, 2, 2, '#fff2b0');
      // Suspended panoramic glass gondola
      px(dx - 5, dy + 9, 1, 3, INK);
      px(dx + 4, dy + 9, 1, 3, INK);
      px(dx - 8, dy + 11, 16, 6, INK);
      px(dx - 7, dy + 12, 14, 4, '#4e626e');
      for (const wx of [-5, -1, 3]) px(dx + wx, dy + 13, 3, 2, night ? '#ffe985' : '#80e8fa');
      if (night) glow(dx, dy + 14, 16, 'rgba(255, 224, 118, 0.42)');
      break;
    }

    // 20. Stazione orbitale FattorIA — gold-foil orbital station with aurora beam & solar wings
    case 'satellite': {
      const drift = preview ? 0 : Math.sin(t * 0.25) * 34;
      const bob = Math.sin(t * 1.4) * (preview ? 1.5 : 2.5);
      const dx = cx + drift, dy = cy + bob;
      // Shimmering vertical aurora scan beam down onto the mountains
      const beamH = preview ? 20 : 88;
      const pulse = 0.25 + 0.16 * Math.sin(t * 2.5);
      const grad = ctx.createLinearGradient(dx, dy + 6, dx, dy + 6 + beamH);
      grad.addColorStop(0, `rgba(110, 245, 255, ${pulse + 0.18})`);
      grad.addColorStop(0.5, `rgba(115, 245, 160, ${pulse})`);
      grad.addColorStop(1, 'rgba(115, 245, 160, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(dx - 5, dy + 6);
      ctx.lineTo(dx + 5, dy + 6);
      ctx.lineTo(dx + (preview ? 10 : 18), dy + 6 + beamH);
      ctx.lineTo(dx - (preview ? 10 : 18), dy + 6 + beamH);
      ctx.closePath();
      ctx.fill();
      // Golden truss boom
      px(dx - 26, dy - 1, 52, 3, INK);
      px(dx - 25, dy, 50, 1, '#f5ca63');
      // Twin massive segmented sapphire solar array wings
      for (const wx of [-26, 10]) {
        px(dx + wx, dy - 7, 16, 14, INK);
        px(dx + wx + 1, dy - 6, 14, 12, '#1e4e8f');
        for (let gx = 4; gx < 14; gx += 4) px(dx + wx + gx, dy - 6, 1, 12, '#5ca8f0');
        px(dx + wx + 1, dy - 2, 14, 1, '#5ca8f0');
        px(dx + wx + 1, dy + 2, 14, 1, '#5ca8f0');
      }
      // Central gold-foil octagonal core + glowing cyan observation dome
      px(dx - 8, dy - 8, 16, 16, INK);
      px(dx - 7, dy - 7, 14, 14, '#f5ca63');
      px(dx - 6, dy - 6, 12, 4, '#fff2b3');
      px(dx - 5, dy - 4, 10, 8, INK);
      px(dx - 4, dy - 3, 8, 6, '#5ceeff');
      px(dx - 3, dy - 2, 4, 2, '#e6fcff');
      // Top radar dish + blinking beacons
      px(dx - 4, dy - 12, 8, 3, '#d6e3eb');
      px(dx - 1, dy - 14, 2, 3, INK);
      px(dx - 1, dy - 15, 2, 2, Math.sin(t * 6) > 0 ? '#ff594d' : '#7a1f1a');
      px(dx - 2, dy + 8, 4, 3, '#5ce675');
      break;
    }

    // ---- Special Station Milestones ----
    case 'statua_piazza': {
      shadow(cx, cy + 10, 14, 4, 0.24);
      // Stone fountain basin & sparkling water!
      px(cx - 13, cy + 2, 26, 8, INK);
      px(cx - 12, cy + 3, 24, 6, '#b8c2c6');
      px(cx - 11, cy + 2, 22, 3, '#5ca8e0');
      px(cx - 4, cy - 10, 8, 13, INK);
      px(cx - 3, cy - 9, 6, 11, '#d6dee2');
      px(cx - 7, cy - 5, 14, 3, '#b8c2c6');
      // Animated water arcs
      const sp = (t * 3) % 1;
      for (const s of [-1, 1]) {
        px(cx + s * (3 + sp * 6), cy - 11 + sp * 11, 2, 2, '#9ce8ff');
        px(cx + s * (2 + ((sp + 0.5) % 1) * 7), cy - 11 + ((sp + 0.5) % 1) * 11, 2, 2, '#ffffff');
      }
      px(cx - 1, cy - 14 - Math.round(Math.sin(t * 8)), 2, 4, '#9ce8ff');
      break;
    }

    case 'bilancia_oro': {
      shadow(cx, cy + 12, 11, 3.5, 0.26);
      // Gleaming golden grain silo with dome & spinning weathervane
      px(cx - 9, cy - 12, 18, 24, INK);
      px(cx - 8, cy - 11, 16, 22, '#e6b23c');
      px(cx - 6, cy - 11, 5, 22, '#ffe88c');
      px(cx + 4, cy - 11, 4, 22, '#b88220');
      px(cx - 8, cy - 3, 16, 2, '#a37118');
      px(cx - 8, cy + 4, 16, 2, '#a37118');
      // Dome roof
      px(cx - 7, cy - 16, 14, 5, INK);
      px(cx - 6, cy - 15, 12, 4, '#f5ca63');
      px(cx - 4, cy - 18, 8, 3, '#fff0a8');
      // Spinning weathervane
      const vw = Math.max(2, Math.round(Math.abs(Math.cos(t * 2.5)) * 8));
      px(cx, cy - 23, 1, 6, INK);
      px(cx - vw / 2, cy - 22, vw, 2, '#d94832');
      break;
    }

    case 'mulino_smist': {
      shadow(cx, cy + 11, 15, 4, 0.24);
      // Timber alpine watermill + animated rotating paddle wheel
      px(cx - 12, cy - 10, 18, 20, INK);
      px(cx - 11, cy - 9, 16, 18, '#c99b68');
      px(cx - 14, cy - 15, 22, 6, INK);
      px(cx - 13, cy - 14, 20, 4, '#8f3f2e');
      px(cx - 6, cy - 4, 6, 6, night ? '#fce07c' : '#85c4e2');
      // Rotating wheel on right side
      const wx = cx + 9, wy = cy + 3;
      px(wx - 6, wy - 6, 12, 12, INK);
      px(wx - 5, wy - 5, 10, 10, '#6b472b');
      const ang = t * 2.4;
      for (let i = 0; i < 4; i++) {
        const a = ang + (i * Math.PI) / 2;
        px(wx + Math.cos(a) * 5 - 1, wy + Math.sin(a) * 5 - 1, 3, 3, '#e5b869');
      }
      px(wx - 6, wy + 5, 13, 3, '#5ca8e0');
      break;
    }

    case 'mongolfiera': {
      const bob = Math.sin(t * 1.5) * (preview ? 2 : 5);
      const drift = preview ? 0 : Math.cos(t * 0.45) * 14;
      const bx = cx + drift, by = cy + bob;
      // Colorful striped hot-air balloon!
      px(bx - 10, by - 16, 20, 16, INK);
      px(bx - 8, by - 19, 16, 21, INK);
      px(bx - 9, by - 15, 18, 14, '#e04838');
      px(bx - 7, by - 18, 14, 19, '#e04838');
      px(bx - 4, by - 18, 8, 19, '#f5ca63');
      px(bx - 1, by - 18, 2, 19, '#4c9ec4');
      // Ropes + wicker basket + little burner flame
      px(bx - 3, by + 2, 1, 5, '#5c3c24');
      px(bx + 2, by + 2, 1, 5, '#5c3c24');
      if (Math.sin(t * 5) > 0.2) px(bx - 1, by + 2, 2, 2, '#fff08a');
      px(bx - 4, by + 6, 8, 6, INK);
      px(bx - 3, by + 7, 6, 4, '#b88246');
      break;
    }

    case 'torre_robot': {
      shadow(cx, cy + 12, 10, 3.5, 0.26);
      // Rotating golden searchlight cone from top!
      const sweep = Math.sin(t * 1.6) * 20;
      ctx.fillStyle = night ? 'rgba(255, 232, 120, 0.34)' : 'rgba(255, 232, 120, 0.22)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 17);
      ctx.lineTo(cx + sweep - 12, cy + 12);
      ctx.lineTo(cx + sweep + 12, cy + 12);
      ctx.closePath();
      ctx.fill();
      // Stone watchtower + lantern cupola
      px(cx - 6, cy - 14, 12, 26, INK);
      px(cx - 5, cy - 13, 10, 24, '#9aa7b0');
      px(cx - 5, cy - 13, 4, 24, '#c2cdd4');
      px(cx - 7, cy - 20, 14, 7, INK);
      px(cx - 5, cy - 19, 10, 5, '#ffe678');
      px(cx - 8, cy - 23, 16, 4, '#7a3326');
      break;
    }

    case 'osservatorio': {
      shadow(cx, cy + 10, 14, 4, 0.26);
      // Shimmering starlight beam up into the sky!
      const pulse = 0.20 + 0.12 * Math.sin(t * 3);
      ctx.fillStyle = `rgba(140, 225, 255, ${pulse})`;
      ctx.beginPath();
      ctx.moveTo(cx + 3, cy - 14);
      ctx.lineTo(cx + 16, cy - 34);
      ctx.lineTo(cx + 24, cy - 28);
      ctx.closePath();
      ctx.fill();
      // Stone cylindrical base + gleaming brass dome + telescope barrel!
      px(cx - 12, cy - 4, 24, 14, INK);
      px(cx - 11, cy - 3, 22, 12, '#d8d2c5');
      px(cx - 3, cy + 2, 6, 7, '#5c3c24');
      px(cx - 11, cy - 15, 22, 12, INK);
      px(cx - 10, cy - 14, 20, 10, '#d8a443');
      px(cx - 7, cy - 17, 14, 4, '#f5ca63');
      px(cx + 2, cy - 17, 9, 4, INK);
      px(cx + 3, cy - 16, 7, 2, '#9ce8ff');
      break;
    }

    default:
      break;
  }
}

// Render a crisp 88x60 (2x) preview of a valley item inside a shop card or ranking badge.
export function drawValleyPreview(canvas, id, t = 0) {
  if (!canvas) return;
  const W = 88, H = 60;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);
  const sky = id === 'dirigibile' || id === 'satellite' || id === 'drone' || id === 'sciame_droni' || id === 'mongolfiera';
  const river = id === 'anatre' || id === 'mulino_smist';
  ctx.fillStyle = sky ? '#86bdd9' : river ? '#4e8bc4' : '#79b35d';
  ctx.fillRect(0, 0, W, H);
  // Subtle horizon/ground accent inside preview
  if (!sky && !river) {
    ctx.fillStyle = '#689e4e';
    ctx.fillRect(0, H - 14, W, 14);
  }
  const cyOff = sky ? 1 : id === 'eolico' || id === 'bilancia_oro' || id === 'torre_robot' ? 4 : id === 'lanterne' ? 8 : 3;
  drawValleyItem(ctx, id, Math.round(W / 2), Math.round(H / 2) + cyOff, t, false, true);
}

// Render all owned valley items at crisp 2x resolution onto the live 520x934 map overlay canvas!
export function drawValleyOverlay(canvas, ownedIds, t = 0, night = false) {
  if (!canvas) return;
  const W = 520, H = 934;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);
  if (!ownedIds || !ownedIds.length) return;
  const owned = new Set(ownedIds);
  for (const it of VALLEY_ITEMS) {
    if (owned.has(it.id)) drawValleyItem(ctx, it.id, it.x * 2, it.y * 2, t, night, false);
  }
}
