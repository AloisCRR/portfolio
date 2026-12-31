"""Render hero.glb with Blender Cycles: python render.py [out.png] [size] [samples] [front|back|person|pc]"""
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


# Orthographic camera, looking along +X +Y from 28 degrees above. The other views are for checking.
VIEWS = {
    "front": ((1.55, 1.35, 1.03), 4.5, (-1, -1)),
    "back": ((1.60, 1.90, 1.25), 3.6, (0.55, 1)),
    "person": ((1.60, 0.85, 1.10), 1.6, (-1, -1)),
    "legs": ((1.50, 1.05, 0.42), 1.3, (-1, -1)),
    "corner": ((2.75, 1.75, 1.05), 1.5, (-1, -1)),
    "pc": ((0.50, 1.35, 0.50), 1.5, (-1, -1)),
}
center, ortho_scale, (dx, dy) = VIEWS[sys.argv[4] if len(sys.argv) > 4 else "front"]
CENTER = Vector(center)
elev = math.radians(28)
flat = Vector((dx, dy, 0)).normalized() * math.cos(elev)
direction = Vector((flat.x, flat.y, math.sin(elev)))
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.type = "ORTHO"
cam.data.ortho_scale = ortho_scale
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

# Practical lights: screen glow on the face and hands, desk lamp, PC interior.
area("screens", (1.55, 1.98, 1.70), (1.6, 0.8, 1.35), 14, (0.50, 0.70, 1.0), 1.4, 0.5)
area("lamp", (0.375, 1.60, 1.20), (0.36, 1.58, 0.9), 2.2, (1.0, 0.72, 0.40), 0.14)
area("pc", (0.33, 1.38, 0.50), (0.43, 1.40, 0.25), 0.9, (0.45, 0.50, 1.0), 0.10, 0.35)

area("legs", (0.55, 0.55, 0.75), (1.5, 1.15, 0.25), 4, (1.0, 0.90, 0.80), 0.5)


def add_grain(mat):
    """Darken the base colour along streaks that run with the boards (X)."""
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    base = bsdf.inputs["Base Color"]
    color = base.default_value[:3]
    coord = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (1.2, 16, 16)
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 2.5
    noise.inputs["Detail"].default_value = 5
    noise.inputs["Distortion"].default_value = 0.8
    ramp = nodes.new("ShaderNodeMapRange")
    ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = 0.3, 0.7
    ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = 0.62, 1.2
    tint = nodes.new("ShaderNodeVectorMath")
    tint.operation = "SCALE"
    tint.inputs[0].default_value = color
    links.new(coord.outputs["Object"], mapping.inputs["Vector"])
    links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    links.new(noise.outputs[0], ramp.inputs["Value"])
    links.new(ramp.outputs["Result"], tint.inputs["Scale"])
    links.new(tint.outputs["Vector"], base)


for mat in bpy.data.materials:
    if mat.name.startswith(("plank", "desk_wood")):
        add_grain(mat)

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
