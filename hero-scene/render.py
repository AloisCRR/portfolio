"""Render hero.glb with Blender Cycles: python render.py [out.png] [size] [samples] [view]"""
import sys
from pathlib import Path

import bpy

from scene import HERO_VIEW, add_camera, here, scene

out = Path(sys.argv[1] if len(sys.argv) > 1 else here / "hero.png").resolve()
size = int(sys.argv[2]) if len(sys.argv) > 2 else 1000
samples = int(sys.argv[3]) if len(sys.argv) > 3 else 96

# The other views are for checking details.
VIEWS = {
    "front": HERO_VIEW,
    "back": ((1.60, 1.90, 1.25), 3.6, (0.55, 1)),
    "person": ((1.60, 0.85, 1.10), 1.6, (-1, -1)),
    "legs": ((1.50, 1.05, 0.42), 1.3, (-1, -1)),
    "corner": ((2.75, 1.75, 1.05), 1.5, (-1, -1)),
    "pc": ((0.50, 1.35, 0.50), 1.5, (-1, -1)),
}
add_camera(*VIEWS[sys.argv[4] if len(sys.argv) > 4 else "front"])

scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = size
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.filepath = str(out)
bpy.ops.render.render(write_still=True)
