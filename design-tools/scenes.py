import math
from lib import *
from furn import *
import lib

R = {}


def scene(fn):
    R[fn.__name__] = fn
    return fn


def room(W, D, H, floor_m, wall_m, base_m=None, left=True, cam=None, lens=30, key=700, warm='#fff2e2', target=None):
    plane_floor(W, D, floor_m)
    walls(W, D, H, wall_m, left=left, base_m=base_m)
    studio(key=key, warm=warm)
    c = cam or (W + 1.95, -2.15, 2.45)
    camera(c, target or (W * 0.47, D * 0.5, 0.95), lens=lens)


# ======================= STYLES (living room) =======================

def living_common(W, D, sofa_m, legs, table_top, table_base, rug_m, pillows, lamp=True, plant_m=None, art=None):
    place(sofa, (0.55, D - 1.0, 0), 0, 2.3, 0.92, sofa_m, legs, None, 0.42, 0.16, 0.82, False, 3, pillows)
    rug(2.6, 1.8, rug_m, (0.4, D - 2.5))
    place(coffee_table, (1.7, D - 1.75, 0), 0, table_top, 0.42, 0.36, True, table_base)
    if plant_m is not False:
        place(plant, (0.32, D - 0.35, 0), 0, 1.25)
    if art:
        box((1.1, 0.03, 0.75), (1.15, D - 0.03, 1.35), art, bevel=0.004)


@scene
def style_warm():
    """Warm beige & wood, soft cove glow, white marble."""
    W, D, H = 3.6, 3.0, 2.7
    room(W, D, H, marble('m_white', '#f5f2ec', '#cfc5b4', scale=0.5), mat('w_beige', '#eadccb', 0.8), mat('base_w', '#d9c6ad', 0.5))
    # wave-ish panel: stacked rounded slabs
    box((2.7, 0.05, 2.0), (0.45, D - 0.05, 0.0), mat('panel_wal', '#a8794c', 0.5), bevel=0.006)
    wave_panel(0.6, D - 0.05, 0.55, 2.4, 1.35, [mat('sand1', '#eadbc4', 0.8), mat('sand2', '#dcc6a6', 0.8), mat('sand3', '#f2e7d6', 0.8)])
    box((W, 0.25, 0.08), (0, D - 0.25, H - 0.3), mat('cove', '#fff1da', 0.5, emit='#ffcf8a', emit_str=3), bevel=0)
    living_common(W, D, fabric('cream', '#e8d8c3'), mat('walnut_l', '#5b3d26', 0.4), wood('wal', '#8a5a36', '#5a3a22'),
                  mat('brass', '#c9a25a', 0.25, metal=1), fabric('rug_w', '#b99a7a'), ('#7a4a2a', '#f4eee4', '#7a4a2a'))
    place(floor_lamp, (3.15, D - 0.45, 0), 0, mat('brass', '#c9a25a', 0.25, metal=1), fabric('lshade', '#f3eadb'))
    point((1.8, D - 1.2, 2.3), 60, '#ffcf96', r=0.3)


@scene
def style_minimal():
    W, D, H = 3.6, 3.0, 2.7
    room(W, D, H, tiles('t_grey', '#cfccc7', '#b9b5ae', size=0.8, rough=0.35), mat('w_white', '#f1f0ee', 0.85), mat('base_g', '#e5e4e1', 0.5), warm='#ffffff')
    living_common(W, D, fabric('grey', '#9b9a97'), mat('blk', '#1a1a1a', 0.35, metal=0.5), mat('wtop', '#f4f4f2', 0.2),
                  mat('blk', '#1a1a1a', 0.35, metal=0.5), fabric('rug_g', '#d8d6d2'), ('#2b2b2b', '#e9e7e2', '#2b2b2b'),
                  art=mat('art_bw', '#e8e6e2', 0.6))
    box((0.7, 0.02, 0.5), (1.35, D - 0.06, 1.48), mat('art_blk', '#202020', 0.6))
    place(floor_lamp, (3.15, D - 0.45, 0), 0, mat('blk', '#1a1a1a', 0.35, metal=0.5), fabric('lsh_w', '#f5f5f3'))


