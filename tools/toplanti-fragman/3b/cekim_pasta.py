# A[7]: 'mum' (sadece mum ışığı) | 'oda' (sadece oda ışığı) — kurguda birleşir, mum üflenince mum katmanı söner
KT=A[7] if len(A)>7 else ''
light('SPOT',(.42,.02,.55),(.02,.10,.05),11,(1,.66,.38),.08,a=1.1) if KT!='mum' else None
cake=imp('strawberry_chocolate_cake');group(cake,(.02,.10,.012),math.radians(25),.78)
bpy.context.view_layer.update();top=.012+.079*.78
pl=imp('carved_wooden_plate');group(pl,(.02,.10,0),0,1.0)
wx=mat('mum',(.93,.9,.84),.35,0,Subsurface_Weight=.6);wx.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value=(.02,.012,.006)
CX=(.02,.10)
MUM=[(0,0,.072)]
for x,y,h in MUM:
    slab('m',.0076,.0076,h,.0037,wx,.0008,(CX[0]+x,CX[1]+y,top+h/2-.012));slab('f',.0011,.0011,.008,.0005,mat('fitil',(.01,.008,.007),.9),.0002,(CX[0]+x,CX[1]+y,top+h-.012+.004))
FL=(CX[0],CX[1],top+.072-.012+.017)
lp=light('POINT',FL,None,.55,(1,.50,.18),.006);
tel,tm=phone((.205,-.075,0),(0,0,math.radians(18)),X+'ui_son.png',1.0)
c=imp('tea_set_01',['tea_set_01_cup_small_01','tea_set_01_saucer_circular_04'])
for o in c:o.location=(0,0,.004 if 'cup' in o.name else 0)
group(c,(-.235,.21,0),math.radians(-30),.95);slab('kahve',.074,.074,.002,.036,mat('kahve',(.035,.016,.008),.08),.0003,(-.235,.21,.053))
if KT=='mum':
    for o in S.objects:
        if o.type=='LIGHT' and o!=lp:o.hide_render=True
    W0.node_tree.nodes['Background'].inputs[1].default_value=0;M.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0;tm.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
if KT=='oda':lp.hide_render=True
def path(f):t=ease((f-1)/230);return lerp((.22,-.46,.20),(.13,-.40,.175),t)
def look(f):t=ease((f-1)/230);return lerp((.055,.06,.062),(.05,.07,.072),t)
camera(path,look,45,2.8,lambda f:(.02,.075,.09))
def iz(f):return {'alev':nk(FL),'alt':nk((FL[0],FL[1],FL[2]-.013)),'pen':[nk((x,WY,z)) for x,z in((-.7,1.3),(.85,1.3),(.85,-.03),(-.7,-.03))],'tel':[nk(tel.matrix_world@Vector((x,y,.0085))) for x,y in((-.0347,.0751),(.0347,.0751),(.0347,-.0751),(-.0347,-.0751))]}
