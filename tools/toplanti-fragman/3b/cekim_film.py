KT=A[7] if len(A)>7 else ''
light('SPOT',(-.36,.30,.62),(-.12,.02,0),12,(1,.62,.32),.06,a=1.5)
alu=mat('alu',(.30,.31,.33),.32,1);tus=mat('tus',(.012,.012,.014),.5);siyah=mat('kenar',(.004,.004,.005),.12)
LW,LH=.312,.215;e=bpy.data.objects.new('lap',None);col.objects.link(e);P=[slab('alt',LW,LH,.0095,.010,alu,.002,(0,0,.0048))]
P.append(slab('yuva',.276,.104,.0004,.004,mat('yuva',(.02,.02,.022),.6),.0001,(0,.040,.0096)))
for r in range(6):
    n=[14,14,14,13,12,9][r];X0=-.134;w=.268
    ws=[1]*n
    if r==5:ws=[1,1,1,1.2,5.4,1.2,1,1,1]
    if r in(2,3,4):ws[0]=1.6;ws[-1]=1.7
    if r==1:ws[-1]=1.6
    tot=sum(ws);x=X0
    for k in ws:kw=w*k/tot;P.append(slab('k',kw-.0026,(.0095 if r==0 else .0148),.0016,.0014,tus,.0004,(x+kw/2,.0855-r*.0172+(0.002 if r==0 else 0),.0102)));x+=kw
P.append(slab('pad',.118,.070,.0004,.005,mat('pad',(.26,.27,.29),.25,1),.0001,(0,-.063,.0096)))
lid=bpy.data.objects.new('kapak',None);col.objects.link(lid);lid.location=(0,.106,.0085);lid.rotation_euler=(math.radians(90-17),0,0)
Q=[slab('kap',LW,LH,.0048,.010,alu,.0016,(0,LH/2+.001,-.003)),slab('cerceve',LW-.003,LH-.003,.0006,.0088,siyah,.0002,(0,LH/2+.001,-.0004))]
EW,EH=.2985,.2985*9/16;EY=.0135+EH/2
s,sm=screen('ekran',EW,EH,.004,X+'ui_film_yumusak.png',1.25,(0,EY,.0001));Q.append(s)
for o in P:o.parent=e
for o in Q:o.parent=lid
lid.parent=e;e.location=(-.02,.10,0);e.rotation_euler=(0,0,math.radians(9))
tel,tm=phone((.235,-.03,0),(0,0,math.radians(-22)),None,0)
c=imp('tea_set_01',['tea_set_01_cup_small_01','tea_set_01_saucer_circular_04'])
for o in c:o.location=(0,0,.004 if 'cup' in o.name else 0)
group(c,(-.30,.02,0),math.radians(120),.95);slab('kahve',.074,.074,.002,.036,mat('kahve',(.035,.016,.008),.08),.0003,(-.30,.02,.053))
def path(f):t=ease((f-1)/190);return lerp((.17,-.50,.27),(.085,-.33,.215),t)
def look(f):t=ease((f-1)/190);return lerp((-.01,.12,.075),(-.02,.16,.098),t)
camera(path,look,38,2.8,lambda f:(-.02,.20,.10))
def iz(f):
    bpy.context.view_layer.update();m=s.matrix_world
    return {'ekran':[nk(m@Vector((x*EW/2,y*EH/2,0))) for x,y in((-1,1),(1,1),(1,-1),(-1,-1))],'pen':[nk((x,WY,z)) for x,z in((-.7,1.3),(.85,1.3),(.85,-.03),(-.7,-.03))]}
