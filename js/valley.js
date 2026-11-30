// "La mia valle" — 20 unlockable pixel-art farm decorations, smart agri-tech,
// futuristic machines, and unaffordable dream monuments rendered live onto the valley map!
// Coordinates use the map image's native 260 x 467 pixel grid so every item scales crisply.

export const VALLEY_ITEMS = [
  // ---- Tier 1: Cozy farm life (15 - 120) ----
  {
    id: 'girasoli', name: 'Campo di girasoli', cost: 15, tier: 'Fattoria',
    desc: 'Una distesa di girasoli dorati che dondolano al sole nella valle.',
    x: 34, y: 428,
  },
  {
    id: 'anatre', name: 'Anatre nel fiume', cost: 25, tier: 'Fattoria',
    desc: 'Tre anatroccoli che nuotano felici lungo il torrente del Matese.',
    x: 108, y: 392,
  },
  {
    id: 'galline', name: 'Pollaio all\'aperto', cost: 40, tier: 'Fattoria',
    desc: 'Galline curiose che razzolano vicino alla stazione di pesatura.',
    x: 36, y: 344,
  },
  {
    id: 'lanterne', name: 'Lanterne sul sentiero', cost: 60, tier: 'Fattoria',
    desc: 'Lampioni in legno lungo i sentieri: di notte illuminano tutta la valle!',
    x: 148, y: 326,
  },
  {
    id: 'pecorelle', name: 'Gregge sul colle', cost: 85, tier: 'Fattoria',
    desc: 'Un piccolo gregge di pecore soffici che pascola vicino alle colline.',
    x: 36, y: 218,
  },
  {
    id: 'api', name: 'Arnie e api', cost: 120, tier: 'Fattoria',
    desc: 'Arnie in legno con api laboriose che impollinano il frutteto.',
    x: 226, y: 396,
  },

  // ---- Tier 2: Classic farm landmarks (160 - 420) ----
  {
    id: 'cane', name: 'Cane pastore', cost: 160, tier: 'Campagna',
    desc: 'Un fedele cane da fattoria che corre su e giù lungo il sentiero del ponte.',
    x: 154, y: 334,
  },
  {
    id: 'mulino', name: 'Mulino a vento', cost: 220, tier: 'Campagna',
    desc: 'Un mulino alpino in legno con le pale che girano nella brezza.',
    x: 34, y: 184,
  },
  {
    id: 'trattore', name: 'Trattore rosso', cost: 300, tier: 'Campagna',
    desc: 'Un trattore d\'epoca sbuffante che percorre i campi della valle.',
    x: 196, y: 348,
  },
  {
    id: 'serra', name: 'Serra di vetro', cost: 420, tier: 'Campagna',
    desc: 'Una serra luminosa per coltivare primizie in ogni stagione.',
    x: 72, y: 432,
  },

  // ---- Tier 3: Modern smart agri-tech (550 - 1500) ----
  {
    id: 'pannelli', name: 'Pannelli solari', cost: 550, tier: 'Agri-Tech',
    desc: 'Energia pulita dal sole del Matese per alimentare tutte le stazioni IA.',
    x: 222, y: 204,
  },
  {
    id: 'sensori', name: 'Sensori IoT nei campi', cost: 720, tier: 'Agri-Tech',
    desc: 'Sonde wireless che misurano umidità e suolo con impulsi luminosi.',
    x: 186, y: 306,
  },
  {
    id: 'drone', name: 'Drone agricolo', cost: 950, tier: 'Agri-Tech',
    desc: 'Un quadricottero autonomo che sorvola i campi con scanner verde.',
    x: 186, y: 246,
  },
  {
    id: 'robot_campo', name: 'Rover raccoglitore', cost: 1200, tier: 'Agri-Tech',
    desc: 'Un piccolo rover cingolato che ispeziona gli orti in autonomia.',
    x: 54, y: 392,
  },
  {
    id: 'eolico', name: 'Turbina eolica', cost: 1500, tier: 'Agri-Tech',
    desc: 'Una grande pala eolica moderna che sfrutta il vento dei monti.',
    x: 64, y: 162,
  },

  // ---- Tier 4: Futuristic agri-tech (2000 - 3800) ----
  {
    id: 'trattore_futuro', name: 'Trattore levitante', cost: 2000, tier: 'Futuro',
    desc: 'Trattore antigravità a propulsori ciano: ara i campi senza toccare terra!',
    x: 186, y: 376,
  },
  {
    id: 'sciame_droni', name: 'Sciame di droni IA', cost: 2800, tier: 'Futuro',
    desc: 'Quattro micro-droni coordinati che pattugliano la valle in formazione.',
    x: 126, y: 248,
  },
  {
    id: 'cupola', name: 'Cupola idroponica', cost: 3800, tier: 'Futuro',
    desc: 'Una cupola geodetica futuristica con coltivazioni verticali luminose.',
    x: 150, y: 420,
  },

  // ---- Tier 5: Super fancy / practically unaffordable! (6500 - 12000) ----
  {
    id: 'dirigibile', name: 'Dirigibile solare', cost: 6500, tier: 'Leggenda',
    desc: 'Un maestoso dirigibile dorato che solca i cieli sopra le vette del Matese.',
    x: 132, y: 92,
  },
  {
    id: 'satellite', name: 'Stazione orbitale FattorIA', cost: 12000, tier: 'Leggenda',
    desc: 'Un satellite agricolo dorato in orbita che proietta un\'aurora sui raccolti!',
    x: 130, y: 34,
  },
];

