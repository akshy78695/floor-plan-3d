"""Furniture builders. Each builds at origin, front facing -Y, back at y = depth.
Use place(fn, loc, rotz_deg, *args) to put it in the room."""
import bpy, math
from lib import *
import lib


def place(fn, loc, rotz=0, *a, **k):
    before = set(bpy.data.objects)
    fn(*a, **k)
    new = [o for o in bpy.data.objects if o not in before]
    e = bpy.data.objects.new('grp', None); lib.S.collection.objects.link(e)
    for o in new:
        if o.parent is None:
            o.parent = e
    e.location = loc; e.rotation_euler = (0, 0, math.radians(rotz))
    return e


# ---------- living ----------

def sofa(w=2.2, d=0.92, m=None, legs=None, cush=None, seat_h=0.42, arm=0.16, back_h=0.82, low=False, n_seat=3, pillows=()):
    m = m or fabric('sofa_def', '#d9cdbd')
    lh = 0.06 if low else 0.12
    if legs:
        for x in (0.06, w - 0.1):
            for y in (0.08, d - 0.12):
                box((0.04, 0.04, lh), (x, y, 0), legs, bevel=0.006)
    else:
        lh = 0.02
    base = seat_h - 0.16
    box((w, d, base - lh), (0, 0, lh), m, bevel=0.03, seg=4)
    box((w, 0.2, back_h - lh), (0, d - 0.2, lh), m, bevel=0.05, seg=5)
    box((arm, d, seat_h + 0.16 - lh), (0, 0, lh), m, bevel=0.05, seg=5)
    box((arm, d, seat_h + 0.16 - lh), (w - arm, 0, lh), m, bevel=0.05, seg=5)
    sw = (w - 2 * arm) / n_seat
    for i in range(n_seat):
        cushion((sw - 0.01, d - 0.24, 0.17), (arm + sw * (i + 0.5), (d - 0.2) / 2 + 0.01, base), cush or m)
        cushion((sw - 0.03, 0.2, 0.42), (arm + sw * (i + 0.5), d - 0.27, base + 0.12), cush or m, rot=(math.radians(-12), 0, 0))
    for j, col in enumerate(pillows):
        x = arm + 0.3 + (w - 2 * arm - 0.6) * (j / max(1, len(pillows) - 1))
        cushion((0.44, 0.14, 0.42), (x, d - 0.42, base + 0.18), fabric('pil%s' % col, col), rot=(math.radians(-15), 0, math.radians(8 - 16 * (j % 2))))


def lsofa(w=2.6, d=0.92, chaise=1.6, m=None, legs=None, pillows=()):
    sofa(w, d, m, legs, n_seat=3, pillows=pillows)
    m = m or bpy.data.materials['sofa_def']
    # chaise attached on the right, coming forward
    box((0.9, chaise - d + 0.05, 0.26), (w - 0.9, -(chaise - d) , 0.02), m, bevel=0.03, seg=4)
    cushion((0.86, chaise - d, 0.16), (w - 0.45, -(chaise - d) / 2 + 0.02, 0.27), m)


def armchair(m=None, legs=None, w=0.8):
    sofa(w, 0.82, m, legs, n_seat=1, arm=0.12)


def recliner(m=None):
    sofa(0.95, 0.95, m, None, n_seat=1, arm=0.2, back_h=1.0)
    box((0.5, 0.5, 0.06), (0.22, -0.48, 0.32), m, bevel=0.03, seg=4, rot=(math.radians(-10), 0, 0))


def sofa_bed(m=None, open_=True, linen=None):
    m = m or fabric('sofab', '#9aa3a8')
    sofa(2.0, 0.9, m, None, n_seat=2, arm=0.14)
    if open_:
        box((1.7, 1.15, 0.2), (0.15, -1.15, 0.02), m, bevel=0.03, seg=4)
        cushion((1.68, 1.12, 0.12), (1.0, -0.58, 0.2), linen or fabric('linen', '#f4f1ec'))
        cushion((0.5, 0.32, 0.12), (0.62, -0.2, 0.3), fabric('pw', '#ffffff'))
        cushion((0.5, 0.32, 0.12), (1.38, -0.2, 0.3), fabric('pw', '#ffffff'))


