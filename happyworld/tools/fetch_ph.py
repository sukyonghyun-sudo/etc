"""Fetches the CC0 scans the photographs are built from (Poly Haven). Run inside an empty folder and pass that folder as HD."""
import json,urllib.request,os,sys,concurrent.futures as cf
UA={'User-Agent':'asset-fetch/1.0'}
op=lambda u,t:urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=t)
api=lambda k:json.load(op(f'https://api.polyhaven.com/files/{k}',30))
def save(u,p):
    os.makedirs(os.path.dirname(p) or '.',exist_ok=True)
    if not os.path.exists(p): open(p,'wb').write(op(u,80).read())
def tex(k):
    try:
        f=api(k); 
        for m,n in (('Diffuse','diff'),('nor_gl','nor'),('Displacement','disp'),('Rough','rough')):
            if m in f: save(f[m]['2k']['jpg']['url'],f't/{k}_{n}.jpg')
        return k,'ok',[m for m in f][:12]
    except Exception as e: return k,'ERR',str(e)
def hdri(k):
    try: f=api(k); save(f['hdri']['2k']['hdr']['url'],f'h/{k}.hdr'); save(f'https://cdn.polyhaven.com/asset_img/thumbs/{k}.png?height=200',f'h/{k}.png'); return k,'ok'
    except Exception as e: return k,'ERR',str(e)
def model(k):
    try:
        f=api(k)['blend']['2k']['blend']; save(f['url'],f'm/{k}/{k}.blend')
        for p,i in f.get('include',{}).items(): save(i['url'],f'm/{k}/{p}')
        return k,'ok'
    except Exception as e: return k,'ERR',str(e)
J=[(tex,k) for k in 'polar_fleece knitted_fleece ribbed_corduroy jersey_melange wool_boucle denim_fabric_05 denim_fabric_06 poly_wool_herringbone brick_wall_001 brick_wall_003 brick_wall_006 brick_wall_10 brick_wall_13 factory_brick wood_peeling_paint_weathered distressed_painted_planks peeling_painted_wall'.split()]+[(hdri,k) for k in 'german_town_street dresden_square cambridge braustuble_alley bethnal_green_entrance irish_institute buikslotermeerplein'.split()]+[(model,k) for k in 'potted_plant_01 potted_plant_02 potted_plant_04 planter_pot_clay planter_box_01 planter_box_02 shrub_01 shrub_02 shrub_03 shrub_04 periwinkle_plant flower_gazania'.split()]
with cf.ThreadPoolExecutor(10) as ex:
    for r in ex.map(lambda j:j[0](j[1]),J): print(*r)