@scene
def style_japandi():
    W, D, H = 3.6, 3.0, 2.7
    oak = wood('oak', '#d7b892', '#b8946a', rough=0.55, coat=0)
    room(W, D, H, planks('oakfloor', '#d9bd98', '#c7a67f', coat=0.05), mat('w_lin', '#ece6dc', 0.9), mat('base_o', '#c9a980', 0.6))
    box((1.6, 0.02, H - 0.12), (W - 1.75, D - 0.02, -0.12), mat('slatback', '#3b2c20', 0.8), bevel=0)
    for i in range(20):
        box((0.045, 0.04, H - 0.12), (W - 1.75 + i * 0.08 + 0.01, D - 0.06, -0.12), oak, bevel=0.004)
    place(sofa, (0.45, D - 1.0, 0), 0, 2.1, 0.95, fabric('linen_s', '#e6ddcf'), oak, None, 0.38, 0.14, 0.72, True, 2, ('#8c7a5e', '#cbbfa8'))
    rug(2.4, 1.7, fabric('rug_j', '#d3c6b2'), (0.35, D - 2.45))
    place(coffee_table, (1.5, D - 1.7, 0), 0, oak, 0.5, 0.3, True, oak)
    place(plant, (3.1, D - 0.45, 0), 0, 1.4, mat('pot_c', '#6e6458', 0.8))
    place(pendant, (1.5, D - 1.7, 0), 0, H - 0.12, mat('cord', '#222222'), mat('paper', '#f4ecdd', 0.9, emit='#ffe2b8', emit_str=2), 0.28, 0.9, 'globe')


@scene
def style_luxe():
    W, D, H = 3.6, 3.0, 2.7
    room(W, D, H, marble('m_cal', '#f3efe8', '#a8997f', scale=0.5), mat('w_char', '#3a3d3c', 0.8), mat('brass', '#c9a25a', 0.25, metal=1))
    br = mat('brass', '#c9a25a', 0.25, metal=1)
    for x in (0.4, 1.4, 2.4):
        box((0.9, 0.04, 2.0), (x, D - 0.04, 0.25), mat('w_char2', '#454947', 0.7), bevel=0.006)
        box((0.9, 0.05, 0.01), (x, D - 0.05, 2.25), br)
    living_common(W, D, fabric('velvet', '#1f5a4a', rough=0.6, sheen=1.0), br, marble('m_nero', '#2a2827', '#b8b0a2', scale=1.5),
                  br, fabric('rug_l', '#cfc3b0'), ('#c9a25a', '#f1e9dc', '#c9a25a'))
    place(pendant, (1.75, D - 1.75, 0), 0, H - 0.12, br, mat('opal', '#fff6e8', 0.3, emit='#ffe2b8', emit_str=3), 0.2, 0.7, 'globe')
    place(floor_lamp, (3.15, D - 0.45, 0), 0, br, fabric('lshade_d', '#e9dcc4'))


@scene
def style_indian():
    W, D, H = 3.6, 3.0, 2.7
    teak = wood('teak', '#b07842', '#6e4220', rough=0.45)
    room(W, D, H, terrazzo('terr', '#efe7da', ('#c9875a', '#8f8577', '#d9c2a8')), mat('w_ochre', '#e9c99a', 0.85), mat('base_t', '#8d5a33', 0.5))
    box((1.2, 0.05, 1.9), (0.3, D - 0.05, 0.35), cane('cane_w'), bevel=0.004)
    box((1.3, 0.06, 2.0), (0.25, D - 0.04, 0.3), teak, bevel=0.004)
    box((1.2, 0.05, 1.9), (0.3, D - 0.06, 0.35), cane('cane_w'), bevel=0.004)
    place(jhoola, (2.6, D - 0.9, 0), 0, teak, mat('rope', '#c7a77b', 0.9), H - 0.12)
    place(sofa, (0.2, D - 1.0, 0), 0, 1.9, 0.9, fabric('rust', '#b5653a'), teak, None, 0.42, 0.14, 0.8, False, 2, ('#e6b84a', '#2f5d5a'))
    rug(2.6, 1.8, fabric('rug_i', '#7a2f2a'), (0.3, D - 2.6))
    place(coffee_table, (1.4, D - 1.8, 0), 0, teak, 0.45, 0.36, True, teak)
    place(plant, (0.25, 0.5, 0), 0, 1.0, mat('pot_tc', '#b4623b', 0.8))
    point((2.6, D - 0.9, 2.2), 30, '#ffc77e', r=0.2)


@scene
def style_scandi():
    W, D, H = 3.6, 3.0, 2.7
    birch = wood('birch', '#e8d6bb', '#cdb28d', rough=0.5, coat=0)
    room(W, D, H, planks('pale', '#ead9bf', '#dcc4a2', coat=0.05), mat('w_scan', '#f6f4f0', 0.9), mat('base_s', '#f0eee9', 0.5), warm='#ffffff')
    living_common(W, D, fabric('sage', '#a9b5a1'), birch, birch, birch, fabric('rug_s', '#efebe4'), ('#f2ede4', '#5f7c95', '#f2ede4'),
                  art=mat('art_s', '#d8e2e8', 0.7))
    box((0.6, 0.02, 0.45), (1.4, D - 0.06, 1.5), mat('art_s2', '#5f7c95', 0.7))
    for x in (2.9,):
        box((0.6, 0.3, 0.03), (x - 0.3, D - 0.3, 1.2), birch); box((0.6, 0.3, 0.03), (x - 0.3, D - 0.3, 1.6), birch)
    place(floor_lamp, (3.2, D - 0.5, 0), 0, birch, fabric('lsh_w', '#f5f5f3'))


