"""Hero scene: a stock exchange at the end of a street, at night (closed) or by day (open).

blender --background --factory-startup --python design/hero.py -- LAYER out.png [width] [samples] [tall]

LAYER is closed or open, or one of the extra layers the website animates with:
  closed-off            the night scene with street lamps and rooms switched off
  closed-data, open-data  red: nearness, green: which lit room, blue: 1 sky, 0.5 ground
  closed-sky, open-sky    the sky alone
The flags are not in the pictures. The website draws them on the poles, so they can move.

One unit is one metre. The camera looks along +Y with a vertical shift, so walls stay upright.
Everything is modelled here; no outside assets.
"""

import math
import random
import sys

import bpy

args = sys.argv[sys.argv.index("--") + 1 :]
MODE, _, LAYER = args[0].partition("-")
OUT = args[1]
WIDTH = int(args[2]) if len(args) > 2 else 640
SAMPLES = int(args[3]) if len(args) > 3 else 32
TALL = len(args) > 4  # portrait framing for phones
OPEN = MODE == "open"
rng = random.Random(7)

HAZE = (0.42, 0.47, 0.42) if OPEN else (0.085, 0.16, 0.15)
HAZE_DISTANCE = 900 if OPEN else 620

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ------------------------------------------------------------------ mesh helpers


class Mesh:
    """Collects simple solids and turns them into one object."""

    def __init__(self):
        self.v, self.f = [], []

    def box(self, x0, x1, y0, y1, z0, z1):
        n = len(self.v)
        self.v += [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
        self.f += [
            tuple(n + i for i in q)
            for q in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))
        ]

    def prism(self, points, y0, y1):
        """Extrude an outline in the XZ plane along Y."""
        n, k = len(self.v), len(points)
        self.v += [(x, y, z) for y in (y0, y1) for x, z in points]
        self.f += [tuple(range(n, n + k)), tuple(range(n + 2 * k - 1, n + k - 1, -1))]
        self.f += [(n + i, n + k + i, n + k + (i + 1) % k, n + (i + 1) % k) for i in range(k)]

    def lathe(self, cx, cy, rings, sides=48, flute=0.0, flutes=20):
        """Rings of (radius, z). `flute` carves vertical grooves."""
        n = len(self.v)
        for r, z in rings:
            for i in range(sides):
                a = 2 * math.pi * i / sides
                groove = flute * abs(math.sin(a * flutes / 2)) ** 0.7 if flute else 0
                rr = r - flute * r + groove * r if flute else r
                self.v.append((cx + rr * math.cos(a), cy + rr * math.sin(a), z))
        for j in range(len(rings) - 1):
            for i in range(sides):
                k = (i + 1) % sides
                a, b = n + j * sides, n + (j + 1) * sides
                self.f.append((a + i, a + k, b + k, b + i))
        self.f.append(tuple(n + (len(rings) - 1) * sides + i for i in range(sides)))

    def build(self, name, material, smooth=False, bevel=0.0):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.v, [], self.f)
        mesh.materials.append(material)
        if smooth:
            mesh.shade_smooth()
        obj = bpy.data.objects.new(name, mesh)
        scene.collection.objects.link(obj)
        if bevel:
            m = obj.modifiers.new("Bevel", "BEVEL")
            m.width, m.segments, m.limit_method = bevel, 2, "ANGLE"
        return obj


# ------------------------------------------------------------------ materials


def material(name, build):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = t.nodes.new("ShaderNodeOutputMaterial")
    if LAYER == "data":
        t.links.new(data_layer(t, name), out.inputs[0])
        return m
    shader = build(t)
    # Distance haze, computed in the shader so it adds no noise.
    cam = t.nodes.new("ShaderNodeCameraData")
    fade = t.nodes.new("ShaderNodeMath")
    fade.operation = "DIVIDE"
    fade.inputs[1].default_value = -HAZE_DISTANCE
    exp = t.nodes.new("ShaderNodeMath")
    exp.operation = "EXPONENT"
    haze = t.nodes.new("ShaderNodeEmission")
    haze.inputs[0].default_value = (*HAZE, 1)
    mix = t.nodes.new("ShaderNodeMixShader")
    t.links.new(cam.outputs["View Distance"], fade.inputs[0])
    t.links.new(fade.outputs[0], exp.inputs[0])
    t.links.new(exp.outputs[0], mix.inputs[0])
    t.links.new(haze.outputs[0], mix.inputs[1])
    t.links.new(shader, mix.inputs[2])
    t.links.new(mix.outputs[0], out.inputs[0])
    return m


