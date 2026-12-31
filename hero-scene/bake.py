"""Bake the lighting into one texture and export a light model for the website.

python bake.py [texture size] [samples]

Writes scene.glb (geometry and UVs only) and scene.webp (the baked texture) to ../src/assets/hero.
"""
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from scene import HERO_VIEW, add_camera, here, scene

size = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
samples = int(sys.argv[2]) if len(sys.argv) > 2 else 24
assets = here.parent / "src/assets/hero"
assets.mkdir(parents=True, exist_ok=True)
to_camera = add_camera(*HERO_VIEW)

# name: (parts, pivot, parent). Everything else is static.
HEAD = ("head", "hair", "beard", "glasses")
GROUPS = {
    "body": (("shirt", "neck"), (1.6, 0.62, 0.60), None),
    "head": (HEAD, (1.6, 0.66, 1.40), "body"),
    **{f"upper_{s}": ((f"upper_arm_{s}", f"sleeve_{s}"), (x, 0.64, 1.23), None) for s, x in (("l", 1.33), ("r", 1.87))},
    **{f"arm_{s}": ((f"forearm_{s}", f"hand_{s}"), (x, 0.70, 0.985), None) for s, x in (("l", 1.235), ("r", 1.965))},
    **{f"finger_{s}{i}": ((f"finger_{s}{i}",), (b + 0.026 * i, 1.215, 0.995), f"arm_{s}") for s, b in (("l", 1.362), ("r", 1.762)) for i in range(4)},
    **{f"fan_{i}": ((f"fan_{i}",), (0.41, 1.127, 0.138 + 0.152 * i), None) for i in range(3)},
}


def group_of(name):
    for group, (parts, _, _) in GROUPS.items():
        if any(name == p or (group == "head" and name.startswith(p + "_")) for p in parts):
            return group
    return "static"


def select(objects):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


bpy.data.objects.remove(bpy.data.objects["pc_glass"])  # nearly invisible, and would need blending
members = {}
for obj in [o for o in scene.objects if o.type == "MESH"]:
    members.setdefault(group_of(obj.name), []).append(obj)
assert set(members) == {*GROUPS, "static"}, set(GROUPS) - set(members)

groups = {}
for name, objects in members.items():
    select(objects)
    bpy.ops.object.make_single_user(object=True, obdata=True)  # Sculta shares meshes between equal parts
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(objects) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = obj.data.name = name
    groups[name] = obj
objects = list(groups.values())

# Emissive materials are flat colours, so each shares one small swatch at the top of the texture.
SWATCH_TOP = 0.98
glowing = {}
for mat in bpy.data.materials:
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if mat.node_tree else None
    if bsdf and bsdf.inputs["Emission Strength"].default_value > 0 and max(bsdf.inputs["Emission Color"].default_value[:3]) > 0:
        glowing[mat.name] = len(glowing)
assert len(glowing) <= 40, len(glowing)

# Rays towards the camera find faces that static objects cover completely.
static = groups["static"].data
occluders = BVHTree.FromPolygons([v.co for v in static.vertices], [p.vertices for p in static.polygons])


def is_covered(mesh, poly):
    corners = [mesh.vertices[i].co for i in poly.vertices]
    for a, b, c in ((corners[0], corners[i], corners[i + 1]) for i in range(1, len(corners) - 1)):
        steps = min(60, max(3, int(max((b - a).length, (c - a).length, (c - b).length) / 0.02)))
        for i in range(steps + 1):
            for j in range(steps + 1 - i):
                u, v = i / steps, j / steps
                point = a + (b - a) * u + (c - a) * v
                point = point.lerp((a + b + c) / 3, 0.02) + poly.normal * 0.0005
                if occluders.ray_cast(point, to_camera)[0] is None:
                    return False
    return True


# Faces the fixed camera can never see get no texture space, and are deleted after baking.
hidden = {}
bpy.context.tool_settings.mesh_select_mode = (False, False, True)
for obj in objects:
    mesh = obj.data
    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    mesh.uv_layers.new(name="UVMap")
    turns = obj.name == "head" or obj.name.startswith("finger")
    hidden[obj.name] = [not turns and (p.normal.dot(to_camera) < -0.02 or is_covered(mesh, p)) for p in mesh.polygons]
    for p in mesh.polygons:
        p.select = not hidden[obj.name][p.index] and mesh.materials[p.material_index].name not in glowing