# ======================= FLOORS =======================

def floor_scene(fm):
    W, D, H = 2.6, 2.4, 1.6
    plane_floor(W, D, fm)
    walls(W, D, H, mat('w_neu', '#efebe5', 0.85), base_m=mat('base_n', '#e6e1d9', 0.5))
    studio(key=800)
    place(armchair, (0.35, D - 1.0, 0), 0, fabric('boucle', '#efe9df', bump=0.6), mat('oakleg', '#b8946a', 0.5))
    place(plant, (2.2, D - 0.35, 0), 0, 1.1)
    place(coffee_table, (1.65, D - 1.15, 0), 0, mat('wtop', '#f4f4f2', 0.2), 0.28, 0.42, True, mat('oakleg', '#b8946a', 0.5))
    camera((W + 1.25, -1.6, 2.15), (W * 0.48, D * 0.42, 0.2), lens=30)


@scene
def floor_white_marble():
    floor_scene(marble('fm1', '#f6f4f0', '#c6bcaa', scale=0.45, rough=0.08))

@scene
def floor_beige_marble():
    floor_scene(marble('fm2', '#e2cba9', '#a98962', scale=0.45, rough=0.1))

@scene
def floor_wood():
    floor_scene(planks('fm3', '#c79a6b', '#b08458', coat=0.08))

@scene
def floor_grey_tile():
    floor_scene(tiles('fm4', '#c9c6c1', '#aeaaa3', size=0.8, rough=0.35, c2='#c3c0bb'))

@scene
def floor_terrazzo():
    floor_scene(terrazzo('fm5', '#ece6dc', ('#c7a98a', '#8f8577', '#d9c2a8')))


# ======================= LIVING: SOFA =======================

def living_room(W=3.4, D=3.0, H=2.6):
    room(W, D, H, marble('m_white', '#f5f2ec', '#d3cab9', scale=0.5), mat('w_beige', '#ece2d5', 0.85), mat('base_w', '#d9c6ad', 0.5))

FAB = lambda: fabric('cream', '#e3d5c2')
OAK = lambda: mat('oakleg', '#8a6240', 0.5)

@scene
def sofa_3plus2():
    W, D = 3.4, 3.0; living_room(W, D)
    place(sofa, (0.4, D - 0.95, 0), 0, 2.2, 0.92, FAB(), OAK(), None, 0.42, 0.16, 0.82, False, 3, ('#9b6b45', '#f3ece1', '#9b6b45'))
    place(sofa, (0.95, 0.3, 0), 90, 1.6, 0.9, FAB(), OAK(), None, 0.42, 0.16, 0.82, False, 2, ())
    rug(2.0, 1.6, fabric('rug_w', '#c8b097'), (0.95, D - 2.5))
    place(coffee_table, (1.95, D - 1.75, 0), 0, wood('wal', '#8a5a36', '#5a3a22'), 0.4, 0.36, True, OAK())

@scene
def sofa_l():
    W, D = 3.4, 3.0; living_room(W, D)
    place(lsofa, (0.3, D - 0.95, 0), 0, 2.7, 0.92, 1.7, FAB(), OAK(), ('#9b6b45', '#f3ece1', '#9b6b45'))
    rug(2.0, 1.5, fabric('rug_w', '#c8b097'), (0.4, D - 2.6))
    place(coffee_table, (1.3, D - 1.8, 0), 0, wood('wal', '#8a5a36', '#5a3a22'), 0.4, 0.36, True, OAK())

@scene
def sofa_cumbed():
    W, D = 3.4, 3.0; living_room(W, D)
    place(sofa_bed, (0.6, D - 0.95, 0), 0, fabric('sb', '#b9aa95'), True)
    place(plant, (3.0, D - 0.4, 0), 0, 1.2)

@scene
def sofa_recliners():
    W, D = 3.4, 3.0; living_room(W, D)
    rec = fabric('leather', '#6e4b35', rough=0.45, sheen=0.1, bump=0.05)
    place(recliner, (0.4, D - 1.0, 0), 0, rec)
    place(recliner, (1.4, D - 1.0, 0), 0, rec)
    place(recliner, (2.4, D - 1.0, 0), 0, rec)
    rug(2.6, 1.0, fabric('rug_w', '#c8b097'), (0.4, D - 2.6))


# ======================= TV WALL =======================

def tv_room():
    W, D = 3.2, 2.6
    room(W, D, 2.6, marble('m_white', '#f5f2ec', '#d3cab9', scale=0.5), mat('w_beige', '#ece2d5', 0.85), mat('base_w', '#d9c6ad', 0.5),
         cam=(W + 1.0, -1.45, 1.75), target=(W * 0.5, D * 0.75, 1.0))
    return W, D

