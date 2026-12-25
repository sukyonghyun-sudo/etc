"""New leaves and flowers for a set that is lit already: takes the old ones out of the same pots and lights the new ones. Seconds, not half an hour.
python tools/plants.py place=<name> spp=96 <folder of set.blend>      writes soft.json there; for the street leave place out and run drapes.py on it afterwards"""
import sys; sys.argv.insert(1, 'plants')   # the options begin at the second word
from live import *
import live, stoop, felt, cyc, street; A_ = []; make = felt.geranium; felt.wear(); note = lambda *a, **k: A_.append((make, a, k)); felt.geranium = stoop.geranium = note
if O.get('place'): import places; places.geranium = note; places.felt_flame = lambda *a: A_.append((felt.flame, a, {})); places.BUILD[O['place']]()
else: stoop.build()
bpy.ops.wm.open_mainfile(filepath=f'{OUT}/set.blend')
for m in (cyc, street, live, stoop, felt): [setattr(m, k, v) for k, v in (('sc', bpy.context.scene), ('col', bpy.context.scene.collection)) if hasattr(m, k)]
sc, col = cyc.sc, cyc.col; A, F = sorted([o for o in bpy.data.objects if o.type == 'MESH'], key=lambda o: 'light' not in [u.name for u in o.data.uv_layers]); bpy.data.objects.remove(F); stoop.PM.clear(); old = set(bpy.data.objects)
for f, a, k in A_: f(*a, **k)
import bmesh; lamp = [i for i, m in enumerate(A.data.materials) if m.name.split('.')[0] == 'flame']   # the candle used to be a lamp
if lamp: q = bmesh.new(); q.from_mesh(A.data); bmesh.ops.delete(q, geom=[f for f in q.faces if f.material_index in lamp], context='FACES'); q.to_mesh(A.data); q.free()
new = [o for o in bpy.data.objects if o not in old]; bpy.context.view_layer.update()
for o in new:
    if not o.data.uv_layers: o.data.uv_layers.new(name='uv')
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in new]; bpy.context.view_layer.objects.active = new[0]; bpy.ops.object.join(); F = bpy.context.view_layer.objects.active; log(len(A_), 'pots', len(F.data.vertices), 'points'); live.cull((A, F), OUT, only=(F,))
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/plants.blend', compress=False); live.expose(OUT, 'soft', 'plants')
