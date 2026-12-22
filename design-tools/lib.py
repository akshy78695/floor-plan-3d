"""Small procedural toolkit for Dwellwalk option tiles (Blender 5.3 as a module)."""
import bpy, math, mathutils

S = None


def reset(res=720, spp=64):
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = bpy.context.scene
    S.render.engine = 'CYCLES'
    S.cycles.samples = spp
    S.cycles.use_denoising = True
    S.cycles.denoiser = 'OPENIMAGEDENOISE'
    S.cycles.max_bounces = 6
    S.cycles.caustics_reflective = False
    S.cycles.caustics_refractive = False
    S.render.resolution_x = res
    S.render.resolution_y = res
    S.render.film_transparent = True
    S.render.image_settings.file_format = 'PNG'
    S.render.image_settings.color_mode = 'RGBA'
    S.view_settings.view_transform = 'AgX'
    try:
        S.view_settings.look = 'AgX - Medium High Contrast'
    except Exception:
        pass
    w = bpy.data.worlds.new('w'); S.world = w
    nt = w.node_tree if w.node_tree else None
    if nt is None:
        w.use_nodes = True; nt = w.node_tree
    bg = nt.nodes.get('Background')
    bg.inputs[0].default_value = (1.0, 0.96, 0.92, 1)
    bg.inputs[1].default_value = 0.55
    return S


def hexc(h, a=1.0):
    h = h.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), a)


_mats = {}