def data_layer(t, name):
    cam = t.nodes.new("ShaderNodeCameraData")
    near = t.nodes.new("ShaderNodeMath")
    near.operation = "DIVIDE"
    near.inputs[0].default_value = 30.0
    t.links.new(cam.outputs["View Distance"], near.inputs[1])
    color = t.nodes.new("ShaderNodeCombineColor")
    t.links.new(near.outputs[0], color.inputs[0])
    if name == "Panes":
        value, on, _ = rooms(t, 3.0, 3.8, LIT)
        room = t.nodes.new("ShaderNodeMath")  # 0.1 to 1 for lit rooms, 0 for dark ones
        room.operation = "MULTIPLY_ADD"
        room.inputs[1].default_value = 0.9 / LIT
        room.inputs[2].default_value = 0.1
        t.links.new(value, room.inputs[0])
        lit_only = t.nodes.new("ShaderNodeMath")
        lit_only.operation = "MULTIPLY"
        t.links.new(room.outputs[0], lit_only.inputs[0])
        t.links.new(on, lit_only.inputs[1])
        t.links.new(lit_only.outputs[0], color.inputs[1])
    color.inputs[2].default_value = 0.5 if name == "Paving" else 0.0
    e = t.nodes.new("ShaderNodeEmission")
    t.links.new(color.outputs[0], e.inputs[0])
    return e.outputs[0]


def noise(t, scale, detail=6.0):
    coords = t.nodes.new("ShaderNodeNewGeometry")
    n = t.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = detail
    t.links.new(coords.outputs["Position"], n.inputs["Vector"])
    return n.outputs[0]


def ramp(t, value, a, b, lo=0.35, hi=0.65):
    r = t.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = lo, (*a, 1)
    r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = hi, (*b, 1)
    t.links.new(value, r.inputs[0])
    return r.outputs[0]


def stone(light, dark, rough=0.75, bump=0.12):
    def build(t):
        p = t.nodes.new("ShaderNodeBsdfPrincipled")
        t.links.new(ramp(t, noise(t, 0.35), dark, light), p.inputs["Base Color"])
        p.inputs["Roughness"].default_value = rough
        b = t.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = bump
        t.links.new(noise(t, 6.0), b.inputs["Height"])
        t.links.new(b.outputs[0], p.inputs["Normal"])
        return p.outputs[0]

    return build


def glow(color, strength):
    def build(t):
        e = t.nodes.new("ShaderNodeEmission")
        e.inputs[0].default_value = (*color, 1)
        e.inputs[1].default_value = strength
        return e.outputs[0]

    return build


def rooms(t, bay, floor, share):
    """A random value per room, whether its light is on, and more random values."""
    geo = t.nodes.new("ShaderNodeNewGeometry")
    info = t.nodes.new("ShaderNodeObjectInfo")
    cell = t.nodes.new("ShaderNodeVectorMath")
    cell.operation = "DIVIDE"
    cell.inputs[1].default_value = (bay, bay, floor)
    whole = t.nodes.new("ShaderNodeVectorMath")
    whole.operation = "FLOOR"
    rnd = t.nodes.new("ShaderNodeTexWhiteNoise")
    rnd.noise_dimensions = "4D"
    t.links.new(geo.outputs["Position"], cell.inputs[0])
    t.links.new(cell.outputs[0], whole.inputs[0])
    t.links.new(whole.outputs[0], rnd.inputs["Vector"])
    t.links.new(info.outputs["Random"], rnd.inputs["W"])
    on = t.nodes.new("ShaderNodeMath")
    on.operation = "LESS_THAN"
    on.inputs[1].default_value = share
    t.links.new(rnd.outputs["Value"], on.inputs[0])
    return rnd.outputs["Value"], on.outputs[0], rnd.outputs["Color"]


