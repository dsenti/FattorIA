"""Generate 4 distinct pixel-art Matese village piazzas for La piazza (rounds 1-4).
Each 180x240 image frames the central question card:
  - Top (y=0..64): sky, distant Matese peaks, village church + bell tower, cute house roofs & garlands.
  - Sides (x=0..28, 152..180): cozy Italian stone/pastel houses, shutters, flower boxes, awnings, lanterns.
  - Bottom (y=184..240): cobblestone square with a distinct village fountain, splashing water, benches & trees.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from px import Cv, H, R, mix, pick, hsh, vnoise

W, H_IMG = 180, 240
INK = H('#22313a')
OUT_DIR = os.path.normpath(os.path.join(os.path.dirname(__file__), '../../assets/ui'))


def draw_sky(cv, ramp, stars=False, moon=False, sun=None, seed=1):
    for y in range(0, 74):
        t = y / 73.0
        for x in range(W):
            cv.set(x, y, pick(ramp, t, x, y, dither=True))
    if stars:
        for i in range(42):
            sx = int(hsh(i, 1, seed) * (W - 4)) + 2
            sy = int(hsh(i, 2, seed) * 34) + 2
            bright = hsh(i, 3, seed)
            c = H('#fff6cf') if bright > 0.7 else H('#c5d4f5') if bright > 0.35 else H('#7c87b8')
            cv.set(sx, sy, c)
            if bright > 0.85:
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    cv.blend(sx + dx, sy + dy, c, 0.4)
    if moon:
        mx, my = 152, 14
        for y in range(my - 7, my + 8):
            for x in range(mx - 7, mx + 8):
                d = math.hypot(x - mx, y - my)
                d2 = math.hypot(x - (mx + 3), y - (my - 1))
                if d <= 5.8 and d2 > 4.6:
                    cv.set(x, y, H('#fbf2c4') if d < 4.5 else H('#e4d28b'))
    if sun:
        sx, sy, sr, sc, glow = sun
        for y in range(max(0, sy - sr - 6), min(72, sy + sr + 7)):
            for x in range(max(0, sx - sr - 6), min(W, sx + sr + 7)):
                d = math.hypot(x - sx, y - sy)
                if d <= sr:
                    cv.set(x, y, sc)
                elif d <= sr + 5:
                    cv.blend(x, y, glow, 0.35 * (1 - (d - sr) / 5.0))


def draw_clouds(cv, clouds, col_hi, col_lo):
    for cx, cy, rx, ry in clouds:
        for y in range(cy - ry - 1, cy + ry + 2):
            for x in range(cx - rx - 1, cx + rx + 2):
                d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
                if d <= 1.0:
                    cv.set(x, y, col_hi if y < cy + 1 else col_lo)


def draw_mountains(cv, peaks, ramp, snow_col, ridge_y=54):
    for x in range(W):
        best_y = ridge_y
        for px_c, py_top, slope in peaks:
            h = py_top + abs(x - px_c) * slope
            if h < best_y:
                best_y = h
        y0 = int(best_y)
        for y in range(y0, 76):
            depth = min(1.0, (y - y0) / 28.0)
            c = pick(ramp, depth, x, y, dither=True)
            if y - y0 < 5 and y0 < 30 and snow_col:
                # snow cap
                if (y - y0) < 3 or hsh(x, y, 9) > 0.55:
                    c = snow_col
            cv.set(x, y, c)


def draw_cobbles(cv, y_top, base_ramp, grout, ring_cx=90, ring_cy=208, night=False):
    for y in range(y_top, H_IMG):
        row_h = 4 if y < 120 else 5 if y < 175 else 6
        ry = (y - y_top) // row_h
        in_row = (y - y_top) % row_h
        for x in range(W):
            w_tile = 6 if y < 120 else 8 if y < 175 else 10
            shift = (ry & 1) * (w_tile // 2)
            tx = (x + shift) // w_tile
            in_col = (x + shift) % w_tile
            dist = math.hypot((x - ring_cx) * 0.9, (y - ring_cy) * 1.45)
            # Subtle decorative stone ring around the fountain area
            ring = abs(dist - 36) < 2.2 or abs(dist - 50) < 2.0
            if in_row == 0 or in_col == 0:
                c = grout
            else:
                n = hsh(tx, ry, 17)
                t = min(1.0, max(0.0, 0.25 + 0.55 * n + (0.15 if y > 190 else 0)))
                c = pick(base_ramp, t, x, y, dither=False)
                if ring:
                    c = mix(c, H('#efe5d0') if not night else H('#6a6c94'), 0.45)
                elif in_row == 1:
                    c = mix(c, H('#ffffff') if not night else H('#8d90bd'), 0.14)
            cv.set(x, y, c)


def draw_window(cv, x, y, w, h, shutter_col, lit=False, night=False, flowers=None):
    # Shutters left & right
    if shutter_col:
        cv.rect(x - 2, y, 2, h, shutter_col)
        cv.rect(x + w, y, 2, h, shutter_col)
        for yy in range(y + 1, y + h, 2):
            cv.set(x - 2, yy, mix(shutter_col, INK, 0.25))
            cv.set(x + w + 1, yy, mix(shutter_col, INK, 0.25))
    # Frame
    cv.rect(x - 1, y - 1, w + 2, h + 2, INK)
    glass = H('#f8d97c') if lit else (H('#28344b') if night else H('#4f738a'))
    glass_hi = H('#fff6cc') if lit else (H('#3a4a69') if night else H('#82adc4'))
    cv.rect(x, y, w, h, glass)
    cv.rect(x, y, max(1, w // 2), max(1, h // 2), glass_hi)
    # Cross mullion
    if w >= 4:
        cv.line(x + w // 2, y, x + w // 2, y + h - 1, INK)
    if h >= 5:
        cv.line(x, y + h // 2, x + w - 1, y + h // 2, INK)
    # Sill
    cv.rect(x - 1, y + h + 1, w + 2, 1, H('#d9cdb8') if not night else H('#5d6180'))
    # Optional flower box
    if flowers:
        cv.rect(x - 1, y + h + 1, w + 2, 2, H('#8f5438'))
        for fx in range(x, x + w):
            cv.set(fx, y + h, H('#4d8546'))
            if (fx + y) % 2 == 0:
                cv.set(fx, y + h - 1, flowers)


def draw_awning(cv, x, y, w, h, c1, c2):
    cv.rect(x - 1, y - 1, w + 2, 1, INK)
    for dx in range(w):
        stripe = c1 if ((dx // 3) % 2 == 0) else c2
        for dy in range(h):
            shade = mix(stripe, INK, 0.18) if dy == h - 1 else stripe
            cv.set(x + dx, y + dy, shade)
        if dx % 3 != 2:
            cv.set(x + dx, y + h, mix(stripe, INK, 0.35))


def draw_house(cv, x, y, w, h, wall_ramp, roof_ramp, shutter_col, awning=None, lit=False, night=False, flowers=None, roof_h=12):
    # Roof trapezoid / pitched
    for dy in range(roof_h):
        inset = max(0, (roof_h - 1 - dy) // 2)
        rx0 = x - 2 + inset
        rx1 = x + w + 2 - inset
        t = dy / max(1, roof_h - 1)
        rc = pick(roof_ramp, t, 0, dy, dither=False)
        for xx in range(rx0, rx1):
            # Roof tile texture
            tc = mix(rc, INK, 0.18) if (dy % 3 == 2 or (xx + (dy // 3) * 2) % 4 == 0) else rc
            cv.set(xx, y - roof_h + dy, tc)
        cv.set(rx0 - 1, y - roof_h + dy, INK)
        cv.set(rx1, y - roof_h + dy, INK)
    cv.line(x - 2 + (roof_h - 1) // 2, y - roof_h - 1, x + w + 2 - (roof_h - 1) // 2, y - roof_h - 1, INK)
    # Eave shadow
    cv.rect(x - 2, y, w + 4, 2, INK)

    # Wall with subtle plaster/stone variation
    for yy in range(y + 2, y + h):
        for xx in range(x, x + w):
            t = 0.25 + 0.55 * ((xx - x) / max(1, w)) + 0.15 * hsh(xx // 3, yy // 3, x)
            cv.set(xx, yy, pick(wall_ramp, t, xx, yy, dither=False))
    # Wall outline
    cv.line(x - 1, y + 2, x - 1, y + h, INK)
    cv.line(x + w, y + 2, x + w, y + h, INK)
    cv.line(x, y + h, x + w - 1, y + h, INK)

    # Windows in rows
    win_w, win_h = 6, 8
    cols = max(1, (w - 6) // 13)
    gap = (w - cols * win_w) // (cols + 1)
    rows = max(1, (h - 16) // 18)
    for r in range(rows):
        wy = y + 7 + r * 18
        if wy + win_h + 4 > y + h - (14 if awning else 4):
            break
        for c in range(cols):
            wx = x + gap + c * (win_w + gap)
            is_lit = lit and (hsh(wx, wy, 5) > 0.25)
            draw_window(cv, wx, wy, win_w, win_h, shutter_col, lit=is_lit, night=night, flowers=flowers if r == 0 else None)

    # Optional street-level awning & shop arch
    if awning and h >= 28:
        ay = y + h - 14
        aw = min(w - 4, 22)
        ax = x + (w - aw) // 2
        # Door/arch under awning
        cv.rect(ax + 3, ay + 4, aw - 6, 10, H('#543b2c') if not lit else H('#8c5d37'))
        cv.rect(ax + 4, ay + 5, aw - 8, 8, H('#f3cf72') if lit else H('#3a271d'))
        draw_awning(cv, ax, ay, aw, 5, awning[0], awning[1])


def draw_church(cv, cx, base_y, style=1, night=False):
    """Draw a charming Matese village church with bell tower, rose window & pediment in the upper piazza."""
    stone = R('#e8dfc8', '#d7cbb0', '#bfb092', '#9b8b6f') if not night else R('#6c6d8c', '#575875', '#44455e', '#323348')
    roof = R('#cf6a4c', '#b55038', '#8c3927') if not night else R('#733a3d', '#592c32', '#401e26')
    gold = H('#f5ca63')
    glow = H('#ffe694') if night else H('#f0c869')

    if style == 1:
        # Classic Italian church left-of-center + red-roofed bell tower with clock
        bw, bh = 38, 34
        bx = cx - bw // 2
        by = base_y - bh
        # Triangular pediment roof
        for dy in range(14):
            hw = int((dy / 13.0) * (bw // 2 + 3))
            c = pick(roof, dy / 13.0, 0, dy, dither=False)
            cv.line(cx - hw, by - 14 + dy, cx + hw, by - 14 + dy, c)
            cv.set(cx - hw - 1, by - 14 + dy, INK)
            cv.set(cx + hw + 1, by - 14 + dy, INK)
        # Cross on gable
        cv.line(cx, by - 20, cx, by - 14, gold)
        cv.line(cx - 2, by - 18, cx + 2, by - 18, gold)
        # Facade body
        for yy in range(by, base_y):
            for xx in range(bx, bx + bw):
                cv.set(xx, yy, pick(stone, 0.2 + 0.5 * ((xx - bx) / bw), xx, yy, dither=False))
        cv.line(bx - 1, by, bx - 1, base_y, INK)
        cv.line(bx + bw, by, bx + bw, base_y, INK)
        # Rose window
        rx, ry = cx, by + 9
        for yy in range(ry - 5, ry + 6):
            for xx in range(rx - 5, rx + 6):
                d = math.hypot(xx - rx, yy - ry)
                if d <= 4.7:
                    cv.set(xx, yy, INK if d > 3.6 else (glow if (xx == rx or yy == ry) else H('#5887a8')))
        # Arched wooden portal
        cv.rect(cx - 6, base_y - 12, 12, 12, H('#6b442b'))
        cv.line(cx - 6, base_y - 12, cx - 6, base_y, INK)
        cv.line(cx + 6, base_y - 12, cx + 6, base_y, INK)
        # Bell tower on the right side of the church
        tx, tw, th = bx + bw - 2, 16, 46
        ty = base_y - th
        for yy in range(ty, base_y):
            for xx in range(tx, tx + tw):
                cv.set(xx, yy, pick(stone, 0.3 + 0.5 * ((xx - tx) / tw), xx, yy, dither=False))
        cv.line(tx - 1, ty, tx - 1, base_y, INK)
        cv.line(tx + tw, ty, tx + tw, base_y, INK)
        # Steep spire roof
        tcx = tx + tw // 2
        for dy in range(13):
            hw = int((dy / 12.0) * (tw // 2 + 2))
            cv.line(tcx - hw, ty - 13 + dy, tcx + hw, ty - 13 + dy, pick(roof, dy / 12.0, 0, dy, dither=False))
            cv.set(tcx - hw - 1, ty - 13 + dy, INK)
            cv.set(tcx + hw + 1, ty - 13 + dy, INK)
        cv.line(tcx, ty - 18, tcx, ty - 13, gold)
        cv.line(tcx - 2, ty - 16, tcx + 2, ty - 16, gold)
        # Belfry arch + golden bell
        cv.rect(tcx - 4, ty + 4, 8, 9, H('#313e4a'))
        cv.rect(tcx - 2, ty + 7, 4, 4, gold)
        # Clock face
        cv.rect(tcx - 3, ty + 16, 6, 6, H('#fbf7ef'))
        cv.set(tcx, ty + 18, INK)
        cv.set(tcx + 1, ty + 19, INK)

    elif style == 2:
        # Twin-arch stone church with wide bell-gable (campanile a vela)
        bw, bh = 46, 36
        bx, by = cx - bw // 2, base_y - bh
        # Roof
        for dy in range(11):
            hw = int((dy / 10.0) * (bw // 2 + 3))
            cv.line(cx - hw, by - 11 + dy, cx + hw, by - 11 + dy, pick(roof, dy / 10.0, 0, dy, dither=False))
            cv.set(cx - hw - 1, by - 11 + dy, INK)
            cv.set(cx + hw + 1, by - 11 + dy, INK)
        # Bell-gable rising above center
        cv.rect(cx - 10, by - 22, 20, 12, stone[1])
        cv.line(cx - 11, by - 22, cx - 11, by - 10, INK)
        cv.line(cx + 10, by - 22, cx + 10, by - 10, INK)
        cv.line(cx - 10, by - 23, cx + 9, by - 23, INK)
        # Two bell arches
        for ox in (-5, 3):
            cv.rect(cx + ox, by - 19, 4, 6, H('#313e4a'))
            cv.rect(cx + ox + 1, by - 16, 2, 3, gold)
        cv.line(cx, by - 27, cx, by - 23, gold)
        cv.line(cx - 2, by - 25, cx + 2, by - 25, gold)
        # Facade
        for yy in range(by, base_y):
            for xx in range(bx, bx + bw):
                cv.set(xx, yy, pick(stone, 0.15 + 0.55 * ((xx - bx) / bw), xx, yy, dither=False))
        cv.line(bx - 1, by, bx - 1, base_y, INK)
        cv.line(bx + bw, by, bx + bw, base_y, INK)
        # Rose window + side lancets
        rx, ry = cx, by + 10
        for yy in range(ry - 5, ry + 6):
            for xx in range(rx - 5, rx + 6):
                d = math.hypot(xx - rx, yy - ry)
                if d <= 5:
                    cv.set(xx, yy, INK if d > 3.8 else (H('#e89a5a') if (xx + yy) % 2 == 0 else H('#5895b8')))
        for sx in (bx + 7, bx + bw - 11):
            cv.rect(sx, by + 9, 4, 9, H('#3f5d75'))
            cv.rect(sx - 1, by + 8, 6, 1, INK)
        # Three arched portico openings at bottom
        for px in (cx - 14, cx - 4, cx + 6):
            cv.rect(px, base_y - 11, 8, 11, H('#543b2c'))

    elif style == 3:
        # Sunset medieval church with tall central-left campanile & warm lit windows
        bw, bh = 40, 32
        bx, by = cx - bw // 2 + 5, base_y - bh
        # Tall campanile on the left
        tx, tw, th = bx - 14, 16, 46
        ty = base_y - th
        for yy in range(ty, base_y):
            for xx in range(tx, tx + tw):
                cv.set(xx, yy, pick(stone, 0.25 + 0.55 * ((xx - tx) / tw), xx, yy, dither=False))
        cv.line(tx - 1, ty, tx - 1, base_y, INK)
        cv.line(tx + tw, ty, tx + tw, base_y, INK)
        tcx = tx + tw // 2
        for dy in range(11):
            hw = int((dy / 10.0) * (tw // 2 + 2))
            cv.line(tcx - hw, ty - 11 + dy, tcx + hw, ty - 11 + dy, pick(roof, dy / 10.0, 0, dy, dither=False))
            cv.set(tcx - hw - 1, ty - 11 + dy, INK)
            cv.set(tcx + hw + 1, ty - 11 + dy, INK)
        cv.line(tcx, ty - 16, tcx, ty - 11, gold)
        cv.line(tcx - 2, ty - 14, tcx + 2, ty - 14, gold)
        cv.rect(tcx - 4, ty + 4, 8, 9, H('#3b2834'))
        cv.rect(tcx - 2, ty + 7, 4, 4, gold)
        # Warm lit tower slit
        cv.rect(tcx - 2, ty + 18, 4, 6, H('#ffd87a'))
        # Main church facade
        fcx = bx + bw // 2
        for dy in range(12):
            hw = int((dy / 11.0) * (bw // 2 + 2))
            cv.line(fcx - hw, by - 12 + dy, fcx + hw, by - 12 + dy, pick(roof, dy / 11.0, 0, dy, dither=False))
            cv.set(fcx - hw - 1, by - 12 + dy, INK)
            cv.set(fcx + hw + 1, by - 12 + dy, INK)
        for yy in range(by, base_y):
            for xx in range(bx, bx + bw):
                cv.set(xx, yy, pick(stone, 0.2 + 0.5 * ((xx - bx) / bw), xx, yy, dither=False))
        cv.line(bx - 1, by, bx - 1, base_y, INK)
        cv.line(bx + bw, by, bx + bw, base_y, INK)
        # Glowing sunset rose window
        rx, ry = fcx, by + 10
        for yy in range(ry - 5, ry + 6):
            for xx in range(rx - 5, rx + 6):
                d = math.hypot(xx - rx, yy - ry)
                if d <= 5:
                    cv.set(xx, yy, INK if d > 3.8 else (H('#ffe499') if d < 2.2 else H('#e07a5f')))
        cv.rect(fcx - 5, base_y - 12, 10, 12, H('#6e422b'))

    else:
        # Style 4: Twilight festival church with tall glowing bell tower & stained-glass rose window
        bw, bh = 40, 34
        bx, by = cx - bw // 2 - 4, base_y - bh
        fcx = bx + bw // 2
        # Main church first
        for dy in range(12):
            hw = int((dy / 11.0) * (bw // 2 + 2))
            cv.line(fcx - hw, by - 12 + dy, fcx + hw, by - 12 + dy, pick(roof, dy / 11.0, 0, dy, dither=False))
            cv.set(fcx - hw - 1, by - 12 + dy, INK)
            cv.set(fcx + hw + 1, by - 12 + dy, INK)
        cv.line(fcx, by - 18, fcx, by - 12, gold)
        cv.line(fcx - 2, by - 16, fcx + 2, by - 16, gold)
        for yy in range(by, base_y):
            for xx in range(bx, bx + bw):
                cv.set(xx, yy, pick(stone, 0.2 + 0.55 * ((xx - bx) / bw), xx, yy, dither=False))
        cv.line(bx - 1, by, bx - 1, base_y, INK)
        cv.line(bx + bw, by, bx + bw, base_y, INK)
        # Glowing multicolor stained-glass rose window
        rx, ry = fcx, by + 10
        for yy in range(ry - 6, ry + 7):
            for xx in range(rx - 6, rx + 7):
                d = math.hypot(xx - rx, yy - ry)
                if d <= 5.8:
                    if d > 4.6:
                        cv.set(xx, yy, INK)
                    elif d < 2.0:
                        cv.set(xx, yy, H('#fff4b8'))
                    elif (xx - rx) * (yy - ry) > 0:
                        cv.set(xx, yy, H('#6ee0f5'))
                    else:
                        cv.set(xx, yy, H('#f59a58'))
        # Lit portal
        cv.rect(fcx - 5, base_y - 12, 10, 12, H('#f5c969'))
        cv.rect(fcx - 4, base_y - 11, 8, 11, H('#8f542a'))
        # Grand illuminated bell tower cleanly beside right side of church
        tx, tw, th = bx + bw - 2, 16, 46
        ty = base_y - th
        for yy in range(ty, base_y):
            for xx in range(tx, tx + tw):
                cv.set(xx, yy, pick(stone, 0.2 + 0.55 * ((xx - tx) / tw), xx, yy, dither=False))
        cv.line(tx - 1, ty, tx - 1, base_y, INK)
        cv.line(tx + tw, ty, tx + tw, base_y, INK)
        tcx = tx + tw // 2
        for dy in range(11):
            hw = int((dy / 10.0) * (tw // 2 + 2))
            cv.line(tcx - hw, ty - 11 + dy, tcx + hw, ty - 11 + dy, pick(roof, dy / 10.0, 0, dy, dither=False))
            cv.set(tcx - hw - 1, ty - 11 + dy, INK)
            cv.set(tcx + hw + 1, ty - 11 + dy, INK)
        cv.line(tcx, ty - 16, tcx, ty - 11, gold)
        cv.line(tcx - 2, ty - 14, tcx + 2, ty - 14, gold)
        # Warm glowing belfry & clock
        cv.rect(tcx - 4, ty + 4, 8, 9, H('#f5c660'))
        cv.rect(tcx - 2, ty + 7, 4, 4, H('#8f5920'))
        cv.rect(tcx - 3, ty + 17, 6, 6, H('#fff2ba'))
        cv.set(tcx, ty + 19, INK)
        cv.set(tcx + 1, ty + 20, INK)


def draw_cypress(cv, cx, base_y, h=22, night=False):
    ramp = R('#5a8f49', '#3f6e3a', '#294d2c') if not night else R('#315744', '#223e36', '#162926')
    cv.rect(cx - 1, base_y - 4, 2, 4, H('#5c4030'))
    for dy in range(h - 3):
        t = dy / max(1, h - 4)
        hw = max(1, int(math.sin(t * math.pi) * 4.2 + 0.6))
        yy = base_y - 4 - dy
        for dx in range(-hw, hw + 1):
            shade = 0.15 + 0.65 * ((dx + hw) / max(1, 2 * hw))
            cv.set(cx + dx, yy, pick(ramp, shade, cx + dx, yy, dither=False))
        cv.set(cx - hw - 1, yy, INK)
        cv.set(cx + hw + 1, yy, INK)


def draw_potted_tree(cv, cx, base_y, night=False, lemons=False):
    # Terracotta pot
    cv.rect(cx - 3, base_y - 4, 6, 4, H('#b85d3d') if not night else H('#783e32'))
    cv.rect(cx - 4, base_y - 5, 8, 1, H('#d47a57') if not night else H('#8f4d3f'))
    cv.rect(cx - 1, base_y - 9, 2, 4, H('#5c3e2c'))
    ramp = R('#7bb85c', '#589448', '#396b34') if not night else R('#427354', '#2c5442', '#1d3832')
    cv.blob(cx, base_y - 12, 5.2, 4.6, ramp, outline=INK, dither=False)
    if lemons:
        for lx, ly in [(cx - 2, base_y - 13), (cx + 2, base_y - 11), (cx, base_y - 14)]:
            cv.set(lx, ly, H('#f7dc59'))


def draw_lantern(cv, cx, base_y, night=False):
    pole = H('#33404a') if not night else H('#242b38')
    cv.rect(cx, base_y - 16, 1, 16, pole)
    cv.rect(cx - 1, base_y - 2, 3, 2, pole)
    cv.rect(cx - 2, base_y - 19, 5, 4, INK)
    lamp = H('#ffeb99') if night else H('#f7e8c1')
    cv.rect(cx - 1, base_y - 18, 3, 2, lamp)
    cv.rect(cx - 1, base_y - 20, 3, 1, pole)
    if night:
        for y in range(base_y - 26, base_y - 8):
            for x in range(cx - 9, cx + 10):
                d = math.hypot(x - cx, y - (base_y - 17))
                if d < 9:
                    cv.blend(x, y, H('#ffdd78'), 0.28 * (1 - d / 9.0))


def draw_bunting(cv, x0, y0, x1, y1, sag, colors, lights=False):
    steps = max(1, abs(x1 - x0))
    for i in range(steps + 1):
        t = i / steps
        x = int(round(x0 + (x1 - x0) * t))
        y = int(round(y0 + (y1 - y0) * t + math.sin(t * math.pi) * sag))
        cv.set(x, y, H('#3d4354'))
        if lights and i % 7 == 3:
            c = colors[(i // 7) % len(colors)]
            cv.rect(x - 1, y + 1, 2, 2, c)
            for dy in range(-2, 4):
                for dx in range(-3, 4):
                    d = math.hypot(dx, dy - 1)
                    if 1.2 < d < 3.6:
                        cv.blend(x + dx, y + dy, c, 0.35 * (1 - d / 3.6))
        elif (not lights) and i % 8 == 4:
            c = colors[(i // 8) % len(colors)]
            cv.line(x - 2, y + 1, x + 2, y + 1, c)
            cv.line(x - 1, y + 2, x + 1, y + 2, c)
            cv.set(x, y + 3, c)


def draw_fountain(cv, cx, cy, style=1, night=False):
    """Draw a charming pixel-art Italian village fountain in the lower piazza square (y~190..234)."""
    stone = R('#ede6d6', '#d6ccb6', '#b8ab92', '#8f826b') if not night else R('#8a8ca8', '#6b6d8a', '#50526e', '#3a3b52')
    water = R('#8ae3f5', '#4cb4d4', '#2e7da3') if not night else R('#7ff2f5', '#3e9ec2', '#235e82')
    foam = H('#eefbff')

    # Soft ground shadow under fountain
    for y in range(cy + 8, cy + 20):
        for x in range(cx - 28, cx + 29):
            if ((x - cx) / 27.0) ** 2 + ((y - (cy + 14)) / 6.0) ** 2 <= 1.0:
                cv.blend(x, y, INK, 0.25)

    # Outer stone rim (elliptical or octagonal)
    rx, ry = (24, 9) if style in (1, 3) else (26, 10)
    # Stone basin wall (front depth)
    for dy in range(7):
        for x in range(cx - rx, cx + rx + 1):
            nx = (x - cx) / rx
            if abs(nx) <= 1.0:
                yb = cy + int(math.sqrt(max(0.0, 1 - nx * nx)) * ry) + dy
                c = pick(stone, 0.45 + 0.45 * (nx * 0.5 + 0.5), x, yb, dither=False)
                cv.set(x, yb, INK if dy == 6 else c)
        cv.set(cx - rx - 1, cy + dy, INK)
        cv.set(cx + rx + 1, cy + dy, INK)

    # Basin rim top & water pool inside
    for y in range(cy - ry - 1, cy + ry + 2):
        for x in range(cx - rx - 1, cx + rx + 2):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            di = ((x - cx) / (rx - 4)) ** 2 + ((y - cy) / (ry - 2.6)) ** 2
            if d <= 1.0:
                if di <= 1.0:
                    # Sparkling water
                    ripple = 0.25 + 0.55 * ((y - (cy - ry)) / (2 * ry)) + (0.2 if (x + y) % 5 == 0 else 0)
                    wc = pick(water, ripple, x, y, dither=False)
                    if style == 3 and (x + y) % 4 == 0:
                        wc = mix(wc, H('#f5ca79'), 0.35)  # sunset shimmer
                    cv.set(x, y, wc)
                else:
                    # Stone rim
                    shade = 0.1 + 0.4 * ((y - (cy - ry)) / (2 * ry))
                    cv.set(x, y, pick(stone, shade, x, y, dither=False))
            elif d <= 1.13:
                cv.set(x, y, INK)

    # Central sculpted pedestal & upper basin
    cv.rect(cx - 4, cy - 12, 8, 13, stone[1])
    cv.line(cx - 4, cy - 12, cx - 4, cy, INK)
    cv.line(cx + 4, cy - 12, cx + 4, cy, INK)
    # Upper bowl
    ub_w = 11 if style in (1, 2) else 13
    for y in range(cy - 15, cy - 9):
        hw = ub_w - max(0, (y - (cy - 13)) * 2)
        for x in range(cx - hw, cx + hw + 1):
            c = water[0] if y == cy - 15 and abs(x - cx) < hw - 1 else pick(stone, 0.25 + 0.4 * ((x - cx + hw) / (2 * hw + 1)), x, y, dither=False)
            cv.set(x, y, c)
        cv.set(cx - hw - 1, y, INK)
        cv.set(cx + hw + 1, y, INK)
    cv.line(cx - ub_w, cy - 16, cx + ub_w, cy - 16, INK)

    # Finial spout on top
    cv.rect(cx - 2, cy - 22, 4, 6, stone[0])
    cv.line(cx - 3, cy - 22, cx - 3, cy - 16, INK)
    cv.line(cx + 2, cy - 22, cx + 2, cy - 16, INK)
    cv.rect(cx - 1, cy - 24, 2, 2, H('#f5ca63') if style in (2, 4) else stone[0])

    # Parabolic sparkling water jets arcing from finial to upper bowl and down to pool!
    for side in (-1, 1):
        for step in range(1, 13):
            t = step / 12.0
            wx = int(round(cx + side * t * 10))
            wy = int(round(cy - 23 - math.sin(t * math.pi) * 6 + t * 9))
            cv.set(wx, wy, foam if step % 2 == 0 else water[0])
        for step in range(1, 14):
            t = step / 13.0
            wx = int(round(cx + side * (ub_w - 1 + t * 7)))
            wy = int(round(cy - 14 + t * t * 14))
            cv.set(wx, wy, foam if step % 3 == 0 else water[0])
            if step == 13:
                cv.set(wx - 1, wy, foam)
                cv.set(wx + 1, wy, foam)

    # Twilight fountain illumination for Piazza 4!
    if night:
        for y in range(cy - 20, cy + 12):
            for x in range(cx - 26, cx + 27):
                d = math.hypot((x - cx) * 0.7, y - (cy - 4))
                if d < 20:
                    cv.blend(x, y, H('#7ef5ff'), 0.16 * (1 - d / 20.0))


def build_piazza(idx):
    cv = Cv(W, H_IMG)
    night = (idx == 4)

    if idx == 1:
        # Piazza 1: Sunny Morning Market (Mercato del mattino)
        draw_sky(cv, R('#68a9d1', '#88c3e0', '#b7dfed'), sun=(150, 14, 7, H('#fff4b8'), H('#ffe68a')), seed=1)
        draw_clouds(cv, [(36, 15, 14, 5), (48, 17, 10, 4), (110, 11, 13, 4)], H('#f8fbfc'), H('#dbeaf2'))
        draw_mountains(cv, [(26, 26, 0.75), (78, 22, 0.65), (142, 24, 0.7)], R('#92a5b8', '#73899e', '#58707d'), H('#f2f6f8'))
        draw_cobbles(cv, 62, R('#d9ccb4', '#c9b89c', '#b5a284', '#9e8c70'), H('#85745b'), ring_cx=90, ring_cy=210)
        # Background village skyline + Church (top visible zone!)
        draw_church(cv, 84, 66, style=1, night=False)
        # Cute flanking houses left & right (visible at sides & top corners!)
        draw_house(cv, 2, 48, 34, 66, R('#f2e3c6', '#e0ceab', '#c9b58f'), R('#cf694c', '#b04e36', '#8a3925'), H('#4e7d55'), awning=(H('#cf4f3d'), H('#fbf7ef')), flowers=H('#e35454'))
        draw_house(cv, 144, 50, 34, 68, R('#f0d0b4', '#deb897', '#c79f7d'), R('#c97847', '#ad5f32', '#874623'), H('#4d738a'), awning=(H('#e09e3e'), H('#fbf7ef')), flowers=H('#f0c846'))
        draw_house(cv, 0, 118, 26, 68, R('#ebe2cc', '#d9ceb4', '#c2b599'), R('#c7664c', '#a84d36', '#823724'), H('#527a56'), awning=(H('#4e875c'), H('#fbf7ef')), roof_h=10)
        draw_house(cv, 154, 120, 26, 68, R('#f2deba', '#e0c79c', '#c9ad7f'), R('#c46846', '#a34f32', '#7d3922'), H('#7d5442'), awning=(H('#cf5242'), H('#fbf7ef')), roof_h=10)
        # Festive bunting across upper square
        draw_bunting(cv, 28, 42, 152, 44, 8, [H('#e05848'), H('#f5c956'), H('#4ea3c4'), H('#5ea35c')])
        # Cypresses & potted trees framing square
        draw_cypress(cv, 44, 66, 20)
        draw_cypress(cv, 134, 66, 18)
        draw_potted_tree(cv, 24, 212)
        draw_potted_tree(cv, 156, 212)
        draw_lantern(cv, 38, 206)
        draw_lantern(cv, 142, 206)
        draw_fountain(cv, 90, 210, style=1, night=False)

    elif idx == 2:
        # Piazza 2: Sunny Midday Piazza della Loggia (Casi difficili)
        draw_sky(cv, R('#5da5cf', '#84c2de', '#cbe4e6'), sun=(30, 14, 6, H('#fff6c7'), H('#ffeb99')), seed=2)
        draw_clouds(cv, [(72, 13, 15, 4), (138, 17, 14, 5)], H('#ffffff'), H('#dcebf0'))
        draw_mountains(cv, [(18, 28, 0.7), (96, 23, 0.6), (160, 25, 0.72)], R('#8fa6b5', '#6e8a9c', '#547380'), H('#f2f7f8'))
        draw_cobbles(cv, 62, R('#ded3be', '#cbbda4', '#b8a88c', '#a39175'), H('#877862'), ring_cx=90, ring_cy=210)
        # Twin-arch bell-gable church centered slightly right
        draw_church(cv, 96, 66, style=2, night=False)
        # Pastel butter-yellow & sage-green village houses
        draw_house(cv, 2, 46, 36, 70, R('#f5e5b8', '#e6d19c', '#cfb77e'), R('#c46445', '#a64d32', '#803722'), H('#45788f'), awning=(H('#3f7ba3'), H('#fbf7ef')), flowers=H('#e04f5c'))
        draw_house(cv, 144, 48, 34, 68, R('#d9e3cb', '#c2cfa9', '#a6b58c'), R('#c97049', '#ab5735', '#854024'), H('#7a533e'), awning=(H('#4e8053'), H('#fbf7ef')), flowers=H('#f5a642'))
        draw_house(cv, 0, 120, 26, 66, R('#f0d8c0', '#dec1a4', '#c7a787'), R('#bf6145', '#9e4931', '#783421'), H('#4c785c'), awning=(H('#d66549'), H('#fbf7ef')), roof_h=10)
        draw_house(cv, 154, 120, 26, 66, R('#f5e8c8', '#e3d3ae', '#cbb990'), R('#c76e46', '#a65532', '#803e22'), H('#446d87'), awning=(H('#42779c'), H('#fbf7ef')), roof_h=10)
        draw_bunting(cv, 30, 40, 150, 42, 7, [H('#4287b8'), H('#f5ca63'), H('#fbf7ef'), H('#5ea663')])
        draw_cypress(cv, 48, 66, 22)
        draw_cypress(cv, 58, 66, 17)
        draw_cypress(cv, 136, 66, 20)
        draw_potted_tree(cv, 26, 214, lemons=True)
        draw_potted_tree(cv, 154, 214, lemons=True)
        draw_lantern(cv, 42, 208)
        draw_lantern(cv, 138, 208)
        draw_fountain(cv, 90, 210, style=2, night=False)

    elif idx == 3:
        # Piazza 3: Warm Golden Sunset Square (Regole, dati o IA?)
        draw_sky(cv, R('#54628f', '#9c6c82', '#de8b6b', '#f7ca7c'), sun=(136, 32, 9, H('#fff0b3'), H('#ffa866')), seed=3)
        draw_clouds(cv, [(44, 16, 16, 4), (108, 12, 14, 4)], H('#ffdcb0'), H('#d98d77'))
        draw_mountains(cv, [(22, 27, 0.72), (84, 24, 0.62), (146, 26, 0.7)], R('#856880', '#69516b', '#4d3b54'), H('#f7cfa6'))
        draw_cobbles(cv, 62, R('#d6bc9c', '#c2a382', '#ab8b6b', '#8f7256'), H('#6e5540'), ring_cx=90, ring_cy=210)
        # Sunset medieval church with tall left campanile
        draw_church(cv, 88, 66, style=3, night=False)
        # Rose-terracotta & warm ochre stone houses with glowing windows
        draw_house(cv, 2, 48, 34, 68, R('#edc2b2', '#d9a796', '#bf8c7a'), R('#a84d3b', '#8c3b2c', '#6b2a1f'), H('#4a5f6e'), awning=(H('#e09a43'), H('#fbf2dc')), lit=True, flowers=H('#f5d056'))
        draw_house(cv, 144, 48, 34, 68, R('#f0d4a8', '#dbb988', '#c29e6c'), R('#b0523c', '#913e2b', '#6e2c1d'), H('#5c463c'), awning=(H('#bf4b43'), H('#fbf2dc')), lit=True, flowers=H('#f06c5b'))
        draw_house(cv, 0, 120, 26, 66, R('#e8c8b0', '#d4b096', '#ba9479'), R('#a34a39', '#853829', '#63271c'), H('#466154'), awning=(H('#d67842'), H('#fbf2dc')), lit=True, roof_h=10)
        draw_house(cv, 154, 120, 26, 66, R('#ebcfa2', '#d6b685', '#bd9b68'), R('#ab503a', '#8c3d2a', '#692a1c'), H('#4f5c73'), awning=(H('#c95344'), H('#fbf2dc')), lit=True, roof_h=10)
        draw_bunting(cv, 26, 40, 154, 42, 9, [H('#ffdf78'), H('#ff8d5c'), H('#fff0ba')], lights=True)
        draw_cypress(cv, 44, 66, 20)
        draw_cypress(cv, 136, 66, 19)
        draw_potted_tree(cv, 24, 214, lemons=True)
        draw_potted_tree(cv, 156, 214, lemons=True)
        draw_lantern(cv, 40, 206, night=True)
        draw_lantern(cv, 140, 206, night=True)
        draw_fountain(cv, 90, 210, style=3, night=False)

    else:
        # Piazza 4: Starry Twilight Festival Piazza (Che tipo di IA è?)
        draw_sky(cv, R('#171830', '#272a4f', '#424273', '#5c5585'), stars=True, moon=True, seed=4)
        draw_mountains(cv, [(26, 26, 0.72), (82, 22, 0.64), (144, 24, 0.72)], R('#4e527a', '#3b3e61', '#2b2d4a'), H('#b8c2e0'))
        draw_cobbles(cv, 62, R('#686a87', '#565873', '#454761', '#35374d'), H('#27293b'), ring_cx=90, ring_cy=210, night=True)
        # Illuminated twilight festival church
        draw_church(cv, 88, 66, style=4, night=True)
        # Cozy night village houses with glowing warm windows
        draw_house(cv, 2, 48, 34, 68, R('#7c768f', '#666078', '#524d63'), R('#6e3a44', '#572c36', '#401e28'), H('#3b525c'), awning=(H('#9e4444'), H('#d9ccb4')), lit=True, night=True, flowers=H('#f59a58'))
        draw_house(cv, 144, 48, 34, 68, R('#827a8c', '#6c6475', '#575061'), R('#73413d', '#5c3230', '#452323'), H('#435469'), awning=(H('#3d6a87'), H('#d9ccb4')), lit=True, night=True, flowers=H('#f5d056'))
        draw_house(cv, 0, 120, 26, 66, R('#74708a', '#5f5b73', '#4b485c'), R('#693841', '#522a33', '#3b1d25'), H('#39524c'), awning=(H('#8c493b'), H('#d9ccb4')), lit=True, night=True, roof_h=10)
        draw_house(cv, 154, 120, 26, 66, R('#7a758c', '#646075', '#504c61'), R('#6e3e3b', '#57302e', '#402121'), H('#484863'), awning=(H('#466c75'), H('#d9ccb4')), lit=True, night=True, roof_h=10)
        # Festive glowing fairy-light garlands crisscrossing the night piazza!
        draw_bunting(cv, 20, 38, 160, 42, 10, [H('#ffe480'), H('#7ee8fa'), H('#ff9b6a'), H('#96f08c')], lights=True)
        draw_bunting(cv, 16, 184, 164, 184, 6, [H('#ffe480'), H('#ff9b6a'), H('#7ee8fa')], lights=True)
        draw_cypress(cv, 44, 66, 20, night=True)
        draw_cypress(cv, 136, 66, 19, night=True)
        draw_potted_tree(cv, 24, 214, night=True)
        draw_potted_tree(cv, 156, 214, night=True)
        draw_lantern(cv, 40, 206, night=True)
        draw_lantern(cv, 140, 206, night=True)
        draw_fountain(cv, 90, 210, style=4, night=True)

    out_path = os.path.join(OUT_DIR, f'piazza-{idx}.png')
    cv.save(out_path, scale=2)
    print('wrote', out_path)


if __name__ == '__main__':
    for i in range(1, 5):
        build_piazza(i)