@scene
def tv_simple():
    W, D = tv_room()
    place(tv_unit_floating, (0.5, D - 0.4, 0), 0, 2.2, wood('wal', '#8a5a36', '#5a3a22'))
    place(tv, (1.6, D - 0.03, 1.05), 0, 1.25)
    place(plant, (2.9, D - 0.35, 0), 0, 1.0)

@scene
def tv_panel():
    W, D = tv_room()
    oak = wood('oakp', '#b98a5e', '#8a5f3b')
    box((2.4, 0.02, 2.48), (0.4, D - 0.02, 0), mat('slatback', '#2e221a', 0.8), bevel=0)
    for i in range(30):
        box((0.045, 0.04, 2.48), (0.4 + i * 0.08 + 0.01, D - 0.06, 0), oak, bevel=0.004)
    box((2.4, 0.04, 0.02), (0.4, D - 0.1, 2.46), mat('led', '#ffffff', emit='#ffcf8a', emit_str=6), bevel=0)
    place(tv_unit_floating, (0.6, D - 0.46, 0), 0, 2.0, mat('tvu_w', '#f1ede6', 0.4))
    place(tv, (1.6, D - 0.09, 1.05), 0, 1.4)
    area((1.6, D - 0.3, 2.3), 1.6, 120, '#ffcf8a', sy=0.1, name='cove')

@scene
def tv_stone():
    W, D = tv_room()
    box((2.2, 0.05, 2.48), (0.5, D - 0.05, 0), marble('mw', '#ede8e0', '#8e8474', scale=0.35, rough=0.1), bevel=0.004)
    box((0.1, 0.06, 2.48), (0.4, D - 0.06, 0), mat('brass', '#c9a25a', 0.25, metal=1)); box((0.1, 0.06, 2.48), (2.7, D - 0.06, 0), mat('brass', '#c9a25a', 0.25, metal=1))
    place(tv_unit_floating, (0.7, D - 0.45, 0), 0, 1.8, mat('tvu_d', '#2c2a28', 0.4), mat('brass', '#c9a25a', 0.25, metal=1))
    place(tv, (1.6, D - 0.08, 1.05), 0, 1.4)


# ======================= MANDIR =======================

def mandir_room():
    W, D = 2.4, 2.0
    room(W, D, 2.5, marble('m_white', '#f5f2ec', '#d3cab9', scale=0.5), mat('w_beige', '#ece2d5', 0.85), mat('base_w', '#d9c6ad', 0.5),
         cam=(W + 0.9, -1.15, 1.75), target=(W * 0.45, D * 0.75, 1.0))
    return W, D

GOLD = lambda: mat('gold', '#d6a94a', 0.2, metal=1)
TEAK = lambda: wood('teak', '#b07842', '#6e4220', rough=0.45)

@scene
def mandir_wall():
    W, D = mandir_room()
    e = place(mandir, (0.7, D - 0.42, -0.45), 0, 'wall', TEAK(), GOLD(), marble('mw', '#f6f3ee', '#cfc5b4')); e.scale = (1.4, 1.4, 1.4)
    place(plant, (2.1, D - 0.35, 0), 0, 0.9)

@scene
def mandir_floor():
    W, D = mandir_room()
    place(mandir, (0.75, D - 0.5, 0), 0, 'floor', TEAK(), GOLD(), marble('mw', '#f6f3ee', '#cfc5b4'))

@scene
def mandir_open():
    W, D = mandir_room()
    place(mandir, (0.7, D - 0.36, 0), 0, 'open', mat('mand_w', '#f3eee6', 0.4), GOLD(), marble('mw', '#f6f3ee', '#cfc5b4'))
    rug(1.0, 0.7, fabric('asan', '#b5502f'), (0.7, D - 1.2))


# ======================= DINING =======================

def dining_room():
    W, D = 3.0, 2.8
    room(W, D, 2.6, marble('m_white', '#f5f2ec', '#d3cab9', scale=0.5), mat('w_beige', '#ece2d5', 0.85), mat('base_w', '#d9c6ad', 0.5),
         cam=(W + 0.55, -0.9, 1.75), target=(1.45, 1.55, 0.5))
    return W, D

CH = lambda: wood('chairw', '#9a6a43', '#6d4529')
SEAT = lambda: fabric('seat', '#e8dccb')

@scene
def dine_folding():
    W, D = dining_room()
    place(dining, (1.5, D, 0), 0, 'folding', wood('dtop', '#b98a5e', '#8a5f3b'), mat('dw', '#efe9e0', 0.4), CH(), SEAT())