def coffee_table(m, r=0.42, h=0.36, round_=True, legs=None):
    if round_:
        cyl(r, 0.04, (0, 0, h - 0.04), m, bevel=0.01)
        cyl(r * 0.6, h - 0.04, (0, 0, 0), legs or m)
    else:
        box((1.1, 0.6, 0.05), (-0.55, -0.3, h - 0.05), m, bevel=0.01)
        box((1.0, 0.5, h - 0.05), (-0.5, -0.25, 0), legs or m, bevel=0.01)


def rug(W, D, m, loc=(0, 0)):
    box((W, D, 0.012), (loc[0], loc[1], 0), m, bevel=0.004)


def plant(h=1.1, pot=None, leaf=None, r=0.16):
    pot = pot or mat('pot', '#e9e2d6', 0.6)
    leaf = leaf or mat('leaf', '#4f7a3a', 0.55)
    cyl(r, 0.38, (0, 0, 0), pot, bevel=0.01)
    import random
    random.seed(int(h * 100))
    for i in range(16):
        a = random.uniform(0, 6.28); rr = random.uniform(0.05, 0.28); z = random.uniform(0.5, h)
        sphere(0.11, (math.cos(a) * rr, math.sin(a) * rr, z), leaf, scale=(1.2, 0.35, 0.7))
    cyl(0.012, h - 0.35, (0, 0, 0.35), mat('stem', '#5a4a33'))


def floor_lamp(metal, shade):
    cyl(0.14, 0.02, (0, 0, 0), metal)
    cyl(0.012, 1.45, (0, 0, 0.02), metal)
    cyl(0.2, 0.28, (0, 0, 1.3), shade)
    point((0, 0, 1.38), 25, '#ffd6a0')


def pendant(z, metal, shade_m, r=0.22, drop=0.6, kind='dome'):
    cyl(0.005, drop, (0, 0, z - drop), metal)
    if kind == 'globe':
        sphere(r, (0, 0, z - drop - r * 0.9), shade_m)
    elif kind == 'drum':
        cyl(r, r * 0.8, (0, 0, z - drop - r * 0.8), shade_m)
    else:
        sphere(r, (0, 0, z - drop), shade_m, scale=(1, 1, 0.55))
    point((0, 0, z - drop - r * 0.6), 40, '#ffd6a0', r=0.1)


def tv(w=1.25):
    """Wall-mounted TV, front at y=0, 3 cm thick, bottom at 0."""
    box((w, 0.03, w * 0.5625), (-w / 2, 0, 0), mat('tvframe', '#111214', 0.3), bevel=0.004)
    box((w - 0.02, 0.002, w * 0.5625 - 0.02), (-w / 2 + 0.01, -0.001, 0.01), mat('tvscreen', '#0b0d12', 0.08, coat=1), bevel=0)


def jhoola(seat_m, rope_m, h_top=2.6):
    box((0.95, 0.5, 0.05), (-0.475, -0.25, 0.45), seat_m, bevel=0.01)
    box((0.95, 0.05, 0.45), (-0.475, 0.2, 0.5), seat_m, bevel=0.01)
    for x in (-0.44, 0.44):
        for y in (-0.22, 0.22):
            cyl(0.008, h_top - 0.48, (x, y, 0.48), rope_m)
    cushion((0.85, 0.42, 0.08), (0, -0.02, 0.5), fabric('jcush', '#c8642c'))


# ---------- tv & mandir ----------

def tv_unit_floating(w, m, top=None):
    box((w, 0.4, 0.36), (0, 0, 0.3), m, bevel=0.006)
    if top:
        box((w, 0.4, 0.02), (0, 0, 0.66), top, bevel=0.003)


