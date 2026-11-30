"""Pixel-art sprites for lo smistamento (produce, animals, overlays, question icons, truck symbols,
trucks), il laboratorio (axis icons, tool icons) and the shared UI icons; plus the wall tiles.

Run:  .venv/bin/python Game/tools/pixelart/uigen.py
Writes Game/assets/ui/sprites.png + sprites.json, barnwall.png, machine.png, road.png, alpine.png, orchard.png."""
import math, os, json, random
from px import Cv, H, R, mix, pick, bay, hsh, vnoise, pip
from weighgen import (OL, INK, WHITE, RED, GRN, TEAL, BLUE, YEL, ORG, WOOD, DWOOD, METAL, DARK, CREAM, PURP,
                      GLASS, box, hline, vline, outline, fill_poly)

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'ui')
UI = {}
BROWN = R('#4a2f22', '#6b4530', '#8c5e3c', '#b07e54', '#d0a47a')
COL = {'rosso': RED, 'verde': GRN, 'giallo': YEL, 'arancione': ORG, 'marrone': BROWN}
PINK = R('#a8455a', '#d0607a', '#ec8aa0', '#f8b8c8')


def new(name, w, h, meta=None):
    c = Cv(w, h)
    UI[name] = (c, meta or {})
    return c


def shade_blob(c, cx, cy, rx, ry, ramp, spec=True):
    c.blob(cx, cy, rx, ry, ramp[1:], None, dither=False, spec=WHITE if (spec and rx >= 4) else None)


# ======================================================================== PRODUCE (20 x 20 box)
def produce(t, colour, big, odd):
    S = 20
    c = Cv(S, S)
    k = 1.0 if big else 0.7
    ramp = COL[colour]
    cx, cy = S / 2, S / 2 + 1
    if t == 'mela':
        rx, ry = 7.5 * k, 7 * k
        if odd:
            shade_blob(c, cx - 1.5 * k, cy + 0.5, rx * 0.8, ry, ramp)
            shade_blob(c, cx + 2.5 * k, cy + 1.5, rx * 0.6, ry * 0.75, ramp, spec=False)
        else:
            shade_blob(c, cx, cy + 0.5, rx, ry, ramp)
            c.set(int(cx), int(cy + 0.5 - ry + 1), ramp[0])
        vline(c, cx, cy - ry - 1.5, cy - ry + 0.5, WOOD[0])
        c.blob(cx + 2.2 * k, cy - ry - 0.8, max(1.3, 2.2 * k), max(0.9, 1.2 * k), GRN[2:], None, dither=False)
    elif t == 'pera':
        if odd:
            shade_blob(c, cx + 1.5 * k, cy + 2.5 * k, 6 * k, 5.5 * k, ramp)
            shade_blob(c, cx - 1.5 * k, cy - 2.8 * k, 3.4 * k, 4 * k, ramp, spec=False)
        else:
            shade_blob(c, cx, cy + 2.5 * k, 6.3 * k, 5.8 * k, ramp)
            shade_blob(c, cx, cy - 3 * k, 3.6 * k, 4.2 * k, ramp, spec=False)
        vline(c, cx, cy - 7.5 * k - 1, cy - 6.5 * k, WOOD[0])
        c.set(int(cx + 1), int(cy - 7.5 * k), GRN[3])
    elif t == 'patata':
        rx, ry = 8 * k, 5.5 * k
        shade_blob(c, cx, cy + 1, rx, ry, ramp, spec=False)
        if odd:
            shade_blob(c, cx + 4 * k, cy - 2.5 * k, 3.4 * k, 3 * k, ramp, spec=False)
            shade_blob(c, cx - 5 * k, cy + 3 * k, 2.6 * k, 2.4 * k, ramp, spec=False)
        for (ox, oy) in ((-3, -1), (2, 1), (4, -2), (-1, 3)):
            c.set(int(cx + ox * k), int(cy + 1 + oy * k), ramp[0])
    elif t == 'pomodoro':
        rx, ry = 8 * k, 6.5 * k
        shade_blob(c, cx, cy + 1, rx, ry, ramp)
        if odd:
            shade_blob(c, cx + 5 * k, cy - 2 * k, 3 * k, 3 * k, ramp, spec=False)
        cyc = cy + 1 - ry
        for (dx, dy) in ((0, 0), (-1, 0), (1, 0), (-2, 1), (2, 1), (0, -1)):
            c.set(int(cx + dx), int(cyc + dy), GRN[2] if dy >= 0 else GRN[3])
    else:  # carota, diagonal
        def cone(x0, y0, x1, y1, w):
            L = math.hypot(x1 - x0, y1 - y0)
            ux, uy = (x1 - x0) / L, (y1 - y0) / L
            px_, py_ = -uy, ux

            def ins(X, Y):
                tt = ((X - x0) * ux + (Y - y0) * uy) / L
                d = (X - x0) * px_ + (Y - y0) * py_
                return 0 <= tt <= 1 and abs(d) <= w * max(0.12, tt)

            def sh(X, Y):
                d = (X + 0.5 - x0) * px_ + (Y + 0.5 - y0) * py_
                tt = ((X - x0) * ux + (Y - y0) * uy) / L
                v = 0.62 - d / w * 0.4 - (0.3 if int(tt * 5) != int((tt + 0.08) * 5) else 0)
                return pick(ramp[1:], v, X, Y, False)
            c.shape(ins, (0, 0, S, S), sh, None)
        if odd:
            cone(4 * k + 1, 17, 12, 7, 3.2 * k)
            cone(9 * k + 2, 18, 13, 7, 3 * k)
        else:
            cone(3, 17 - (1 - k) * 4, 13, 7, 3.6 * k)
        for (a, b) in ((13, 3), (15, 4), (16, 6)):
            c.line(13, 7, a, b, GRN[2])
            c.set(a, b, GRN[3])
    outline(c)
    return c


def produce_all():
    for t in ('mela', 'pera', 'patata', 'pomodoro', 'carota'):
        for colour in COL:
            for big in (0, 1):
                for odd in (0, 1):
                    UI['p_%s_%s_%d%d' % (t, colour, big, odd)] = (produce(t, colour, big, odd), {})


# overlays (drawn over the produce; rot and dirt are clipped to it at runtime)
def overlays():
    c = new('ov_rot', 20, 20)
    MOLD = R('#0b0d10', '#161b20', '#272f36')
    for (x, y, r) in ((8, 10, 2.7), (12.5, 13, 2.1), (6.5, 14, 1.6)):
        c.blob(x, y, r + 0.9, r + 0.8, [H('#c6d0c8')], None, dither=False)
    for (x, y, r) in ((8, 10, 2.6), (12.5, 13, 2.0), (6.5, 14, 1.5)):
        c.blob(x, y, r, r * 0.9, MOLD, None, dither=False)
    for (x, y) in ((8, 9), (12, 13), (6, 14), (10, 11)):
        c.set(x, y, H('#07080a'))
    c = new('ov_dirt', 20, 20)
    SOIL = R('#5a3920', '#7e5230', '#a67448')
    for y in range(12, 20):
        for x in range(20):
            if hsh(x, y, 3) < 0.55 + (y - 12) * 0.06:
                c.set(x, y, pick(SOIL, hsh(x, y, 5), x, y, False))
    for (x, y) in ((5, 9), (12, 8), (15, 11), (8, 7)):
        c.set(x, y, SOIL[1])
    c = new('ov_worm', 20, 20)
    hole = (13, 9)
    c.blob(hole[0], hole[1], 1.4, 1.2, [H('#2a2018')], None, dither=False)
    pts = [(13, 9), (14, 7), (16, 6), (17, 4), (18, 3)]
    for (x, y) in pts:
        c.set(x, y, PINK[2]); c.set(x + 1, y, PINK[1])
    c.set(18, 2, INK)
    outline(c)
    c = new('ov_snail', 20, 20)
    c.blob(14.5, 4.5, 3, 3, BROWN[1:], OL, dither=False)
    for i in range(8):
        a = i / 8 * 5
        c.set(int(14.5 + math.cos(a) * 1.6 * (1 - i / 10)), int(4.5 + math.sin(a) * 1.6 * (1 - i / 10)), BROWN[0])
    hline(c, 12, 19, 7, CREAM[2]); hline(c, 13, 19, 8, CREAM[1])
    c.set(19, 5, CREAM[2]); c.set(19, 6, CREAM[2]); c.set(18, 4, CREAM[2])
    outline(c)


def animals():
    for colour in COL:
        c = new('a_farfalla_%s' % colour, 20, 20)
        ramp = COL[colour]
        for (x, y, rx, ry) in ((6, 7, 4.5, 4.5), (14, 7, 4.5, 4.5), (7, 13.5, 3.2, 3), (13, 13.5, 3.2, 3)):
            c.blob(x, y, rx, ry, ramp[1:], None, dither=False)
        for (x, y) in ((5, 6), (15, 6)):
            c.set(x, y, CREAM[3])
        vline(c, 10, 5, 16, DARK[1]); vline(c, 9, 6, 15, DARK[2])
        c.set(8, 3, DARK[1]); c.set(12, 3, DARK[1]); c.set(9, 4, DARK[1]); c.set(11, 4, DARK[1])
        outline(c)
        c = new('a_lumaca_%s' % colour, 20, 20)
        hline(c, 2, 17, 15, CREAM[2]); hline(c, 3, 18, 16, CREAM[1]); hline(c, 2, 16, 14, CREAM[3])
        vline(c, 16, 9, 14, CREAM[2]); vline(c, 17, 10, 14, CREAM[2]); c.set(16, 8, CREAM[3]); c.set(18, 8, CREAM[3])
        c.set(17, 11, INK)
        c.blob(9, 10, 5.2, 5, ramp[1:], None, dither=False)
        for i in range(14):
            a = i / 14 * 6
            c.set(int(round(9 + math.cos(a) * 3.2 * (1 - i / 18))), int(round(10 + math.sin(a) * 3.2 * (1 - i / 18))), ramp[0])
        outline(c)
    c = new('a_ape', 20, 20)
    c.blob(9, 11, 6, 4.5, YEL[1:], None, dither=False)
    for x in (7, 10, 13):
        vline(c, x, 7, 15, DARK[1])
    c.blob(16, 10, 2.4, 2.4, DARK[1:], None, dither=False)
    c.blob(8, 5, 3, 2.4, GLASS, None, dither=False); c.blob(12, 5, 2.6, 2, GLASS, None, dither=False)
    c.set(3, 11, DARK[0]); c.set(17, 9, WHITE)
    outline(c)
    c = new('a_coccinella', 20, 20)
    c.blob(10, 11.5, 6.5, 5.5, RED[1:], None, dither=False)
    vline(c, 10, 7, 16, DARK[1])
    for (x, y) in ((7, 9), (13, 9), (6, 13), (14, 13), (8, 15), (12, 15)):
        c.set(x, y, DARK[0])
    c.blob(10, 5.5, 3, 2.2, DARK[1:], None, dither=False)
    c.set(9, 5, WHITE); c.set(11, 5, WHITE)
    outline(c)
    c = new('a_verme', 20, 20)
    pts = [(3, 14), (4, 13), (5, 12), (6, 12), (7, 13), (8, 14), (9, 14), (10, 13), (11, 12), (12, 11), (13, 11), (14, 12), (15, 12), (16, 11), (17, 10)]
    for (x, y) in pts:
        c.set(x, y, PINK[2]); c.set(x, y + 1, PINK[1])
    c.set(17, 9, INK)
    for (x, y) in pts[3::3]:
        c.set(x, y, PINK[3])
    outline(c)


