"""The 3D shots of the demo video, in the same street as the website's hero.

blender --background --factory-startup --python design/film.py -- SHOT out_folder [width] [samples] [first] [last] [step]

SHOT is one of:
  bell    the closing bell, seen from the exchange with the street behind it
  street  a slow move up the street at night
  night   the exchange from the steps, closed
  day     the same camera move, open
Frames that already exist are skipped, so a stopped render can go on.
"""

import math
import os
import runpy
import sys
import time

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1 :]
SHOT, OUT = args[0], os.path.abspath(args[1])
WIDTH = int(args[2]) if len(args) > 2 else 960
SAMPLES = int(args[3]) if len(args) > 3 else 16
FPS = 30
LENGTH = {"bell": 105, "street": 240, "night": 270, "day": 270}[SHOT]
first = int(args[4]) if len(args) > 4 else 0
last = int(args[5]) if len(args) > 5 else LENGTH - 1
step = int(args[6]) if len(args) > 6 else 1

here = os.path.dirname(os.path.abspath(__file__))
sys.argv = ["hero.py", "--", "open" if SHOT == "day" else "closed", "none", str(WIDTH), str(SAMPLES)]
hero = runpy.run_path(os.path.join(here, "hero.py"))
Mesh, material, FRONT, FLAG_X = hero["Mesh"], hero["material"], hero["FRONT"], hero["FLAG_X"]
scene, camera = bpy.context.scene, bpy.context.scene.camera
camera.data.shift_y = 0

# ------------------------------------------------------------------ flags