@scene
def dine_round4():
    W, D = dining_room()
    place(dining, (1.5, 1.5, 0), 0, 'round', marble('dm', '#f4f1ec', '#b6ab98', scale=1.2), mat('brass', '#c9a25a', 0.25, metal=1), CH(), SEAT())
    place(pendant, (1.5, 1.5, 0), 0, 2.48, mat('brass', '#c9a25a', 0.25, metal=1), mat('opal', '#fff6e8', 0.3, emit='#ffe2b8', emit_str=3), 0.22, 0.8, 'dome')

@scene
def dine_rect6():
    W, D = dining_room()
    place(dining, (1.5, 1.45, 0), 0, 'rect', wood('dtop2', '#8a5a36', '#5a3a22'), mat('blk', '#1a1a1a', 0.35, metal=0.5), CH(), SEAT(), 6)
    place(pendant, (1.5, 1.45, 0), 0, 2.48, mat('blk', '#1a1a1a', 0.35, metal=0.5), mat('opal', '#fff6e8', 0.3, emit='#ffe2b8', emit_str=3), 0.3, 0.8, 'dome')

@scene
def dine_extend():
    W, D = dining_room()
    place(dining, (1.3, 1.45, 0), 0, 'extend', wood('dtop', '#b98a5e', '#8a5f3b'), wood('dtop', '#b98a5e', '#8a5f3b'), CH(), SEAT())


# ======================= KITCHEN =======================

def kitchen(base, wall_m, top, splash, handle=None, open_shelf=None, floor=None):
    W, D, H = 3.2, 2.2, 2.5
    plane_floor(W, D, floor or tiles('kf', '#d8d3cb', '#c2bcb2', size=0.6, rough=0.3))
    walls(W, D, H, mat('w_k', '#efebe5', 0.85))
    studio(key=750)
    place(kitchen_run, (0.0, D - 0.62, 0), 0, W - 0.9, base, wall_m, top, handle, True, True, False, True, False, open_shelf, splash)
    place(fridge, (W - 0.85, D - 0.72, 0), 0)
    area((1.2, D - 0.5, 1.45), 1.8, 60, '#ffd9a8', sy=0.05, name='under')
    camera((W + 1.2, -2.0, 2.1), (W * 0.45, D * 0.6, 1.05), lens=30)

@scene
def kit_white():
    kitchen(mat('k_white', '#f6f5f2', 0.15, coat=0.6), None, marble('kt', '#f2efe9', '#bdb3a2', scale=1), tiles('ksp', '#f4f2ee', '#dedad3', size=0.15, rough=0.1),
            mat('chrome', '#dddddd', 0.08, metal=1.0))

@scene
def kit_twotone():
    kitchen(wood('k_wal', '#9a6a43', '#6d4529'), mat('k_cream', '#efe7da', 0.4), mat('kt2', '#f4f2ee', 0.2), tiles('ksp2', '#efe9df', '#d7cfc2', size=0.12, rough=0.15),
            mat('blk', '#1a1a1a', 0.35, metal=0.5))

@scene
def kit_sage():
    kitchen(mat('k_sage', '#9fae98', 0.55), mat('k_sage', '#9fae98', 0.55), marble('kt3', '#f4f1ec', '#c8bfae', scale=1), tiles('ksp3', '#f3efe7', '#ddd6ca', size=0.1, rough=0.15),
            mat('brass', '#c9a25a', 0.25, metal=1), open_shelf=wood('oaks', '#c99a6a', '#a07448'))

@scene
def kit_dark():
    kitchen(mat('k_char', '#2d2f30', 0.4), mat('k_char', '#2d2f30', 0.4), marble('kt4', '#efebe4', '#8f8574', scale=1), marble('ksp4', '#efebe4', '#8f8574', scale=0.6),
            mat('brass', '#c9a25a', 0.25, metal=1), floor=planks('kfw', '#b98a5e', '#a77b50'))


# ======================= KIDS ROOM =======================

def kids_room():
    W, D = 3.0, 2.8
    room(W, D, 2.6, planks('kfl', '#d9bd98', '#c7a67f', coat=0.05), mat('w_kid', '#e8eef0', 0.85), mat('base_k', '#ffffff', 0.5),
         cam=(W + 1.7, -2.0, 2.3), target=(W * 0.45, D * 0.55, 0.9))
    rug(1.4, 1.0, fabric('rug_k', '#f0d9b5'), (1.4, 0.5))
    return W, D

KF = lambda: mat('k_frame', '#f3efe8', 0.45)
KL = lambda: fabric('k_l1', '#9bb7c9')
KL2 = lambda: fabric('k_l2', '#e9b9a0')

@scene
def kid_bunk():
    W, D = kids_room()
    place(bunk, (0.15, D - 2.05, 0), 0, KF(), KL(), KL2(), wood('oakl', '#d1ad80', '#b48f63'))

@scene
def kid_trundle():
    W, D = kids_room()
    place(trundle, (0.25, D - 2.0, 0), 0, KF(), KL(), KL2())

