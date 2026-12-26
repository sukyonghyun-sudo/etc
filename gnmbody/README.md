# GNM Body in a three.js game

A playable test of [Google GNM Body](https://github.com/google/gnm) as a game character: a snowy yard at night, one person, keyboard, mouse and touch.

Open `index.html` through any web server, for example `python3 -m http.server` in this folder.

| File | What it is |
|---|---|
| `gnm_body.glb` | the average person: 74,000 triangles, 88 joints, 68 face shapes (OpenXR names), 9 looping clips. Opens in any glTF viewer |
| `shapes.bin`, `shapes.json` | the strongest body and face variations, applied in the browser by `js/person.js` |
| `js/person.js` | loads the model; `play`, `face`, `shape`, `update` |
| `js/cloth.js` | skin, brows, eyes and clothes, drawn by the shader on the body itself |
| `js/torch.js` | flashlight arm (two-bone IK) on top of any clip |
| `js/yard.js`, `js/main.js` | the scene, the controls and the panel |
| `tools/` | `build.py` makes the GLB: `python build.py <GNM checkout> <folder of CMU .bvh files> <output folder>`. `pack.py` copies the page for hosts that serve only text files |

```js
const kit = await load('./'), p = new Person(kit); scene.add(p.root);
p.play('walk'); p.face({ jaw_drop: .5 }); p.shape({ skel0: 1.5, body0: -1 }); p.update(dt);
```

`skel0` is height, `body0` heavy or slim, `body1` muscular or curvy, all in standard deviations. `kit.extras.clips.walk.speed` is the ground speed in m/s that keeps the feet from sliding; multiply it by `p.stride`.

## Credits and licences

- Body model: GNM Body v4, Google LLC, Apache-2.0 (`LICENSE-GNM.txt`). Changed: converted to GLB, reduced to the strongest variations, colours and clothes added.
- Motion: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." BVH conversion by Bruce Hahne. CMU's terms allow use in products that are sold, but not reselling the motion data itself, even converted.
- three.js r170, MIT (`vendor/LICENSE`).