def mandir(kind, wood_m, gold, marble_m, glow=True):
    """kind: wall | floor | open."""
    if kind == 'wall':
        box((0.7, 0.32, 0.04), (0, 0, 1.0), wood_m, bevel=0.005)
        box((0.7, 0.04, 0.75), (0, 0.28, 1.0), wood_m, bevel=0.005)
        box((0.7, 0.32, 0.04), (0, 0, 1.71), wood_m, bevel=0.005)
        box((0.6, 0.02, 0.6), (0.05, 0.26, 1.07), mat('jaali', '#e8c98a', 0.4, metal=0.6), bevel=0.002)
        box((0.18, 0.12, 0.22), (0.26, 0.12, 1.04), gold, bevel=0.01)
        if glow:
            point((0.35, 0.15, 1.6), 18, '#ffc67a')
    elif kind == 'floor':
        box((0.9, 0.5, 0.85), (0, 0, 0), wood_m, bevel=0.006)
        for x in (0.02, 0.46):
            box((0.42, 0.01, 0.78), (x, -0.008, 0.04), wood_m, bevel=0.003)
        box((0.03, 0.012, 0.18), (0.42, -0.02, 0.38), gold); box((0.03, 0.012, 0.18), (0.45, -0.02, 0.38), gold)
        box((0.9, 0.5, 0.04), (0, 0, 0.85), marble_m, bevel=0.004)
        box((0.9, 0.06, 0.9), (0, 0.44, 0.89), wood_m, bevel=0.005)
        box((0.8, 0.02, 0.75), (0.05, 0.42, 0.96), mat('jaali', '#e8c98a', 0.4, metal=0.6), bevel=0.002)
        # dome-ish top
        box((0.96, 0.5, 0.06), (-0.03, 0, 1.79), wood_m, bevel=0.01)
        box((0.18, 0.14, 0.24), (0.36, 0.22, 0.89), gold, bevel=0.01)
        if glow:
            point((0.45, 0.2, 1.6), 22, '#ffc67a')
    else:  # open: jaali back panel with shelf, backlit
        box((1.0, 0.04, 1.6), (0, 0.3, 0.6), mat('jaali_l', '#f2dfb4', 0.4, emit='#ffd28a', emit_str=1.2), bevel=0.004)
        box((1.2, 0.36, 0.08), (-0.1, 0, 0.9), marble_m, bevel=0.006)
        box((1.2, 0.36, 0.5), (-0.1, 0, 0.0), wood_m, bevel=0.006)
        box((0.16, 0.12, 0.22), (0.42, 0.1, 0.98), gold, bevel=0.01)
        for x in (0.1, 0.8):
            cyl(0.03, 0.06, (x + 0.05, 0.1, 0.98), gold)
        if glow:
            point((0.5, 0.15, 1.5), 15, '#ffc67a')


# ---------- dining ----------

def chair(m, seat=None, legs=None, w=0.46):
    seat = seat or m; legs = legs or m
    for x in (0.03, w - 0.06):
        for y in (0.03, w - 0.06):
            box((0.03, 0.03, 0.44), (x, y, 0), legs, bevel=0.005)
    box((w, w, 0.05), (0, 0, 0.44), seat, bevel=0.02, seg=4)
    box((w, 0.04, 0.42), (0, w - 0.04, 0.49), seat, bevel=0.015, seg=3, rot=(math.radians(-6), 0, 0))


def dining(kind, top, legs, chair_m, seat_m, seats=6):
    if kind == 'round':
        cyl(0.6, 0.04, (0, 0, 0.72), top, verts=64, bevel=0.01)
        cyl(0.07, 0.72, (0, 0, 0), legs)
        cyl(0.3, 0.03, (0, 0, 0), legs)
        n = 4
        for i in range(n):
            a = math.radians(45 + i * 90)
            place(chair, (math.cos(a) * 0.8, math.sin(a) * 0.8, 0), math.degrees(a) + 90, chair_m, seat_m)
    elif kind == 'rect':
        L = 1.6 if seats <= 6 else 2.1
        box((L, 0.9, 0.04), (-L / 2, -0.45, 0.72), top, bevel=0.008)
        for x in (-L / 2 + 0.06, L / 2 - 0.1):
            for y in (-0.39, 0.35):
                box((0.04, 0.04, 0.72), (x, y, 0), legs, bevel=0.005)
        per = 3 if seats >= 6 else 2
        xs = [(-L / 2 + L * (i + 0.5) / per) for i in range(per)]
        for x in xs:
            place(chair, (x + 0.23, -0.95 + 0.25, 0), 0, chair_m, seat_m)
            place(chair, (x - 0.23, 0.95 - 0.25, 0), 180, chair_m, seat_m)
    elif kind == 'folding':
        # wall mounted fold-down table against back wall (y=0 is wall face): table sticks out -y
        box((1.1, 0.04, 0.7), (-0.55, -0.02, 0.75), legs, bevel=0.005)
        box((1.0, 0.6, 0.035), (-0.5, -0.6, 0.74), top, bevel=0.006)
        for x in (-0.3, 0.26):
            place(chair, (x + 0.23, -1.15 + 0.23, 0), 0, chair_m, seat_m, w=0.42)
    elif kind == 'extend':
        L = 1.4
        box((L, 0.85, 0.04), (-L / 2, -0.425, 0.72), top, bevel=0.008)
        box((0.5, 0.85, 0.04), (L / 2 + 0.01, -0.425, 0.72), mat('ext_leaf', '#3a3a3a', 0.4), bevel=0.008)
        for x in (-L / 2 + 0.06, L / 2 + 0.42):
            for y in (-0.37, 0.33):
                box((0.04, 0.04, 0.72), (x, y, 0), legs, bevel=0.005)
        for x in (-0.35, 0.35):
            place(chair, (x + 0.23, -0.7 + 0.23, 0), 0, chair_m, seat_m)
            place(chair, (x - 0.23, 0.7 - 0.23, 0), 180, chair_m, seat_m)