@scene
def kid_loft():
    W, D = kids_room()
    place(loft, (0.2, D - 2.0, 0), 0, KF(), KL(), wood('oakl', '#d1ad80', '#b48f63'), mat('kchair', '#e9b9a0', 0.5))

@scene
def kid_twin():
    W, D = kids_room()
    place(single_bed, (0.15, D - 1.98, 0), 0, KF(), KL(), 0.92)
    place(single_bed, (1.75, D - 1.98, 0), 0, KF(), KL2(), 0.92)
    place(nightstand, (1.2, D - 0.45, 0), 0, KF())

@scene
def kid_study():
    W, D = kids_room()
    place(single_bed, (0.15, D - 1.98, 0), 0, KF(), KL(), 0.92)
    place(study_desk, (1.6, D - 0.56, 0), 0, KF(), wood('oakl', '#d1ad80', '#b48f63'))
    place(chair, (2.0, D - 0.95, 0), 0, mat('kchair', '#9bb7c9', 0.5))
    for z in (1.25, 1.6):
        box((1.1, 0.25, 0.025), (1.6, D - 0.25, z), wood('oakl', '#d1ad80', '#b48f63'))


# ======================= MASTER BED WALL =======================

def bed_room():
    W, D = 3.4, 3.2
    room(W, D, 2.7, marble('m_white', '#f5f2ec', '#d3cab9', scale=0.5), mat('w_beige', '#efe5d8', 0.85), mat('base_w', '#d9c6ad', 0.5),
         cam=(W + 1.6, -1.9, 2.5), target=(W * 0.47, D * 0.55, 0.85))
    return W, D

def bed_common(W, D, head, head_m, frame=None):
    place(bed, (0.8, D - 2.15, 0), 0, 1.8, 2.05, frame or fabric('bedframe', '#d8c4a8'), None, head, head_m, fabric('throw', '#8a5a3a'), ('#ffffff', '#ffffff'), '#8a5a3a')
    place(nightstand, (0.2, D - 0.45, 0), 0, mat('ns', '#f1ebe2', 0.4), mat('brass', '#c9a25a', 0.25, metal=1), mat('brass', '#c9a25a', 0.25, metal=1))
    place(nightstand, (2.75, D - 0.45, 0), 0, mat('ns', '#f1ebe2', 0.4), mat('brass', '#c9a25a', 0.25, metal=1), mat('brass', '#c9a25a', 0.25, metal=1))
    rug(2.6, 1.6, fabric('rug_b', '#b99a7a'), (0.4, D - 2.6))

@scene
def bw_upholstered():
    W, D = bed_room()
    box((2.6, 0.04, 2.0), (0.4, D - 0.04, 0), mat('pw_wal', '#a8794c', 0.5), bevel=0.004)
    for i in range(5):
        box((0.46, 0.08, 1.4), (0.55 + i * 0.47, D - 0.12, 0.5), fabric('uph', '#e3cfb3'), bevel=0.04, seg=5)
    bed_common(W, D, 'simple', fabric('bedframe', '#d8c4a8'))

@scene
def bw_wave():
    W, D = bed_room()
    box((2.8, 0.05, 2.1), (0.3, D - 0.05, 0.0), mat('panel_wal', '#a8794c', 0.5), bevel=0.006)
    wave_panel(0.45, D - 0.05, 0.6, 2.5, 1.35, [mat('sand1', '#eadbc4', 0.8), mat('sand2', '#dcc6a6', 0.8), mat('sand3', '#f2e7d6', 0.8)])
    box((W, 0.25, 0.08), (0, D - 0.25, 2.4), mat('cove', '#fff1da', 0.5, emit='#ffcf8a', emit_str=3), bevel=0)
    bed_common(W, D, 'panel', fabric('bedframe', '#e8cfb2'))

@scene
def bw_slats():
    W, D = bed_room()
    oak = wood('oakp', '#b98a5e', '#8a5f3b')
    box((2.8, 0.02, 2.58), (0.3, D - 0.02, -0.12), mat('slatback', '#2e221a', 0.8), bevel=0)
    for i in range(35):
        box((0.045, 0.04, 2.58), (0.3 + i * 0.08 + 0.01, D - 0.06, -0.12), oak, bevel=0.004)
    bed_common(W, D, 'simple', fabric('bf2', '#cfc3b2'))

@scene
def bw_simple():
    W, D = bed_room()
    box((1.2, 0.03, 0.8), (1.1, D - 0.03, 1.45), mat('art_s', '#c9b49a', 0.7), bevel=0.004)
    bed_common(W, D, 'tall', fabric('bf3', '#e9e1d4'))


# ======================= BATHROOM =======================

