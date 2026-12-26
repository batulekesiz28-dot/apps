"""Odadaki eşyalar: Poly Haven (CC0). python varlik.py W/ph → sahne.js'in beklediği klasörler"""
import requests,os,sys,json,concurrent.futures as cf
B='https://dl.polyhaven.org/file/ph-assets/';S=requests.Session();D=sys.argv[1]+'/'
def al(u,f):
    f=D+f
    if os.path.exists(f):return 1
    r=S.get(B+u)
    if r.status_code!=200:return 0
    os.makedirs(os.path.dirname(f),exist_ok=True);open(f,'wb').write(r.content);return 1
def model(a,r='2k'):
    b=f'Models/gltf/{r}/{a}/';al(b+f'{a}_{r}.gltf',f'{a}/{a}.gltf');d=json.load(open(f'{D}{a}/{a}.gltf'))
    for x in d.get('buffers',[]):al(b+x['uri'],f"{a}/{x['uri']}")
    for x in d.get('images',[]):al(b+x['uri'],f"{a}/{x['uri']}") or al(f'Models/{x["uri"].split(".")[-1]}/{r}/{a}/'+os.path.basename(x['uri']),f"{a}/{x['uri']}") or print('yok',x['uri'])
doku=lambda t:[al(f'Textures/jpg/2k/{t}/{t}_{m}_2k.jpg',f'tx/{t}_{m}.jpg') for m in('diff','rough','nor_gl')]
J=[(model,a) for a in('desk_lamp_arm_01','potted_plant_04','rubber_duck_toy','alarm_clock_01')]+[(doku,t) for t in('american_walnut_veneer','brushed_concrete')]
with cf.ThreadPoolExecutor(6) as e:list(e.map(lambda j:j[0](j[1]),J))
