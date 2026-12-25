"""Çekimde tarayıcı, içeriği yenilenen paneli bir-iki kare geç boyayabiliyor (panel boş görünür). Böyle kareleri en yakın dolu kareyle değiştirir.
python onar.py <kare klasörü> x0 y0 x1 y1   (panelin yeri, 0–1 oran)"""
import sys,glob,shutil,numpy as np
from PIL import Image
d,*o=sys.argv[1:];o=[float(x) for x in o];F=sorted(glob.glob(d+'/*.jpg'));V=[]
for f in F:
    im=Image.open(f);im.draft('L',(560,350));w,h=im.size;V.append(np.asarray(im.convert('L').crop((int(o[0]*w),int(o[1]*h),int(o[2]*w),int(o[3]*h))),float).std())
V=np.array(V);e=np.median(V)*.75;dolu=[i for i,v in enumerate(V) if v>=e];n=0
for i,v in enumerate(V):
    if v<e:j=min(dolu,key=lambda q:(abs(q-i),-q));shutil.copy(F[j],F[i]);n+=1;print(i,'←',j,round(v,1))
print(n,'kare onarıldı')