export const VALLEY_IDS = new Set(VALLEY_ITEMS.map((it) => it.id));

// Draw a single valley item at pixel coordinates (cx, cy) on a 260x467 pixel canvas (or centered on a preview canvas).
// `t` is elapsed time in seconds; `night` boosts glow effects at dusk/night!
export function drawValleyItem(ctx, id, cx, cy, t = 0, night = false, preview = false) {
  const px = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(cx + x), Math.round(cy + y), Math.round(w), Math.round(h));
  };

  switch (id) {
    case 'girasoli': {
      const sway = Math.round(Math.sin(t * 2.4));
      const pts = preview ? [[-7, 4], [0, 2], [7, 5]] : [[-9, 3], [-3, 6], [4, 2], [10, 5], [0, -2]];
      for (const [ox, oy] of pts) {
        px(ox, oy + 1, 1, 5, '#467a34');
        px(ox - 1, oy + 3, 1, 1, '#6aa648');
        px(ox + 1, oy + 4, 1, 1, '#6aa648');
        px(ox - 2 + sway, oy - 2, 5, 4, '#f5c43d');
        px(ox - 1 + sway, oy - 3, 3, 6, '#f5c43d');
        px(ox - 1 + sway, oy - 1, 3, 2, '#5e381e');
      }
      break;
    }

    case 'anatre': {
      const bob = Math.round(Math.sin(t * 3));
      const drift = preview ? 0 : Math.sin(t * 0.7) * 5;
      const dx = Math.round(drift);
      for (const [ox, oy, c] of [[dx - 4, -2, '#f5ca63'], [dx + 3, 3, '#fbf7ef'], [dx - 1, 6, '#f5ca63']]) {
        px(ox - 3, oy + 2, 7, 1, 'rgba(255,255,255,0.6)');
        px(ox - 2, oy + bob, 5, 2, c);
        px(ox + 1, oy - 2 + bob, 2, 2, c);
        px(ox + 3, oy - 1 + bob, 1, 1, '#e8893a');
        px(ox + 2, oy - 2 + bob, 1, 1, '#22313a');
      }
      break;
    }

    case 'galline': {
      const peck = Math.sin(t * 4.2) > 0.45 ? 1 : 0;
      const pts = preview ? [[-6, 3], [2, 1], [8, 5]] : [[-8, 2], [1, -3], [8, 4], [-2, 6]];
      for (let i = 0; i < pts.length; i++) {
        const [ox, oy] = pts[i];
        const p = i % 2 === 0 ? peck : 1 - peck;
        px(ox - 2, oy, 4, 3, '#fbf7ef');
        px(ox - 1, oy + 1, 2, 1, '#d9cfc0');
        px(ox + 2, oy - 1 + p, 2, 2, '#fbf7ef');
        px(ox + 2, oy - 2 + p, 1, 1, '#d9502b');
        px(ox + 4, oy + p, 1, 1, '#f5ca63');
        px(ox - 1, oy + 3, 1, 1, '#e0913f');
        px(ox + 1, oy + 3, 1, 1, '#e0913f');
      }
      break;
    }

    case 'lanterne': {
      const locs = preview ? [[0, 3]] : [[0, 0], [-58, -74], [-64, -36], [22, 46]];
      const pulse = 0.25 + 0.1 * Math.sin(t * 3.5);
      for (const [ox, oy] of locs) {
        if (night || preview) {
          ctx.fillStyle = `rgba(255, 218, 108, ${night ? pulse + 0.18 : 0.25})`;
          ctx.fillRect(Math.round(cx + ox - 5), Math.round(cy + oy - 11), 11, 11);
        }
        px(ox, oy - 6, 1, 8, '#4a311e');
        px(ox - 1, oy + 1, 3, 1, '#3a2416');
        px(ox - 1, oy - 8, 3, 3, '#22313a');
        px(ox, oy - 7, 1, 2, '#ffe078');
        px(ox - 1, oy - 9, 3, 1, '#3a4850');
      }
      break;
    }

    case 'pecorelle': {
      const pts = preview ? [[-6, 3], [5, 1]] : [[-9, 3], [2, -2], [11, 4]];
      for (let i = 0; i < pts.length; i++) {
        const [ox, oy] = pts[i];
        const hop = Math.round(Math.sin(t * 1.8 + i * 2) * 0.6);
        px(ox - 3, oy + 2, 1, 2, '#22313a');
        px(ox + 1, oy + 2, 1, 2, '#22313a');
        px(ox - 4, oy - 2 + hop, 7, 5, '#fbf7ef');
        px(ox - 3, oy - 3 + hop, 5, 1, '#ffffff');
        px(ox + 2, oy - 1 + hop, 3, 3, '#22313a');
        px(ox + 4, oy - 1 + hop, 1, 1, '#fbf7ef');
      }
      break;
    }

    case 'api': {
      // Two cozy wooden beehives + buzzing bees
      for (const [ox, oy] of (preview ? [[-4, 4], [4, 5]] : [[-5, 2], [4, 5]])) {
        px(ox - 3, oy - 4, 6, 7, '#d8a443');
        px(ox - 4, oy - 5, 8, 2, '#8c5e3c');
        px(ox - 3, oy - 2, 6, 1, '#b5832c');
        px(ox - 3, oy, 6, 1, '#b5832c');
        px(ox - 1, oy + 1, 2, 2, '#22313a');
      }
      for (let i = 0; i < 3; i++) {
        const bx = Math.round(Math.cos(t * 3.8 + i * 2.1) * 7);
        const by = Math.round(-6 + Math.sin(t * 5.2 + i * 1.7) * 3);
        px(bx, by, 2, 1, '#f5ca63');
        px(bx + 1, by, 1, 1, '#22313a');
        px(bx, by - 1, 1, 1, '#ffffff');
      }
      break;
    }

    case 'cane': {
      const patrol = preview ? 0 : Math.sin(t * 1.3) * 14;
      const dir = preview ? 1 : (Math.cos(t * 1.3) >= 0 ? 1 : -1);
      const ox = Math.round(patrol);
      const leg = Math.round(Math.sin(t * 9));
      px(ox - 4, 0, 8, 4, '#a66b38');
      px(ox - 2, 0, 4, 2, '#c88c52');
      px(ox + (dir > 0 ? 3 : -6), -3, 4, 4, '#a66b38');
      px(ox + (dir > 0 ? 5 : -5), -2, 1, 1, '#22313a');
      px(ox + (dir > 0 ? -5 : 4), -1, 2, 1, '#8c5326');
      px(ox - 3, 4, 1, 2 + (leg > 0 ? 1 : 0), '#6b3e1b');
      px(ox + 2, 4, 1, 2 + (leg < 0 ? 1 : 0), '#6b3e1b');
      break;
    }

    case 'mulino': {
      // Wooden alpine windmill tower + rotating 4 sails!
      px(-5, 2, 10, 11, '#a67b51');
      px(-4, -5, 8, 8, '#c89e72');
      px(-5, -7, 10, 3, '#b84a3a');
      px(-3, -9, 6, 2, '#b84a3a');
      px(-1, 8, 3, 5, '#3b2416');
      px(-1, -1, 2, 2, '#ffe078');
      // 4 spinning blades around (0, -5)
      const ang = t * 1.6;
      for (let b = 0; b < 4; b++) {
        const a = ang + (b * Math.PI) / 2;
        for (let r = 1; r <= 9; r++) {
          const sx = Math.round(Math.cos(a) * r);
          const sy = Math.round(-5 + Math.sin(a) * r);
          px(sx, sy, 2, 2, r > 3 ? '#fbf7ef' : '#5e3d25');
        }
      }
      px(-1, -6, 3, 3, '#3b2416');
      break;
    }

    case 'trattore': {
      const dx = preview ? 0 : Math.round(Math.sin(t * 0.7) * 18);
      const puff = Math.round((t * 8) % 6);
      // Exhaust smoke puff
      px(dx + 4, -8 - puff, 2, 2, 'rgba(240,244,248,0.65)');
      // Red body & cab
      px(dx - 7, -3, 13, 6, '#cf4532');
      px(dx - 6, -8, 6, 6, '#cf4532');
      px(dx - 5, -7, 4, 4, '#a6dce8');
      px(dx + 4, -6, 1, 4, '#3a4850');
      // Big back wheel + small front wheel
      px(dx - 7, 1, 5, 5, '#22313a'); px(dx - 6, 2, 3, 3, '#f5ca63');
      px(dx + 3, 2, 4, 4, '#22313a'); px(dx + 4, 3, 2, 2, '#f5ca63');
      break;
    }

    case 'serra': {
      // Sparkling sunlit glass greenhouse
      px(-10, -2, 20, 10, '#3a4850');
      px(-9, -1, 18, 8, '#bce3ec');
      px(-8, -5, 16, 4, '#8ac6d6');
      px(-6, -7, 12, 2, '#d8f2f7');
      // Plants visible inside
      px(-7, 3, 4, 4, '#5fa34c'); px(-1, 2, 4, 5, '#72ba5a'); px(5, 3, 3, 4, '#5fa34c');
      // Frame ribs & sparkle
      px(-4, -5, 1, 12, '#3a4850'); px(3, -5, 1, 12, '#3a4850');
      px(-9, 2, 18, 1, '#5a7078');
      if (Math.sin(t * 3) > 0.2) px(-7, -4, 2, 2, '#ffffff');
      break;
    }

    case 'pannelli': {
      // Twin tilted photovoltaic solar panels
      for (const [ox, oy] of (preview ? [[-5, 1], [5, 1]] : [[-7, -1], [5, 2]])) {
        px(ox, oy + 4, 2, 4, '#5a6b73');
        px(ox - 5, oy - 3, 10, 7, '#22313a');
        px(ox - 4, oy - 2, 8, 5, '#2d5c8f');
        px(ox - 4, oy, 8, 1, '#6ba4d9');
        px(ox, oy - 2, 1, 5, '#6ba4d9');
        if (Math.sin(t * 2.5 + ox) > 0.3) px(ox - 3, oy - 2, 2, 1, '#c9f0ff');
      }
      break;
    }

    case 'sensori': {
      const locs = preview ? [[-5, 2], [5, 2]] : [[0, 0], [38, 22], [-28, 18]];
      const blink = Math.sin(t * 4.5) > 0;
      for (const [ox, oy] of locs) {
        px(ox, oy - 4, 1, 8, '#3a4850');
        px(ox - 2, oy - 6, 5, 3, '#fbf7ef');
        px(ox - 1, oy - 5, 3, 1, '#4f8f99');
        px(ox, oy - 8, 1, 2, '#22313a');
        if (blink) {
          px(ox - 1, oy - 10, 3, 2, '#5ce6f5');
          ctx.fillStyle = 'rgba(92, 230, 245, 0.32)';
          ctx.fillRect(Math.round(cx + ox - 3), Math.round(cy + oy - 12), 7, 5);
        } else {
          px(ox, oy - 9, 1, 1, '#f5ca63');
        }
      }
      break;
    }

    case 'drone': {
      const dx = preview ? 0 : Math.round(Math.cos(t * 1.1) * 26);
      const dy = preview ? Math.round(Math.sin(t * 4)) : Math.round(Math.sin(t * 2.2) * 10);
      const spin = Math.floor(t * 16) % 2;
      // Green downward scan cone
      ctx.fillStyle = 'rgba(107, 224, 125, 0.28)';
      ctx.fillRect(Math.round(cx + dx - 3), Math.round(cy + dy + 3), 7, 10);
      ctx.fillRect(Math.round(cx + dx - 5), Math.round(cy + dy + 9), 11, 5);
      // Arms + rotors
      px(dx - 7, dy - 1, 15, 2, '#22313a');
      px(dx - 8 + spin, dy - 3, 4, 1, '#d8f2f7');
      px(dx + 5 - spin, dy - 3, 4, 1, '#d8f2f7');
      // Body + glowing lens
      px(dx - 3, dy - 2, 7, 4, '#fbf7ef');
      px(dx - 2, dy - 1, 5, 2, '#49a6c8');
      px(dx, dy + 2, 1, 1, '#6be07d');
      break;
    }

    case 'robot_campo': {
      const dx = preview ? 0 : Math.round(Math.sin(t * 0.9) * 14);
      px(dx - 6, 3, 12, 3, '#22313a');
      px(dx - 5, 4, 2, 1, '#7a9099'); px(dx - 1, 4, 2, 1, '#7a9099'); px(dx + 3, 4, 2, 1, '#7a9099');
      px(dx - 5, -4, 10, 7, '#4f8f99');
      px(dx - 4, -3, 8, 4, '#fbf7ef');
      px(dx - 3, -2, 6, 2, '#1c2b33');
      px(dx - 2, -2, 2, 1, '#6ee3f5'); px(dx + 1, -2, 2, 1, '#6ee3f5');
      // Tiny harvest arm + antenna
      px(dx + 5, -2, 3, 2, '#f5ca63');
      px(dx, -7, 1, 3, '#22313a');
      px(dx - 1, -8, 3, 2, '#6be07d');
      break;
    }

    case 'eolico': {
      // Sleek tall modern white wind turbine + 3 rotating blades
      px(-2, 10, 5, 2, '#5a6b73');
      px(-1, -12, 2, 23, '#e4ecee');
      px(0, -12, 1, 22, '#ffffff');
      const ang = t * 2.4;
      for (let b = 0; b < 3; b++) {
        const a = ang + (b * Math.PI * 2) / 3;
        for (let r = 1; r <= 12; r++) {
          const sx = Math.round(Math.cos(a) * r);
          const sy = Math.round(-12 + Math.sin(a) * r);
          px(sx, sy, r < 4 ? 2 : 1, r < 4 ? 2 : 1, '#ffffff');
        }
      }
      px(-1, -13, 3, 3, '#5e909b');
      break;
    }

    case 'trattore_futuro': {
      const dx = preview ? 0 : Math.round(Math.sin(t * 1.1) * 20);
      const hover = Math.round(Math.sin(t * 5) * 1.2);
      // Glowing cyan hover pads underneath
      ctx.fillStyle = 'rgba(80, 235, 255, 0.42)';
      ctx.fillRect(Math.round(cx + dx - 8), Math.round(cy + 4), 17, 3);
      px(dx - 7, 2 + hover, 5, 2, '#5ce6f5');
      px(dx + 3, 2 + hover, 5, 2, '#5ce6f5');
      // Sleek metallic white/teal hover-tractor chassis
      px(dx - 8, -3 + hover, 17, 5, '#22313a');
      px(dx - 7, -2 + hover, 15, 3, '#e8f5f8');
      px(dx - 5, -7 + hover, 9, 5, '#3b7c8c');
      px(dx - 4, -6 + hover, 7, 3, '#7ef0ff');
      px(dx - 7, -1 + hover, 15, 1, '#5ce6f5');
      break;
    }

    case 'sciame_droni': {
      for (let i = 0; i < 4; i++) {
        const a = t * 1.8 + (i * Math.PI) / 2;
        const radX = preview ? 8 : 34;
        const radY = preview ? 5 : 14;
        const dx = Math.round(Math.cos(a) * radX);
        const dy = Math.round(Math.sin(a) * radY);
        ctx.fillStyle = 'rgba(110, 227, 245, 0.25)';
        ctx.fillRect(Math.round(cx + dx - 2), Math.round(cy + dy + 2), 5, 5);
        px(dx - 3, dy, 7, 1, '#22313a');
        px(dx - 1, dy - 1, 3, 3, '#f5ca63');
        px(dx, dy, 1, 1, '#6ee3f5');
      }
      break;
    }

    case 'cupola': {
      // Glowing futuristic geodesic bio-dome
      if (night || preview) {
        ctx.fillStyle = 'rgba(110, 240, 200, 0.22)';
        ctx.fillRect(Math.round(cx - 12), Math.round(cy - 10), 24, 18);
      }
      px(-11, 5, 22, 4, '#3a4850');
      px(-10, 6, 20, 2, '#6ee3f5');
      // Geodesic dome arc
      for (let dy = -9; dy <= 5; dy++) {
        const half = Math.round(Math.sqrt(Math.max(0, 100 - (dy - 5) * (dy - 5) * 0.52)));
        px(-half, dy, half * 2, 1, dy < -4 ? '#c7f7ff' : '#85dce8');
        px(-half, dy, 1, 1, '#2d4b57');
        px(half - 1, dy, 1, 1, '#2d4b57');
      }
      // Vertical lush neon-green hydroponic towers inside
      px(-5, -2, 3, 7, '#58c96c'); px(-1, -4, 3, 9, '#7df08c'); px(3, -1, 3, 6, '#58c96c');
      // Geodesic lattice lines
      px(-8, 0, 16, 1, '#4c8899'); px(0, -8, 1, 13, '#4c8899');
      break;
    }

    case 'dirigibile': {
      const dx = preview ? 0 : Math.round(Math.sin(t * 0.35) * 62);
      const dy = Math.round(Math.sin(t * 1.4) * 2);
      // Tail fins
      px(dx - 15, dy - 6, 4, 12, '#cf4532');
      // Golden-cream zeppelin hull
      px(dx - 12, dy - 6, 25, 11, '#22313a');
      px(dx - 11, dy - 5, 23, 9, '#f5ca63');
      px(dx - 9, dy - 5, 19, 3, '#fff0b3');
      px(dx - 11, dy, 23, 2, '#49a6c8');
      px(dx - 11, dy + 2, 23, 2, '#d8a443');
      // Solar strip on top
      px(dx - 6, dy - 6, 12, 2, '#2d5c8f');
      // Gondola underneath
      px(dx - 4, dy + 6, 9, 4, '#3a4850');
      px(dx - 3, dy + 7, 7, 2, '#6ee3f5');
      break;
    }

    case 'satellite': {
      const dx = preview ? 0 : Math.round(Math.cos(t * 0.45) * 72);
      const dy = Math.round(Math.sin(t * 1.8) * 1.5);
      // Shimmering orbital aurora beam down toward the valley!
      const beamH = preview ? 12 : 42;
      ctx.fillStyle = `rgba(110, 235, 255, ${0.14 + 0.08 * Math.sin(t * 4)})`;
      ctx.fillRect(Math.round(cx + dx - 3), Math.round(cy + dy + 5), 7, beamH);
      ctx.fillStyle = `rgba(245, 202, 99, ${0.16 + 0.08 * Math.cos(t * 3)})`;
      ctx.fillRect(Math.round(cx + dx - 1), Math.round(cy + dy + 5), 3, beamH);
      // Huge twin solar wings
      px(dx - 17, dy - 3, 12, 6, '#1c3b66');
      px(dx - 16, dy - 2, 10, 4, '#3a78c9');
      px(dx - 11, dy - 2, 1, 4, '#8ad4ff');
      px(dx + 6, dy - 3, 12, 6, '#1c3b66');
      px(dx + 7, dy - 2, 10, 4, '#3a78c9');
      px(dx + 12, dy - 2, 1, 4, '#8ad4ff');
      // Golden core ring & antenna dish
      px(dx - 5, dy - 4, 11, 8, '#22313a');
      px(dx - 4, dy - 3, 9, 6, '#f5ca63');
      px(dx - 2, dy - 2, 5, 4, '#fbf7ef');
      px(dx - 1, dy - 1, 3, 2, '#5ce6f5');
      px(dx - 1, dy + 4, 3, 2, '#e07a63');
      break;
    }

    default:
      break;
  }
}

// Render a crisp 40x28 preview of a valley item inside a shop card canvas.
export function drawValleyPreview(canvas, id, t = 0) {
  if (!canvas) return;
  const W = 44, H = 30;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);
  // Subtle themed backdrop: sky for flying/orbital items, alpine meadow for ground items
  const sky = id === 'dirigibile' || id === 'satellite' || id === 'drone' || id === 'sciame_droni';
  const river = id === 'anatre';
  ctx.fillStyle = sky ? '#86bdd9' : river ? '#4e8bc4' : '#79b35d';
  ctx.fillRect(0, 0, W, H);
  drawValleyItem(ctx, id, Math.round(W / 2), Math.round(H / 2) + (sky ? -1 : 2), t, false, true);
}

// Render all owned valley items onto the live 260x467 map overlay canvas!
export function drawValleyOverlay(canvas, ownedIds, t = 0, night = false) {
  if (!canvas) return;
  const W = 260, H = 467;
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
    if (owned.has(it.id)) drawValleyItem(ctx, it.id, it.x, it.y, t, night, false);
  }
}
