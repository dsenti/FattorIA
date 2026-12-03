"""Generate 4 distinct, painterly pixel-art Italian village piazzas for La piazza (rounds 1-4).
Each 180x240 image (saved at 2x = 360x480) uses true 1-point perspective converging toward
the distant village church:
  - 3 stepped receding townhouses along each side following the exact perspective curb line
  - Calm, low-contrast travertine plaza floor with perspective stone inlays & fountain medallion
  - Distant Matese peaks, village church + sagrato steps, benches, lamps, potted trees & fountain
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from px import Cv, H, R, mix, pick, hsh

W, H_IMG = 180, 240
VP_X, VP_Y = 90.0, 56.0    # 1-point perspective vanishing point near the church portal
HORIZON_Y = 76             # Where the church sagrato meets the plaza floor
OUT_DIR = os.path.normpath(os.path.join(os.path.dirname(__file__), '../../assets/ui'))


def curb_x_at(y):
    """Return (curb_left, curb_right) in true 1-point perspective for any floor y >= HORIZON_Y."""
    t = max(0.0, (y - HORIZON_Y) / float(H_IMG - HORIZON_Y))
    # Plaza widens smoothly from x=46..134 at church steps to x=4..176 at foreground bottom
    half = 44.0 + 42.0 * t
    return VP_X - half, VP_X + half


def ground_y_at_wall_x(side, x):
    """Exact ground-line y where a receding side facade meets the sidewalk curb."""
    # Wall base runs along the sidewalk outer/curb edge:
    # At x=0 (left edge) -> y=236; at x=46 (near church) -> y=HORIZON_Y (76)
    dist_from_edge = x if side == 'L' else (W - 1 - x)
    u = max(0.0, min(1.0, dist_from_edge / 46.0))
    return 236.0 + (HORIZON_Y - 236.0) * u


def draw_sky(cv, ramp, stars=False, moon=False, sun=None, seed=1):
    for y in range(0, HORIZON_Y + 4):
        t = y / float(HORIZON_Y + 3)
        for x in range(W):
            cv.set(x, y, pick(ramp, t, x, y, dither=True))
    if stars:
        for i in range(48):
            sx = int(hsh(i, 1, seed) * (W - 6)) + 3
            sy = int(hsh(i, 2, seed) * 38) + 2
            bright = hsh(i, 3, seed)
            c = H('#fff4cf') if bright > 0.72 else H('#c8d4f0') if bright > 0.35 else H('#8790ba')
            cv.set(sx, sy, c)
            if bright > 0.86:
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    cv.blend(sx + dx, sy + dy, c, 0.30)
    if moon:
        mx, my = 146, 15
        for y in range(my - 9, my + 10):
            for x in range(mx - 9, mx + 10):
                d = math.hypot(x - mx, y - my)
                d2 = math.hypot(x - (mx + 2.8), y - (my - 1.0))
                if d <= 5.4 and d2 > 4.4:
                    cv.set(x, y, H('#faf0c8') if d < 4.2 else H('#e0cf96'))
                elif d <= 9.0:
                    cv.blend(x, y, H('#d9d6f0'), 0.14 * (1 - d / 9.0))
    if sun:
        sx, sy, sr, sc, glow = sun
        for y in range(max(0, sy - sr - 10), min(HORIZON_Y, sy + sr + 11)):
            for x in range(max(0, sx - sr - 10), min(W, sx + sr + 11)):
                d = math.hypot(x - sx, y - sy)
                if d <= sr:
                    cv.set(x, y, sc)
                elif d <= sr + 9:
                    cv.blend(x, y, glow, 0.26 * (1 - (d - sr) / 9.0))


def draw_clouds(cv, clouds, col_hi, col_lo):
    for cx, cy, rx, ry in clouds:
        for y in range(cy - ry - 1, cy + ry + 2):
            for x in range(cx - rx - 1, cx + rx + 2):
                d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
                if d <= 1.0:
                    c = col_hi if y < cy + 0.5 else col_lo
                    cv.blend(x, y, c, 0.80 if d < 0.72 else 0.42)


def draw_mountains(cv, peaks, ramp, snow_col, haze_col, ridge_y=62):
    for x in range(W):
        best_y = ridge_y
        for px_c, py_top, slope in peaks:
            h = py_top + abs(x - px_c) * slope
            if h < best_y:
                best_y = h
        y0 = int(best_y)
        for y in range(y0, HORIZON_Y + 4):
            depth = min(1.0, (y - y0) / 30.0)
            c = pick(ramp, depth, x, y, dither=True)
            if y - y0 < 5 and y0 < 36 and snow_col:
                if (y - y0) < 2 or hsh(x, y, 9) > 0.58:
                    c = mix(snow_col, haze_col, 0.22)
            mist = max(0.0, (y - (HORIZON_Y - 18)) / 22.0) * 0.42
            cv.set(x, y, mix(c, haze_col, mist))


def draw_distant_village(cv, haze_col, roof_col, wall_col, ink, night=False):
    """Soft low-contrast distant rooftops tucked behind the church for atmospheric depth."""
    clusters = [(44, 58, 16, 18), (58, 62, 12, 14), (110, 61, 13, 15), (122, 57, 16, 19)]
    for x, y, w, h in clusters:
        wcol = mix(wall_col, haze_col, 0.38)
        rcol = mix(roof_col, haze_col, 0.32)
        soft_ink = mix(ink, haze_col, 0.52)
        rh = 5
        for dy in range(rh):
            inset = (rh - 1 - dy)
            cv.line(x + inset, y - rh + dy, x + w - inset, y - rh + dy, rcol)
        cv.rect(x, y, w, h, wcol)
        cv.line(x, y, x + w, y, soft_ink)
        for wx in range(x + 3, x + w - 3, 5):
            cv.rect(wx, y + 4, 2, 3, H('#f0cf7d') if night else soft_ink)


def draw_perspective_piazza_floor(cv, pal, ring_cy=209, night=False):
    """True 1-point perspective Italian travertine square:
    - Smooth continuous foreshortening toward (VP_X, VP_Y)
    - Very soft, low-contrast warm limestone tones so the floor stays calm & recessive
    - Architectural travertine perspective inlay ribs & fountain medallion
    - Sidewalks & gentle cast shadows along the receding side townhouses
    """
    stone_light, stone_mid, stone_dark, inlay, grout, haze, shadow_col = pal

    for y in range(HORIZON_Y, H_IMG):
        dy = max(8.0, y - VP_Y)
        z = 220.0 / dy                                      # ~11.0 at horizon -> ~1.19 at bottom
        t_near = (y - HORIZON_Y) / float(H_IMG - HORIZON_Y) # 0 at horizon -> 1 at bottom

        curb_l, curb_r = curb_x_at(y)
        # Sidewalk curb sits slightly inward of the building bases
        sw_l = curb_l + 6.0 * (0.45 + 0.55 * t_near)
        sw_r = curb_r - 6.0 * (0.45 + 0.55 * t_near)

        # Continuous perspective row coordinate (fine, refined travertine proportions)
        row_f = 34.0 - z * 3.15
        row_i = int(math.floor(row_f))
        row_frac = row_f - row_i

        # Subtle mortar strength (fades gently into haze near the church)
        grout_strength = 0.16 + 0.28 * (t_near ** 0.85)

        for x in range(W):
            # Perspective lateral coordinate converging smoothly to VP_X
            u_world = (x - VP_X) * z / 24.0
            shift = 0.5 if (row_i & 1) else 0.0
            col_f = u_world + shift
            col_i = int(math.floor(col_f))
            col_frac = col_f - col_i

            # Gentle stone variation
            n = hsh(col_i + 40, row_i + 40, 29)
            n2 = hsh(col_i + 11, row_i + 73, 53)
            if n < 0.34:
                c = stone_light
            elif n < 0.72:
                c = stone_mid
            else:
                c = stone_dark
            c = mix(c, stone_light if n2 > 0.5 else stone_dark, 0.12)

            # Soft thin perspective mortar joints (never harsh brick lines!)
            row_th = 0.08 + 0.04 * (1.0 - t_near)
            col_th = 0.065 + 0.04 * (1.0 - t_near)
            is_h = row_frac < row_th
            is_v = col_frac < col_th
            if is_h or is_v:
                c = mix(c, grout, grout_strength * (0.85 if is_h else 0.62))
            elif row_frac < row_th + 0.11 and t_near > 0.28:
                c = mix(c, inlay, 0.10)

            # Classic Italian piazza travertine inlay geometry:
            # 1) Perspective stone ribbons converging toward the church portal
            ang_u = abs(u_world)
            on_ray = (abs(ang_u - 2.15) < 0.095 or abs(ang_u - 4.30) < 0.095) and (sw_l + 3 < x < sw_r - 3)
            # 2) Foreshortened horizontal travertine bays
            on_cross = (abs(z - 6.2) < 0.17 or abs(z - 3.6) < 0.11 or abs(z - 2.2) < 0.07) and (sw_l + 2 < x < sw_r - 2)
            # 3) Foreshortened circular plaza medallion around the fountain
            f_dist = math.hypot((x - VP_X) * 0.76, (y - ring_cy) * 1.65)
            on_ring = abs(f_dist - 33.5) < 1.8 or abs(f_dist - 46.5) < 1.5
            if 18.0 < f_dist < 46.0:
                a = math.atan2((y - ring_cy) * 1.65, (x - VP_X) * 0.76)
                if abs(math.sin(a * 4.0)) < 0.052:
                    on_ring = True

            if on_ray or on_cross or on_ring:
                c = mix(c, inlay, 0.42 if not night else 0.28)

            # Raised stone sidewalk band along left & right facades
            if x < sw_l or x > sw_r:
                sw_c = mix(stone_light, inlay, 0.24)
                if is_h:
                    sw_c = mix(sw_c, grout, grout_strength * 0.50)
                c = sw_c
            elif abs(x - sw_l) < 1.8 or abs(x - sw_r) < 1.8:
                inner = (x > sw_l and x < sw_l + 1.0) or (x < sw_r and x > sw_r - 1.0)
                c = mix(c, inlay, 0.48) if not inner else mix(c, shadow_col, 0.22)

            # Soft building cast shadows along edges of square (left deeper, right subtle)
            edge_dist = min(x - sw_l, sw_r - x)
            if edge_dist < 18.0:
                sh = max(0.0, (18.0 - max(0.0, edge_dist)) / 18.0)
                side_mult = 0.24 if x < VP_X else 0.14
                c = mix(c, shadow_col, sh * side_mult)

            # Soft aerial perspective haze near the distant church steps
            dist_wash = ((1.0 - t_near) ** 1.45) * 0.28
            c = mix(c, haze, dist_wash)

            # Gentle calm sunlit softening across the middle card zone (y=88..178)
            cx_d = abs(x - VP_X) / 64.0
            cy_d = abs(y - 132.0) / 46.0
            card_zone = max(0.0, 1.0 - math.hypot(cx_d * 0.85, cy_d))
            if card_zone > 0:
                c = mix(c, haze, card_zone * (0.14 if not night else 0.09))

            cv.set(x, y, c)

    # Three pale marble church steps (sagrato)
    for step in range(3):
        sy = HORIZON_Y - 1 + step * 2
        hw = 27 + step * 4
        cv.line(int(VP_X - hw), sy, int(VP_X + hw), sy, mix(inlay, stone_light, 0.20))
        cv.line(int(VP_X - hw), sy + 1, int(VP_X + hw), sy + 1, mix(grout, shadow_col, 0.35))


def draw_receding_house(cv, side, x_near, x_far, h_top_at_edge,
                        wall_ramp, roof_ramp, shutter_col, ink, haze_col,
                        depth_fade=0.0, awning=None, lit=False, night=False,
                        flowers=None, vine=False):
    """Draw one Italian townhouse segment receding cleanly along the perspective street line!
    - Roofline ALWAYS aims smoothly DOWN toward (VP_X, VP_Y - 8)
    - Base ALWAYS sits directly on ground_y_at_wall_x(side, x) — zero floating gaps!
    - Windows, stringcourse, awnings & eaves follow exact 1-point perspective slopes.
    """
    span = max(1, abs(x_far - x_near))
    # Fade colors slightly for farther houses (aerial perspective!)
    w_ramp = [mix(c, haze_col, depth_fade) for c in wall_ramp]
    r_ramp = [mix(c, haze_col, depth_fade * 0.8) for c in roof_ramp]
    s_col = mix(shutter_col, haze_col, depth_fade * 0.7) if shutter_col else None
    soft_ink = mix(ink, w_ramp[-1], 0.38 + depth_fade * 0.25)

    # Roofline ray from (edge_x, h_top_at_edge) toward vanishing point (VP_X, VP_Y - 4)
    edge_x = 0.0 if side == 'L' else float(W - 1)

    def y_top_at(x):
        u_vp = abs(x - edge_x) / abs(VP_X - edge_x)
        return h_top_at_edge + ((VP_Y - 4.0) - h_top_at_edge) * u_vp

    def y_bot_at(x):
        return ground_y_at_wall_x(side, x)

    xs = range(x_near, x_far + 1) if side == 'L' else range(x_far, x_near + 1)
    # 1. Roof & plastered facade
    for x in xs:
        u_local = abs(x - x_near) / float(span)
        u_vp = abs(x - edge_x) / abs(VP_X - edge_x)
        yt = int(round(y_top_at(x)))
        yb = int(round(y_bot_at(x)))
        rh = max(4, int(round(12.0 * (1.0 - u_vp * 0.55))))

        # Tiled roof
        for dy in range(rh):
            ry = yt - rh + dy
            t_r = dy / max(1.0, rh - 1)
            rc = pick(r_ramp, t_r, x, ry, dither=False)
            if dy % 3 == 2 or (x + dy) % 5 == 0:
                rc = mix(rc, soft_ink, 0.14)
            cv.set(x, ry, rc)
        cv.set(x, yt - rh - 1, soft_ink)
        # Eave overhang & shadow
        cv.set(x, yt, soft_ink)
        cv.set(x, yt + 1, mix(w_ramp[-1], soft_ink, 0.30))

        # Wall body
        wall_h = max(1, yb - yt)
        for y in range(yt + 2, yb + 1):
            v = (y - yt) / float(wall_h)
            shade = 0.16 + 0.45 * u_local + 0.14 * v + 0.08 * hsh(x // 3, y // 3, x_near)
            wc = pick(w_ramp, shade, x, y, dither=False)
            # Subtle pale architectural cornice bands between stories
            if abs(v - 0.36) < 0.018 or abs(v - 0.68) < 0.018:
                wc = mix(wc, H('#f5f0e6') if not night else H('#9295b5'), 0.34)
            # Stone plinth along the sidewalk
            if yb - y <= max(2, int(4 * (1.0 - u_vp * 0.5))):
                wc = mix(wc, w_ramp[-1], 0.30)
            cv.set(x, y, wc)
        cv.set(x, yb + 1, soft_ink)

    # Crisp vertical building corner lines (separates neighboring townhouses cleanly!)
    for bx in (x_near, x_far):
        if 0 < bx < W - 1:
            u_vp = abs(bx - edge_x) / abs(VP_X - edge_x)
            rh = max(4, int(round(12.0 * (1.0 - u_vp * 0.55))))
            cv.line(bx, int(round(y_top_at(bx))) - rh, bx, int(round(y_bot_at(bx))) + 1, soft_ink)

    # 2. Perspective windows aligned on stories (2 stories on near/mid houses, 1 on far)
    mid_x = 0.5 * (x_near + x_far)
    mid_h = y_bot_at(mid_x) - y_top_at(mid_x)
    stories = [0.22, 0.52] if mid_h >= 72 else ([0.30] if mid_h >= 40 else [0.38])
    cols = 2 if span >= 16 else 1

    for si, v_pos in enumerate(stories):
        for ci in range(cols):
            u_c = (ci + 0.5) / float(cols)
            u_c = 0.22 + u_c * 0.56
            wx = int(round(x_near + (x_far - x_near) * u_c))
            u_vp = abs(wx - edge_x) / abs(VP_X - edge_x)
            yt = y_top_at(wx)
            yb = y_bot_at(wx)
            wy = int(round(yt + (yb - yt) * v_pos))
            # Scale window cleanly with perspective depth
            ww = max(3, int(round(6.0 * (1.0 - u_vp * 0.52))))
            wh = max(4, int(round(10.0 * (1.0 - u_vp * 0.48))))
            x0 = wx - ww // 2
            y0 = wy - wh // 2

            # Shutters (only if there's room inside the building span)
            if s_col and ww >= 4:
                cv.rect(x0 - 1, y0, 1, wh, s_col)
                cv.rect(x0 + ww, y0, 1, wh, s_col)
            cv.rect(x0 - 1, y0 - 1, ww + 2, wh + 2, soft_ink)
            is_lit = lit and (hsh(wx, wy, 7) > 0.20)
            glass = H('#f5d887') if is_lit else (H('#2e374f') if night else H('#658394'))
            glass_hi = H('#fff3c4') if is_lit else (H('#414f6e') if night else H('#92b3c4'))
            cv.rect(x0, y0, ww, wh, glass)
            cv.rect(x0, y0, max(1, ww // 2), max(1, wh // 2), glass_hi)
            # Stone sill + flower box on upper story
            cv.rect(x0 - 1, y0 + wh + 1, ww + 2, 1, H('#dfd5c3') if not night else H('#6a6e8c'))
            if flowers and si == 0 and ww >= 4:
                cv.rect(x0 - 1, y0 + wh + 1, ww + 2, 2, H('#9c6348') if not night else H('#63433b'))
                for fx in range(x0, x0 + ww):
                    cv.set(fx, y0 + wh, H('#5d8f54') if not night else H('#365943'))
                    if (fx + y0) % 2 == 0:
                        cv.set(fx, y0 + wh - 1, flowers)

    # 3. Ground-floor arched shop doorway + perspective striped awning
    if span >= 12 and mid_h >= 46:
        dx = int(round(x_near + (x_far - x_near) * 0.48))
        u_vp = abs(dx - edge_x) / abs(VP_X - edge_x)
        dw = max(5, int(round(span * 0.46)))
        dh = max(8, int(round(16.0 * (1.0 - u_vp * 0.48))))
        ax0 = dx - dw // 2
        door_bg = H('#edd085') if lit else (H('#3c3547') if night else H('#5c4a3e'))
        door_in = H('#fff0b5') if lit else (H('#2b2636') if night else H('#45372f'))
        for ix in range(dw):
            px = ax0 + ix
            yb = int(round(y_bot_at(px)))
            ay = yb - dh
            is_edge = (ix == 0 or ix == dw - 1)
            for yy in range(ay + 2, yb + 1):
                cv.set(px, yy, door_bg if is_edge else door_in)
            cv.set(px, ay + 1, soft_ink)
        # Awning slanting smoothly in perspective!
        if awning:
            c1, c2 = awning
            for ix in range(-1, dw + 1):
                px = ax0 + ix
                yb = int(round(y_bot_at(px)))
                ay = yb - dh
                stripe = c1 if ((ix // 2) % 2 == 0) else c2
                for dy in range(4):
                    cv.set(px, ay + dy, mix(stripe, soft_ink, 0.20) if dy == 3 else stripe)
                cv.set(px, ay - 1, soft_ink)

    # Optional climbing ivy near inner edge
    if vine:
        vx = x_far - 2 if side == 'L' else x_far + 2
        yt_v = int(round(y_top_at(vx))) + 10
        yb_v = int(round(y_bot_at(vx))) - 4
        for vy in range(yt_v, yb_v, 2):
            if hsh(vx, vy, 13) > 0.30:
                leaf = H('#649159') if not night else H('#385c4a')
                cv.rect(vx - 1, vy, 2, 2, leaf)
                if flowers and hsh(vx, vy, 31) > 0.72:
                    cv.set(vx, vy, flowers)


def draw_church(cv, cx, base_y, style=1, night=False, ink=H('#3a4552')):
    """Softly-shaded Italian village church at the top focal point of the square."""
    stone = R('#f0eadc', '#e2d9c6', '#cfc4ad', '#b3a790') if not night else R('#767896', '#626482', '#4f516e', '#3d3e57')
    roof = R('#c97960', '#b0614a', '#8f4b39') if not night else R('#78464c', '#61373f', '#4a2830')
    gold = H('#ebd07c')
    glow = H('#ffe9a6') if night else H('#e8c876')
    soft_ink = mix(ink, stone[-1], 0.30)

    def draw_body(bx, by, bw, bh):
        for yy in range(by, base_y):
            for xx in range(bx, bx + bw):
                t = 0.14 + 0.50 * ((xx - bx) / max(1.0, bw)) + 0.06 * hsh(xx // 3, yy // 3, bx)
                cv.set(xx, yy, pick(stone, t, xx, yy, dither=False))
        cv.line(bx - 1, by, bx - 1, base_y, soft_ink)
        cv.line(bx + bw, by, bx + bw, base_y, soft_ink)

    def draw_gable(gcx, gy, hw_max, gh):
        for dy in range(gh):
            hw = int((dy / max(1.0, gh - 1)) * hw_max)
            c = pick(roof, dy / max(1.0, gh - 1), 0, dy, dither=False)
            cv.line(gcx - hw, gy - gh + dy, gcx + hw, gy - gh + dy, c)
            cv.set(gcx - hw - 1, gy - gh + dy, soft_ink)
            cv.set(gcx + hw + 1, gy - gh + dy, soft_ink)
        cv.line(gcx - hw_max - 1, gy, gcx + hw_max + 1, gy, soft_ink)

    if style == 1:
        bw, bh = 38, 32
        bx, by = cx - bw // 2, base_y - bh
        draw_gable(cx, by, bw // 2 + 3, 13)
        cv.line(cx, by - 18, cx, by - 13, gold)
        cv.line(cx - 2, by - 16, cx + 2, by - 16, gold)
        draw_body(bx, by, bw, bh)
        rx, ry = cx, by + 9
        for yy in range(ry - 5, ry + 6):
            for xx in range(rx - 5, rx + 6):
                d = math.hypot(xx - rx, yy - ry)
                if d <= 4.7:
                    cv.set(xx, yy, soft_ink if d > 3.6 else (glow if (xx == rx or yy == ry) else H('#6e96b0')))
        cv.rect(cx - 5, base_y - 11, 10, 11, H('#7a5942'))
        cv.rect(cx - 4, base_y - 12, 8, 1, H('#7a5942'))
        cv.line(cx - 6, base_y - 11, cx - 6, base_y, soft_ink)
        cv.line(cx + 5, base_y - 11, cx + 5, base_y, soft_ink)
        tx, tw, th = bx + bw - 2, 16, 45
        ty = base_y - th
        draw_body(tx, ty, tw, th)
        tcx = tx + tw // 2
        draw_gable(tcx, ty, tw // 2 + 2, 12)
        cv.line(tcx, ty - 17, tcx, ty - 12, gold)
        cv.line(tcx - 2, ty - 15, tcx + 2, ty - 15, gold)
        cv.rect(tcx - 3, ty + 4, 7, 8, H('#3f4b57'))
        cv.rect(tcx - 1, ty + 7, 3, 4, gold)
        cv.rect(tcx - 3, ty + 15, 6, 6, H('#f7f2e6'))
        cv.set(tcx, ty + 17, soft_ink)
        cv.set(tcx + 1, ty + 18, soft_ink)

    elif style == 2:
        bw, bh = 46, 33
        bx, by = cx - bw // 2, base_y - bh
        draw_gable(cx, by, bw // 2 + 3, 11)
        cv.rect(cx - 10, by - 21, 20, 11, stone[1])
        cv.line(cx - 11, by - 21, cx - 11, by - 10, soft_ink)
        cv.line(cx + 10, by - 21, cx + 10, by - 10, soft_ink)
        cv.line(cx - 10, by - 22, cx + 9, by - 22, soft_ink)
        for ox in (-5, 3):
            cv.rect(cx + ox, by - 18, 4, 6, H('#3f4b57'))
            cv.rect(cx + ox + 1, by - 15, 2, 3, gold)
        cv.line(cx, by - 26, cx, by - 22, gold)
        cv.line(cx - 2, by - 24, cx + 2, by - 24, gold)
        draw_body(bx, by, bw, bh)
        rx, ry = cx, by + 10
        for yy in range(ry - 5, ry + 6):
            for xx in range(rx - 5, rx + 6):
                d = math.hypot(xx - rx, yy - ry)
                if d <= 4.8:
                    cv.set(xx, yy, soft_ink if d > 3.7 else (H('#e3a97a') if (xx + yy) % 2 == 0 else H('#729eb8')))
        for sx in (bx + 7, bx + bw - 11):
            cv.rect(sx, by + 9, 4, 8, H('#58768a'))
            cv.rect(sx - 1, by + 8, 6, 1, soft_ink)
        for px in (cx - 13, cx - 4, cx + 5):
            cv.rect(px, base_y - 10, 7, 10, H('#705646'))

    elif style == 3:
        bw, bh = 40, 31
        bx, by = cx - bw // 2 + 5, base_y - bh
        tx, tw, th = bx - 14, 16, 45
        ty = base_y - th
        draw_body(tx, ty, tw, th)
        tcx = tx + tw // 2
        draw_gable(tcx, ty, tw // 2 + 2, 11)
        cv.line(tcx, ty - 16, tcx, ty - 11, gold)
        cv.line(tcx - 2, ty - 14, tcx + 2, ty - 14, gold)
        cv.rect(tcx - 3, ty + 4, 7, 8, H('#473542'))
        cv.rect(tcx - 1, ty + 7, 3, 4, gold)
        cv.rect(tcx - 2, ty + 17, 4, 6, H('#fae098'))
        fcx = bx + bw // 2
        draw_gable(fcx, by, bw // 2 + 2, 11)
        draw_body(bx, by, bw, bh)
        rx, ry = fcx, by + 10
        for yy in range(ry - 5, ry + 6):
            for xx in range(rx - 5, rx + 6):
                d = math.hypot(xx - rx, yy - ry)
                if d <= 4.8:
                    cv.set(xx, yy, soft_ink if d > 3.7 else (H('#fae6aa') if d < 2.1 else H('#d98c77')))
        cv.rect(fcx - 5, base_y - 11, 10, 11, H('#75503c'))

    else:
        bw, bh = 40, 32
        bx, by = cx - bw // 2 - 4, base_y - bh
        fcx = bx + bw // 2
        draw_gable(fcx, by, bw // 2 + 2, 11)
        cv.line(fcx, by - 16, fcx, by - 11, gold)
        cv.line(fcx - 2, by - 14, fcx + 2, by - 14, gold)
        draw_body(bx, by, bw, bh)
        rx, ry = fcx, by + 10
        for yy in range(ry - 5, ry + 6):
            for xx in range(rx - 5, rx + 6):
                d = math.hypot(xx - rx, yy - ry)
                if d <= 5.4:
                    if d > 4.3:
                        cv.set(xx, yy, soft_ink)
                    elif d < 2.0:
                        cv.set(xx, yy, H('#fff4c4'))
                    elif (xx - rx) * (yy - ry) > 0:
                        cv.set(xx, yy, H('#84d4e8'))
                    else:
                        cv.set(xx, yy, H('#eba978'))
        cv.rect(fcx - 5, base_y - 11, 10, 11, H('#e6c47a'))
        cv.rect(fcx - 4, base_y - 10, 8, 10, H('#875d3b'))
        tx, tw, th = bx + bw - 2, 16, 45
        ty = base_y - th
        draw_body(tx, ty, tw, th)
        tcx = tx + tw // 2
        draw_gable(tcx, ty, tw // 2 + 2, 11)
        cv.line(tcx, ty - 16, tcx, ty - 11, gold)
        cv.line(tcx - 2, ty - 14, tcx + 2, ty - 14, gold)
        cv.rect(tcx - 3, ty + 4, 7, 8, H('#ebc673'))
        cv.rect(tcx - 1, ty + 7, 3, 4, H('#8c612e'))
        cv.rect(tcx - 3, ty + 16, 6, 6, H('#faefc4'))
        cv.set(tcx, ty + 18, soft_ink)
        cv.set(tcx + 1, ty + 19, soft_ink)


def draw_cypress(cv, cx, base_y, h=19, night=False, ink=H('#3a4552')):
    ramp = R('#709960', '#567d4f', '#3d5c3d') if not night else R('#3d6150', '#2d4a42', '#1f3632')
    soft_ink = mix(ink, ramp[-1], 0.38)
    cv.rect(cx - 1, base_y - 3, 2, 3, H('#705847'))
    for dy in range(h - 3):
        t = dy / max(1, h - 4)
        hw = max(1, int(math.sin(t * math.pi) * 3.6 + 0.5))
        yy = base_y - 3 - dy
        for dx in range(-hw, hw + 1):
            shade = 0.15 + 0.65 * ((dx + hw) / max(1, 2 * hw))
            cv.set(cx + dx, yy, pick(ramp, shade, cx + dx, yy, dither=False))
        cv.set(cx - hw - 1, yy, soft_ink)
        cv.set(cx + hw + 1, yy, soft_ink)


def draw_potted_tree(cv, cx, base_y, night=False, lemons=False, ink=H('#3a4552')):
    for x in range(cx - 6, cx + 7):
        cv.blend(x, base_y, ink, 0.16)
        cv.blend(x, base_y + 1, ink, 0.08)
    pot = H('#ba775c') if not night else H('#784f46')
    pot_hi = H('#cf9074') if not night else H('#8f5f54')
    cv.rect(cx - 3, base_y - 4, 6, 4, pot)
    cv.rect(cx - 4, base_y - 5, 8, 1, pot_hi)
    cv.rect(cx - 1, base_y - 9, 2, 4, H('#705543'))
    ramp = R('#87b370', '#679458', '#4a7043') if not night else R('#4c785d', '#36594a', '#264038')
    cv.blob(cx, base_y - 12, 5.2, 4.6, ramp, outline=mix(ink, ramp[-1], 0.38), dither=False)
    if lemons:
        for lx, ly in [(cx - 2, base_y - 13), (cx + 2, base_y - 11), (cx, base_y - 14)]:
            cv.set(lx, ly, H('#f2dc74'))


def draw_bench(cv, cx, base_y, night=False, ink=H('#3a4552')):
    wood = H('#a8825d') if not night else H('#6e594d')
    wood_hi = H('#bf9973') if not night else H('#806a5e')
    iron = H('#49545e') if not night else H('#303647')
    for x in range(cx - 9, cx + 10):
        cv.blend(x, base_y, ink, 0.16)
    cv.rect(cx - 7, base_y - 6, 1, 6, iron)
    cv.rect(cx + 6, base_y - 6, 1, 6, iron)
    cv.rect(cx - 8, base_y - 7, 16, 2, wood_hi)
    cv.rect(cx - 8, base_y - 4, 16, 2, wood)
    cv.line(cx - 8, base_y - 5, cx + 7, base_y - 5, mix(ink, wood, 0.48))


def draw_lantern(cv, cx, base_y, night=False, ink=H('#3a4552')):
    pole = H('#49545e') if not night else H('#303647')
    for x in range(cx - 3, cx + 4):
        cv.blend(x, base_y, ink, 0.14)
    cv.rect(cx, base_y - 16, 1, 16, pole)
    cv.rect(cx - 1, base_y - 2, 3, 2, pole)
    cv.rect(cx - 2, base_y - 19, 5, 4, pole)
    lamp = H('#ffeba8') if night else H('#f5ead0')
    cv.rect(cx - 1, base_y - 18, 3, 2, lamp)
    cv.rect(cx - 1, base_y - 20, 3, 1, pole)
    if night:
        for y in range(base_y - 28, base_y - 6):
            for x in range(cx - 11, cx + 12):
                d = math.hypot(x - cx, y - (base_y - 17))
                if d < 11:
                    cv.blend(x, y, H('#ffe28c'), 0.24 * (1 - d / 11.0))


def draw_bunting(cv, x0, y0, x1, y1, sag, colors, lights=False):
    steps = max(1, abs(x1 - x0))
    for i in range(steps + 1):
        t = i / steps
        x = int(round(x0 + (x1 - x0) * t))
        y = int(round(y0 + (y1 - y0) * t + math.sin(t * math.pi) * sag))
        cv.set(x, y, H('#595f70'))
        if lights and i % 7 == 3:
            c = colors[(i // 7) % len(colors)]
            cv.rect(x - 1, y + 1, 2, 2, c)
            for dy in range(-3, 5):
                for dx in range(-4, 5):
                    d = math.hypot(dx, dy - 1)
                    if 1.1 < d < 4.2:
                        cv.blend(x + dx, y + dy, c, 0.26 * (1 - d / 4.2))
        elif (not lights) and i % 8 == 4:
            c = colors[(i // 8) % len(colors)]
            cv.line(x - 2, y + 1, x + 2, y + 1, c)
            cv.line(x - 1, y + 2, x + 1, y + 2, c)
            cv.set(x, y + 3, c)


def draw_fountain(cv, cx, cy, style=1, night=False, ink=H('#3a4552')):
    stone = R('#f2ede2', '#e0d8c8', '#c7bca6', '#a39782') if not night else R('#9496b3', '#797b99', '#5e607d', '#464861')
    water = R('#a1e3f0', '#6bbad4', '#468dad') if not night else R('#89e6eb', '#50a3c2', '#316d8c')
    foam = H('#f2fcff')
    soft_ink = mix(ink, stone[-1], 0.34)

    for y in range(cy + 7, cy + 19):
        for x in range(cx - 29, cx + 30):
            if ((x - cx) / 28.0) ** 2 + ((y - (cy + 13)) / 5.5) ** 2 <= 1.0:
                cv.blend(x, y, ink, 0.16)

    rx, ry = (24, 9) if style in (1, 3) else (26, 10)
    for dy in range(6):
        for x in range(cx - rx, cx + rx + 1):
            nx = (x - cx) / rx
            if abs(nx) <= 1.0:
                yb = cy + int(math.sqrt(max(0.0, 1 - nx * nx)) * ry) + dy
                c = pick(stone, 0.38 + 0.45 * (nx * 0.5 + 0.5), x, yb, dither=False)
                cv.set(x, yb, soft_ink if dy == 5 else c)
        cv.set(cx - rx - 1, cy + dy, soft_ink)
        cv.set(cx + rx + 1, cy + dy, soft_ink)

    for y in range(cy - ry - 1, cy + ry + 2):
        for x in range(cx - rx - 1, cx + rx + 2):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            di = ((x - cx) / (rx - 4)) ** 2 + ((y - cy) / (ry - 2.6)) ** 2
            if d <= 1.0:
                if di <= 1.0:
                    ripple = 0.25 + 0.55 * ((y - (cy - ry)) / (2 * ry)) + (0.18 if (x + y) % 5 == 0 else 0)
                    wc = pick(water, ripple, x, y, dither=False)
                    if style == 3 and (x + y) % 4 == 0:
                        wc = mix(wc, H('#f5cf89'), 0.32)
                    cv.set(x, y, wc)
                else:
                    shade = 0.08 + 0.38 * ((y - (cy - ry)) / (2 * ry))
                    cv.set(x, y, pick(stone, shade, x, y, dither=False))
            elif d <= 1.12:
                cv.set(x, y, soft_ink)

    cv.rect(cx - 4, cy - 12, 8, 13, stone[1])
    cv.rect(cx - 3, cy - 12, 3, 12, stone[0])
    cv.line(cx - 4, cy - 12, cx - 4, cy, soft_ink)
    cv.line(cx + 4, cy - 12, cx + 4, cy, soft_ink)

    ub_w = 11 if style in (1, 2) else 13
    for y in range(cy - 15, cy - 9):
        hw = ub_w - max(0, (y - (cy - 13)) * 2)
        for x in range(cx - hw, cx + hw + 1):
            c = water[0] if y == cy - 15 and abs(x - cx) < hw - 1 else pick(stone, 0.20 + 0.45 * ((x - cx + hw) / (2 * hw + 1)), x, y, dither=False)
            cv.set(x, y, c)
        cv.set(cx - hw - 1, y, soft_ink)
        cv.set(cx + hw + 1, y, soft_ink)
    cv.line(cx - ub_w, cy - 16, cx + ub_w, cy - 16, soft_ink)

    cv.rect(cx - 2, cy - 22, 4, 6, stone[0])
    cv.line(cx - 3, cy - 22, cx - 3, cy - 16, soft_ink)
    cv.line(cx + 2, cy - 22, cx + 2, cy - 16, soft_ink)
    cv.rect(cx - 1, cy - 24, 2, 2, H('#edd27e') if style in (2, 4) else stone[0])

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

    if night:
        for y in range(cy - 18, cy + 12):
            for x in range(cx - 26, cx + 27):
                d = math.hypot((x - cx) * 0.7, y - (cy - 4))
                if d < 20:
                    cv.blend(x, y, H('#8ae8f2'), 0.13 * (1 - d / 20.0))


def build_piazza(idx):
    cv = Cv(W, H_IMG)
    night = (idx == 4)

    if idx == 1:
        # Piazza 1: Soft Morning Limestone Square (Mercato del mattino)
        ink = H('#3d4854')
        haze = H('#dce8ee')
        draw_sky(cv, R('#82b6d4', '#a4cee3', '#cce4ed'), sun=(148, 15, 6, H('#fff6c9'), H('#ffeb9e')), seed=1)
        draw_clouds(cv, [(36, 15, 14, 4), (48, 17, 10, 3), (112, 11, 13, 4)], H('#fafcfd'), H('#e1edf2'))
        draw_mountains(cv, [(26, 29, 0.70), (78, 25, 0.62), (144, 27, 0.68)], R('#a8b9c7', '#8ea3b3', '#768c9c'), H('#f2f6f8'), haze)
        draw_distant_village(cv, haze, H('#c48872'), H('#e8e0d3'), ink)
        floor_pal = (H('#eae4d8'), H('#e2dacb'), H('#d8d0bf'), H('#f5f1e8'), H('#c4baa8'), H('#efeae0'), H('#a19788'))
        draw_perspective_piazza_floor(cv, floor_pal, ring_cy=209)
        draw_church(cv, 84, HORIZON_Y, style=1, ink=ink)
        # 3 stepped receding townhouses per side (far -> mid -> near, all on the exact perspective street!)
        draw_receding_house(cv, 'L', 30, 44, 34, R('#ebe4d4', '#ded5c2', '#cfc4b0'), R('#c97e65', '#b36a52', '#945540'), H('#68876d'), ink, haze, depth_fade=0.22, flowers=H('#db7b7b'))
        draw_receding_house(cv, 'R', 149, 135, 36, R('#eddcc8', '#e0ccb5', '#d1b9a0'), R('#c48660', '#ad724f', '#8f5b3c'), H('#678596'), ink, haze, depth_fade=0.22, flowers=H('#e6c86c'))
        draw_receding_house(cv, 'L', 15, 30, 26, R('#efe5d1', '#e3d7bf', '#d4c6ab'), R('#c7795f', '#b0644c', '#91503b'), H('#658769'), ink, haze, depth_fade=0.10, awning=(H('#c76e5c'), H('#f7f3ea')), flowers=H('#d97575'), vine=True)
        draw_receding_house(cv, 'R', 164, 149, 28, R('#edd9c7', '#e0c9b4', '#cfb69e'), R('#c4835e', '#ad6f4d', '#8f593a'), H('#638396'), ink, haze, depth_fade=0.10, awning=(H('#d6a560'), H('#f7f3ea')), flowers=H('#e6c667'), vine=True)
        draw_receding_house(cv, 'L', 0, 15, 22, R('#ece5d8', '#e0d8c8', '#d1c7b4'), R('#c4775f', '#ab624c', '#8c4e3b'), H('#648269'), ink, haze, depth_fade=0.0, awning=(H('#688f70'), H('#f7f3ea')))
        draw_receding_house(cv, 'R', 179, 164, 24, R('#f0e3cc', '#e3d4ba', '#d4c2a3'), R('#c27c5e', '#a8674b', '#8a5239'), H('#856a5b'), ink, haze, depth_fade=0.0, awning=(H('#c97263'), H('#f7f3ea')))
        draw_bunting(cv, 16, 40, 164, 42, 8, [H('#d67c70'), H('#ebd281'), H('#76adc4'), H('#7fb07d')])
        draw_cypress(cv, 49, HORIZON_Y, 18, ink=ink)
        draw_cypress(cv, 131, HORIZON_Y, 17, ink=ink)
        draw_bench(cv, 50, 191, ink=ink)
        draw_bench(cv, 130, 191, ink=ink)
        draw_lantern(cv, 32, 205, ink=ink)
        draw_lantern(cv, 148, 205, ink=ink)
        draw_potted_tree(cv, 20, 220, ink=ink)
        draw_potted_tree(cv, 160, 220, ink=ink)
        draw_fountain(cv, 90, 209, style=1, ink=ink)

    elif idx == 2:
        # Piazza 2: Airy Midday Piazza della Loggia (Casi difficili)
        ink = H('#3c4a54')
        haze = H('#dfecee')
        draw_sky(cv, R('#78b4cf', '#9bcde0', '#cfe5e8'), sun=(32, 15, 6, H('#fff7cf'), H('#ffeda6')), seed=2)
        draw_clouds(cv, [(72, 13, 15, 4), (138, 17, 14, 4)], H('#fcfefe'), H('#e3eff0'))
        draw_mountains(cv, [(18, 30, 0.68), (96, 26, 0.58), (160, 28, 0.70)], R('#a3b7c2', '#89a1ad', '#718b96'), H('#f2f7f8'), haze)
        draw_distant_village(cv, haze, H('#c2846d'), H('#e8e4d8'), ink)
        floor_pal = (H('#ebe7dc'), H('#e0dcd0'), H('#d6d1c3'), H('#f6f4ed'), H('#bfb9aa'), H('#f0f2ed'), H('#99968a'))
        draw_perspective_piazza_floor(cv, floor_pal, ring_cy=209)
        draw_church(cv, 93, HORIZON_Y, style=2, ink=ink)
        draw_receding_house(cv, 'L', 30, 44, 34, R('#ede4cc', '#e0d5b8', '#d1c4a3'), R('#c47960', '#ab654e', '#8c4f3d'), H('#608799'), ink, haze, depth_fade=0.22, flowers=H('#d97580'))
        draw_receding_house(cv, 'R', 149, 135, 34, R('#dfe5d5', '#d0d9c3', '#bec7b0'), R('#c48162', '#ab6c4f', '#8c553d'), H('#826858'), ink, haze, depth_fade=0.22, flowers=H('#e8b56b'))
        draw_receding_house(cv, 'L', 15, 30, 26, R('#f0e6ca', '#e3d7b6', '#d4c6a1'), R('#c2785f', '#a8634c', '#8a4e3b'), H('#5e8699'), ink, haze, depth_fade=0.10, awning=(H('#608fad'), H('#f7f5ed')), flowers=H('#d9737e'), vine=True)
        draw_receding_house(cv, 'R', 164, 149, 26, R('#dde4d2', '#ced7c0', '#bcc6ad'), R('#c48060', '#ab6a4d', '#8c543b'), H('#826756'), ink, haze, depth_fade=0.10, awning=(H('#6b916f'), H('#f7f5ed')), flowers=H('#e8b468'), vine=True)
        draw_receding_house(cv, 'L', 0, 15, 22, R('#ecdccb', '#dfccb8', '#d1baa4'), R('#bf755e', '#a3604b', '#854c3a'), H('#628570'), ink, haze, depth_fade=0.0, awning=(H('#cf8269'), H('#f7f5ed')))
        draw_receding_house(cv, 'R', 179, 164, 22, R('#f0e8d1', '#e3d9be', '#d4c8aa'), R('#c47f5f', '#a8694c', '#8a533b'), H('#5e8094'), ink, haze, depth_fade=0.0, awning=(H('#608ca6'), H('#f7f5ed')))
        draw_bunting(cv, 16, 39, 164, 41, 7, [H('#689ec2'), H('#ebd281'), H('#f5f3eb'), H('#7cb080')])
        draw_cypress(cv, 49, HORIZON_Y, 20, ink=ink)
        draw_cypress(cv, 57, HORIZON_Y, 15, ink=ink)
        draw_cypress(cv, 132, HORIZON_Y, 18, ink=ink)
        draw_bench(cv, 50, 191, ink=ink)
        draw_bench(cv, 130, 191, ink=ink)
        draw_lantern(cv, 32, 205, ink=ink)
        draw_lantern(cv, 148, 205, ink=ink)
        draw_potted_tree(cv, 20, 220, lemons=True, ink=ink)
        draw_potted_tree(cv, 160, 220, lemons=True, ink=ink)
        draw_fountain(cv, 90, 209, style=2, ink=ink)

    elif idx == 3:
        # Piazza 3: Soft Golden-Hour Sunset Square (Regole, dati o IA?)
        ink = H('#473f4d')
        haze = H('#edd6c2')
        draw_sky(cv, R('#747da0', '#ab8696', '#dca38c', '#f2d29b'), sun=(136, 34, 8, H('#fff2c4'), H('#f7bd88')), seed=3)
        draw_clouds(cv, [(44, 16, 15, 4), (108, 12, 13, 3)], H('#fae2c4'), H('#d9a392'))
        draw_mountains(cv, [(22, 30, 0.70), (84, 27, 0.60), (146, 29, 0.68)], R('#9e8899', '#857085', '#6c5a70'), H('#f2d9bf'), haze)
        draw_distant_village(cv, haze, H('#b06c5d'), H('#e5cfbd'), ink)
        floor_pal = (H('#e8dac9'), H('#ddccb8'), H('#d1bea8'), H('#f4e9da'), H('#b8a592'), H('#efe0ce'), H('#948072'))
        draw_perspective_piazza_floor(cv, floor_pal, ring_cy=209)
        draw_church(cv, 88, HORIZON_Y, style=3, ink=ink)
        draw_receding_house(cv, 'L', 30, 44, 34, R('#e8ccc0', '#dbb9ab', '#c9a496'), R('#ad6757', '#965446', '#7a4237'), H('#60727d'), ink, haze, depth_fade=0.22, lit=True, flowers=H('#ebd278'))
        draw_receding_house(cv, 'R', 149, 135, 34, R('#ebd7ba', '#dec7a5', '#ccb290'), R('#b06a56', '#965745', '#7a4435'), H('#705d53'), ink, haze, depth_fade=0.22, lit=True, flowers=H('#e3887b'))
        draw_receding_house(cv, 'L', 15, 30, 26, R('#e8cbbd', '#dbb8a8', '#c9a394'), R('#ab6454', '#945244', '#784035'), H('#5e707a'), ink, haze, depth_fade=0.10, awning=(H('#d69f60'), H('#f5ecd9')), lit=True, flowers=H('#ebd278'), vine=True)
        draw_receding_house(cv, 'R', 164, 149, 26, R('#ebd6b8', '#dec5a3', '#ccb18d'), R('#b06854', '#965543', '#7a4334'), H('#705c52'), ink, haze, depth_fade=0.10, awning=(H('#bd6760'), H('#f5ecd9')), lit=True, flowers=H('#e3887b'), vine=True)
        draw_receding_house(cv, 'L', 0, 15, 22, R('#e6cfbb', '#d6bca6', '#c4a891'), R('#a66151', '#8c4f41', '#703e33'), H('#5c7568'), ink, haze, depth_fade=0.0, awning=(H('#cf895d'), H('#f5ecd9')), lit=True)
        draw_receding_house(cv, 'R', 179, 164, 22, R('#e8d4b3', '#d9c19d', '#c7ad88'), R('#ad6652', '#915341', '#754132'), H('#636e82'), ink, haze, depth_fade=0.0, awning=(H('#c46e60'), H('#f5ecd9')), lit=True)
        draw_bunting(cv, 16, 39, 164, 41, 9, [H('#fae492'), H('#f2a57a'), H('#fff3c9')], lights=True)
        draw_cypress(cv, 49, HORIZON_Y, 18, ink=ink)
        draw_cypress(cv, 131, HORIZON_Y, 17, ink=ink)
        draw_bench(cv, 50, 191, ink=ink)
        draw_bench(cv, 130, 191, ink=ink)
        draw_lantern(cv, 32, 205, night=True, ink=ink)
        draw_lantern(cv, 148, 205, night=True, ink=ink)
        draw_potted_tree(cv, 20, 220, lemons=True, ink=ink)
        draw_potted_tree(cv, 160, 220, lemons=True, ink=ink)
        draw_fountain(cv, 90, 209, style=3, ink=ink)

    else:
        # Piazza 4: Calm Starry Twilight Festival Piazza (Che tipo di IA è?)
        ink = H('#27293d')
        haze = H('#5f6285')
        draw_sky(cv, R('#232540', '#34385c', '#4c4e7a', '#65618f'), stars=True, moon=True, seed=4)
        draw_mountains(cv, [(26, 29, 0.70), (82, 25, 0.62), (144, 27, 0.70)], R('#5e638a', '#4b4f73', '#3b3e5c'), H('#c7d0e8'), haze)
        draw_distant_village(cv, haze, H('#704c56'), H('#6a6c8a'), ink, night=True)
        floor_pal = (H('#7b7d9c'), H('#6f718f'), H('#636582'), H('#9194b5'), H('#545670'), H('#767896'), H('#43455e'))
        draw_perspective_piazza_floor(cv, floor_pal, ring_cy=209, night=True)
        draw_church(cv, 88, HORIZON_Y, style=4, night=True, ink=ink)
        draw_receding_house(cv, 'L', 30, 44, 34, R('#847f99', '#746f87', '#635f75'), R('#754c56', '#613c46', '#4d2e37'), H('#4e6470'), ink, haze, depth_fade=0.22, lit=True, night=True, flowers=H('#eba978'))
        draw_receding_house(cv, 'R', 149, 135, 34, R('#898296', '#787285', '#666173'), R('#7a514e', '#664240', '#503232'), H('#546478'), ink, haze, depth_fade=0.22, lit=True, night=True, flowers=H('#ebd278'))
        draw_receding_house(cv, 'L', 15, 30, 26, R('#827d96', '#726d85', '#615d73'), R('#734a54', '#5e3b45', '#4a2d36'), H('#4c626e'), ink, haze, depth_fade=0.10, awning=(H('#9c5959'), H('#dbd3c2')), lit=True, night=True, flowers=H('#eba978'), vine=True)
        draw_receding_house(cv, 'R', 164, 149, 26, R('#878094', '#767082', '#645f70'), R('#78504d', '#63413f', '#4d3232'), H('#526275'), ink, haze, depth_fade=0.10, awning=(H('#527891'), H('#dbd3c2')), lit=True, night=True, flowers=H('#ebd278'), vine=True)
        draw_receding_house(cv, 'L', 0, 15, 22, R('#7c7891', '#6c6880', '#5b586e'), R('#6e4750', '#593842', '#452a33'), H('#4a605a'), ink, haze, depth_fade=0.0, awning=(H('#8c5b4f'), H('#dbd3c2')), lit=True, night=True)
        draw_receding_house(cv, 'R', 179, 164, 22, R('#807c91', '#706c80', '#5f5b6e'), R('#734d4a', '#5e3e3d', '#4a3030'), H('#575873'), ink, haze, depth_fade=0.0, awning=(H('#567780'), H('#dbd3c2')), lit=True, night=True)
        draw_bunting(cv, 14, 38, 166, 41, 10, [H('#fae89b'), H('#9ae4f2'), H('#f2ae8a'), H('#a9e8a1')], lights=True)
        draw_bunting(cv, 14, 185, 166, 185, 5, [H('#fae89b'), H('#f2ae8a'), H('#9ae4f2')], lights=True)
        draw_cypress(cv, 49, HORIZON_Y, 18, night=True, ink=ink)
        draw_cypress(cv, 131, HORIZON_Y, 17, night=True, ink=ink)
        draw_bench(cv, 50, 191, night=True, ink=ink)
        draw_bench(cv, 130, 191, night=True, ink=ink)
        draw_lantern(cv, 32, 205, night=True, ink=ink)
        draw_lantern(cv, 148, 205, night=True, ink=ink)
        draw_potted_tree(cv, 20, 220, night=True, ink=ink)
        draw_potted_tree(cv, 160, 220, night=True, ink=ink)
        draw_fountain(cv, 90, 209, style=4, night=True, ink=ink)

    out_path = os.path.join(OUT_DIR, f'piazza-{idx}.png')
    cv.save(out_path, scale=2)
    print('wrote', out_path)


if __name__ == '__main__':
    for i in range(1, 5):
        build_piazza(i)
