"""Render hero.glb with Blender Cycles: python render.py [out.png] [size] [samples]"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

here = Path(__file__).parent
out = Path(sys.argv[1] if len(sys.argv) > 1 else here / "hero.png").resolve()
size = int(sys.argv[2]) if len(sys.argv) > 2 else 1000
samples = int(sys.argv[3]) if len(sys.argv) > 3 else 96

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(here / "hero.glb"))
scene = bpy.context.scene


def look_at(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


# Orthographic camera, looking along +X +Y from 28 degrees above.
CENTER = Vector((1.55, 1.35, 1.03))
elev = math.radians(28)
direction = Vector((-math.cos(elev) / math.sqrt(2), -math.cos(elev) / math.sqrt(2), math.sin(elev)))
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.type = "ORTHO"
cam.data.ortho_scale = 4.5
cam.location = CENTER + direction * 12
look_at(cam, CENTER)
scene.collection.objects.link(cam)
scene.camera = cam


def area(name, loc, target, power, color, sx, sy=None):
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "RECTANGLE"
    data.size, data.size_y = sx, sy or sx
    data.energy, data.color = power, color
    obj = bpy.data.objects.new(name, data)
    obj.location = loc
    look_at(obj, target)
    obj.visible_camera = False
    scene.collection.objects.link(obj)


# Warm pools under the light bars, soft front fill, cool rim from behind.
area("bar_1", (0.47, 2.2, 2.38), (0.7, 1.5, 0.9), 15, (1.0, 0.86, 0.74), 0.9, 0.25)
area("bar_2", (2.12, 2.1, 2.38), (1.8, 1.4, 0.9), 17, (1.0, 0.86, 0.74), 0.9, 0.25)
area("fill", (-1.5, -2.5, 4.0), (1.5, 1.5, 0.6), 160, (0.80, 0.87, 1.0), 3.0)
area("rim", (4.5, 3.5, 3.5), (1.5, 1.5, 0.8), 90, (0.45, 0.62, 1.0), 2.0)

world = bpy.data.worlds.new("world")
world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value = (0.30, 0.38, 0.60, 1)
bg.inputs["Strength"].default_value = 0.32
scene.world = world

scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = size
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Base Contrast"
scene.render.filepath = str(out)
bpy.ops.render.render(write_still=True)