# ---------- bedroom ----------

def bed(w=1.8, L=2.05, frame=None, linen=None, head='panel', head_m=None, throw=None, pillows=('#ffffff', '#ffffff'), accent=None):
    frame = frame or fabric('bedframe', '#d8c4a8')
    linen = linen or fabric('linen', '#f4f1ec', sheen=0.2)
    head_m = head_m or frame
    box((w + 0.1, L + 0.05, 0.3), (-0.05, -0.05, 0.03), frame, bevel=0.04, seg=4)
    cushion((w - 0.02, L - 0.08, 0.24), (w / 2, L / 2 - 0.02, 0.28), linen)
    if throw:
        box((w + 0.08, 0.55, 0.03), (-0.04, 0.12, 0.5), throw, bevel=0.012)
    hh = 1.15
    if head == 'panel':
        for i in range(3):
            box((w / 3 + 0.02, 0.12, hh), (-0.05 + i * (w / 3 + 0.03), L - 0.02, 0.03), head_m, bevel=0.04, seg=5)
    elif head == 'tall':
        box((w + 0.5, 0.1, 1.4), (-0.25, L - 0.02, 0.03), head_m, bevel=0.03, seg=4)
    elif head == 'slat':
        box((w + 0.2, 0.06, hh), (-0.1, L, 0.03), head_m, bevel=0.006)
    elif head == 'simple':
        box((w + 0.1, 0.06, 0.9), (-0.05, L, 0.03), head_m, bevel=0.01)
    for i, c in enumerate(pillows):
        cushion((0.62, 0.36, 0.14), (w * (0.27 + 0.46 * i), L - 0.32, 0.52), fabric('pl%s' % c, c), rot=(math.radians(-55), 0, 0))
    if accent:
        for i in range(2):
            cushion((0.45, 0.13, 0.36), (w * (0.32 + 0.36 * i), L - 0.5, 0.56), fabric('acc%s' % accent, accent), rot=(math.radians(-25), 0, 0))


def single_bed(frame, linen, w=0.95, L=1.95, pillow='#ffffff', throw=None):
    bed(w, L, frame, linen, head='simple', pillows=(pillow,), throw=throw)


def nightstand(m, top=None, handle=None):
    box((0.48, 0.42, 0.45), (0, 0, 0.0), m, bevel=0.008)
    if handle:
        box((0.18, 0.01, 0.015), (0.15, -0.008, 0.33), handle)
    if top:
        cyl(0.07, 0.02, (0.24, 0.2, 0.45), top); cyl(0.012, 0.28, (0.24, 0.2, 0.47), top)
        cyl(0.12, 0.16, (0.24, 0.2, 0.72), fabric('lshade', '#f3eadb'))
        point((0.24, 0.2, 0.78), 12, '#ffd6a0')


def wardrobe(w, m, h=2.3, kind='slide', handle=None, mirror=False):
    box((w, 0.6, h), (0, 0, 0), m, bevel=0.004)
    if kind == 'slide':
        n = max(2, int(w / 0.9))
        for i in range(n):
            pm = mat('mirror', '#ffffff', 0.02, metal=1.0) if (mirror and i == 0) else m
            box((w / n - 0.01, 0.02, h - 0.06), (i * w / n + 0.005, -0.02 - 0.02 * (i % 2), 0.03), pm, bevel=0.003)
    else:
        n = max(2, int(w / 0.5))
        for i in range(n):
            box((w / n - 0.006, 0.02, h - 0.04), (i * w / n + 0.003, -0.02, 0.02), m, bevel=0.003)
            if handle:
                xx = (i + (0.9 if i % 2 == 0 else 0.1)) * w / n - 0.01
                box((0.012, 0.02, 0.4), (xx, -0.04, h / 2 - 0.2), handle)


