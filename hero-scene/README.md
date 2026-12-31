# Hero scene

A developer at a triple-monitor desk, modelled as text, lit in Blender and animated on the site with Three.js.

- `hero.sculta`: the model, as [Sculta](https://github.com/wrong-nebula/sculta) script
- `hero.glb`: exported model
- `scene.py`: lights, wood grain and camera, shared by the two scripts below
- `render.py`: the still image, `hero.png` (transparent, 1000 x 1000)
- `bake.py`: the version for the site. It stores the lighting in one texture, drops faces the camera cannot see, and splits off the parts that move

The site uses the files in `src/assets/hero`. The animation is in `src/scripts/heroScene.ts`, the component is `src/components/HeroScene.astro`, and the test page is `/lab/hero-3d`.

## Rebuild after changing the model

```bash
npx -y sculta-3d@0.6.0 eval --scene --out hero.glb hero.sculta

# Python 3.13
pip install bpy==5.3.1
python render.py t.png 640 24 front # quick preview; also back, person, legs, corner, pc
python render.py                    # hero.png, about a minute on 4 cores
cp hero.png ../src/assets/hero/poster.png
python bake.py                      # scene.glb and scene.webp, about 2 minutes on 4 cores
```