def panes(bay, floor, share, strength, tint):
    """Dark reflective glass. A share of the rooms behind it has the lights on."""

    def build(t):
        _, on, varied = rooms(t, bay, floor, share)
        # Each room has its own brightness and warmth.
        level = t.nodes.new("ShaderNodeSeparateColor")
        t.links.new(varied, level.inputs[0])
        power = t.nodes.new("ShaderNodeMath")
        power.operation = "MULTIPLY_ADD"
        power.inputs[1].default_value = strength * 0.85
        power.inputs[2].default_value = strength * 0.15
        t.links.new(level.outputs[1], power.inputs[0])
        total = t.nodes.new("ShaderNodeMath")
        total.operation = "MULTIPLY"
        t.links.new(power.outputs[0], total.inputs[0])
        t.links.new(on, total.inputs[1])
        p = t.nodes.new("ShaderNodeBsdfPrincipled")
        p.inputs["Base Color"].default_value = (*tint, 1)
        p.inputs["Roughness"].default_value = 0.12
        p.inputs["Specular IOR Level"].default_value = 0.8
        t.links.new(ramp(t, level.outputs[2], (1.0, 0.36, 0.08), (1.0, 0.60, 0.26), 0, 1), p.inputs["Emission Color"])
        depth = t.nodes.new("ShaderNodeMath")
        depth.operation = "MULTIPLY"
        t.links.new(total.outputs[0], depth.inputs[0])
        t.links.new(ramp(t, noise(t, 0.9, 3), (0.4,) * 3, (1.0,) * 3, 0.36, 0.66), depth.inputs[1])
        t.links.new(depth.outputs[0], p.inputs["Emission Strength"])
        return p.outputs[0]

    return build


def paving(t):
    """Damp stone setts with puddles."""
    p = t.nodes.new("ShaderNodeBsdfPrincipled")
    geo = t.nodes.new("ShaderNodeNewGeometry")
    brick = t.nodes.new("ShaderNodeTexBrick")
    brick.inputs["Scale"].default_value = 1.0
    brick.inputs["Brick Width"].default_value = 1.1
    brick.inputs["Row Height"].default_value = 0.7
    brick.inputs["Mortar Size"].default_value = 0.025
    c = (0.20, 0.21, 0.20) if OPEN else (0.05, 0.06, 0.058)
    brick.inputs["Color1"].default_value = (*c, 1)
    brick.inputs["Color2"].default_value = (*(x * 0.75 for x in c), 1)
    brick.inputs["Mortar"].default_value = (*(x * 0.35 for x in c), 1)
    t.links.new(geo.outputs["Position"], brick.inputs["Vector"])
    t.links.new(brick.outputs["Color"], p.inputs["Base Color"])
    wet = ramp(t, noise(t, 0.16), (0.24,) * 3, (0.5,) * 3, 0.40, 0.62)
    t.links.new(wet, p.inputs["Roughness"])
    b = t.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = 0.08
    b.inputs["Distance"].default_value = 0.01
    b.invert = True
    t.links.new(brick.outputs["Fac"], b.inputs["Height"])
    t.links.new(b.outputs[0], p.inputs["Normal"])
    return p.outputs[0]


LIT = 0.05 if OPEN else 0.42
DARK = LAYER == "off"
LIMESTONE = material("Limestone", stone((0.66, 0.62, 0.53), (0.50, 0.47, 0.40)))
FACADES = [
    material("Facade pale", stone((0.42, 0.40, 0.35), (0.30, 0.29, 0.26))),
    material("Facade brown", stone((0.27, 0.20, 0.15), (0.19, 0.14, 0.11))),
    material("Facade green", stone((0.17, 0.22, 0.19), (0.11, 0.15, 0.13))),
]
PANES = material("Panes", panes(3.0, 3.8, LIT, 0 if DARK else 0.5 if OPEN else 1.5, (0.10, 0.15, 0.16) if OPEN else (0.012, 0.02, 0.02)))
SHOPS = material("Shops", panes(6.0, 6.0, 0.75, 0.6 if OPEN else 0.12 if DARK else 1.3, (0.05, 0.06, 0.06)))
HALL = material("Hall", glow((1.0, 0.60, 0.24), 3.2) if OPEN else stone((0.012, 0.02, 0.018), (0.008, 0.014, 0.012), 0.1, 0))
BRONZE = material("Bronze", stone((0.10, 0.075, 0.045), (0.05, 0.04, 0.025), 0.4, 0.02))
GROUND = material("Paving", paving)
LAMP = material("Lamp", glow((1.0, 0.66, 0.32), 0.6 if OPEN else 0.03 if DARK else 26))