select(objects)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.004, scale_to_bounds=False)
bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method="FRACTION", margin=0.004)
bpy.ops.object.mode_set(mode="OBJECT")

used = total = 0.0
for obj in objects:
    mesh, uv = obj.data, obj.data.uv_layers[0].data
    for p in mesh.polygons:
        name = mesh.materials[p.material_index].name
        if hidden[obj.name][p.index]:
            for li in p.loop_indices:
                uv[li].uv = (0, 0)
        elif name in glowing:
            x0 = glowing[name] / 40
            corners = [(0.2, 0.25), (0.8, 0.25), (0.8, 0.75), (0.2, 0.75)]
            for k, li in enumerate(p.loop_indices):
                cx, cy = corners[k % 4]
                uv[li].uv = (x0 + cx / 40, SWATCH_TOP + cy * (1 - SWATCH_TOP))
        else:
            pts = [uv[li].uv.copy() * (SWATCH_TOP - 0.004) for li in p.loop_indices]
            for li, q in zip(p.loop_indices, pts):
                uv[li].uv = q
            total += p.area
            used += abs(sum(a.x * b.y - b.x * a.y for a, b in zip(pts, pts[1:] + pts[:1]))) / 2
print(f"BAKE uv use {used:.0%}, {size * (used / total) ** 0.5:.0f} px per unit, {len(glowing)} glowing materials")

image = bpy.data.images.new("baked", size, size, alpha=False, float_buffer=True)
for mat in bpy.data.materials:
    if mat.node_tree:
        node = mat.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        mat.node_tree.nodes.active = node

# Bake the fingers raised and clear of the hand, or their hidden sides would be black when they lift.
FINGER_LIFT = Vector((0, 0.06, 0.05))
fingers = [o for o in objects if o.name.startswith("finger")]
for obj in fingers:
    obj.location += FINGER_LIFT



def bake(parts, hide, clear):
    """Bake a merged copy: one pass over the texture instead of one per part."""
    select(parts)
    bpy.ops.object.duplicate()
    bpy.ops.object.join()
    merged = bpy.context.view_layer.objects.active
    merged.hide_render = False
    for obj in objects:
        obj.hide_render = obj in parts or obj in hide
    bpy.ops.object.bake(type="COMBINED", margin=8, margin_type="EXTEND", use_clear=clear)
    bpy.data.objects.remove(merged)


# The arms move, so they must not leave a shadow behind: bake the rest without them first.
# Parts that slide into each other are baked apart, or their covered ends would be black.
uppers = [o for o in objects if o.name.startswith("upper_")]
forearms = [o for o in objects if o.name.startswith(("arm_", "finger_"))]
rest = [o for o in objects if o not in uppers + forearms]
scene.cycles.samples = samples
scene.render.bake.view_from = "ACTIVE_CAMERA"
bake(rest, hide=uppers + forearms, clear=True)
bake(uppers, hide=[groups["body"], *forearms], clear=False)
bake(forearms, hide=[groups["body"], *uppers], clear=False)
for obj in fingers:
    obj.location -= FINGER_LIFT

# save_render applies the same AgX colours as the still image.
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.quality = 86
scene.render.image_settings.color_mode = "RGB"
image.save_render(str(assets / "scene.webp"), scene=scene)

for obj in objects:
    for p in obj.data.polygons:
        p.select = hidden[obj.name][p.index]
if any(any(h) for h in hidden.values()):
    select(objects)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.delete(type="FACE")
    bpy.ops.object.mode_set(mode="OBJECT")

for name, (_, pivot, _) in GROUPS.items():
    select([groups[name]])
    scene.cursor.location = pivot
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
bpy.context.view_layer.update()
for name, (_, _, parent) in GROUPS.items():
    if parent:
        groups[name].parent = groups[parent]
        groups[name].matrix_parent_inverse = groups[parent].matrix_world.inverted()

for obj in objects:
    obj.data.materials.clear()
select(objects)
target = assets / "scene.glb"
bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_materials="NONE", export_normals=False, export_animations=False)
print("BAKE triangles", sum(len(p.vertices) - 2 for o in objects for p in o.data.polygons), "glb", target.stat().st_size)