def bunk(frame, linen, linen2=None, ladder=None, rail=None):
    w, L = 0.95, 1.95
    box((w + 0.08, L + 0.08, 0.22), (-0.04, -0.04, 0.12), frame, bevel=0.015)
    cushion((w - 0.02, L - 0.04, 0.16), (w / 2, L / 2, 0.32), linen)
    box((w + 0.08, L + 0.08, 0.2), (-0.04, -0.04, 1.25), frame, bevel=0.015)
    cushion((w - 0.02, L - 0.04, 0.16), (w / 2, L / 2, 1.43), linen2 or linen)
    for x in (-0.04, w - 0.02):
        for y in (-0.04, L - 0.02):
            box((0.06, 0.06, 1.75), (x, y, 0), frame, bevel=0.01)
    box((0.04, L * 0.65, 0.22), (-0.04, L * 0.3, 1.58), rail or frame, bevel=0.01)
    box((0.04, L + 0.08, 0.22), (w + 0.0, -0.04, 1.58), rail or frame, bevel=0.01)
    lm = ladder or frame
    for k in range(4):
        box((0.04, 0.32, 0.03), (-0.06, 0.02, 0.35 + k * 0.32), lm, bevel=0.006)
    box((0.04, 0.04, 1.7), (-0.06, 0.0, 0), lm); box((0.04, 0.04, 1.7), (-0.06, 0.32, 0), lm)
    cushion((0.5, 0.3, 0.12), (w / 2, L - 0.26, 0.45), fabric('pw', '#ffffff'), rot=(math.radians(-50), 0, 0))
    cushion((0.5, 0.3, 0.12), (w / 2, L - 0.26, 1.56), fabric('pw', '#ffffff'), rot=(math.radians(-50), 0, 0))


def trundle(frame, linen, linen2):
    single_bed(frame, linen)
    box((0.86, 1.8, 0.18), (0.05, -1.05, 0.02), frame, bevel=0.01)
    cushion((0.82, 1.76, 0.1), (0.48, -0.15, 0.17), linen2)
    cushion((0.45, 0.28, 0.1), (0.48, 0.55, 0.25), fabric('pw', '#ffffff'), rot=(math.radians(-50), 0, 0))


def loft(frame, linen, desk, chair_m):
    w, L = 0.95, 1.95
    for x in (-0.04, w - 0.02):
        for y in (-0.04, L - 0.02):
            box((0.06, 0.06, 1.7), (x, y, 0), frame, bevel=0.01)
    box((w + 0.08, L + 0.08, 0.18), (-0.04, -0.04, 1.3), frame, bevel=0.015)
    cushion((w - 0.02, L - 0.04, 0.15), (w / 2, L / 2, 1.47), linen)
    box((0.04, L + 0.08, 0.22), (-0.04, -0.04, 1.6), frame, bevel=0.01)
    box((w, 0.55, 0.035), (0.0, L - 0.6, 0.72), desk, bevel=0.006)
    box((w, 0.3, 0.025), (0.0, L - 0.32, 1.0), desk, bevel=0.004)
    box((0.42, 0.55, 0.68), (w - 0.44, L - 0.6, 0.04), desk, bevel=0.006)
    place(chair, (0.3, L - 1.0, 0), 180, chair_m, w=0.42)
    cushion((0.5, 0.3, 0.12), (w / 2, 0.3, 1.58), fabric('pw', '#ffffff'), rot=(math.radians(50), 0, 0))
    lm = frame
    for k in range(4):
        box((0.04, 0.32, 0.03), (-0.06, 0.02, 0.35 + k * 0.32), lm, bevel=0.006)
    box((0.04, 0.04, 1.6), (-0.06, 0.0, 0), lm); box((0.04, 0.04, 1.6), (-0.06, 0.32, 0), lm)


def twin(frame, linen, linen2):
    single_bed(frame, linen, w=0.92, pillow='#ffffff')
    place(single_bed, (1.45, 0, 0), 0, frame, linen2, w=0.92)


def study_desk(m, top=None, chair_m=None):
    box((1.1, 0.55, 0.03), (0, 0, 0.73), top or m, bevel=0.005)
    box((0.42, 0.55, 0.7), (0.68, 0, 0.03), m, bevel=0.006)
    box((0.03, 0.55, 0.73), (0, 0, 0), m)


# ---------- kitchen ----------