# ======================================================================== QUESTION ICONS (20 x 20)
def mono(src, col):
    c = Cv(src.w, src.h)
    for y in range(src.h):
        for x in range(src.w):
            if src.get(x, y)[3]:
                c.set(x, y, col)
    return c


def draw_lens_ring(c, cx=8.8, cy=8.8, r_in=5.8, r_out=7.6):
    """Draw a transparent-interior magnifying lens ring with a short handle."""
    # Short diagonal handle at bottom-right
    for i in range(5):
        hx, hy = 14 + i, 14 + i
        if hx < c.w and hy < c.h:
            c.set(hx, hy, DARK[1])
            if hx + 1 < c.w:
                c.set(hx + 1, hy, DARK[0])
            if hy + 1 < c.h:
                c.set(hx, hy + 1, DARK[0])
            if i in (1, 2) and hx - 1 >= 0:
                c.set(hx, hy, METAL[2])
    # Circular lens rim (no background fill inside!)
    for y in range(c.h):
        for x in range(c.w):
            d = math.hypot(x - cx, y - cy)
            if r_in <= d <= r_out:
                # Top-left bright metallic bezel, bottom-right darker slate rim
                if d >= r_out - 0.85 or d <= r_in + 0.65:
                    c.set(x, y, OL)
                elif (x - cx) + (y - cy) < -1.2:
                    c.set(x, y, METAL[3])
                else:
                    c.set(x, y, METAL[1])
    # Crisp 2px lens glint along top-left inside edge
    c.set(5, 4, WHITE)
    c.set(4, 5, GLASS[2])


def questions():
    # Colour questions: a silver paint bucket overflowing with paint + a paintbrush dipping into it!
    for colour, ramp in COL.items():
        c = new('q_%s' % colour, 20, 20)
        # Bucket body (trapezoid metal can, bottom-left to center)
        for y in range(8, 19):
            inset = 1 if y >= 15 else 0
            x0, x1 = 2 + inset, 14 - inset
            for x in range(x0, x1 + 1):
                if x == x0 or x == x1 or y == 18:
                    c.set(x, y, METAL[0])
                elif x <= x0 + 2:
                    c.set(x, y, METAL[3])
                elif x >= x1 - 2:
                    c.set(x, y, METAL[1])
                else:
                    c.set(x, y, METAL[2])
        # Paint pool across top opening of bucket
        for x in range(3, 14):
            c.set(x, 7, ramp[1])
            c.set(x, 8, ramp[2])
            c.set(x, 9, ramp[3] if x < 9 else ramp[2])
        # Generous paint drips spilling down the front of the bucket (makes the colour pop!)
        drips = ((3, 13), (4, 15), (5, 16), (6, 14), (7, 12), (8, 15), (9, 16), (10, 14), (11, 12), (12, 13), (13, 11))
        for (dx, y_end) in drips:
            for y in range(9, y_end + 1):
                col = ramp[3] if (dx in (4, 5, 8) and y < y_end - 1) else (ramp[1] if y == y_end else ramp[2])
                c.set(dx, y, col)
        # Glossy white highlight on paint drip
        c.set(5, 11, WHITE)
        c.set(5, 12, WHITE)
        c.set(8, 10, WHITE)
        # Paintbrush dipping into top-right of bucket: paint-dipped bristles -> bright metal ferrule -> wooden handle!
        for (bx, by) in ((9, 7), (10, 7), (10, 6), (11, 7)):
            c.set(bx, by, ramp[3] if by == 6 else ramp[2])
        for (bx, by) in ((11, 5), (12, 5), (11, 6), (12, 6)):
            c.set(bx, by, WHITE if (bx, by) == (11, 5) else (METAL[3] if by == 5 else METAL[1]))
        for i in range(5):
            bx, by = 13 + i, 5 - i
            if 0 <= bx < 20 and 0 <= by < 20:
                c.set(bx, by, WOOD[2])
                if by + 1 < 20:
                    c.set(bx, by + 1, WOOD[1])
                if bx - 1 >= 0 and i >= 1:
                    c.set(bx - 1, by, WOOD[3])
        # Tiny paint drop on floor right of bucket
        c.set(16, 17, ramp[2]); c.set(17, 17, ramp[1]); c.set(16, 16, ramp[3])
        outline(c)

    for t in ('mela', 'pera', 'patata', 'pomodoro', 'carota'):
        UI['q_%s' % t] = (mono(produce(t, 'verde', 1, 0), H('#3a4850')), {})
    src = UI['a_farfalla_giallo'][0]
    UI['q_farfalla'] = (mono(src, H('#3a4850')), {})

    # sporco: general earthy brown dirt clod & crumbs inside a lens circle (transparent interior!)
    c = new('q_sporco', 20, 20)
    DIRT = R('#4a2d18', '#704525', '#99643a', '#bf8a5a')
    c.blob(8.6, 9.8, 3.8, 2.9, DIRT[1:], None, dither=False)
    c.blob(7.2, 8.2, 2.3, 1.9, DIRT[1:], None, dither=False)
    c.blob(10.8, 10.6, 2.1, 1.7, DIRT[:3], None, dither=False)
    # Earthy soil texture grains & dark crevices
    for (x, y) in ((7, 10), (9, 11), (11, 10), (8, 8)):
        c.set(x, y, DIRT[0])
    for (x, y) in ((6, 8), (8, 7), (10, 9), (7, 11)):
        c.set(x, y, DIRT[3])
    # Loose dirt crumbs inside lens
    c.set(5, 11, DIRT[1]); c.set(12, 7, DIRT[2]); c.set(11, 6, DIRT[1]); c.set(9, 13, DIRT[1])
    draw_lens_ring(c)

    c = Cv(20, 20)
    src = UI['a_lumaca_marrone'][0]
    for y in range(20):
        for x in range(20):
            if src.get(x, y)[3]:
                c.set(x, y, src.get(x, y))
    UI['q_lumaca'] = (c, {})

    # marcio (Naso elettronico): distinct black fuzzy mold spots inside a lens circle (transparent interior!)
    c = new('q_marcio', 20, 20)
    MOLD = R('#08090b', '#14181c', '#262e34')
    HALO = [H('#c4d0c6')]
    spots = ((7.5, 7.6, 2.2), (11.4, 10.2, 1.8), (6.8, 11.8, 1.5))
    for (x, y, r) in spots:
        c.blob(x, y, r + 0.85, r + 0.8, HALO, None, dither=False)
    for (x, y, r) in spots:
        c.blob(x, y, r, r * 0.9, MOLD, None, dither=False)
    for (x, y) in ((7, 7), (8, 8), (11, 10), (7, 12)):
        c.set(x, y, H('#040506'))
    for (x, y) in ((11, 6), (12, 7), (5, 9), (9, 13)):
        c.set(x, y, MOLD[1])
    draw_lens_ring(c)

    UI['q_verme'] = (UI['a_verme'][0], {})
    c = new('q_pesante', 20, 20)                                 # a kettlebell weight
    fill_poly(c, [(4, 17), (5, 9), (15, 9), (16, 17)], DARK, 0.85, 0.35, 'h')
    for x in range(7, 14):
        c.set(x, 6, DARK[2]); c.set(x, 4, DARK[2])
    vline(c, 6, 4, 9, DARK[2]); vline(c, 14, 4, 9, DARK[2])
    hline(c, 7, 13, 13, YEL[3]); c.set(8, 12, YEL[3]); c.set(12, 12, YEL[3])
    outline(c)
    UI['q_strano'] = (produce('carota', 'arancione', 1, 1), {})
    c = new('q_vivo', 20, 20)
    src = UI['a_coccinella'][0]
    for y in range(20):
        for x in range(20):
            if src.get(x, y)[3]:
                c.set(x, y, src.get(x, y))
    for (x, y) in ((15, 2), (17, 2), (14, 3), (18, 3), (14, 4), (18, 4), (15, 5), (17, 5), (16, 6), (16, 3), (15, 3), (17, 3), (15, 4), (16, 4), (17, 4), (16, 5)):
        c.set(x, y, RED[3])                                      # a little heart: "alive"
    UI['q_vivo'] = (c, {})