def cloth(t):
    p = t.nodes.new("ShaderNodeBsdfPrincipled")
    uv = t.nodes.new("ShaderNodeUVMap")
    split = t.nodes.new("ShaderNodeSeparateXYZ")
    r = t.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.interpolation = "CONSTANT"
    e = r.color_ramp.elements
    brass, cream = (0.62, 0.30, 0.045, 1), (0.80, 0.74, 0.60, 1)
    e[0].position, e[0].color = 0, brass
    e[1].position, e[1].color = 1 / 3, cream
    e.new(2 / 3).color = brass
    t.links.new(uv.outputs[0], split.inputs[0])
    t.links.new(split.outputs[1], r.inputs[0])
    t.links.new(r.outputs[0], p.inputs["Base Color"])
    t.links.new(r.outputs[0], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = 0.12
    p.inputs["Roughness"].default_value = 0.8
    return p.outputs[0]


NX, NZ, FLAG_W, FLAG_H = 36, 14, 6.4, 3.7
CLOTH = material("Flag", cloth)
flags = []
for side in (-1, 1):
    mesh = bpy.data.meshes.new("Flag")
    verts = [(0, 0, 0)] * ((NX + 1) * (NZ + 1))
    at = lambda i, j: j * (NX + 1) + i
    faces = [(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)) for j in range(NZ) for i in range(NX)]
    mesh.from_pydata(verts, [], faces)
    layer = mesh.uv_layers.new()
    for loop in mesh.loops:
        layer.data[loop.index].uv = ((loop.vertex_index % (NX + 1)) / NX, (loop.vertex_index // (NX + 1)) / NZ)
    mesh.materials.append(CLOTH)
    mesh.shade_smooth()
    obj = bpy.data.objects.new("Flag", mesh)
    obj.location = (side * FLAG_X, FRONT + 1, 29.3 - FLAG_H)
    scene.collection.objects.link(obj)
    flags.append(obj)


def wave(now):
    for n, obj in enumerate(flags):
        points = []
        for j in range(NZ + 1):
            for i in range(NX + 1):
                u, v = i / NX, j / NZ
                phase = u * 8.5 - now * 5.2 + n * 1.7 + v * 0.7
                push = u**0.8 * (0.62 * math.sin(phase) + 0.2 * math.sin(phase * 1.9 + 1))
                points += [u * FLAG_W * 0.95, push, v * FLAG_H - 0.5 * u * u + 0.14 * u * math.sin(phase + 0.6)]
        obj.data.vertices.foreach_set("co", points)
        obj.data.update()


# ------------------------------------------------------------------ the bell

swing = clapper = None
if SHOT == "bell":

    def brass(t):
        p = t.nodes.new("ShaderNodeBsdfPrincipled")
        p.inputs["Base Color"].default_value = (0.78, 0.47, 0.13, 1)
        p.inputs["Metallic"].default_value = 1
        p.inputs["Roughness"].default_value = 0.2
        return p.outputs[0]

    def iron(t):
        p = t.nodes.new("ShaderNodeBsdfPrincipled")
        p.inputs["Base Color"].default_value = (0.03, 0.035, 0.03, 1)
        p.inputs["Metallic"].default_value = 0.8
        p.inputs["Roughness"].default_value = 0.4
        return p.outputs[0]

    BRASS, IRON = material("Brass", brass), material("Iron", iron)
    pivot = Vector((0, FRONT - 1.0, 9.0))
    swing = bpy.data.objects.new("Swing", None)
    clapper = bpy.data.objects.new("Clapper", None)
    for e in (swing, clapper):
        e.location = pivot
        scene.collection.objects.link(e)
    b = Mesh()  # outside from the crown down to the lip, then up the inside
    b.lathe(0, 0, [(0.02, -0.12), (0.16, -0.13), (0.27, -0.17), (0.34, -0.25), (0.375, -0.38), (0.39, -0.46), (0.405, -0.47),
                   (0.405, -0.50), (0.40, -0.51), (0.425, -0.66), (0.46, -0.82), (0.51, -0.96), (0.56, -1.04), (0.565, -1.055),
                   (0.565, -1.085), (0.60, -1.11), (0.665, -1.19), (0.69, -1.225), (0.685, -1.25), (0.65, -1.255), (0.60, -1.20),
                   (0.49, -1.0), (0.40, -0.7), (0.34, -0.4), (0.2, -0.2), (0.02, -0.18)], 128)
    bell = b.build("Bell", BRASS, smooth=True)
    bell.parent = swing
    c = Mesh()
    c.lathe(0, 0, [(0.02, -0.2), (0.025, -1.1), (0.05, -1.13), (0.105, -1.2), (0.12, -1.27), (0.1, -1.35), (0.04, -1.41), (0.01, -1.42)], 32)
    ball = c.build("Ball", BRASS, smooth=True)
    ball.parent = clapper
    y = Mesh()  # crown and the yoke it hangs from
    y.lathe(0, 0, [(0.07, -0.16), (0.07, 0.05), (0.1, 0.08), (0.1, 0.14), (0.03, 0.18)], 24)
    y.box(-0.95, 0.95, -0.09, 0.09, 0.02, 0.2)
    yoke = y.build("Yoke", IRON, smooth=False, bevel=0.02)
    yoke.parent = swing
    f = Mesh()
    for side in (-1, 1):
        f.box(side * 1.08 - 0.07, side * 1.08 + 0.07, pivot.y - 0.09, pivot.y + 0.09, pivot.z - 0.14, 16.7)
    f.build("Hangers", IRON, bevel=0.02)
    hero["area"]((1.9, FRONT + 2.6, 10.4), (0, FRONT - 1, 8.2), 1.1, 90, (1.0, 0.74, 0.46))
    # Large and soft, only there to be seen in the metal.
    hero["area"]((-3.4, FRONT + 2.2, 7.4), (0, FRONT - 1, 8.4), 3.6, 170, (1.0, 0.72, 0.40))
    hero["area"]((3.6, FRONT - 2.2, 8.4), (0, FRONT - 1, 8.4), 2.6, 120, (1.0, 0.62, 0.30))
    hero["area"]((-2.3, FRONT - 3.4, 8.6), (0, FRONT - 1, 8.3), 0.9, 260, (0.62, 0.86, 0.90))
    camera.data.dof.use_dof = True
    camera.data.dof.aperture_fstop = 0.16
    camera.data.clip_start = 0.05


def look(eye, target, lens):
    camera.location = eye
    camera.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = lens


def ease(u):
    return u * u * (3 - 2 * u)


def pose(frame):
    now, u = frame / FPS, frame / (LENGTH - 1)
    if SHOT == "bell":
        # Rung once: it swings out, strikes at about 0.35 s, and slows down.
        angle = 0.42 * math.exp(-0.32 * now) * math.sin(2 * math.pi * now / 1.5)
        swing.rotation_euler = (0, angle, 0)
        clapper.rotation_euler = (0, 0.36 * math.exp(-0.3 * now) * math.sin(2 * math.pi * (now - 0.28) / 1.5), 0)
        eye = Vector((-0.75 + 0.5 * u, FRONT + 2.9 - 0.25 * u, 7.75))
        look(eye, (0.0, FRONT - 1.0, 8.25), 42)
        camera.data.dof.focus_distance = (eye - Vector((0, FRONT - 1.4, 8.25))).length
    elif SHOT == "street":
        k = 0.35 * u + 0.65 * ease(u)
        look((-7.5 + 7.5 * k, 26 + 66 * k, 1.5 + 2.2 * k), (0, FRONT, 15.0 + 1.5 * k), 28)
    else:  # night and day share one move, so one can dissolve into the other
        look((9 - 9 * ease(u), 88 - 12 * u, 2.4 + 5 * ease(u)), (0, FRONT, 18.5), 30)
    wave(now)


# Real time engine: a film has hundreds of frames.
scene.render.engine = "BLENDER_EEVEE"
scene.view_settings.look = "AgX - High Contrast"
if SHOT == "day":
    scene.view_settings.exposure = -0.3
scene.eevee.taa_render_samples = SAMPLES
scene.eevee.use_raytracing = True
scene.eevee.ray_tracing_options.resolution_scale = "2"
scene.eevee.use_shadows = True
scene.render.use_motion_blur = False
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 94
os.makedirs(OUT, exist_ok=True)
for frame in range(first, last + 1, step):
    path = os.path.join(OUT, f"{frame:04d}.jpg")
    if os.path.exists(path):
        continue
    began = time.time()
    pose(frame)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    took = time.time() - began
    print("FRAME", SHOT, frame, round(took, 1), "s", flush=True)
    time.sleep(took * 0.35)  # a laptop card overheats without rests, and then gets slower