# ------------------------------------------------------------------ the exchange

FLAG_X = 17.5
FRONT = 158.0  # distance from the camera to the columns


def exchange():
    y = FRONT
    s = Mesh()
    for i in range(7):  # steps
        s.box(-24 + i * 0.55, 24 - i * 0.55, y - 9 + i * 0.75, y + 26, i * 0.36, (i + 1) * 0.36)
    base = 2.52
    top = base + 14.2
    # Solid corners either side of the colonnade, with sunken panels.
    for side in (-1, 1):
        x0, x1 = sorted((side * 15.8, side * 20.0))
        s.box(x0, x1, y + 0.4, y + 24, base, top)
        s.box(x0 + 0.5, x1 - 0.5, y + 0.15, y + 0.5, base + 0.4, base + 2.2)
        for z0, z1 in ((base + 3.0, base + 7.4), (base + 8.2, top - 0.9)):
            for a, b in ((x0 + 0.5, x0 + 0.95), (x1 - 0.95, x1 - 0.5)):
                s.box(a, b, y + 0.2, y + 0.45, z0, z1)
            s.box(x0 + 0.5, x1 - 0.5, y + 0.2, y + 0.45, z1 - 0.4, z1)
            s.box(x0 + 0.5, x1 - 0.5, y + 0.2, y + 0.45, z0, z0 + 0.4)
    # Beam, frieze, cornice.
    s.box(-20.2, 20.2, y - 1.3, y + 24, top, top + 1.1)
    s.box(-20.0, 20.0, y - 1.1, y + 24, top + 1.1, top + 3.0)
    s.box(-20.6, 20.6, y - 1.7, y + 24, top + 3.0, top + 3.35)
    for i in range(68):  # dentils
        x = -20.2 + i * 0.603
        s.box(x, x + 0.34, y - 2.05, y - 1.6, top + 3.35, top + 3.75)
    s.box(-21.2, 21.2, y - 2.5, y + 24, top + 3.75, top + 4.25)
    eaves = top + 4.25
    # Pediment: a recessed triangle inside a heavy sloping frame.
    s.prism([(-20.0, eaves), (20.0, eaves), (0, eaves + 5.4)], y - 0.6, y + 22)
    for side in (-1, 1):
        frame = [(side * 21.4, eaves), (0, eaves + 6.3), (0, eaves + 5.2), (side * 18.2, eaves)]
        s.prism(frame if side > 0 else frame[::-1], y - 2.4, y + 22)
        lip = [(side * 21.8, eaves), (0, eaves + 6.75), (0, eaves + 6.25), (side * 21.0, eaves)]
        s.prism(lip if side > 0 else lip[::-1], y - 2.8, y + 22)
    s.build("Exchange", LIMESTONE, bevel=0.05)

    # Carved figures in the pediment, kept abstract at this distance.
    relief = Mesh()
    for i in range(-6, 7):
        height = 3.7 * (1 - abs(i) / 8.2)
        x = i * 2.15
        r = 0.42
        relief.lathe(x, y - 0.75, [(0.62, eaves), (r, eaves + height * 0.45), (r * 1.25, eaves + height * 0.72),
                                   (0.2, eaves + height * 0.8), (0.3, eaves + height * 0.9), (0.05, eaves + height)], 14)
    relief.build("Relief", LIMESTONE, smooth=True)

    shafts, trim = Mesh(), Mesh()
    for i in range(6):
        x = -13.25 + i * 5.3
        rings = []
        for k in range(13):  # slight swelling towards the middle
            u = k / 12
            rings.append((1.02 - 0.17 * u**1.8, base + 0.95 + u * 11.4))
        shafts.lathe(x, y, rings, sides=120, flute=0.075, flutes=20)
        trim.box(x - 1.45, x + 1.45, y - 1.45, y + 1.45, base, base + 0.35)
        trim.lathe(x, y, [(1.35, base + 0.35), (1.42, base + 0.5), (1.32, base + 0.65), (1.14, base + 0.72),
                          (1.22, base + 0.85), (1.05, base + 0.97)], 40)
        cap = base + 12.3
        trim.lathe(x, y, [(0.9, cap), (0.98, cap + 0.1), (0.88, cap + 0.2), (0.96, cap + 0.6), (0.92, cap + 0.75),
                          (1.12, cap + 1.15), (1.08, cap + 1.25), (1.45, cap + 1.6)], 32)
        for a in range(12):  # leaves around the capital
            t = 2 * math.pi * a / 12
            cx, cy = x + 1.02 * math.cos(t), y + 1.02 * math.sin(t)
            trim.lathe(cx, cy, [(0.1, cap + 0.2), (0.19, cap + 0.55), (0.16, cap + 0.85), (0.03, cap + 1.05)], 8)
        trim.box(x - 1.5, x + 1.5, y - 1.5, y + 1.5, cap + 1.6, base + 14.2)
    shafts.build("Shafts", LIMESTONE, smooth=True)
    trim.build("Column trim", LIMESTONE)

    # The hall behind the columns: tall bronze window frames, and light when it is open.
    back = Mesh()
    back.box(-15.8, 15.8, y + 4.6, y + 4.8, base, top)
    back.build("Hall", HALL)
    frames = Mesh()
    for i in range(22):
        x = -15.75 + i * 1.5
        frames.box(x - 0.07, x + 0.07, y + 4.2, y + 4.6, base, top)
    for z in (0.1, 3.6, 4.1, 6.6, 9.1, 11.6, 13.9):
        frames.box(-15.8, 15.8, y + 4.25, y + 4.6, base + z, base + z + 0.2)
    frames.build("Frames", BRONZE)

    # Poles for the two flags. FLAG_TOP is where the website hangs them.
    poles = Mesh()
    for side in (-1, 1):
        x, z = side * FLAG_X, eaves + 1.2
        poles.lathe(x, y + 1, [(0.13, z), (0.08, z + 7.4), (0.18, z + 7.5), (0.02, z + 7.8)], 12)
    poles.build("Poles", BRONZE)