def kitchen_run(L, base, wall_m, top, handle=None, chimney=True, oven=False, dw=False, sink=True, tall=False, open_shelf=None, splash=None):
    """Straight run against a wall: depth 0.6, cabinets front at y=0."""
    box((L, 0.58, 0.1), (0, 0.02, 0), mat('plinth', '#2b2b2b', 0.6), bevel=0.002)
    n = int(L / 0.6)
    for i in range(n):
        box((L / n - 0.006, 0.02, 0.74), (i * L / n + 0.003, 0.0, 0.1), base, bevel=0.003)
        if handle:
            box((L / n - 0.16, 0.015, 0.012), (i * L / n + 0.08, -0.016, 0.78), handle)
    box((L, 0.58, 0.72), (0, 0.02, 0.1), base, bevel=0.002)
    box((L + 0.02, 0.62, 0.04), (-0.01, -0.02, 0.84), top, bevel=0.004)
    if splash:
        box((L, 0.01, 0.6), (0, 0.59, 0.88), splash, bevel=0)
    # hob
    hx = L * 0.62
    box((0.6, 0.5, 0.006), (hx, 0.05, 0.88), mat('hob', '#0d0d0f', 0.1, coat=1), bevel=0.002)
    for dx, dy in ((0.15, 0.15), (0.45, 0.15), (0.15, 0.38), (0.45, 0.38)):
        torus(0.07, 0.004, (hx + dx, 0.05 + dy, 0.887), mat('hobring', '#66666a', 0.3, metal=0.8))
    if sink:
        sx = L * 0.15
        box((0.6, 0.45, 0.01), (sx, 0.08, 0.875), mat('sink', '#9a9ea3', 0.2, metal=1.0), bevel=0.004)
        cyl(0.015, 0.3, (sx + 0.3, 0.5, 0.88), mat('chrome', '#dddddd', 0.08, metal=1.0))
        box((0.02, 0.18, 0.02), (sx + 0.29, 0.32, 1.16), mat('chrome', '#dddddd', 0.08, metal=1.0))
    if oven:
        ox = L * 0.62
        box((0.58, 0.02, 0.6), (ox + 0.01, -0.025, 0.16), mat('oven', '#111114', 0.15, coat=1), bevel=0.004)
        box((0.5, 0.015, 0.02), (ox + 0.05, -0.04, 0.7), mat('chrome', '#dddddd', 0.08, metal=1.0))
    if dw:
        dx_ = L * 0.15 + 0.6
        box((0.58, 0.02, 0.72), (dx_, -0.025, 0.11), mat('steel', '#b7b9bc', 0.3, metal=1.0), bevel=0.003)
    if chimney:
        box((0.6, 0.45, 0.12), (hx, 0.15, 1.55), mat('steel', '#b7b9bc', 0.3, metal=1.0), bevel=0.006)
        box((0.3, 0.25, 0.65), (hx + 0.15, 0.35, 1.67), mat('steel', '#b7b9bc', 0.3, metal=1.0), bevel=0.004)
    # wall cabinets
    wm = wall_m or base
    for (x0, x1) in ((0.0, hx - 0.05), (hx + 0.65, L)):
        if x1 - x0 < 0.3:
            continue
        if open_shelf and x0 > 0:
            for z in (1.45, 1.8):
                box((x1 - x0, 0.28, 0.03), (x0, 0.32, z), open_shelf, bevel=0.003)
            continue
        box((x1 - x0, 0.35, 0.7), (x0, 0.25, 1.5), wm, bevel=0.004)
        k = max(1, int((x1 - x0) / 0.45))
        for i in range(k):
            box(((x1 - x0) / k - 0.006, 0.02, 0.68), (x0 + i * (x1 - x0) / k + 0.003, 0.235, 1.51), wm, bevel=0.003)
    if tall:
        box((0.62, 0.62, 2.2), (L, 0.0, 0), base, bevel=0.004)


def fridge(m=None):
    m = m or mat('steel', '#b7b9bc', 0.3, metal=1.0)
    box((0.8, 0.7, 1.8), (0, 0, 0), m, bevel=0.01)
    box((0.004, 0.02, 1.7), (0.398, -0.02, 0.05), mat('gap', '#222222'))
    for x in (0.36, 0.42):
        box((0.02, 0.03, 0.5), (x, -0.04, 0.9), mat('chrome', '#dddddd', 0.08, metal=1.0))


# ---------- bathroom ----------