def bathroom(wall_t, floor_t, shower='glass', wc_kind='wall', vanity_m=None):
    W, D, H = 2.4, 1.7, 2.5
    plane_floor(W, D, floor_t)
    walls(W, D, H, wall_t)
    studio(key=650)
    if shower in ('glass', 'walkin', 'curtain'):
        rain_shower(0.45, D - 0.35)
        if shower == 'glass':
            shower_glass(0.0, D - 0.95, 0.95, 0.95)
            box((0.95, 0.95, 0.03), (0, D - 0.95, 0), tiles('sfl', '#9a948a', '#80796f', size=0.1, rough=0.4), bevel=0.002)
        elif shower == 'walkin':
            shower_glass(-0.05, D - 1.05, 0.95, 1.05, walk_in=True)
            box((0.95, 1.0, 0.01), (0, D - 1.0, 0), tiles('sfl', '#9a948a', '#80796f', size=0.1, rough=0.4), bevel=0.002)
            box((0.6, 0.02, 0.012), (0.2, D - 0.55, 0.012), mat('drain', '#888888', 0.3, metal=1))
        else:
            box((0.012, 0.95, 0.02), (0.95, D - 0.95, 2.0), mat('chrome', '#dddddd', 0.08, metal=1.0))
            box((0.03, 0.75, 1.85), (0.94, D - 0.95, 0.15), fabric('curtain', '#efe9df'), bevel=0.01)
    elif shower == 'tub':
        place(bathtub, (0.0, D - 0.75, 0), 0, 1.4, 0.75)
        rain_shower(0.3, D - 0.35)
        box((0.01, 0.7, 1.3), (0.7, D - 0.75, 0.56), glass(), bevel=0)
    place(wc, (1.22, D, 0), 0, wc_kind)
    place(vanity, (W - 0.85, D - 0.5, 0), 0, vanity_m or wood('vw', '#a87a50', '#7a5333'), mat('vt', '#f3f0ea', 0.2), 0.8)
    if shower == 'none':
        camera((2.3, -0.75, 1.35), (1.22, D - 0.35, 0.5), lens=32)
    else:
        camera((W + 1.15, -1.55, 2.25), (W * 0.48, D * 0.5, 0.85), lens=28)

BT_MARBLE = lambda: marble('btm', '#f3f0ea', '#bdb3a2', scale=0.6, rough=0.1)
BT_FLOOR = lambda: tiles('btf', '#cfcac2', '#b3ada4', size=0.6, rough=0.35)

@scene
def bath_glass():
    bathroom(BT_MARBLE(), BT_FLOOR(), 'glass')

@scene
def bath_walkin():
    bathroom(BT_MARBLE(), BT_FLOOR(), 'walkin')

@scene
def bath_tub():
    bathroom(BT_MARBLE(), BT_FLOOR(), 'tub')

@scene
def bath_curtain():
    bathroom(tiles('bwt', '#f2f0ec', '#d9d5ce', size=0.3, rough=0.15), BT_FLOOR(), 'curtain')

def wc_scene(kind):
    W, D, H = 1.7, 1.5, 2.2
    plane_floor(W, D, BT_FLOOR())
    walls(W, D, H, BT_MARBLE())
    studio(key=650)
    place(wc, (0.85, D, 0), 0, kind)
    box((0.5, 0.18, 0.025), (0.2, D - 0.18, 1.35), wood('vw', '#a87a50', '#7a5333'), bevel=0.004)
    cyl(0.05, 0.12, (1.45, D - 0.12, 0.55), fabric('roll', '#ffffff'), rot=(0, math.radians(90), 0))
    camera((2.35, -1.35, 1.55), (0.85, D * 0.55, 0.5), lens=34)

@scene
def wc_wall():
    wc_scene('wall')

@scene
def wc_floor():
    wc_scene('floor')

@scene
def btile_white():
    bathroom(BT_MARBLE(), BT_FLOOR(), 'glass')

@scene
def btile_dark():
    bathroom(marble('btd', '#3a3835', '#9b9286', scale=0.6, rough=0.12), tiles('btdf', '#4a4844', '#3a3835', size=0.6, rough=0.3), 'glass', vanity_m=mat('vblk', '#1f1f1f', 0.4))

@scene
def btile_beige():
    bathroom(tiles('btb', '#e3d3bd', '#cdbca4', size=0.6, rough=0.2), tiles('btbf', '#d6c4aa', '#bfae95', size=0.6, rough=0.3), 'glass')

@scene
def btile_green():
    bathroom(tiles('btg', '#7f9a8a', '#6b8476', size=0.075, rough=0.15, mortar=0.01), tiles('btgf', '#e9e4da', '#d1cbbf', size=0.3, rough=0.3), 'glass', vanity_m=wood('vw2', '#c99a6a', '#a07448'))


# ======================= LIGHT MOOD =======================