# ======================================================================== TRUCK SYMBOL PARTS AND TRUCKS
def symbol_parts():
    c = new('s_bin', 20, 20)
    box(c, 4, 6, 12, 12, GRN, OL, 'h', 0.8, 0.35)
    box(c, 3, 4, 14, 2, GRN, OL, 'v', 0.9, 0.6)
    for x in (7, 10, 13):
        vline(c, x, 8, 16, GRN[1])
    box(c, 8, 2, 4, 1, GRN, OL, 'v', 0.8, 0.6)
    c = new('s_hen', 20, 20)
    HEN = R('#c8b8a0', '#e6dcc8', '#f7f1e2', '#ffffff')
    c.blob(10, 12, 6.5, 5, HEN, None, dither=False)
    c.blob(14.5, 6.5, 3, 3, HEN[1:], None, dither=False)
    fill_poly(c, [(3, 11), (2, 5), (6, 8)], HEN[1:], 0.8, 0.5, 'v', None)
    c.set(14, 3, RED[2]); c.set(15, 3, RED[2]); c.set(16, 8, RED[2]); c.set(17, 6, YEL[3]); c.set(15, 6, INK)
    vline(c, 9, 17, 19, YEL[1]); vline(c, 12, 17, 19, YEL[1])
    outline(c)
    c = new('s_orto', 20, 20)
    box(c, 1, 13, 18, 5, BROWN, OL, 'v', 0.8, 0.4)
    for x in (4, 9, 14):
        c.blob(x + 0.5, 11, 2.2, 2, GRN[1:], None, dither=False)
    vline(c, 10, 4, 11, GRN[1])
    c.blob(10, 4, 2.4, 2.4, PINK[1:], None, dither=False); c.set(10, 4, YEL[3])
    outline(c)
    c = new('s_mercato', 20, 20)
    for x in range(1, 19):
        for y in range(3, 8):
            c.set(x, y, RED[2] if (x // 3) % 2 == 0 else CREAM[3])
    for x in range(1, 19, 3):
        c.set(x + 1, 8, RED[2])
    vline(c, 2, 8, 18, WOOD[1]); vline(c, 17, 8, 18, WOOD[1])
    box(c, 2, 13, 16, 3, WOOD, OL, 'v', 0.8, 0.5)
    for x in (5, 9, 13):
        c.blob(x, 12, 1.7, 1.5, ORG[2:] if x != 9 else GRN[2:], None, dither=False)
    outline(c)
    c = new('s_pan', 20, 8)                                      # a scale pan
    fill_poly(c, [(1, 1), (19, 1), (16, 6), (4, 6)], METAL, 0.95, 0.4, 'v')
    c = new('s_tap', 12, 12)
    box(c, 1, 2, 8, 3, METAL, OL, 'v', 0.9, 0.5)
    box(c, 7, 5, 2, 3, METAL, OL, 'h', 0.9, 0.5)
    box(c, 3, 0, 3, 2, BLUE, OL, 'v', 0.9, 0.6)
    for y in (9, 11):
        c.set(8, y, BLUE[3])
    c = new('s_heart', 10, 9)
    for (x, y) in ((2, 1), (3, 1), (6, 1), (7, 1)):
        c.set(x, y, RED[2])
    for y in range(2, 5):
        hline(c, 1, 8, y, RED[2])
    hline(c, 2, 7, 5, RED[2]); hline(c, 3, 6, 6, RED[1]); hline(c, 4, 5, 7, RED[1]); c.set(3, 2, RED[4])
    outline(c)


def trucks():
    # facing left: cab on the left, the load box on the right with a white panel for the symbol
    for name, L, box_w, box_h in (('st_l', 52, 36, 24), ('st_s', 36, 26, 20)):
        r = 4 if name == 'st_l' else 3
        Hh = box_h + 2 * r + 4
        c = new(name, L, Hh)
        g = Hh - 1
        fl = g - 2 * r - 1
        x0 = L - box_w
        box(c, x0, 1, box_w - 1, fl - 1, CREAM, OL, 'v', 0.98, 0.65)
        box(c, x0 + 2, 3, box_w - 5, fl - 5, [WHITE, WHITE], OL, 'v', 0.5, 0.5)
        cab_w = x0 - 2
        fill_poly(c, [(1, fl + 1), (1, fl - 7), (3, fl - 11), (cab_w, fl - 11), (cab_w, fl + 1)], TEAL)
        box(c, 3, fl - 9, max(3, cab_w - 6), 4, GLASS, OL, 'v', 0.9, 0.4)
        box(c, 0, fl - 2, 2, 2, YEL, None, 'v', 0.9, 0.7)
        box(c, 0, fl + 1, L - 1, 2, DARK, OL, 'v', 0.7, 0.4)
        for wx in (max(r + 1, cab_w // 2), L - r - 4):
            c.blob(wx, g - r + 0.5, r + 0.4, r + 0.4, [H('#1a1e20'), H('#2a3034'), H('#3c4448')], OL, dither=False)
            c.blob(wx, g - r + 0.5, r * 0.4, r * 0.4, METAL[2:], None, dither=False)
        UI[name][1].update({'panel': [x0 + 2, 3, box_w - 5, fl - 5], 'box': [x0, 1, box_w - 1]})


# ======================================================================== LAB AXIS ICONS (12 x 12) AND UI ICONS
def lab_icons():
    c = new('i_olive', 12, 12)
    c.blob(6, 7, 3.6, 4.2, R('#2f4a24', '#4a6a2c', '#6e8f3a', '#98b45a'), None, dither=False, spec=WHITE)
    c.line(6, 3, 9, 0, WOOD[1]); c.set(9, 1, GRN[3]); c.set(10, 1, GRN[2])
    outline(c)
    c = new('i_drop', 12, 12)
    fill_poly(c, [(6, 0), (9.5, 6), (9.5, 8), (8, 10.5), (4, 10.5), (2.5, 8), (2.5, 6)], BLUE[1:], 0.95, 0.4, 'h', None)
    c.set(4, 7, WHITE); c.set(4, 6, BLUE[4])
    outline(c)
    c = new('i_butter', 12, 12)
    fill_poly(c, [(1, 6), (4, 3), (11, 3), (8, 6)], YEL[2:], 0.9, 0.9, 'v', None)
    box(c, 1, 6, 7, 4, YEL, OL, 'v', 0.85, 0.55)
    fill_poly(c, [(8, 6), (11, 3), (11, 7), (8, 10)], YEL[1:], 0.4, 0.4, 'v', None)
    outline(c)
    c = new('i_cheese', 12, 12)
    fill_poly(c, [(1, 10), (1, 5), (10, 2), (10, 10)], YEL, 0.85, 0.45, 'h', None)
    for (x, y) in ((4, 7), (7, 5), (7, 8)):
        c.set(x, y, YEL[1])
    outline(c)
    c = new('i_sugar', 12, 12)
    box(c, 2, 3, 7, 7, CREAM, OL, 'v', 0.98, 0.6)
    hline(c, 2, 8, 3, WHITE); c.set(4, 5, CREAM[1]); c.set(6, 7, CREAM[1])
    c = new('i_lemon', 12, 12)
    c.blob(6, 6.5, 4.6, 3.6, YEL[1:], None, dither=False, spec=WHITE)
    c.set(1, 6, YEL[2]); c.set(11, 6, YEL[2]); c.set(8, 2, GRN[2]); c.set(9, 2, GRN[3])
    outline(c)
    c = new('i_thermo', 12, 12)
    box(c, 5, 0, 2, 8, CREAM, OL, 'v', 0.95, 0.7)
    vline(c, 5, 4, 8, RED[2])
    c.blob(6, 9, 2.2, 2.2, RED[1:], OL, dither=False)
    c = new('i_tube', 12, 12)
    box(c, 4, 0, 4, 10, GLASS, OL, 'v', 0.95, 0.6)
    for y in range(5, 10):
        hline(c, 4, 7, y, GRN[2] if y > 5 else GRN[3])
    hline(c, 3, 8, 0, METAL[2])
    c = new('i_honey', 12, 12)
    fill_poly(c, [(2, 3), (10, 3), (10, 10), (2, 10)], YEL[1:], 0.8, 0.35, 'h')
    box(c, 2, 1, 8, 2, CREAM, OL, 'v', 0.9, 0.6)
    hline(c, 3, 9, 6, YEL[0])
    c = new('i_bee', 12, 12)
    c.blob(5.5, 7, 4, 3, YEL[1:], None, dither=False)
    vline(c, 4, 4, 10, DARK[1]); vline(c, 7, 4, 10, DARK[1])
    c.blob(5, 3, 2, 1.5, GLASS, None, dither=False); c.blob(9.5, 6.5, 1.5, 1.5, DARK[1:], None, dither=False)
    outline(c)
    c = new('i_salt', 12, 12)
    box(c, 3, 3, 6, 8, CREAM, OL, 'h', 0.98, 0.65)
    box(c, 3, 1, 6, 2, METAL, OL, 'v', 0.9, 0.5)
    for x in (4, 6, 8):
        c.set(x, 1, DARK[1])


def ui_icons():
    S = 16
    def ic(name):
        return new('u_' + name, S, S)
    c = ic('coin'); c.blob(7.5, 7.5, 7, 7, YEL, OL, dither=False); c.blob(7.5, 7.5, 4, 4, YEL[1:3], None, dither=False); vline(c, 7, 4, 11, YEL[4]); c.set(4, 3, WHITE)
    c = ic('yes')
    for (x, y) in ((2, 8), (3, 9), (4, 10), (5, 11), (6, 10), (7, 9), (8, 8), (9, 7), (10, 6), (11, 5), (12, 4), (13, 3)):
        box(c, x, y, 2, 2, GRN[1:], None, 'v', 0.6, 0.6)
    outline(c)
    for name, col in (('no', DARK), ('noRed', RED)):
        c = ic(name)
        for i in range(10):
            box(c, 3 + i, 3 + i, 2, 2, col, None, 'v', 0.6, 0.6); box(c, 12 - i, 3 + i, 2, 2, col, None, 'v', 0.6, 0.6)
        outline(c)
    c = ic('lock')
    for y in range(1, 8):
        c.set(4, y, METAL[1]); c.set(11, y, METAL[1])
    hline(c, 5, 10, 1, METAL[1]); hline(c, 5, 10, 0, METAL[2])
    box(c, 2, 7, 12, 8, YEL, OL, 'v', 0.9, 0.45); c.set(7, 10, DARK[0]); c.set(8, 10, DARK[0]); c.set(7, 11, DARK[0])
    c = ic('map')
    fill_poly(c, [(1, 3), (5, 1), (10, 3), (15, 1), (15, 13), (10, 15), (5, 13), (1, 15)], CREAM, 0.95, 0.65, 'v')
    vline(c, 5, 2, 13, CREAM[0]); vline(c, 10, 3, 14, CREAM[0])
    c.line(2, 11, 6, 7, GRN[2]); c.line(6, 7, 9, 10, GRN[2]); c.line(9, 10, 14, 5, GRN[2]); c.set(12, 9, RED[2])
    c = ic('help'); c.blob(7.5, 7.5, 7, 7, TEAL[1:], OL, dither=False)
    for (x, y) in ((6, 4), (7, 3), (8, 3), (9, 4), (9, 5), (8, 6), (7, 7), (7, 8), (7, 11)):
        c.set(x, y, WHITE)
    c = ic('shop')
    hline(c, 0, 2, 2, DARK[1]); c.line(2, 2, 4, 10, DARK[1])
    fill_poly(c, [(3, 4), (15, 4), (13, 10), (5, 10)], YEL, 0.95, 0.5, 'v')
    for x in (6, 9, 12):
        vline(c, x, 5, 9, YEL[1])
    hline(c, 4, 13, 11, DARK[1])
    c.blob(6, 13.5, 1.6, 1.6, DARK[1:], None, dither=False); c.blob(12, 13.5, 1.6, 1.6, DARK[1:], None, dither=False)
    c = ic('levels')
    for (x, y, o) in ((1, 1, 1), (9, 1, 1), (1, 9, 1), (9, 9, 0)):
        box(c, x, y, 6, 6, TEAL if o else CREAM, OL, 'v', 0.9, 0.45)
    c = ic('hint'); c.blob(7.5, 6, 5, 5.2, YEL[1:], OL, dither=False, spec=WHITE)
    box(c, 5, 11, 6, 2, METAL, OL, 'v', 0.9, 0.5); hline(c, 6, 9, 14, DARK[1])
    c = ic('lente'); c.blob(6, 6, 5, 5, GLASS, OL, dither=False)
    c.set(4, 4, WHITE); c.set(4, 5, WHITE)
    for i in range(5):
        box(c, 9 + i, 9 + i, 2, 2, WOOD[1:], None, 'v', 0.5, 0.5)
    outline(c)
    c = ic('fast')
    box(c, 1, 10, 14, 3, DARK, OL, 'v', 0.6, 0.4)
    for x in (3, 6, 9, 12):
        c.set(x, 11, METAL[3])
    c.blob(10, 6, 3.4, 3.2, RED[1:], OL, dither=False)
    for y, x0 in ((4, 1), (6, 2), (8, 1)):
        hline(c, x0, x0 + 3, y, TEAL[3])
    c = ic('clear')
    for i in range(0, 14, 2):
        c.set(1 + i, 1, DARK[2]); c.set(1 + i, 14, DARK[2]); c.set(1, 1 + i, DARK[2]); c.set(14, 1 + i, DARK[2])
    for i in range(6):
        c.set(5 + i, 5 + i, RED[2]); c.set(10 - i, 5 + i, RED[2]); c.set(5 + i, 6 + i, RED[1]); c.set(10 - i, 6 + i, RED[1])
    c = ic('trophy')
    fill_poly(c, [(3, 1), (13, 1), (12, 7), (9, 9), (7, 9), (4, 7)], YEL, 0.95, 0.45, 'h')
    c.set(1, 3, YEL[1]); c.set(1, 4, YEL[1]); c.set(2, 5, YEL[1]); c.set(14, 3, YEL[1]); c.set(14, 4, YEL[1]); c.set(13, 5, YEL[1])
    box(c, 7, 9, 2, 3, YEL, None, 'v', 0.7, 0.5); box(c, 4, 12, 8, 3, WOOD, OL, 'v', 0.8, 0.5)
    outline(c)
    c = ic('cog')
    for i in range(16):
        a = i / 16 * math.tau
        r = 7 if i % 2 == 0 else 5.4
        c.blob(7.5 + math.cos(a) * (r - 1.5), 7.5 + math.sin(a) * (r - 1.5), 1.6, 1.6, METAL[1:4], None, dither=False)
    c.blob(7.5, 7.5, 5, 5, METAL[1:4], None, dither=False)
    c.blob(7.5, 7.5, 2, 2, [DARK[1]], None, dither=False)
    outline(c)
    c = ic('sun'); c.blob(7.5, 7.5, 4, 4, YEL[2:], None, dither=False)
    for (dx, dy) in ((0, -7), (0, 7), (-7, 0), (7, 0), (-5, -5), (5, 5), (-5, 5), (5, -5)):
        box(c, 7 + dx * 0.9, 7 + dy * 0.9, 2, 2, YEL[2:], None, 'v', 0.5, 0.5)
    outline(c)
    c = ic('moon'); c.blob(7.5, 7.5, 6.5, 6.5, R('#c9b98f', '#e8d9b0', '#fff1d0'), None, dither=False)
    for y in range(16):
        for x in range(16):
            if math.hypot(x - 11, y - 5) < 5.5:
                c.set(x, y, (0, 0, 0, 0))
    c.set(5, 9, CREAM[1]); c.set(7, 12, CREAM[1])
    outline(c)
    c = ic('place')
    box(c, 1, 1, 14, 5, WOOD, OL, 'v', 0.9, 0.5); box(c, 5, 8, 6, 4, CREAM, OL, 'v', 0.9, 0.5)
    c.set(3, 13, RED[2]); c.set(12, 13, GRN[2]); c.line(6, 12, 3, 13, DARK[1]); c.line(9, 12, 12, 13, DARK[1])
    # lab tools
    c = ic('train')
    for (x, y) in ((3, 4), (6, 11), (3, 13)):
        c.blob(x, y, 2, 2, BLUE[1:], None, dither=False)
    for (x, y) in ((11, 3), (13, 9)):
        fill_poly(c, [(x, y - 2), (x + 2.5, y + 2), (x - 2.5, y + 2)], ORG[1:], 0.9, 0.5, 'v', None)
    outline(c)
    c = ic('test')
    c.blob(5, 10, 3, 3, BLUE[1:], None, dither=False)
    fill_poly(c, [(11, 3), (14.5, 9), (7.5, 9)], ORG[1:], 0.9, 0.5, 'v', None)
    outline(c)
    for i in range(4):
        c.set(10 + i, 13 - i, GRN[1]); c.set(8 + i // 2, 11 + i // 2, GRN[1])
    c = ic('restart')
    for i in range(26):
        a = math.radians(20 + i * 11)
        x, y = 7.5 + math.cos(a) * 5.2, 8 + math.sin(a) * 5.2
        box(c, x - 0.5, y - 0.5, 2, 2, DARK[1:3], None, 'v', 0.5, 0.5)
    fill_poly(c, [(10, 0), (15, 3), (10, 7)], DARK[1:3], 0.6, 0.6, 'v', None)
    c = ic('trash')
    box(c, 3, 5, 10, 10, METAL, OL, 'h', 0.9, 0.4)
    box(c, 1, 3, 14, 2, METAL, OL, 'v', 0.9, 0.5)
    box(c, 6, 1, 4, 1, METAL, OL, 'v', 0.8, 0.6)
    for x in (5, 8, 11):
        vline(c, x, 7, 13, METAL[1])
    c = ic('plus')
    box(c, 6, 1, 4, 14, DARK, OL, 'v', 0.7, 0.5); box(c, 1, 6, 14, 4, DARK, OL, 'v', 0.7, 0.5)
    c = ic('apply')
    for (x, y) in ((2, 8), (3, 9), (4, 10), (5, 11), (6, 10), (7, 9), (8, 8), (9, 7), (10, 6), (11, 5), (12, 4), (13, 3)):
        box(c, x, y, 2, 2, [WHITE, WHITE], None, 'v', 0.5, 0.5)
    c = ic('samples')
    box(c, 1, 10, 14, 3, DARK, OL, 'v', 0.6, 0.4)
    for (x, y, col) in ((4, 6, BLUE), (8, 4, ORG), (12, 7, GRN)):
        c.blob(x, y, 2, 2, col[1:], OL, dither=False)
    c = ic('precision')
    c.blob(6.5, 6.5, 5.5, 5.5, GLASS, OL, dither=False)
    c.blob(6.5, 6.5, 2.5, 2.5, RED[2:], None, dither=False); c.set(6, 6, RED[1])
    for i in range(4):
        box(c, 10 + i, 10 + i, 2, 2, DARK[1:], None, 'v', 0.5, 0.5)


# ======================================================================== WALL TILES
def walls():
    c = Cv(36, 36)                                   # barn planks (darker, so light text reads on it)
    PL = R('#4f3d30', '#5c483a', '#6a5444', '#76604e')
    for x in range(36):
        plank = (x // 9) % 4
        for y in range(36):
            t = 0.3 + [0, 0.25, 0.1, 0.35][plank] + (vnoise(x / 3.0, y / 12.0, 3) - 0.5) * 0.3
            c.set(x, y, PL[0] if x % 9 == 0 else pick(PL, t, x, y, True))
    for (x, y) in ((4, 7), (22, 25), (31, 12)):
        c.set(x, y, PL[0])
    c.im.save(os.path.join(OUT, 'barnwall.png'))


def build_all():
    produce_all(); overlays(); animals(); questions(); symbol_parts(); trucks(); lab_icons(); ui_icons(); farm_sprites(); fun_sprites()


def pack():
    from PIL import Image
    items = sorted(UI.items(), key=lambda kv: (-kv[1][0].h, kv[0]))
    W = 512
    x = y = rowh = 0
    pos = {}
    for name, (c, meta) in items:
        if x + c.w + 1 > W:
            x, y, rowh = 0, y + rowh + 1, 0
        pos[name] = (x, y)
        x += c.w + 1
        rowh = max(rowh, c.h)
    at = Image.new('RGBA', (W, y + rowh), (0, 0, 0, 0))
    out = {}
    for name, (c, meta) in items:
        at.paste(c.im, pos[name])
        out[name] = dict(meta, r=[pos[name][0], pos[name][1], c.w, c.h])
    return at, out




def machine_tiles():
    """the sorting machine's steel panels and the road (tiles)"""
    c = Cv(48, 48)
    ST = R('#3f4b52', '#4a575e', '#55626a', '#5f6d74', '#6a7880')
    for y in range(48):
        for x in range(48):
            t = 0.45 + (vnoise(x / 9.0, y / 9.0, 11) - 0.5) * 0.25 - (y % 24) / 24 * 0.15
            col = pick(ST, t, x, y, True)
            if y % 24 == 0:
                col = ST[0]
            elif y % 24 == 1:
                col = ST[4]
            if x % 48 == 0:
                col = ST[0]
            elif x % 48 == 1:
                col = ST[3]
            c.set(x, y, col)
    for (x, y) in ((4, 4), (44, 4), (4, 20), (44, 20), (4, 28), (44, 28), (4, 44), (44, 44)):
        c.set(x, y, ST[4]); c.set(x + 1, y + 1, ST[0])
    for y in range(8, 16, 2):                      # a vent
        hline(c, 18, 30, y, ST[0]); hline(c, 18, 30, y + 1, ST[3])
    c.im.save(os.path.join(OUT, 'machine.png'))
    c = Cv(32, 32)
    AS = R('#3a3f42', '#454b4e', '#50575a', '#5c6366')
    for y in range(32):
        for x in range(32):
            c.set(x, y, pick(AS, 0.45 + (hsh(x, y, 2) - 0.5) * 0.7, x, y, True))
    c.im.save(os.path.join(OUT, 'road.png'))


# ======================================================================== IL FRUTTETO AND IL PASCOLO
TAG = {'r': R('#a8473a', '#d8604c', '#ee8a72'), 'b': R('#36578a', '#4f78b0', '#7da2d0'),
       'y': R('#b8862d', '#e0ac3c', '#f5ca63'), 'p': R('#56427a', '#7a62a4', '#a490cc')}


def farm_sprites():
    GOAT = R('#7a6a58', '#a8957c', '#cfbfa4', '#efe4cc')
    for f in range(3):                          # 0, 1: walking, 2: eating (head down)
        c = new('goat_%d' % f, 16, 13)
        c.blob(7, 7, 5, 3.2, GOAT, None, dither=False)
        hx, hy = (12.5, 4.5) if f < 2 else (13, 8.5)
        c.blob(hx, hy, 2.2, 2, GOAT[1:], None, dither=False)
        c.set(int(hx) - 1, int(hy) - 3, DARK[1]); c.set(int(hx) + 1, int(hy) - 3, DARK[1])     # horns
        c.set(int(hx) + 1, int(hy), INK)
        c.set(int(hx), int(hy) + 2, GOAT[3])                                                  # beard
        legs = (3, 6, 9, 11) if f != 1 else (4, 5, 10, 10)
        for lx in legs:
            vline(c, lx, 10, 12, GOAT[0])
        c.set(1, 6, GOAT[2])
        outline(c)
    for kind in ('ftree', 'ftree_bare'):
        c = new(kind, 20, 24)
        box(c, 9, 14, 2, 9, WOOD, OL, 'h', 0.8, 0.4)
        if kind == 'ftree':
            for (x, y, r) in ((10, 9, 6.5), (5.5, 11, 4.2), (14.5, 11, 4.2), (10, 4.5, 4)):
                c.blob(x, y, r, r * 0.9, GRN[1:], None, dither=False)
            outline(c)
            for (x, y) in ((6, 9), (12, 6), (14, 12), (9, 12), (4, 13), (11, 3)):
                c.set(x, y, RED[2]); c.set(x + 1, y, RED[3]); c.set(x, y + 1, RED[1]); c.set(x + 1, y + 1, RED[2])
        else:
            for (x0, y0, x1, y1) in ((10, 14, 5, 8), (10, 13, 15, 7), (10, 12, 10, 4)):
                c.line(x0, y0, x1, y1, WOOD[1])
            for (x, y) in ((5, 8), (15, 7), (10, 4), (7, 10)):
                c.set(x, y, GRN[2])
            outline(c)
            for (x, y) in ((4, 22), (14, 21)):
                c.set(x, y, RED[1])                                                         # a core on the ground
    for t, ramp in TAG.items():
        for f in (0, 1):
            c = new('sheep_%s_%d' % (t, f), 14, 11)
            WOOL = R('#c8c2b4', '#e6e0d2', '#f7f3ea', '#ffffff')
            for (x, y, r) in ((5, 5, 3.4), (8, 4.5, 3.4), (6.5, 6.5, 3.6), (9.5, 6.5, 3)):
                c.blob(x, y, r, r * 0.85, WOOL, None, dither=False)
            c.blob(12, 5 + f * 0.5, 1.8, 1.8, DARK[1:], None, dither=False)                    # face
            c.set(12, 3, ramp[2]); c.set(11, 3, ramp[1])                                    # ear tag
            for lx in ((4, 9) if f == 0 else (5, 8)):
                vline(c, lx, 9, 10, DARK[1])
            hline(c, 9, 10, 8, ramp[1]); c.set(10, 9, YEL[3])                                # collar + bell
            for (mx, my) in ((5, 3), (6, 3), (7, 3), (5, 4), (6, 4), (7, 4), (8, 4), (6, 5), (7, 5)):
                c.set(mx, my, ramp[2] if (mx + my) % 3 else ramp[1])                         # the herd's paint mark
            outline(c)
        for pose in ('stand', 'sit'):
            c = new('sdog_%s_%s' % (t, pose), 16, 13)
            DOG = R('#2a2420', '#3e342c', '#5a4a3c')
            WHT = R('#d8d0c4', '#f2ece2')
            if pose == 'stand':
                c.blob(7, 7, 5, 2.4, DOG, None, dither=False)
                for lx in (3, 5, 9, 11):
                    vline(c, lx, 9, 12, DOG[1])
                c.set(1, 5, DOG[1]); c.set(0, 4, DOG[2])
                hx, hy = 13, 4.5
            else:
                c.blob(7, 8, 4, 3.4, DOG, None, dither=False)
                hline(c, 4, 10, 12, DOG[1])
                hx, hy = 10.5, 3.5
            c.blob(hx, hy, 2.4, 2.2, DOG[1:], None, dither=False)
            c.set(int(hx) + 1, int(hy), INK); c.set(int(hx) - 1, int(hy) - 2, DOG[0])
            c.set(int(hx) + 2, int(hy) + 1, WHT[1])
            c.set(int(hx) - 2, int(hy) + 2, WHT[1]); c.set(int(hx) - 1, int(hy) + 2, WHT[1])
            for dx in range(-3, 1):
                c.set(int(hx) + dx, int(hy) + 3, ramp[1] if dx % 2 else ramp[2])               # bandana
            outline(c)
    c = new('u_whistle', 16, 16)
    box(c, 2, 6, 10, 6, METAL, OL, 'v', 0.95, 0.45)
    box(c, 11, 6, 4, 3, METAL, OL, 'v', 0.95, 0.5)
    c.blob(6, 9, 2, 2, DARK[1:], None, dither=False)
    hline(c, 0, 2, 9, RED[2]); c.set(0, 8, RED[2]); c.set(0, 10, RED[2])
    for (x, y) in ((13, 2), (15, 4), (11, 1)):
        c.set(x, y, YEL[3])
    c = new('u_timer', 16, 16)
    box(c, 3, 0, 10, 2, WOOD, OL, 'v', 0.9, 0.5); box(c, 3, 14, 10, 2, WOOD, OL, 'v', 0.9, 0.5)
    fill_poly(c, [(4, 2), (12, 2), (8.5, 8), (12, 14), (4, 14), (7.5, 8)], GLASS, 0.9, 0.5, 'v')
    fill_poly(c, [(6, 12), (10, 12), (11, 14), (5, 14)], YEL, 0.9, 0.6, 'v', None)
    c.set(8, 9, YEL[3]); c.set(8, 10, YEL[3])
    c = new('u_fence', 16, 16)
    for x in (2, 7, 12):
        box(c, x, 3, 2, 12, WOOD, OL, 'h', 0.9, 0.5)
    hline(c, 1, 14, 6, WOOD[3]); hline(c, 1, 14, 11, WOOD[3])
    c = new('u_sheep', 16, 16)
    src = UI['sheep_r_0'][0]
    for y in range(src.h):
        for x in range(src.w):
            c.set(x + 1, y + 3, src.get(x, y))


def farm_backgrounds():
    from px import vnoise as vn
    W, Hh = 260, 360
    c = Cv(W, Hh)
    SKY = R('#9cc8dc', '#b4d6e4', '#cde4ea', '#e2eeec')
    for y in range(Hh):
        for x in range(W):
            if y < 70:
                c.set(x, y, pick(SKY, y / 70, x, y, True))
    for (px_, top, hw, col, snow) in ((40, 8, 70, R('#7d93a5', '#93a8bb', '#a5b9ca'), 0.28), (150, 0, 90, R('#8aa0b2', '#9fb3c4', '#b6c8d6'), 0.3),
                                       (240, 14, 70, R('#7d93a5', '#93a8bb', '#a5b9ca'), 0.26), (100, 30, 80, R('#6a8c8a', '#7b9c97', '#8eaca4'), 0.0),
                                       (210, 36, 80, R('#6a8c8a', '#7b9c97', '#8eaca4'), 0.0)):
        for y in range(top, 96):
            f = (y - top) / (96 - top)
            half = f * hw + (vn(y * 0.4, px_, 3) - 0.5) * 4
            for x in range(int(px_ - half), int(px_ + half) + 1):
                if 0 <= x < W:
                    lit = x < px_
                    col_ = R('#e8eff5', '#ffffff') if f < snow else col
                    c.set(x, y, pick(col_, (0.85 if lit else 0.3) - f * 0.2, x, y, True))
    GR = R('#5f9450', '#699e57', '#74a85f', '#7fb267', '#8bbc71', '#9bc67f')
    for y in range(80, Hh):
        for x in range(W):
            if y < 92 and c.get(x, y)[3]:
                continue
            t = 0.25 + (y - 80) / (Hh - 80) * 0.45 + (vn(x / 20.0, y / 14.0, 4) - 0.5) * 0.5
            col = pick(GR, t, x, y, True)
            if hsh(x, y, 6) < 0.012:
                col = [H('#f5ca63'), H('#ffffff'), H('#e07a63'), H('#a490cc')][int(hsh(x, y, 7) * 4)]
            c.set(x, y, col)
    for (x, y) in ((20, 300), (230, 140), (40, 160), (200, 320)):
        c.blob(x, y, 4, 2.6, METAL[1:4], OL, dither=False)                                   # rocks
    c.im.save(os.path.join(OUT, 'alpine.png'))
    t = Cv(48, 48)
    for y in range(48):
        for x in range(48):
            col = pick(GR, 0.5 + (vn(x / 7.0, y / 7.0, 9) - 0.5) * 0.5, x, y, True)
            if hsh(x, y, 2) < 0.02:
                col = GR[5]
            t.set(x, y, col)
    t.im.save(os.path.join(OUT, 'orchard.png'))
    # the village square: warm cobbles (La piazza)
    CB = R('#7a6650', '#9a846a', '#b39d80', '#c9b496', '#dccaa8')
    t = Cv(32, 32)
    for y in range(32):
        for x in range(32):
            row = y // 8
            ox = (x + (4 if row % 2 else 0)) % 32
            bx, by = ox % 8, y % 8
            if bx == 0 or by == 0:
                col = CB[0]
            else:
                tt = 0.55 + (vn(x / 5.0, y / 5.0, 13) - 0.5) * 0.5 + (0.15 if by == 1 or bx == 1 else 0) - (0.15 if by == 7 or bx == 7 else 0)
                col = pick(CB[1:], tt, x, y, True)
            t.set(x, y, col)
    t.im.save(os.path.join(OUT, 'cobbles.png'))


# ======================================================================== LA PIAZZA (quiz) AND IL BOSCO (mushrooms)
def fun_sprites():
    from weighgen import SKIN, HAIR, GLASS
    S = 48
    def q(name):
        return new('qz_' + name, S, S)
    def phone(c, x=11, y=3, w=26, h=42, screen=GLASS):
        box(c, x, y, w, h, DARK, OL, 'v', 0.78, 0.35)
        box(c, x + 2, y + 4, w - 4, h - 10, screen, OL, 'v', 0.95, 0.55)
        hline(c, x + w // 2 - 3, x + w // 2 + 3, y + 2, METAL[2])      # earpiece
        hline(c, x + w // 2 - 3, x + w // 2 + 3, y + h - 3, METAL[3])  # home bar
        # subtle screen sheen
        c.line(x + 4, y + 6, x + 8, y + 6, WHITE)
        c.line(x + 4, y + 7, x + 6, y + 7, WHITE)
    def leaf(c, cx, cy, rx, ry=None, ramp=GRN):
        ry = ry if ry is not None else rx * 0.72
        c.blob(cx, cy, rx, ry, ramp[1:], OL, dither=False, spec=ramp[-1])
        c.line(int(cx - rx + 2), int(cy + 1), int(cx + rx - 2), int(cy - 1), ramp[0])
        c.line(int(cx - rx * 0.3), int(cy), int(cx - rx * 0.1), int(cy - ry * 0.5), ramp[0])
        c.line(int(cx + rx * 0.1), int(cy), int(cx + rx * 0.3), int(cy + ry * 0.45), ramp[0])
    def bubble(c, x, y, w, h, ramp, tail_left=True):
        box(c, x, y, w, h, ramp, OL, 'v', 0.96, 0.62)
        tx = x + 5 if tail_left else x + w - 9
        for i in range(5):
            w_ = max(1, 5 - i)
            sx = tx if tail_left else tx + i
            hline(c, sx, sx + w_ - 1, y + h + i, ramp[2] if i < 4 else OL)
            c.set(sx - 1, y + h + i, OL); c.set(sx + w_, y + h + i, OL)

    # 1. phone_leaf — smartphone diagnosing vine leaf disease
    c = q('phone_leaf'); phone(c)
    leaf(c, 24, 20, 8, 6)
    c.blob(26, 18, 2.2, 1.8, RED[1:], None, dither=False)
    c.blob(21, 22, 1.6, 1.4, ORG[1:], None, dither=False)
    for (bx, by, dx, dy) in ((15, 10, 1, 1), (32, 10, -1, 1), (15, 29, 1, -1), (32, 29, -1, -1)):
        hline(c, bx, bx + 3 * dx, by, YEL[3]); vline(c, bx, by, by + 3 * dy, YEL[3])
    box(c, 27, 29, 13, 10, GRN[1:], OL, 'v', 0.95, 0.6)
    c.line(30, 34, 32, 36, WHITE); c.line(32, 36, 37, 31, WHITE)
    c.line(30, 35, 32, 37, WHITE); c.line(32, 37, 37, 32, WHITE)

    # 2. drone — red farm drone scanning crop rows
    c = q('drone')
    for x0 in (2, 30):
        hline(c, x0, x0 + 15, 6, METAL[3]); hline(c, x0 + 2, x0 + 13, 7, METAL[2])
        hline(c, x0 + 4, x0 + 11, 5, WHITE)
    for rx in (10, 37):
        vline(c, rx, 7, 13, DARK[1]); vline(c, rx + 1, 7, 13, METAL[2])
    box(c, 8, 12, 32, 7, RED, OL, 'v', 0.96, 0.45)
    box(c, 16, 10, 16, 4, METAL[1:], OL, 'v', 0.95, 0.55)
    box(c, 19, 19, 10, 5, DARK, OL, 'v', 0.85, 0.4)
    c.blob(24, 21.5, 2.2, 2.0, GLASS[1:], None, dither=False)
    c.set(23, 21, WHITE)
    # scan cone
    for dy in range(15):
        span = 3 + dy
        for xx in range(24 - span, 25 + span):
            if 0 <= xx < S and 24 + dy < S:
                c.blend(xx, 24 + dy, (255, 240, 150, 255), 0.28)
        c.blend(24 - span, 24 + dy, (245, 202, 99, 255), 0.75)
        c.blend(24 + span, 24 + dy, (245, 202, 99, 255), 0.75)
    hline(c, 1, 46, 45, BROWN[1]); hline(c, 1, 46, 44, BROWN[2])
    for lx in (8, 18, 29, 39):
        leaf(c, lx, 40, 4.5, 3.2, RED if lx == 29 else GRN)

    # 3. chat — chatbot speech bubble + mini tractor
    c = q('chat')
    bubble(c, 4, 4, 38, 22, CREAM)
    for x in (13, 22, 31):
        c.blob(x, 15, 2.8, 2.8, TEAL[1:], OL, dither=False, spec=WHITE)
    box(c, 22, 33, 18, 8, GRN, OL, 'v', 0.95, 0.45)
    box(c, 29, 27, 9, 7, GLASS, OL, 'v', 0.95, 0.55)
    vline(c, 24, 29, 33, DARK[1])
    c.blob(26, 42, 4.2, 4.2, DARK[1:], OL, dither=False); c.blob(26, 42, 1.8, 1.8, YEL[1:], None, dither=False)
    c.blob(38, 43, 3.0, 3.0, DARK[1:], OL, dither=False); c.blob(38, 43, 1.2, 1.2, YEL[1:], None, dither=False)
    hline(c, 2, 45, 46, BROWN[1])

    # 4. robot — autonomous weeding farm robot
    c = q('robot')
    vline(c, 22, 5, 11, DARK[1]); c.blob(22, 4, 2.4, 2.4, RED[1:], OL, dither=False, spec=WHITE)
    box(c, 9, 11, 25, 17, YEL, OL, 'v', 0.96, 0.5)
    box(c, 12, 14, 19, 8, DARK, OL, 'v', 0.7, 0.35)
    box(c, 14, 16, 6, 4, GLASS[1:], None, 'v', 0.95, 0.6); c.set(15, 17, WHITE)
    box(c, 23, 16, 6, 4, GLASS[1:], None, 'v', 0.95, 0.6); c.set(24, 17, WHITE)
    # articulated weeding arm
    c.line(34, 19, 41, 26, METAL[1]); c.line(34, 20, 41, 27, OL)
    c.line(41, 26, 39, 36, METAL[2]); c.line(42, 26, 40, 36, OL)
    c.blob(41, 26, 2.2, 2.2, METAL[2:], OL, dither=False)
    # wheels
    for wx in (13, 30):
        c.blob(wx, 33, 5.2, 5.2, DARK[1:], OL, dither=False)
        c.blob(wx, 33, 2.2, 2.2, METAL[2:], None, dither=False)
    # ground, crop seedling vs weed
    box(c, 1, 41, 46, 6, BROWN, OL, 'v', 0.85, 0.45)
    leaf(c, 8, 38, 4, 2.6, GRN)
    c.line(39, 41, 39, 36, GRN[1]); c.blob(39, 35, 3, 2.4, YEL[1:], OL, dither=False)

    # 5. bubbles — language translator
    c = q('bubbles')
    bubble(c, 3, 4, 26, 18, ORG, True)
    # bold pixel "A" inside orange bubble
    c.line(12, 18, 16, 8, WHITE); c.line(13, 18, 17, 8, WHITE)
    c.line(20, 18, 16, 8, WHITE); c.line(19, 18, 15, 8, WHITE)
    hline(c, 13, 19, 14, WHITE); hline(c, 13, 19, 15, WHITE)
    bubble(c, 19, 22, 26, 18, BLUE, False)
    for y in (27, 31, 35):
        hline(c, 24, 40 - (y == 35) * 5, y, WHITE)
        hline(c, 24, 40 - (y == 35) * 5, y + 1, GLASS[2])
    # swap arrows
    c.line(34, 12, 41, 12, TEAL[2]); c.line(39, 10, 41, 12, TEAL[2]); c.line(39, 14, 41, 12, TEAL[2])
    c.line(6, 35, 13, 35, TEAL[2]); c.line(8, 33, 6, 35, TEAL[2]); c.line(8, 37, 6, 35, TEAL[2])

    # 6. camera_cow — barn camera watching cow walk
    c = q('camera_cow')
    box(c, 4, 5, 3, 40, METAL[1:], OL, 'h', 0.9, 0.5)
    box(c, 6, 6, 16, 9, METAL, OL, 'v', 0.96, 0.45)
    box(c, 21, 8, 4, 5, DARK, OL, 'v', 0.8, 0.4); c.set(23, 9, WHITE); c.set(23, 10, GLASS[2])
    c.blob(9, 8, 1.5, 1.5, RED[2:], None, dither=False)
    # detailed spotted cow
    c.blob(30, 30, 11, 7.5, CREAM[1:], OL, dither=False)
    c.blob(41, 25, 4.8, 4.2, CREAM[1:], OL, dither=False)
    c.blob(43, 27, 2.2, 1.8, PINK[2:], None, dither=False)
    c.set(41, 24, INK); c.set(38, 21, WOOD[2]); c.set(42, 21, WOOD[2])
    # black spots
    c.blob(26, 28, 3.2, 2.5, DARK[1:], None, dither=False)
    c.blob(33, 32, 2.6, 2.0, DARK[1:], None, dither=False)
    for lx in (22, 26, 34):
        box(c, lx, 36, 3, 9, CREAM[1:], OL, 'h', 0.9, 0.6)
        hline(c, lx, lx + 2, 44, DARK[0])
    # lifted sore leg + red alert marker
    c.line(38, 36, 43, 42, OL); c.line(39, 36, 44, 42, CREAM[2])
    c.blob(44, 36, 2.5, 2.5, RED[1:], OL, dither=False); c.set(44, 35, WHITE); c.set(44, 37, WHITE)

    # 7. trap — smart insect camera trap
    c = q('trap')
    box(c, 21, 28, 5, 18, WOOD, OL, 'h', 0.95, 0.45)
    box(c, 7, 5, 31, 24, YEL, OL, 'v', 0.96, 0.72)
    box(c, 10, 8, 25, 18, CREAM[1:], YEL[0], 'v', 0.98, 0.85)
    # tiny insects stuck on trap
    for (ix, iy) in ((14, 12), (24, 15), (30, 11), (17, 21), (27, 22), (21, 10)):
        c.blob(ix, iy, 1.8, 1.3, DARK[1:], None, dither=False)
        c.set(ix - 2, iy - 1, DARK[0]); c.set(ix + 2, iy - 1, DARK[0])
    # attached smart camera lens
    box(c, 31, 27, 14, 12, DARK, OL, 'v', 0.85, 0.4)
    c.blob(38, 33, 4.5, 4.5, METAL[1:], OL, dither=False)
    c.blob(38, 33, 2.8, 2.8, GLASS[1:], OL, dither=False, spec=WHITE)
    c.set(33, 29, RED[2])

    # 8. satellite — crop yield forecast from space
    c = q('satellite')
    # deep space sky band
    box(c, 1, 1, 46, 30, R('#18243a', '#243552', '#31476b'), OL, 'v', 0.8, 0.3)
    for (sx, sy) in ((6, 5), (41, 6), (12, 23), (38, 21), (26, 4)):
        c.set(sx, sy, CREAM[3])
    # solar panels with grid
    for px0 in (3, 30):
        box(c, px0, 9, 15, 9, BLUE, OL, 'v', 0.92, 0.5)
        for gx in range(px0 + 4, px0 + 14, 4):
            vline(c, gx, 10, 17, BLUE[0])
        hline(c, px0 + 1, px0 + 13, 13, BLUE[0])
    box(c, 19, 7, 10, 13, METAL, OL, 'v', 0.96, 0.45)
    c.blob(24, 13, 2.4, 2.4, YEL[1:], OL, dither=False)
    # scan beam down to farm patchwork
    for dy in range(13):
        span = 2 + dy
        for xx in range(24 - span, 25 + span):
            c.blend(xx, 21 + dy, (255, 240, 160, 255), 0.3)
    for y in range(33, 47):
        for x in range(1, 47):
            ramp = GRN if ((x // 12) + (y > 39)) % 2 == 0 else YEL
            c.set(x, y, pick(ramp[1:], 0.65 - (y - 33) * 0.02, x, y, True))
    hline(c, 1, 46, 33, OL); hline(c, 1, 46, 46, OL)

    # 9. phone_face — facial recognition unlock
    c = q('phone_face'); phone(c)
    c.blob(24, 21, 7.2, 8.2, SKIN[1:], OL, dither=False)
    c.blob(24, 14, 7.2, 3.6, HAIR[1:], OL, dither=False)
    c.set(21, 20, INK); c.set(21, 21, INK); c.set(27, 20, INK); c.set(27, 21, INK)
    c.line(21, 25, 24, 26, RED[1]); c.line(24, 26, 27, 25, RED[1])
    for (bx, by, dx, dy) in ((15, 10, 1, 1), (32, 10, -1, 1), (15, 31, 1, -1), (32, 31, -1, -1)):
        hline(c, bx, bx + 4 * dx, by, YEL[3]); vline(c, bx, by, by + 4 * dy, YEL[3])
    # tiny landmark dots
    for (lx, ly) in ((20, 22), (28, 22), (24, 23)):
        c.set(lx, ly, TEAL[3])

    # 10. keyboard — predictive smartphone keyboard
    c = q('keyboard'); phone(c, 9, 2, 30, 44)
    box(c, 13, 8, 22, 8, CREAM, OL, 'v', 1, 0.85)
    hline(c, 15, 24, 11, DARK[1]); hline(c, 15, 20, 13, DARK[2])
    # golden suggestion bar
    box(c, 13, 18, 22, 6, YEL, OL, 'v', 0.96, 0.7)
    hline(c, 15, 20, 21, INK); hline(c, 23, 28, 21, INK); hline(c, 30, 33, 21, INK)
    # 3 rows of crisp keys + spacebar
    for ry in (26, 30, 34):
        for rx in range(13, 34, 4):
            box(c, rx, ry, 3, 3, CREAM, DARK[1], 'v', 0.95, 0.75)
    box(c, 18, 38, 12, 2, METAL[2:], None)

    # 11. music — music recommender app
    c = q('music'); phone(c)
    box(c, 15, 9, 18, 18, PURP, OL, 'v', 0.92, 0.45)
    # crisp beamed musical note
    vline(c, 21, 13, 23, WHITE); vline(c, 22, 13, 23, WHITE)
    vline(c, 29, 11, 21, WHITE); vline(c, 30, 11, 21, WHITE)
    c.line(21, 13, 30, 11, WHITE); c.line(21, 14, 30, 12, WHITE)
    c.blob(19.5, 23.5, 2.6, 2.0, WHITE, None, dither=False)
    c.blob(27.5, 21.5, 2.6, 2.0, WHITE, None, dither=False)
    # progress bar + equalizer bars
    hline(c, 15, 32, 31, DARK[2]); hline(c, 15, 25, 31, YEL[3]); c.blob(25, 31, 1.8, 1.8, WHITE, None, dither=False)
    for i, bh in enumerate((4, 7, 5, 8, 4)):
        box(c, 16 + i * 3, 38 - bh, 2, bh, TEAL[2:], None)

    # 12. mail — email spam filter
    c = q('mail')
    box(c, 3, 10, 38, 26, CREAM, OL, 'v', 1, 0.75)
    c.line(4, 11, 22, 25, OL); c.line(40, 11, 22, 25, OL)
    c.line(4, 35, 16, 23, CREAM[0]); c.line(40, 35, 28, 23, CREAM[0])
    # red spam block badge
    c.blob(36, 34, 9, 9, RED[1:], OL, dither=False, spec=RED[3])
    for d in range(-4, 5):
        c.set(36 + d, 34 + d, WHITE); c.set(36 + d, 35 + d, WHITE)
        c.set(36 - d, 34 + d, WHITE); c.set(36 - d, 35 + d, WHITE)

    # 13. sprinkler — timed 6 AM sprinkler
    c = q('sprinkler')
    box(c, 12, 24, 4, 21, METAL[1:], OL, 'h', 0.92, 0.45)
    box(c, 8, 19, 12, 6, METAL, OL, 'v', 0.95, 0.45)
    # sparkling water arcs
    for (dx, dy) in ((-8, -8), (-5, -12), (0, -14), (5, -12), (8, -8), (-11, -3), (11, -3), (-3, -8), (3, -8)):
        c.blob(14 + dx, 18 + dy, 1.8, 2.2, BLUE[2:], OL, dither=False, spec=WHITE)
    # alarm clock face showing 6:00
    c.blob(34, 30, 11, 11, CREAM[2:], OL, dither=False)
    c.blob(27, 20, 3, 2.4, RED[1:], OL, dither=False); c.blob(41, 20, 3, 2.4, RED[1:], OL, dither=False)
    vline(c, 34, 23, 30, INK); vline(c, 34, 30, 37, RED[1])
    c.blob(34, 30, 1.4, 1.4, INK, None, dither=False)
    box(c, 1, 43, 46, 4, GRN, OL, 'v', 0.9, 0.5)

    # 14. calc — pocket calculator
    c = q('calc')
    box(c, 9, 3, 30, 42, METAL[1:], OL, 'v', 0.85, 0.45)
    box(c, 12, 6, 24, 9, GRN[2:], OL, 'v', 0.98, 0.78)
    # crisp LCD digits "12"
    vline(c, 25, 8, 13, GRN[0]); hline(c, 29, 33, 8, GRN[0]); vline(c, 33, 8, 10, GRN[0])
    hline(c, 29, 33, 10, GRN[0]); vline(c, 29, 10, 13, GRN[0]); hline(c, 29, 33, 13, GRN[0])
    for ry in (18, 24, 30, 36):
        for rx in (12, 18, 24, 30):
            ramp = ORG if rx == 30 else (RED if (rx == 12 and ry == 18) else CREAM)
            box(c, rx, ry, 5, 5, ramp, OL, 'v', 0.95, 0.7)

    # 15. scale — electronic cheese scale
    c = q('scale')
    box(c, 5, 34, 38, 10, METAL, OL, 'v', 0.95, 0.45)
    box(c, 17, 36, 14, 6, GRN[2:], OL, 'v', 0.98, 0.78)
    hline(c, 20, 28, 39, GRN[0])
    box(c, 4, 29, 40, 4, METAL[2:], OL, 'v', 0.95, 0.55)
    # golden wheel of cheese with holes
    c.blob(24, 20, 14, 9.5, YEL[1:], OL, dither=False, spec=YEL[-1])
    for (hx, hy, hr) in ((18, 18, 2.0), (27, 22, 2.4), (22, 24, 1.5), (30, 17, 1.6)):
        c.blob(hx, hy, hr, hr * 0.8, ORG[1:], None, dither=False)

    # 16. fence_bolt — electric pasture fence
    c = q('fence_bolt')
    for x in (6, 22, 38):
        box(c, x, 16, 5, 29, WOOD, OL, 'h', 0.95, 0.45)
    for y in (22, 32):
        hline(c, 6, 42, y, YEL[3]); hline(c, 6, 42, y + 1, ORG[2])
    # crisp lightning bolt
    bolt = [(28, 3), (20, 15), (25, 15), (20, 27), (32, 12), (26, 12)]
    fill_poly(c, bolt, YEL[3])
    for i in range(len(bolt)):
        a, b = bolt[i], bolt[(i + 1) % len(bolt)]
        c.line(a[0], a[1], b[0], b[1], OL)
    box(c, 1, 43, 46, 4, GRN, OL, 'v', 0.9, 0.5)

    # 17. bell — barn door alarm bell
    c = q('bell')
    box(c, 21, 5, 6, 5, METAL[1:], OL, 'v', 0.9, 0.5)
    c.blob(24, 22, 13, 14, YEL[1:], OL, dither=False, spec=WHITE)
    box(c, 9, 28, 30, 10, YEL, OL, 'v', 0.92, 0.45)
    c.blob(24, 41, 4.2, 3.2, DARK[1:], OL, dither=False)
    # ringing waves
    for side in (-1, 1):
        cx = 24 + side * 19
        c.line(cx, 16, cx + side * 3, 21, RED[2]); c.line(cx + side * 3, 21, cx, 26, RED[2])
        c.line(cx - side * 1, 16, cx + side * 2, 21, RED[1]); c.line(cx + side * 2, 21, cx - side * 1, 26, RED[1])

    # 18. thermo — greenhouse + thermometer
    c = q('thermo')
    # pitched glass greenhouse
    box(c, 3, 22, 28, 22, GLASS, OL, 'v', 0.95, 0.6)
    fill_poly(c, [(3, 22), (17, 9), (31, 22)], GLASS[2])
    c.line(3, 22, 17, 9, OL); c.line(17, 9, 31, 22, OL)
    vline(c, 17, 9, 43, OL); hline(c, 3, 31, 22, OL); hline(c, 3, 31, 33, GLASS[0])
    for px in (10, 24):
        leaf(c, px, 38, 4.2, 3.0, GRN)
    # thermometer with ticks
    box(c, 36, 5, 7, 31, CREAM, OL, 'h', 0.98, 0.78)
    box(c, 38, 15, 3, 21, RED[1:], None, 'h', 0.95, 0.6)
    c.blob(39.5, 39.5, 5.5, 5.5, RED[1:], OL, dither=False, spec=WHITE)
    for ty in (9, 14, 19, 24, 29):
        hline(c, 34, 36, ty, OL)

    # 19. weather — weather station mast + rain gauge
    c = q('weather')
    box(c, 22, 11, 4, 35, METAL[1:], OL, 'h', 0.9, 0.45)
    hline(c, 10, 38, 12, METAL[2]); hline(c, 10, 38, 13, OL)
    for ax in (10, 38):
        c.blob(ax, 13, 3.8, 3.0, RED[1:], OL, dither=False, spec=WHITE)
    c.blob(24, 8, 3.4, 3.4, METAL[2:], OL, dither=False)
    # graduated rain gauge
    box(c, 30, 26, 12, 18, GLASS, OL, 'v', 0.96, 0.65)
    box(c, 32, 34, 8, 8, BLUE[1:], None, 'v', 0.92, 0.55)
    for ry in (29, 33, 37):
        hline(c, 31, 34, ry, OL)
    # raindrops
    for (rx, ry) in ((7, 22), (14, 27), (6, 34), (13, 38)):
        c.blob(rx, ry, 1.8, 2.5, BLUE[2:], OL, dither=False, spec=WHITE)

    # 20. traffic — village timed traffic light
    c = q('traffic')
    box(c, 22, 36, 4, 11, METAL[1:], OL, 'h', 0.9, 0.45)
    box(c, 15, 3, 18, 35, DARK, OL, 'v', 0.72, 0.35)
    for (ly, ramp, lit) in ((10, RED, False), (20, YEL, False), (30, GRN, True)):
        c.blob(24, ly, 4.5, 4.5, ramp[1:] if lit else DARK[1:], OL, dither=False, spec=WHITE if lit else None)
        hline(c, 18, 30, ly - 5, OL)

    # 21. tractor_gps — GPS guided red tractor
    c = q('tractor_gps')
    box(c, 1, 39, 46, 7, BROWN, OL, 'v', 0.85, 0.45)
    for fx in range(3, 45, 6):
        hline(c, fx, fx + 3, 42, CREAM[3])
    box(c, 10, 22, 24, 11, RED, OL, 'v', 0.96, 0.45)
    box(c, 22, 13, 12, 10, GLASS, OL, 'v', 0.95, 0.55)
    vline(c, 14, 15, 22, DARK[1]); vline(c, 15, 15, 22, DARK[0])
    c.blob(16, 35, 7.2, 7.2, DARK[1:], OL, dither=False); c.blob(16, 35, 3.2, 3.2, YEL[1:], OL, dither=False)
    c.blob(34, 37, 4.8, 4.8, DARK[1:], OL, dither=False); c.blob(34, 37, 2.0, 2.0, YEL[1:], OL, dither=False)
    # roof GPS dome + signal waves
    vline(c, 28, 7, 13, METAL[1]); c.blob(28, 6, 4.2, 2.6, METAL[2:], OL, dither=False, spec=WHITE)
    for r in (4, 8):
        c.line(33 + r // 2, 4, 36 + r // 2, 7, TEAL[3]); c.line(36 + r // 2, 7, 34 + r // 2, 11, TEAL[3])

    # 22. milk — stainless milking unit with flow sensor
    c = q('milk')
    box(c, 9, 15, 28, 29, METAL[1:], OL, 'h', 0.95, 0.42)
    box(c, 13, 9, 20, 7, METAL[2:], OL, 'v', 0.95, 0.55)
    box(c, 14, 22, 18, 16, CREAM[2:], OL, 'v', 1, 0.8)
    for (dx, dy) in ((21, 26), (25, 29), (23, 33)):
        c.blob(dx, dy, 1.8, 2.2, BLUE[2:], OL, dither=False, spec=WHITE)
    # milking hose
    c.line(33, 11, 43, 5, OL); c.line(33, 12, 43, 6, DARK[2]); c.line(33, 13, 43, 7, OL)

    # 23. collar — cow portrait wearing blue step-counter collar
    c = q('collar')
    # cow ears & horns
    c.blob(8, 17, 5, 3, CREAM[1:], OL, dither=False); c.blob(40, 17, 5, 3, CREAM[1:], OL, dither=False)
    c.blob(14, 8, 3, 5, WOOD[2:], OL, dither=False); c.blob(34, 8, 3, 5, WOOD[2:], OL, dither=False)
    # cow face
    c.blob(24, 22, 15, 13, CREAM[1:], OL, dither=False)
    c.blob(16, 17, 4, 3.5, DARK[1:], None, dither=False)
    c.blob(17, 19, 2, 2.2, INK, None, dither=False); c.set(17, 18, WHITE)
    c.blob(31, 19, 2, 2.2, INK, None, dither=False); c.set(31, 18, WHITE)
    c.blob(24, 28, 8.5, 4.8, PINK[2:], OL, dither=False)
    c.blob(20, 28, 1.5, 1.2, PINK[0:], None, dither=False); c.blob(28, 28, 1.5, 1.2, PINK[0:], None, dither=False)
    # bright blue pedometer collar + digital counter box
    box(c, 6, 36, 36, 5, BLUE, OL, 'v', 0.92, 0.5)
    box(c, 19, 34, 10, 9, METAL[1:], OL, 'v', 0.95, 0.5)
    box(c, 21, 36, 6, 4, GRN[2:], None, 'v', 1, 0.8); hline(c, 22, 25, 38, GRN[0])
    # ---- the forest: mushrooms (scene and board), the forager, a pine, basket and hearts
    BRN = R('#4a2c1c', '#6e4128', '#94603a', '#b8844e')
    STEM = R('#b8a88a', '#dcd0b4', '#f2ead8', '#ffffff')
    GREYM = R('#4a5056', '#6a7278', '#8c949a', '#b0b6ba')
    for name, cap, stem, dots in (('mush_good', BRN, STEM, False), ('mush_bad', RED, STEM, True), ('mush_unk', GREYM, GREYM, False)):
        c = new(name, 16, 16)
        box(c, 5, 9, 6, 6, stem, None, 'h', 0.95, 0.5) if name != 'mush_bad' else box(c, 6, 8, 4, 7, stem, None, 'h', 0.95, 0.5)
        if name == 'mush_bad':
            hline(c, 5, 10, 11, stem[1])
        c.blob(8, 7, 7, 4.6, cap[1:], None, dither=False)
        for x in range(1, 15):
            if c.get(x, 9)[3] and c.get(x, 10)[3] == 0:
                c.set(x, 10, cap[0])
        if dots:
            for (x, y) in ((5, 5), (9, 4), (11, 7), (6, 8), (8, 6)):
                c.set(x, y, WHITE)
        c.set(5, 4, cap[-1]); c.set(6, 4, cap[-1])
        outline(c)
    for name, cap, dots in (('mdot_good', BRN, False), ('mdot_bad', RED, True), ('mdot_unk', GREYM, False)):
        c = new(name, 8, 7)
        vline(c, 3, 3, 6, STEM[2] if name != 'mdot_unk' else GREYM[3]); vline(c, 4, 3, 6, STEM[1] if name != 'mdot_unk' else GREYM[2])
        c.blob(3.5, 2.5, 3.4, 2.2, cap[1:], None, dither=False)
        if dots:
            c.set(2, 1, WHITE); c.set(5, 2, WHITE)
        outline(c)
    COAT = R('#2d4a3a', '#3f6650', '#568a6a')
    for f in range(3):
        c = new('forager_%d' % f, 16, 24)
        legs = ((6, 9), (5, 10), (7, 8))[f]
        for i, lx in enumerate(legs):
            vline(c, lx, 17, 22, DWOOD[1] if i else DWOOD[2]); c.set(lx, 23, DARK[0]); c.set(lx + 1, 23, DARK[0])
        box(c, 5, 9, 6, 9, COAT, None, 'h', 0.95, 0.4)
        c.blob(8, 6, 2.6, 2.8, SKIN[1:], None, dither=False); c.set(9, 6, INK)
        hline(c, 4, 12, 3, RED[1]); box(c, 6, 1, 5, 2, RED, None, 'v', 0.95, 0.6)
        arm = (11, 12, 11)[f]
        vline(c, arm, 10, 14, COAT[0])
        box(c, arm - 1, 14, 5, 3, WOOD, None, 'v', 0.95, 0.5); c.line(arm - 1, 14, arm + 1, 12, WOOD[0]); c.line(arm + 1, 12, arm + 3, 14, WOOD[0])
        c.set(4, 12, COAT[0]); c.set(4, 13, SKIN[1])
        outline(c)
    for name, ramp in (('fpine', GRN), ('fpine_d', R('#1e3a32', '#2a4c40', '#3a6050', '#4c7462'))):
        c = new(name, 14, 26)
        box(c, 6, 21, 2, 5, WOOD, None, 'h', 0.8, 0.4)
        for k, (y, w) in enumerate(((3, 2), (7, 3), (11, 4.5), (15, 5.5), (19, 6.5))):
            for yy in range(y - 3, y + 3):
                half = w * (yy - (y - 4)) / 6
                for xx in range(int(7 - half), int(7 + half) + 1):
                    c.set(xx, yy, pick(ramp[1:], 0.75 - (xx - 7 + half) / (2 * half + 0.01) * 0.5, xx, yy, True))
        outline(c, ramp[0])
    c = new('u_basket', 16, 16)
    c.line(3, 7, 7, 2, WOOD[0]); c.line(7, 2, 9, 2, WOOD[0]); c.line(9, 2, 13, 7, WOOD[0])
    box(c, 2, 7, 12, 7, WOOD, OL, 'v', 0.95, 0.45)
    for y in (9, 11):
        hline(c, 2, 13, y, WOOD[1])
    for x in (5, 8, 11):
        vline(c, x, 7, 13, WOOD[2])
    for name, ramp in (('u_heart', RED), ('u_heart_off', DARK)):
        c = new(name, 16, 16)
        c.blob(5, 6, 3.6, 3.4, ramp[1:], None, dither=False); c.blob(11, 6, 3.6, 3.4, ramp[1:], None, dither=False)
        for y in range(7, 15):
            hline(c, 2 + (y - 7) + (1 if y > 8 else 0), 13 - (y - 7) - (1 if y > 8 else 0), y, ramp[2] if y < 10 else ramp[1])
        if name == 'u_heart':
            c.set(4, 4, WHITE); c.set(5, 4, WHITE); c.set(4, 5, WHITE)
        outline(c)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    build_all()
    at, meta = pack()
    at.save(os.path.join(OUT, 'sprites.png'), optimize=True)
    json.dump(meta, open(os.path.join(OUT, 'sprites.json'), 'w'), separators=(',', ':'))
    walls()
    machine_tiles()
    farm_backgrounds()
    print('ui sprites', at.size, len(meta))