def wc(kind='wall', m=None):
    m = m or mat('ceramic', '#fbfbf9', 0.08, coat=0.6)
    if kind == 'wall':
        box((0.36, 0.52, 0.3), (-0.18, -0.52, 0.3), m, bevel=0.1, seg=6)
        box((0.37, 0.5, 0.02), (-0.185, -0.51, 0.6), m, bevel=0.01)
        box((0.6, 0.02, 1.15), (-0.3, -0.02, 0), mat('wcwall', '#f0ece6', 0.4), bevel=0.003)
        box((0.22, 0.01, 0.14), (-0.11, -0.03, 1.0), mat('chrome', '#dddddd', 0.08, metal=1.0), bevel=0.01)
    else:
        box((0.38, 0.6, 0.4), (-0.19, -0.62, 0.0), m, bevel=0.1, seg=6)
        box((0.4, 0.55, 0.02), (-0.2, -0.6, 0.4), m, bevel=0.01)
        box((0.42, 0.18, 0.38), (-0.21, -0.2, 0.4), m, bevel=0.05, seg=4)


def vanity(m, top, w=0.8, basin=None):
    box((w, 0.48, 0.42), (0, 0, 0.42), m, bevel=0.005)
    box((w, 0.5, 0.03), (0, -0.01, 0.84), top, bevel=0.003)
    b = basin or mat('ceramic', '#fbfbf9', 0.08, coat=0.6)
    cyl(0.2, 0.13, (w / 2, 0.22, 0.87), b, verts=64, bevel=0.02)
    cyl(0.17, 0.02, (w / 2, 0.22, 0.985), mat('basin_in', '#e9e9e6', 0.1))
    cyl(0.012, 0.25, (w / 2, 0.45, 0.87), mat('chrome', '#dddddd', 0.08, metal=1.0))
    box((0.02, 0.14, 0.02), (w / 2 - 0.01, 0.31, 1.1), mat('chrome', '#dddddd', 0.08, metal=1.0))
    box((w * 0.85, 0.03, 0.8), (w * 0.075, 0.47, 1.2), mat('mirror', '#ffffff', 0.02, metal=1.0), bevel=0.01)


def shower_glass(x0, y0, w, d, h=2.0, walk_in=False, door=True, frame_m=None):
    g = glass()
    fm = frame_m or mat('black', '#151515', 0.4, metal=0.6)
    if walk_in:
        box((0.01, d * 0.6, h), (x0 + w, y0 + d * 0.4, 0.02), g, bevel=0)
        box((0.02, 0.02, h), (x0 + w - 0.005, y0 + d * 0.4, 0.02), fm)
    else:
        box((w, 0.01, h), (x0, y0, 0.02), g, bevel=0)
        box((w, 0.02, 0.02), (x0, y0 - 0.005, h), fm)
        if door:
            box((0.02, 0.03, 0.3), (x0 + w * 0.45, y0 - 0.03, 0.95), mat('chrome', '#dddddd', 0.08, metal=1.0))


def rain_shower(x, y, z=2.2, m=None):
    m = m or mat('chrome', '#dddddd', 0.08, metal=1.0)
    cyl(0.15, 0.012, (x, y, z), m, verts=48)
    cyl(0.01, 0.35, (x, y + 0.0, z), m)
    box((0.02, 0.02, 1.0), (x - 0.01, y + 0.33, 1.0), m)


def bathtub(L=1.6, w=0.75, m=None):
    m = m or mat('ceramic', '#fbfbf9', 0.08, coat=0.6)
    box((L, w, 0.56), (0, 0, 0), m, bevel=0.06, seg=5)
    box((L - 0.16, w - 0.16, 0.012), (0.08, 0.08, 0.556), mat('water', '#cfe6ec', 0.03, coat=1), bevel=0.04)