# ------------------------------------------------------------------ the city


def tower(x0, x1, y0, y1, height, facade, detail=True):
    """Glass core with stone piers and floor bands in front of it, stepping back near the top."""
    glass, wall, shop = Mesh(), Mesh(), Mesh()
    tiers = [(0.0, 0.0, 0.72), (1.0, 0.72, 0.9), (2.2, 0.9, 1.0)] if height > 45 else [(0.0, 0.0, 1.0)]
    for inset, lo, hi in tiers:
        i3 = inset * 3
        a0, a1, b0, b1 = x0 + i3, x1 - i3, y0 + i3, y1 - i3
        if a1 - a0 < 5 or b1 - b0 < 5:
            continue
        z0 = (6.0 if detail else 0.0) if lo == 0 else round(height * lo / 3.8) * 3.8
        z1 = max(z0 + 3.8, round(height * hi / 3.8) * 3.8)
        glass.box(a0 + 0.45, a1 - 0.45, b0 + 0.45, b1 - 0.45, z0, z1)
        for k in range(int((a1 - a0) / 3.0) + 1):  # piers on the front
            x = a0 + k * (a1 - a0) / int((a1 - a0) / 3.0)
            wall.box(x - 0.42, x + 0.42, b0 - 0.1, b0 + 0.6, z0, z1 + 0.8)
        for k in range(int((b1 - b0) / 3.0) + 1):  # and on both sides
            y = b0 + k * (b1 - b0) / int((b1 - b0) / 3.0)
            for x in (a0, a1):
                wall.box(x - (0.1 if x == a0 else 0.6), x + (0.6 if x == a0 else 0.1), y - 0.42, y + 0.42, z0, z1 + 0.8)
        z = z0
        while z < z1 + 0.1:
            wall.box(a0 + 0.12, a1 - 0.12, b0 + 0.12, b1 - 0.12, z - 0.65, z + 0.65)
            z += 3.8
        wall.box(a0 - 0.5, a1 + 0.5, b0 - 0.5, b1 + 0.5, z1 + 0.5, z1 + 1.1)  # cornice
        wall.box(a0 - 0.2, a1 + 0.2, b0 - 0.2, b1 + 0.2, z1 - 0.4, z1 + 0.5)
    if detail:
        shop.box(x0 + 0.5, x1 - 0.5, y0 + 0.5, y1 - 0.5, 0.4, 5.2)
        wall.box(x0 - 0.25, x1 + 0.25, y0 - 0.25, y1 + 0.25, 5.0, 6.2)
        wall.box(x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.1, 0, 0.6)
        for k in range(int((y1 - y0) / 6) + 1):
            y = y0 + k * (y1 - y0) / max(1, int((y1 - y0) / 6))
            for x in (x0, x1):
                wall.box(x - 0.3, x + 0.3, y - 0.6, y + 0.6, 0, 5.2)
        for k in range(int((x1 - x0) / 6) + 1):
            x = x0 + k * (x1 - x0) / max(1, int((x1 - x0) / 6))
            wall.box(x - 0.6, x + 0.6, y0 - 0.3, y0 + 0.3, 0, 5.2)
        shop.build("Shop", SHOPS)
        bars = Mesh()  # shop windows: mullions, a transom, and a shallow canopy
        for side, x in ((-1, x0), (1, x1)):
            y = y0 + 0.6
            while y < y1:
                bars.box(*sorted((x - side * 0.52, x - side * 0.4)), y - 0.04, y + 0.04, 0.4, 5.1)
                y += 1.5
            for z in (0.9, 3.7):
                bars.box(*sorted((x - side * 0.52, x - side * 0.3)), y0 + 0.5, y1 - 0.5, z, z + 0.14)
            count = max(1, int((y1 - y0) / 6))
            for k in range(count):  # one canopy per shop
                a = y0 + k * (y1 - y0) / count
                bars.box(*sorted((x, x + side * 1.1)), a + 0.9, a + (y1 - y0) / count - 0.9, 4.5, 4.62)
        x = x0 + 0.6
        while x < x1:
            bars.box(x - 0.05, x + 0.05, y0 + 0.3, y0 + 0.5, 0.4, 5.1)
            x += 1.5
        bars.build("Shop bars", BRONZE)
    # Water tank or plant room on the roof.
    if height > 30 and detail:
        cx, cy, top = (x0 + x1) / 2, (y0 + y1) / 2, round(height / 3.8) * 3.8
        wall.box(cx - 3, cx + 2, cy - 3, cy + 3, top, top + 3.4)
    glass.build("Glass", PANES)
    wall.build("Wall", facade, bevel=0.04 if detail else 0)


