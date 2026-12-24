light('SPOT',(-.36,.30,.62),(-.12,.05,0),16,(1,.62,.32),.06,a=1.5)
tel,tm=phone((0.02,-.02,0),(0,0,math.radians(-14)),X+'ui_kilit.png',1.0)
c=imp('tea_set_01',['tea_set_01_cup_small_01','tea_set_01_saucer_circular_04'])
for o in c:o.location=(0,0,.004 if 'cup' in o.name else 0)
group(c,(.235,.16,0),math.radians(40),.95);cof=slab('kahve',.074,.074,.002,.036,mat('kahve',(.035,.016,.008),.08),.0003,(.235,.16,.053))
bk=imp('book_encyclopedia_set_01',['book_encyclopedia_set_01_book03','book_encyclopedia_set_01_book09'])
for k,o in enumerate(bk):o.location=(0,0,0);o.rotation_euler=(0,math.pi/2,0);e=group([o],(-.33 if k else -.335,.12,.024+.024*k),math.radians(16-9*k))
tb=tm.node_tree.nodes['Principled BSDF']
def path(f):t=ease((f-1)/250);return lerp((.15,-.60,.235),(.075,-.235,.235),t)
def look(f):t=ease((f-1)/250);return lerp((.0,.14,.055),(.015,-.012,0),t)
camera(path,look,42,2.2,lambda f:(.02,-.02,.008))

def iz(f):return {'tel':[nk(tel.matrix_world@Vector((x,y,.0085))) for x,y in((-.0347,.0751),(.0347,.0751),(.0347,-.0751),(-.0347,-.0751))],'pen':[nk((x,WY,z)) for x,z in((-.7,1.3),(.85,1.3),(.85,-.03),(-.7,-.03))]}