def light_scene(temp, power):
    W, D, H = 3.4, 3.0, 2.6
    plane_floor(W, D, marble('m_white', '#f5f2ec', '#d3cab9', scale=0.5))
    walls(W, D, H, mat('w_beige', '#ece6dd', 0.85), base_m=mat('base_w', '#d9c6ad', 0.5))
    lib.S.world.node_tree.nodes['Background'].inputs[1].default_value = 0.08
    area((W / 2, D / 2, 4), 4, 120, '#cfd8ff', name='night')
    living_common(W, D, fabric('cream', '#e3d5c2'), OAK(), wood('wal', '#8a5a36', '#5a3a22'), OAK(), fabric('rug_w', '#c8b097'), ('#9b6b45', '#f3ece1', '#9b6b45'))
    box((W, 0.25, 0.06), (0, D - 0.25, H - 0.32), mat('cove_l', '#ffffff', 0.5, emit=temp, emit_str=6), bevel=0)
    for x in (0.9, 1.8, 2.7):
        point((x, D - 1.2, H - 0.4), power, temp, r=0.15)
    camera((W + 1.95, -2.15, 2.45), (W * 0.47, D * 0.5, 0.95), lens=30)

@scene
def light_warm():
    light_scene('#ffa94d', 130)

@scene
def light_neutral():
    light_scene('#fff1dc', 120)

@scene
def light_cool():
    light_scene('#d4e2ff', 140)


@scene
def dine_floor():
    """No dining table: family eats sitting on the floor (rug, floor cushions, low brass thali tray)."""
    W, D = dining_room()
    rug(1.9, 1.5, fabric('rug_f', '#b5623e'), (0.55, 0.85))
    box((1.7, 1.3, 0.004), (0.65, 0.95, 0.012), fabric('rug_f2', '#e9d2a8'), bevel=0.002)
    import math as _m
    for i in range(6):
        a = _m.radians(i * 60 + 30)
        cushion((0.46, 0.46, 0.1), (1.5 + _m.cos(a) * 0.62, 1.6 + _m.sin(a) * 0.5, 0.016), fabric('fc%d' % (i % 3), ['#c8642c', '#e6b84a', '#2f5d5a'][i % 3]))
    cyl(0.32, 0.12, (1.5, 1.6, 0.016), wood('chowki', '#9a6a43', '#6d4529'), bevel=0.01)
    cyl(0.26, 0.015, (1.5, 1.6, 0.136), mat('brass', '#c9a25a', 0.25, metal=1), verts=64)
    for dx, dy in ((-0.1, 0.05), (0.08, -0.06), (0.1, 0.1)):
        cyl(0.05, 0.04, (1.5 + dx, 1.6 + dy, 0.15), mat('brass', '#c9a25a', 0.25, metal=1))


@scene
def kid_single():
    W, D = kids_room()
    place(single_bed, (0.15, D - 1.98, 0), 0, KF(), KL(), 0.95, 1.95, '#ffffff', fabric('kthrow', '#f0d9b5'))
    place(nightstand, (1.2, D - 0.45, 0), 0, KF(), mat('brass', '#c9a25a', 0.25, metal=1))
    place(plant, (2.6, D - 0.3, 0), 0, 0.9)

@scene
def kid_bunk_double():
    W, D = kids_room()
    place(bunk_double, (0.15, D - 2.05, 0), 0, KF(), KL2(), KL(), wood('oakl', '#d1ad80', '#b48f63'))

@scene
def kid_double():
    W, D = kids_room()
    place(bed, (0.35, D - 2.1, 0), 0, 1.5, 2.0, KF(), KL(), 'simple', KF(), fabric('kthrow', '#f0d9b5'), ('#ffffff', '#ffffff'), '#e9b9a0')

@scene
def kid_cot():
    W, D = kids_room()
    place(cot, (0.3, D - 1.45, 0), 0, KF(), KL2())
    place(single_bed, (1.3, D - 1.98, 0), 0, KF(), KL(), 0.95)

@scene
def study_one():
    W, D = kids_room()
    place(study_desk, (0.4, D - 0.56, 0), 0, KF(), wood('oakl', '#d1ad80', '#b48f63'))
    place(chair, (0.8, D - 0.95, 0), 0, mat('kchair', '#9bb7c9', 0.5))
    for z in (1.25, 1.6):
        box((1.1, 0.25, 0.025), (0.4, D - 0.25, z), wood('oakl', '#d1ad80', '#b48f63'))
    place(plant, (2.5, D - 0.3, 0), 0, 0.9)

@scene
def study_two():
    W, D = kids_room()
    place(desk_two, (0.4, D - 0.6, 0), 0, KF(), wood('oakl', '#d1ad80', '#b48f63'), mat('kchair', '#9bb7c9', 0.5))

@scene
def study_wall():
    W, D = kids_room()
    place(desk_wall, (0.6, D - 0.6, 0), 0, KF(), wood('oakl', '#d1ad80', '#b48f63'), mat('kchair', '#e9b9a0', 0.5))
    place(plant, (2.4, D - 0.3, 0), 0, 0.9)
