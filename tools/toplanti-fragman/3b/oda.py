# blender -b -P oda.py -- cekim cikti basla bitis adim genislik ornek
import bpy,math,sys,random,os
from mathutils import Vector,Euler,noise
A=sys.argv[sys.argv.index('--')+1:];SH,OUT,F0,F1,ST,W,SPP=A[0],A[1],int(A[2]),int(A[3]),int(A[4]),int(A[5]),int(A[6])
X=os.path.dirname(os.path.abspath(__file__))+'/'
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;col=S.collection
S.render.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=SPP;C.use_adaptive_sampling=True;S.render.threads_mode='AUTO';C.adaptive_threshold=.03;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE'
C.max_bounces=3;C.diffuse_bounces=1;C.glossy_bounces=2;C.transmission_bounces=1;C.use_light_tree=False;C.use_guiding=False;C.caustics_reflective=False;C.caustics_refractive=False;C.sample_clamp_indirect=4
S.render.resolution_x=W;S.render.resolution_y=int(W*9/16);S.render.use_persistent_data=True;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
S.render.image_settings.file_format='PNG';S.render.fps=30
def mat(n,c=(.8,.8,.8),r=.5,m=0,**k):
    M=bpy.data.materials.new(n);M.use_nodes=True;b=M.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m
    for a,v in k.items():b.inputs[a.replace('_',' ')].default_value=v
    return M