def _new(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    return m, m.node_tree, m.node_tree.nodes['Principled BSDF']


def mat(name, color, rough=0.5, metal=0.0, coat=0.0, sheen=0.0, emit=None, emit_str=0, alpha=1.0, trans=0.0, ior=1.45):
    key = (name,)
    if key in _mats:
        return _mats[key]
    m, nt, p = _new(name)
    p.inputs['Base Color'].default_value = hexc(color) if isinstance(color, str) else color
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Sheen Weight'].default_value = sheen
    if trans:
        p.inputs['Transmission Weight'].default_value = trans
        p.inputs['IOR'].default_value = ior
    if alpha < 1:
        p.inputs['Alpha'].default_value = alpha
    if emit:
        p.inputs['Emission Color'].default_value = hexc(emit)
        p.inputs['Emission Strength'].default_value = emit_str
    _mats[key] = m
    return m


def glass(name='glass', tint='#e8f1ef'):
    return mat(name, tint, rough=0.02, trans=1.0, ior=1.5)


def _coord(nt, scale):
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = scale
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    return mp


def _ramp(nt, stops):
    r = nt.nodes.new('ShaderNodeValToRGB')
    cr = r.color_ramp
    for i, (pos, col) in enumerate(stops):
        if i < 2:
            e = cr.elements[i]; e.position = pos
        else:
            e = cr.elements.new(pos)
        e.color = hexc(col)
    return r


def wood(name, light='#c99a6a', dark='#8a5a32', rough=0.45, scale=(1, 1, 1), along='X', coat=0.1):
    """Long grain wood. along = axis the planks run along."""
    if (name,) in _mats:
        return _mats[(name,)]
    m, nt, p = _new(name)
    sx = (0.6, 9, 9) if along == 'X' else ((9, 0.6, 9) if along == 'Y' else (9, 9, 0.6))
    mp = _coord(nt, tuple(a * b for a, b in zip(sx, scale)))
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.5; n.inputs['Detail'].default_value = 8
    n.inputs['Distortion'].default_value = 1.5
    nt.links.new(mp.outputs[0], n.inputs['Vector'])
    w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'RINGS'; w.inputs['Scale'].default_value = 1.2
    w.inputs['Distortion'].default_value = 6; w.inputs['Detail'].default_value = 3
    nt.links.new(mp.outputs[0], w.inputs['Vector'])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'FLOAT'; mix.inputs['Factor'].default_value = 0.45
    nt.links.new(n.outputs['Fac'], mix.inputs[2]); nt.links.new(w.outputs['Fac'], mix.inputs[3])
    r = _ramp(nt, [(0.25, dark), (0.75, light)])
    nt.links.new(mix.outputs[0], r.inputs['Fac'])
    nt.links.new(r.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = coat
    _mats[(name,)] = m
    return m


def marble(name, base='#f2efe9', vein='#b9b2a6', rough=0.12, scale=1.0, coat=0.3):
    """Veins = thin band around the 0.5 iso-line of a warped fractal noise, plus soft clouding."""
    if (name,) in _mats:
        return _mats[(name,)]
    m, nt, p = _new(name)
    mp = _coord(nt, (scale * 0.7, scale, scale))
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.3; n.inputs['Detail'].default_value = 15
    n.inputs['Roughness'].default_value = 0.62; n.inputs['Distortion'].default_value = 0.9
    nt.links.new(mp.outputs[0], n.inputs['Vector'])
    sub = nt.nodes.new('ShaderNodeMath'); sub.operation = 'SUBTRACT'; sub.inputs[1].default_value = 0.5
    nt.links.new(n.outputs['Fac'], sub.inputs[0])
    ab = nt.nodes.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'
    nt.links.new(sub.outputs[0], ab.inputs[0])
    r = _ramp(nt, [(0.0, vein), (0.018, base)])
    nt.links.new(ab.outputs[0], r.inputs['Fac'])
    # second, finer & fainter vein set
    n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 3.1; n2.inputs['Detail'].default_value = 12
    n2.inputs['Roughness'].default_value = 0.6; n2.inputs['Distortion'].default_value = 1.4
    nt.links.new(mp.outputs[0], n2.inputs['Vector'])
    s2 = nt.nodes.new('ShaderNodeMath'); s2.operation = 'SUBTRACT'; s2.inputs[1].default_value = 0.5
    nt.links.new(n2.outputs['Fac'], s2.inputs[0])
    a2 = nt.nodes.new('ShaderNodeMath'); a2.operation = 'ABSOLUTE'
    nt.links.new(s2.outputs[0], a2.inputs[0])
    r2 = _ramp(nt, [(0.0, '#000000'), (0.008, '#ffffff')])
    nt.links.new(a2.outputs[0], r2.inputs['Fac'])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MIX'
    mx.inputs[7].default_value = hexc(vein)
    inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'MULTIPLY_ADD'; inv.inputs[1].default_value = -0.45; inv.inputs[2].default_value = 0.45
    nt.links.new(r2.outputs['Color'], inv.inputs[0])
    nt.links.new(inv.outputs[0], mx.inputs['Factor'])
    nt.links.new(r.outputs['Color'], mx.inputs[6])
    nt.links.new(mx.outputs[2], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = coat
    _mats[(name,)] = m
    return m


def tiles(name, c1='#d9d6d0', grout='#bdb8b0', size=0.6, rough=0.3, var=0.04, mortar=0.008, c2=None):
    """Square tiles on the object's XY (floor) or any plane, via a brick texture."""
    if (name,) in _mats:
        return _mats[(name,)]
    m, nt, p = _new(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    b = nt.nodes.new('ShaderNodeTexBrick')
    b.offset = 0.0; b.squash = 1.0
    b.inputs['Scale'].default_value = 1.0
    b.inputs['Brick Width'].default_value = size
    b.inputs['Row Height'].default_value = size
    b.inputs['Mortar Size'].default_value = mortar
    b.inputs['Color1'].default_value = hexc(c1)
    b.inputs['Color2'].default_value = hexc(c2 or c1)
    b.inputs['Mortar'].default_value = hexc(grout)
    nt.links.new(tc.outputs['Object'], b.inputs['Vector'])
    nt.links.new(b.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    _mats[(name,)] = m
    return m


def terrazzo(name, base='#ece6dc', chips=('#c7b9a5', '#8f8577', '#d9c2a8'), rough=0.25):
    if (name,) in _mats:
        return _mats[(name,)]
    m, nt, p = _new(name)
    mp = _coord(nt, (14, 14, 14))
    v = nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Randomness'].default_value = 1
    nt.links.new(mp.outputs[0], v.inputs['Vector'])
    r = _ramp(nt, [(0.0, chips[0]), (0.33, chips[1])])
    r.color_ramp.elements.new(0.66).color = hexc(chips[2])
    nt.links.new(v.outputs['Color'], r.inputs['Fac'])
    d = _ramp(nt, [(0.11, '#ffffff'), (0.13, '#000000')])
    nt.links.new(v.outputs['Distance'], d.inputs['Fac'])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs[7].default_value = hexc(base)
    nt.links.new(d.outputs['Color'], mix.inputs['Factor'])
    nt.links.new(r.outputs['Color'], mix.inputs[6])
    nt.links.new(mix.outputs[2], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    _mats[(name,)] = m
    return m


def fabric(name, color, rough=0.85, sheen=0.4, bump=0.25):
    if (name,) in _mats:
        return _mats[(name,)]
    m, nt, p = _new(name)
    p.inputs['Base Color'].default_value = hexc(color)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Sheen Weight'].default_value = sheen
    mp = _coord(nt, (60, 60, 60))
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 4; n.inputs['Detail'].default_value = 4
    nt.links.new(mp.outputs[0], n.inputs['Vector'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.002
    nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    _mats[(name,)] = m
    return m


def slats(name, c='#c8a37a', gap='#3b2a1c', n=14, rough=0.5, axis='X'):
    """Vertical slat pattern along the given world axis (for panels)."""
    if (name,) in _mats:
        return _mats[(name,)]
    m, nt, p = _new(name)
    mp = _coord(nt, (n, n, n))
    w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = axis
    w.wave_profile = 'SAW'; w.inputs['Scale'].default_value = 1
    nt.links.new(mp.outputs[0], w.inputs['Vector'])
    r = _ramp(nt, [(0.82, c), (0.84, gap)])
    nt.links.new(w.outputs['Fac'], r.inputs['Fac'])
    nt.links.new(r.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    _mats[(name,)] = m
    return m


def cane(name, base='#d8b98c', dark='#7d5b37'):
    """Woven cane look: crossed bands."""
    if (name,) in _mats:
        return _mats[(name,)]
    m, nt, p = _new(name)
    mp = _coord(nt, (55, 55, 55))
    a = nt.nodes.new('ShaderNodeTexWave'); a.bands_direction = 'X'; a.inputs['Scale'].default_value = 1
    b = nt.nodes.new('ShaderNodeTexWave'); b.bands_direction = 'Z'; b.inputs['Scale'].default_value = 1
    nt.links.new(mp.outputs[0], a.inputs['Vector']); nt.links.new(mp.outputs[0], b.inputs['Vector'])
    mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MULTIPLY'
    nt.links.new(a.outputs['Fac'], mx.inputs[0]); nt.links.new(b.outputs['Fac'], mx.inputs[1])
    r = _ramp(nt, [(0.05, dark), (0.35, base)])
    nt.links.new(mx.outputs[0], r.inputs['Fac'])
    nt.links.new(r.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.6
    _mats[(name,)] = m
    return m


# ---------------- geometry ----------------

def _link(o):
    S.collection.objects.link(o)
    return o


def box(size, loc, m, bevel=0.008, seg=3, name='box', rot=(0, 0, 0)):
    """size (x,y,z), loc = min corner (x,y,z)."""
    sx, sy, sz = size
    me = bpy.data.meshes.new(name)
    v = [(x, y, z) for x in (0, sx) for y in (0, sy) for z in (0, sz)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    me.from_pydata(v, [], f)
    o = bpy.data.objects.new(name, me)
    o.location = loc
    o.rotation_euler = rot
    me.materials.append(m)
    if bevel > 0:
        md = o.modifiers.new('b', 'BEVEL'); md.width = min(bevel, min(size) * 0.49); md.segments = seg
        md.limit_method = 'NONE'
    for p in me.polygons:
        p.use_smooth = bevel > 0.004
    return _link(o)


def boxc(size, center, m, **k):
    """size + center (bottom-centre z): center=(cx,cy,z0)."""
    return box(size, (center[0] - size[0] / 2, center[1] - size[1] / 2, center[2]), m, **k)


def cyl(r, h, loc, m, verts=48, name='cyl', rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=(loc[0], loc[1], loc[2] + h / 2), rotation=rot)
    o = bpy.context.active_object; o.name = name
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    if bevel:
        md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 3; md.limit_method = 'ANGLE'
    return o


def sphere(r, loc, m, scale=(1, 1, 1), name='sph', sub=3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def torus(R, r, loc, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot)
    o = bpy.context.active_object; o.data.materials.append(m); bpy.ops.object.shade_smooth()
    return o


def cushion(size, loc, m, rot=(0, 0, 0)):
    sx, sy, sz = size
    o = box(size, (0, 0, 0), m, bevel=min(sx, sy, sz) * 0.45, seg=5, name='cushion')
    o.location = (loc[0] - sx / 2, loc[1] - sy / 2, loc[2])
    o.rotation_euler = rot
    return o


def plane_floor(W, D, m, t=0.12):
    return box((W, D, t), (0, 0, -t), m, bevel=0.004, seg=2, name='floor')


def walls(W, D, H, m, t=0.12, left=True, back=True, right=False, base_m=None):
    out = []
    if back:
        out.append(box((W + (t if left else 0), t, H), (-(t if left else 0), D, -0.12), m, bevel=0.003, name='wall_back'))
    if left:
        out.append(box((t, D, H), (-t, 0, -0.12), m, bevel=0.003, name='wall_left'))
    if right:
        out.append(box((t, D + t, H), (W, 0, -0.12), m, bevel=0.003, name='wall_right'))
    if base_m:
        if back:
            box((W, 0.012, 0.08), (0, D - 0.012, 0), base_m, bevel=0.002)
        if left:
            box((0.012, D, 0.08), (0, 0, 0), base_m, bevel=0.002)
    return out


def area(loc, size, power, color='#fff4e6', rot=(0, 0, 0), shape='SQUARE', sy=None, name='area'):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power; l.size = size; l.color = hexc(color)[:3]
    if sy:
        l.shape = 'RECTANGLE'; l.size_y = sy
    o = bpy.data.objects.new(name, l); o.location = loc; o.rotation_euler = rot
    return _link(o)


def point(loc, power, color='#ffd9a8', r=0.05, name='pt'):
    l = bpy.data.lights.new(name, 'POINT'); l.energy = power; l.color = hexc(color)[:3]; l.shadow_soft_size = r
    o = bpy.data.objects.new(name, l); o.location = loc
    return _link(o)


def sun(rot, power=3.0, color='#fff1dd', ang=4):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.color = hexc(color)[:3]; l.angle = math.radians(ang)
    o = bpy.data.objects.new('sun', l); o.rotation_euler = tuple(math.radians(a) for a in rot)
    return _link(o)


def camera(loc, target, lens=35, ortho=None):
    c = bpy.data.cameras.new('cam'); c.lens = lens
    if ortho:
        c.type = 'ORTHO'; c.ortho_scale = ortho
    o = bpy.data.objects.new('cam', c); o.location = loc
    d = mathutils.Vector(target) - mathutils.Vector(loc)
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    _link(o); S.camera = o
    return o


def studio(key=900, fill=250, warm='#fff2e2', top=True):
    """Soft studio light for dioramas (front-right key, left fill, top)."""
    area((6, -5, 6), 4, key, warm, rot=(math.radians(50), 0, math.radians(50)), name='key')
    area((-3, -6, 4), 5, fill, '#eef3ff', rot=(math.radians(60), 0, math.radians(-25)), name='fill')
    if top:
        area((1.5, 1.5, 6), 3, 300, '#ffffff', name='top')


def render(path):
    S.render.filepath = path
    bpy.ops.render.render(write_still=True)


def planks(name, light='#d9bd98', dark='#b3906a', grout='#7a5b3c', w=0.19, L=1.2, rough=0.45, coat=0.1, along='Y'):
    """Plank floor: brick pattern (planks run along `along`) times stretched grain noise."""
    if (name,) in _mats:
        return _mats[(name,)]
    m, nt, p = _new(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    if along == 'Y':
        mp.inputs['Rotation'].default_value = (0, 0, math.radians(90))
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    b = nt.nodes.new('ShaderNodeTexBrick')
    b.offset = 0.37; b.offset_frequency = 1; b.squash = 1
    b.inputs['Scale'].default_value = 1
    b.inputs['Brick Width'].default_value = L
    b.inputs['Row Height'].default_value = w
    b.inputs['Mortar Size'].default_value = 0.0015
    b.inputs['Bias'].default_value = 0
    b.inputs['Color1'].default_value = hexc(light)
    b.inputs['Color2'].default_value = hexc(dark)
    b.inputs['Mortar'].default_value = hexc(grout)
    nt.links.new(mp.outputs[0], b.inputs['Vector'])
    g = nt.nodes.new('ShaderNodeMapping'); g.inputs['Scale'].default_value = (1.5, 40, 1)
    nt.links.new(mp.outputs[0], g.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3; n.inputs['Detail'].default_value = 10
    nt.links.new(g.outputs[0], n.inputs['Vector'])
    r = _ramp(nt, [(0.3, '#b8b0a8'), (0.7, '#ffffff')])
    nt.links.new(n.outputs['Fac'], r.inputs['Fac'])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1
    nt.links.new(b.outputs['Color'], mx.inputs[6]); nt.links.new(r.outputs['Color'], mx.inputs[7])
    nt.links.new(mx.outputs[2], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = coat
    _mats[(name,)] = m
    return m


def wave_layer(w, h, amp, ph, freq, depth, loc, m, steps=64, name='wave'):
    """Flat slab whose top edge is a sine wave; lies in XZ plane, thickness depth in -Y from loc."""
    import bmesh as _bm
    bm = _bm.new()
    xs = [w * i / steps for i in range(steps + 1)]
    top = [h + amp * math.sin(freq * x / w * 2 * math.pi + ph) + 0.4 * amp * math.sin(2.3 * freq * x / w * 2 * math.pi + 1.7 * ph) for x in xs]
    vf, vb = [], []
    for x, z in zip(xs, top):
        vf.append((bm.verts.new((x, 0, 0)), bm.verts.new((x, 0, z))))
        vb.append((bm.verts.new((x, depth, 0)), bm.verts.new((x, depth, z))))
    for i in range(steps):
        bm.faces.new((vf[i][0], vf[i + 1][0], vf[i + 1][1], vf[i][1]))
        bm.faces.new((vb[i][1], vb[i + 1][1], vb[i + 1][0], vb[i][0]))
        bm.faces.new((vf[i][1], vf[i + 1][1], vb[i + 1][1], vb[i][1]))
    bm.faces.new((vf[0][0], vf[0][1], vb[0][1], vb[0][0]))
    bm.faces.new((vb[-1][0], vb[-1][1], vf[-1][1], vf[-1][0]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(m)
    o = bpy.data.objects.new(name, me); o.location = loc
    md = o.modifiers.new('b', 'BEVEL'); md.width = 0.012; md.segments = 3; md.limit_method = 'ANGLE'
    for p in me.polygons:
        p.use_smooth = True
    return _link(o)


def wave_panel(x0, y_wall, z0, w, h, m_list, n=7):
    """Layered sand-dune wall panel; front layers lower. y_wall = wall face y."""
    for i in range(n):
        hh = h * (1 - i / n) * 0.95 + 0.05
        m = m_list[i % len(m_list)]
        wave_layer(w, hh, 0.07 + 0.02 * (i % 3), i * 1.3, 1.2 + 0.15 * (i % 2), 0.02, (x0, y_wall - 0.02 * (i + 1), z0), m, name='wave%d' % i)