def bunk_double(frame, linen, linen2, ladder=None):
    """Bunk with a double bed below and a single on top."""
    W, L, w2 = 1.4, 1.95, 0.95
    box((W + 0.08, L + 0.08, 0.22), (-0.04, -0.04, 0.12), frame, bevel=0.015)
    cushion((W - 0.02, L - 0.04, 0.16), (W / 2, L / 2, 0.32), linen)
    x2 = W - w2
    box((w2 + 0.08, L + 0.08, 0.2), (x2 - 0.04, -0.04, 1.3), frame, bevel=0.015)
    cushion((w2 - 0.02, L - 0.04, 0.16), (x2 + w2 / 2, L / 2, 1.48), linen2)
    for x in (-0.04, x2 - 0.04, W - 0.02):
        for y in (-0.04, L - 0.02):
            if x == -0.04:
                box((0.06, 0.06, 0.6), (x, y, 0), frame, bevel=0.01)
            else:
                box((0.06, 0.06, 1.8), (x, y, 0), frame, bevel=0.01)
    box((0.04, L * 0.6, 0.22), (x2 - 0.04, L * 0.35, 1.62), frame, bevel=0.01)
    box((0.04, L + 0.08, 0.22), (W, -0.04, 1.62), frame, bevel=0.01)
    lm = ladder or frame
    for k in range(4):
        box((0.04, 0.32, 0.03), (x2 - 0.06, 0.02, 0.4 + k * 0.32), lm, bevel=0.006)
    box((0.04, 0.04, 1.75), (x2 - 0.06, 0.0, 0), lm); box((0.04, 0.04, 1.75), (x2 - 0.06, 0.32, 0), lm)
    for xx in (0.35, 1.05):
        cushion((0.5, 0.3, 0.12), (xx, L - 0.26, 0.45), fabric('pw', '#ffffff'), rot=(math.radians(-50), 0, 0))
    cushion((0.5, 0.3, 0.12), (x2 + w2 / 2, L - 0.26, 1.61), fabric('pw', '#ffffff'), rot=(math.radians(-50), 0, 0))


def cot(frame, linen):
    """Baby cot with slatted sides."""
    W, L, H = 0.7, 1.3, 0.95
    for x in (0, W - 0.05):
        for y in (0, L - 0.05):
            box((0.05, 0.05, H), (x, y, 0), frame, bevel=0.01)
    box((W, L, 0.06), (0, 0, 0.3), frame, bevel=0.01)
    cushion((W - 0.06, L - 0.06, 0.1), (W / 2, L / 2, 0.36), linen)
    for y0, y1, z in ((0, 0.04, 0.88), (L - 0.04, L, 0.88)):
        box((W, 0.04, 0.05), (0, y0, z), frame, bevel=0.01)
    for x0 in (0.0, W - 0.04):
        box((0.04, L, 0.05), (x0, 0, 0.88), frame, bevel=0.01)
    for i in range(1, 13):
        y = i * L / 13
        for x0 in (0.005, W - 0.035):
            box((0.025, 0.025, 0.52), (x0, y, 0.36), frame, bevel=0.004)
    for i in range(1, 7):
        x = i * W / 7
        for y0 in (0.005, L - 0.03):
            box((0.025, 0.025, 0.52), (x, y0, 0.36), frame, bevel=0.004)
    sphere(0.07, (W * 0.5, L * 0.3, 0.5), fabric('teddy', '#c89b6d'), scale=(1, 1, 1.1))


def desk_two(m, top, chair_m):
    box((2.0, 0.6, 0.035), (0, 0, 0.73), top, bevel=0.005)
    for x in (0, 0.98, 1.96):
        box((0.04, 0.6, 0.73), (x, 0, 0), m, bevel=0.004)
    box((2.0, 0.3, 0.025), (0, 0.3, 1.15), top, bevel=0.004)
    for x in (0.25, 1.25):
        place(chair, (x + 0.46, -0.05, 0), 180, chair_m, None, None, 0.42)
    box((0.02, 0.01, 0.55), (0.98, 0.58, 0.78), mat('pin', '#d9c3a2', 0.9), bevel=0)
    box((1.9, 0.01, 0.5), (0.05, 0.59, 1.25), mat('pinb', '#d9c3a2', 0.9), bevel=0.002)


def desk_wall(m, top, chair_m):
    """Wall-mounted fold-down desk with shelves above."""
    box((1.0, 0.04, 0.9), (0, 0.56, 0.55), m, bevel=0.004)
    box((1.0, 0.5, 0.03), (0, 0.06, 0.73), top, bevel=0.005)
    for x in (0.05, 0.92):
        box((0.03, 0.02, 0.35), (x, 0.3, 0.38), mat('blk', '#1a1a1a', 0.35, metal=0.5), rot=(math.radians(-40), 0, 0))
    for z in (1.55, 1.85):
        box((1.0, 0.25, 0.025), (0, 0.35, z), top, bevel=0.004)
    place(chair, (0.28 + 0.42, -0.25, 0), 180, chair_m, None, None, 0.42)