def tex(n,base,sc,rot=0,bump=.4,dark=1):
    M=mat(n);N=M.node_tree.nodes;L=M.node_tree.links;b=N['Principled BSDF'];t=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(sc,sc,sc);mp.inputs['Rotation'].default_value=(0,0,rot);L.new(t.outputs['Object'],mp.inputs[0])
    def im(s,cs):
        i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(X+f'tx/{base}_{s}_2k.jpg');i.image.colorspace_settings.name=cs;L.new(mp.outputs[0],i.inputs[0]);return i
    h=N.new('ShaderNodeHueSaturation');h.inputs['Value'].default_value=dark;L.new(im('diff','sRGB').outputs[0],h.inputs['Color']);L.new(h.outputs[0],b.inputs['Base Color'])
    r=N.new('ShaderNodeMath');r.operation='MULTIPLY';r.inputs[1].default_value=.8;L.new(im('rough','Non-Color').outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Roughness'])
    nm=N.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=bump;L.new(im('nor_gl','Non-Color').outputs[0],nm.inputs['Color']);L.new(nm.outputs[0],b.inputs['Normal']);return M
def add(ob,m=None):
    if m:ob.data.materials.clear();ob.data.materials.append(m)
    for p in getattr(ob.data,'polygons',[]):p.use_smooth=True
    return ob
def slab(n,w,h,d,rad,m,bev=.0006,loc=(0,0,0)): # yuvarlak köşeli levha (x=w,y=h,z=d)
    c=bpy.data.curves.new(n,'CURVE');c.dimensions='2D';c.fill_mode='BOTH';sp=c.splines.new('POLY');P=[]
    for cx,cy,a0 in((w/2-rad,h/2-rad,0),(-w/2+rad,h/2-rad,90),(-w/2+rad,-h/2+rad,180),(w/2-rad,-h/2+rad,270)):
        for i in range(17):a=math.radians(a0+i*90/16);k=.86;P.append((cx+rad*math.copysign(abs(math.cos(a))**k,math.cos(a)),cy+rad*math.copysign(abs(math.sin(a))**k,math.sin(a))))
    sp.points.add(len(P)-1)
    for q,p in zip(sp.points,P):q.co=(*p,0,1)
    sp.use_cyclic_u=True;c.extrude=d/2-bev;c.bevel_depth=bev;c.bevel_resolution=4;o=bpy.data.objects.new(n,c);col.objects.link(o);c.materials.append(m);o.location=loc;return o
def screen(n,w,h,rad,seq,power,loc): # ışıyan ekran: düzlem + uv + resim (dizi)
    import bmesh;me=bpy.data.meshes.new(n);bm=bmesh.new();V=[]
    for cx,cy,a0 in((w/2-rad,h/2-rad,0),(-w/2+rad,h/2-rad,90),(-w/2+rad,-h/2+rad,180),(w/2-rad,-h/2+rad,270)):
        for i in range(13):a=math.radians(a0+i*7.5);V.append(bm.verts.new((cx+rad*math.cos(a),cy+rad*math.sin(a),0)))
    f=bm.faces.new(V);uv=bm.loops.layers.uv.new('u')
    for l in f.loops:l[uv].uv=(l.vert.co.x/w+.5,l.vert.co.y/h+.5)
    bm.to_mesh(me);o=bpy.data.objects.new(n,me);col.objects.link(o);o.location=loc;M=mat(n,(0,0,0),.06);N=M.node_tree.nodes;L=M.node_tree.links;b=N['Principled BSDF'];b.inputs['Specular IOR Level'].default_value=.5
    if seq:
        i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(seq);i.interpolation='Cubic';i.extension='EXTEND'
        if '0000' in seq:i.image.source='SEQUENCE';i.image_user.frame_duration=5000;i.image_user.frame_start=1;i.image_user.frame_offset=-1;i.image_user.use_auto_refresh=True
        L.new(i.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=power
    me.materials.append(M);return o,M
def imp(a,names=None,res=None):
    with bpy.data.libraries.load(X+f'ph/{a}/{a}.blend') as (s,d):d.objects=[n for n in s.objects if not names or n in names]
    r=[]
    for o in d.objects:
        if o and o.type in('MESH','CURVE','EMPTY','ARMATURE'):
            if o.name.startswith(('wdg','Sphere')):continue
            col.objects.link(o);r.append(o)
    return r
def group(obs,loc,rz=0,sc=1):
    e=bpy.data.objects.new('g',None);col.objects.link(e)
    for o in obs:
        if not o.parent:o.parent=e
    e.location=loc;e.rotation_euler=(0,0,rz);e.scale=(sc,)*3;return e
def light(k,loc,tgt,en,c,size=.2,**kw):
    d=bpy.data.lights.new(k,k);d.energy=en;d.color=c
    if k=='AREA':d.size=size
    else:d.shadow_soft_size=size
    if k=='SPOT':d.spot_size=kw.get('a',1.2);d.spot_blend=.8
    o=bpy.data.objects.new(k,d);col.objects.link(o);o.location=loc
    if tgt:o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    return o
def ease(t):t=max(0,min(1,t));return t*t*(3-2*t)
def kf(o,path,pts,ix=-1):
    for f,v in pts:
        if ix<0:setattr(o,path,v)
        else:getattr(o,path)[ix]=v
        o.keyframe_insert(path,index=ix,frame=f)
def camera(path,look,lens,fst,focus):  # path/look/focus: f→değer ; her karede anahtar
    cd=bpy.data.cameras.new('k');cd.lens=lens;cd.sensor_width=36;cd.dof.use_dof=True;cd.dof.aperture_fstop=fst;cd.dof.aperture_blades=0;cd.clip_start=.01;o=bpy.data.objects.new('k',cd);col.objects.link(o);S.camera=o;o.rotation_mode='QUATERNION'
    for f in range(F0,F1+1,ST):
        h=Vector((noise.noise((f*.011,1,0)),noise.noise((f*.011,5,0)),noise.noise((f*.011,9,0))))*.0016 # elde çekim nefesi
        p=Vector(path(f))+h;l=Vector(look(f))+h*.6;o.location=p;o.rotation_quaternion=(l-p).to_track_quat('-Z','Y');cd.dof.focus_distance=(Vector(focus(f))-p).length
        o.keyframe_insert('location',frame=f);o.keyframe_insert('rotation_quaternion',frame=f);cd.dof.keyframe_insert('focus_distance',frame=f)
def lerp(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))
# ── oda ──
wood=tex('ceviz','american_walnut_veneer',1.15,math.pi/2,.25,.62)
t=slab('masa',1.7,.86,.035,.012,wood,.004,(0,.12,-.0175))
wm=mat('duvar',(.10,.095,.10),.9)
def plane(n,w,h,loc,rot,m):
    me=bpy.data.meshes.new(n);me.from_pydata([(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[],[(0,1,2,3)]);u=me.uv_layers.new();[setattr(u.data[i],'uv',v) for i,v in enumerate([(0,0),(1,0),(1,1),(0,1)])];o=bpy.data.objects.new(n,me);col.objects.link(o);o.location=loc;o.rotation_euler=rot;me.materials.append(m);return o
WY=.78 # pencere düzlemi
for w,h,x,z in((1.6,3,-1.5,1),(1.6,3,1.65,1),(4,.5,0,-.33),(4,1,0,1.75)):plane('d',w,h,(x,WY,z),(math.pi/2,0,0),wm)
fr=mat('cerceve',(.62,.6,.57),.45)
for x,w,z,h in((-.7,.05,.6,1.4),(.85,.05,.6,1.4),(.06,.035,.6,1.4)):b=slab('c',w,h,.05,.004,fr,.003,(x,WY-.01,z));b.rotation_euler=(math.pi/2,0,0)
b=slab('c',1.62,.05,.09,.004,fr,.003,(.07,WY-.03,-.06));b.rotation_euler=(math.pi/2,0,0)
G=mat('cam',(1,1,1),.0);n=G.node_tree.nodes['Principled BSDF'];n.inputs['Transmission Weight'].default_value=1;n.inputs['IOR'].default_value=1.0
# dışarısı: gerçek gece sokağı fotoğrafı, odak dışında
M=mat('gece',(0,0,0),1);N=M.node_tree.nodes;L=M.node_tree.links;i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(X+'disari.jpg');L.new(i.outputs[0],N['Principled BSDF'].inputs['Emission Color']);N['Principled BSDF'].inputs['Emission Strength'].default_value=.9
M.cycles.emission_sampling='NONE';plane('disari',6.4,3.6,(0.1,5.2,-.35),(math.pi/2,0,0),M)
# kar: pencerenin dışında, her tane kendi yolunda
random.seed(4);km=mat('kar',(.9,.93,1),.8);kb=km.node_tree.nodes['Principled BSDF'];kb.inputs['Emission Color'].default_value=(.75,.83,1,1);kb.inputs['Emission Strength'].default_value=.9
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1);fl=bpy.context.object.data;fl.materials.append(km);km.cycles.emission_sampling='NONE';col.objects.unlink(bpy.context.object) if bpy.context.object.name in col.objects else None
KR=[];KN=0 # kar 2B katmanda (kurgu.py) eklenir
for q in range(KN):
    o=bpy.data.objects.new('k',fl);col.objects.link(o);y=random.uniform(.95,3.6);o.scale=(random.uniform(.003,.0075),)*3;KR.append((o,random.uniform(-1.6,1.7)*(.5+y*.35),y,random.uniform(0,3),random.uniform(.22,.42),random.uniform(0,9)))
# lamba
if SH!='pasta':
    g=group(imp('desk_lamp_arm_01'),(-.56,.36,0),math.radians(-38),1.0)
W0=bpy.data.worlds.new('w');S.world=W0;W0.use_nodes=True;W0.node_tree.nodes['Background'].inputs[0].default_value=(.045,.06,.10,1);W0.node_tree.nodes['Background'].inputs[1].default_value=.55
light('AREA',(.1,.95,.8),(0,.1,0),9,(.45,.6,1),1.1) # pencereden soğuk ışık
def phone(loc,rot,seq,power):
    e=bpy.data.objects.new('tel',None);col.objects.link(e);body=slab('govde',.0745,.1605,.0080,.0125,mat('metal',(.035,.037,.042),.28,1),.0016,(0,0,.0040));gl=slab('on',.0722,.1582,.0006,.0114,mat('siyahcam',(.002,.002,.003),.04,0,Coat_Weight=1),.0002,(0,0,.0081));s,m=screen('ekran',.0694,.1502,.0092,seq,power,(0,0,.00845))
    bt=slab('tus',.0012,.02,.0024,.0005,mat('metal2',(.05,.05,.055),.3,1),.0003,(.0376,.02,.004))
    for o in(body,gl,s,bt):o.parent=e
    e.location=loc;e.rotation_euler=rot;return e,m
from bpy_extras.object_utils import world_to_camera_view as w2c
def nk(p):v=w2c(S,S.camera,Vector(p));return [v.x,1-v.y]
exec(open(X+'cekim_'+SH+'.py').read())
if os.environ.get('MASKE'): # sadece pencerenin dışı: saydam bırakılır, kar katmanı oraya konur
    bpy.data.objects.remove(bpy.data.objects['disari']);S.render.film_transparent=True;S.render.image_settings.color_mode='RGBA';C.max_bounces=0;C.use_denoising=False;C.use_adaptive_sampling=False
    S.view_layers[0].material_override=mat('siyah',(0,0,0),1);[bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type=='LIGHT'];del KR[:]
os.makedirs(OUT,exist_ok=True);KAM={}
for f in range(F0,F1+1,ST):
    p=f'{OUT}/{f:04d}.png'
    if os.path.exists(p) and not os.environ.get('IZ'):continue
    S.frame_set(f)
    for o,x,y,z,v,ph in KR:T=f/30;o.location=(x+.05*math.sin(T*.9+ph)+.03*T,y,2.2-((z+v*T)%3))
    if 'kare' in globals():kare(f)
    KAM[f]=iz(f) if 'iz' in globals() else 0;S.render.filepath=p
    if os.environ.get('IZ'):KAM[f]['dis']=[nk((x,5.2,z)) for x,z in((-3.1,1.45),(3.3,1.45),(3.3,-2.15),(-3.1,-2.15))];continue
    import time;t0=time.time();bpy.ops.render.render(write_still=True);print('KARE',f,round(time.time()-t0,1),flush=True)

import json
if any(KAM.values()):json.dump(KAM,open(OUT+'/iz.json','w'))