def city():
    # Both sides of the street. Tall at the front to frame the page, lower near the exchange.
    street = [(46, 66, 70), (67, 83, 46), (84, 101, 29), (102, 118, 23), (119, 136, 26)]
    for side in (-1, 1):
        for i, (y0, y1, h) in enumerate(street):
            w = 26 + (i % 2) * 1.2
            h += rng.uniform(-2, 3) + (3 if side > 0 else 0)
            x0, x1 = sorted((side * w, side * (w + 24)))
            tower(x0, x1, y0, y1, h, FACADES[(i + (side > 0)) % 3])
    for x in range(-150, 151, 25):  # a low row that closes the gaps behind the exchange
        tower(x - 11.5, x + 11.5, 205, 225, rng.uniform(17, 25), FACADES[(x // 25) % 3], detail=False)
    # Skyline behind the exchange, kept low in the middle so the text above stays clear.
    for i in range(46):
        d = rng.uniform(250, 620)
        px = rng.uniform(-1300, 1300)  # where it lands in a 2560 px wide image
        x = px * d / 2489
        limit = 330 + max(0, abs(px) - 250) * 0.75
        h = min(210, rng.uniform(0.45, 1.0) * limit * d / 2489)
        w = rng.uniform(16, 34)
        if h > 14:
            tower(x - w / 2, x + w / 2, d, d + w, h, FACADES[i % 3], detail=False)


def street():
    g = Mesh()
    g.box(-400, 400, 0, 900, -0.2, 0)
    g.build("Ground", GROUND)
    kerb = Mesh()
    for side in (-1, 1):
        kerb.box(*sorted((side * 21.0, side * 60)), 34, 137, 0, 0.16)
    kerb.build("Pavement", FACADES[2], bevel=0.03)
    posts, globes = Mesh(), Mesh()
    for side in (-1, 1):
        for y in range(56, 138, 14):
            x = side * 21.8
            posts.lathe(x, y, [(0.32, 0.16), (0.3, 0.9), (0.12, 1.1), (0.08, 4.6), (0.14, 4.7), (0.05, 4.9)], 16)
            posts.box(x - 0.85, x + 0.85, y - 0.05, y + 0.05, 4.45, 4.55)
            for dx in (-0.8, 0, 0.8):
                z = 5.15 if dx == 0 else 4.85
                rings = [(0.3 * math.sin(math.pi * k / 10) + 0.001, z - 0.3 * math.cos(math.pi * k / 10)) for k in range(11)]
                globes.lathe(x + dx, y, rings, 20)
            if not OPEN and not DARK:
                light = bpy.data.lights.new("Lamp", "POINT")
                light.energy, light.color, light.shadow_soft_size = 700, (1.0, 0.62, 0.3), 0.5
                o = bpy.data.objects.new("Lamp", light)
                o.location = (x - side * 0.4, y - 1, 4.9)
                scene.collection.objects.link(o)
    posts.build("Posts", BRONZE, smooth=True)
    globes.build("Globes", LAMP, smooth=True)


# ------------------------------------------------------------------ light, sky, camera


def area(location, target, size, energy, color):
    light = bpy.data.lights.new("Area", "AREA")
    light.size, light.energy, light.color = size, energy, color
    o = bpy.data.objects.new("Area", light)
    o.location = location
    direction = (
        target[0] - location[0],
        target[1] - location[1],
        target[2] - location[2],
    )
    from mathutils import Vector

    o.rotation_euler = Vector(direction).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = False
    scene.collection.objects.link(o)


def sky():
    world = bpy.data.worlds.new("Sky")
    scene.world = world
    world.use_nodes = True
    t = world.node_tree
    t.nodes.clear()
    if LAYER == "data":
        flat = t.nodes.new("ShaderNodeBackground")
        flat.inputs[0].default_value = (0, 0, 1, 1)
        t.links.new(flat.outputs[0], t.nodes.new("ShaderNodeOutputWorld").inputs[0])
        return
    out = t.nodes.new("ShaderNodeOutputWorld")
    bg = t.nodes.new("ShaderNodeBackground")
    coords = t.nodes.new("ShaderNodeTexCoord")
    split = t.nodes.new("ShaderNodeSeparateXYZ")
    r = t.nodes.new("ShaderNodeValToRGB")
    t.links.new(coords.outputs["Generated"], split.inputs[0])
    t.links.new(split.outputs[2], r.inputs[0])
    stops = (
        [(0.0, (1.0, 0.66, 0.34)), (0.07, (0.72, 0.60, 0.40)), (0.18, (0.13, 0.27, 0.27)), (0.45, (0.030, 0.115, 0.125))]
        if OPEN
        else [(0.0, (0.40, 0.21, 0.10)), (0.05, (0.34, 0.24, 0.15)), (0.13, (0.085, 0.16, 0.145)), (0.42, (0.012, 0.034, 0.030))]
    )
    e = r.color_ramp.elements
    e[0].position, e[0].color = stops[0][0], (*stops[0][1], 1)
    e[1].position, e[1].color = stops[-1][0], (*stops[-1][1], 1)
    for pos, color in stops[1:-1]:
        n = e.new(pos)
        n.color = (*color, 1)
    # Thin streaks of cloud.
    stretch = t.nodes.new("ShaderNodeMapping")
    stretch.inputs["Scale"].default_value = (1.2, 1.2, 9.0)
    cloud = t.nodes.new("ShaderNodeTexNoise")
    cloud.inputs["Scale"].default_value = 2.4
    cloud.inputs["Detail"].default_value = 7
    t.links.new(coords.outputs["Generated"], stretch.inputs[0])
    t.links.new(stretch.outputs[0], cloud.inputs["Vector"])
    mask = ramp(t, cloud.outputs[0], (0, 0, 0), (1, 1, 1), 0.52, 0.78)
    mix = t.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    amount = t.nodes.new("ShaderNodeMath")
    amount.operation = "MULTIPLY"
    amount.inputs[1].default_value = 0.42 if OPEN else 0.28
    t.links.new(mask, amount.inputs[0])
    t.links.new(amount.outputs[0], mix.inputs[0])
    t.links.new(r.outputs[0], mix.inputs[6])
    mix.inputs[7].default_value = (0.72, 0.62, 0.48, 1) if OPEN else (0.24, 0.23, 0.19, 1)
    t.links.new(mix.outputs[2], bg.inputs[0])
    bg.inputs[1].default_value = 1.0
    t.links.new(bg.outputs[0], out.inputs[0])

    sun = bpy.data.lights.new("Sun", "SUN")
    sun.energy = 5.5 if OPEN else 0.22
    sun.color = (1.0, 0.76, 0.50) if OPEN else (0.62, 0.82, 0.95)
    sun.angle = math.radians(0.8 if OPEN else 4)
    o = bpy.data.objects.new("Sun", sun)
    o.rotation_euler = (math.radians(50), 0, math.radians(-32))
    scene.collection.objects.link(o)


if LAYER != "sky":
    exchange()
    city()
    street()
sky()
if LAYER in ("data", "sky"):
    pass
elif OPEN:
    area((0, FRONT + 3.5, 9), (0, FRONT - 20, 0), 24, 9000, (1.0, 0.62, 0.3))
else:
    # Floodlights at the foot of the steps keep the closed building readable.
    for x in (-15, -5, 5, 15):
        area((x, FRONT - 13, 0.6), (x * 0.9, FRONT, 15), 1.6, 750, (1.0, 0.70, 0.42))

cam = bpy.data.cameras.new("Camera")
cam.lens, cam.shift_y, cam.clip_end = 35, 0.225, 3000
if TALL:
    cam.sensor_fit, cam.lens, cam.shift_y = "HORIZONTAL", 90, 0.90
camera = bpy.data.objects.new("Camera", cam)
camera.location, camera.rotation_euler = (0, 0, 3.0), (math.radians(90), 0, 0)
scene.collection.objects.link(camera)
scene.camera = camera

scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for backend in ("OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = backend
        prefs.get_devices()
        if any(d.type == backend for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == backend
            scene.cycles.device = "GPU"
            break
    except TypeError:
        continue
print("DEVICE", scene.cycles.device, prefs.compute_device_type)
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 5
scene.cycles.sample_clamp_indirect = 4
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = 0.0 if OPEN else 0.7
if LAYER == "data":  # exact values: no blending between pixels, no colour grading
    scene.cycles.use_denoising = False
    scene.render.dither_intensity = 0
    scene.cycles.pixel_filter_type = "BOX"
    scene.cycles.filter_width = 0.01
    scene.view_settings.view_transform = "Raw"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0
    scene.display_settings.display_device = "sRGB"
scene.render.resolution_x, scene.render.resolution_y = WIDTH, WIDTH * 13 // 6 if TALL else WIDTH * 9 // 16
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
import os

scene.render.filepath = os.path.abspath(OUT)
if OUT != "none":  # design/film.py builds the scene and renders its own frames
    bpy.ops.render.render(write_still=True)
