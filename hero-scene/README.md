# Hero scene

Recreation of the hero illustration: a developer at a triple-monitor desk. Not used by the site build.

- `hero.sculta`: the model, as [Sculta](https://github.com/wrong-nebula/sculta) script
- `hero.glb`: exported model
- `render.py`: camera, lights and Cycles render
- `hero.png`: transparent render, 1000 x 1000

```bash
npx -y sculta-3d@0.6.0 eval --scene --out hero.glb hero.sculta

# Python 3.13
pip install bpy==5.3.1
python render.py              # hero.png, about a minute on 4 cores
python render.py t.png 640 24 front # quick preview; also back, person, legs, corner, pc
```
