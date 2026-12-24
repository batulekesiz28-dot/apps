exec(open(X+'cekim_pasta.py').read().split('def path')[0]);lp.data.energy=.25;light('AREA',(-.35,-.3,.7),(0.02,.1,.05),14,(1,.80,.58),.35)
def path(f):return(.06,-.14,.40)
def look(f):return(.02,.085,.05)
camera(path,look,34,5.6,lambda f:(.02,.05,.10));S.render.resolution_x=W;S.render.resolution_y=int(W*1.25)
