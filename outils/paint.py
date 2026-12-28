import numpy as np, json, math, time
from PIL import Image, ImageDraw
from scipy import ndimage as N
t0=time.time();X0,Y0,K=-80,-120,3.0;Z=np.load('/tmp/Z.npy');h,w=Z.shape;G=json.load(open('/tmp/geo.json'));B=json.load(open('/tmp/bois.json'));rng=np.random.default_rng(1870)
P=lambda l:[((a[0]-X0)*K,(a[1]-Y0)*K) for a in l]
def mask(polys):
    m=Image.new('L',(w,h));d=ImageDraw.Draw(m)
    for p in polys:
        if len(p)>2:d.polygon(P(p),fill=255)
    return np.asarray(m)/255.
g=lambda a,s:N.gaussian_filter(a.astype(np.float32),s)
fr=mask(G['fr']);nb=mask(G['nb']);land=np.maximum(fr,nb);land[:,2770:]=np.maximum(land[:,2770:],Z[:,2770:]>1);land[:,2500:]=np.maximum(land[:,2500:],(Z[:,2500:]>1)&(np.arange(h)[:,None]>1100));land[:, 2745:]=np.maximum(land[:,2745:],(Z[:,2745:]>1));land=g(land,.7);frs=g(fr,1.5)
def noise(s,o=4):
    a=np.zeros((h,w),np.float32);k=1
    for i in range(o):
        hh,ww=int(h/s)+3,int(w/s)+3;q=rng.normal(size=(hh,ww)).astype(np.float32);a+=k*N.zoom(q,(h/hh,w/ww),order=1)[:h,:w];k*=.55;s/=2.1
    return a/a.std()
Zp=np.maximum(Z,0);Zs=g(Zp,1.5);Zm=g(Zp,3.2)
# relief : deux lumières, pentes accentuées dans les plaines
dy,dx=np.gradient((Zs*.45+Zm*.55)/(1+Zs/650));ex=.062
def shade(az,alt):
    az=math.radians(az);alt=math.radians(alt);sl=np.arctan(np.hypot(dx,dy)*ex);as_=np.arctan2(dy,-dx);return np.sin(alt)*np.cos(sl)+np.cos(alt)*np.sin(sl)*np.cos(az-math.pi/2-as_)
def hs(lx,ly,lz):
    nx,ny,nz=-dx*ex,-dy*ex,1;n=np.sqrt(nx*nx+ny*ny+1);return (nx*lx+ny*ly+lz)/n
s1=hs(-.6,-.6,.53);s2=hs(-.95,.1,.3);sh=(s1-.53)*1.25+(s2-.3)*.35
low=Zm-g(Zs,16);sh=sh*.86+np.clip(low/110,-.3,.3)*.4 # vallées sombres, crêtes claires
# couleurs
def ramp(z,st):
    zs=[a for a,_ in st];return np.stack([np.interp(z,zs,[c[i] for _,c in st]) for i in range(3)],-1).astype(np.float32)
n1=noise(60);n2=noise(16);n3=noise(5,3)
C=ramp(Zs+n1*28+n2*10,[(0,(160,160,106)),(110,(172,166,110)),(220,(152,152,94)),(380,(128,134,80)),(650,(108,117,72)),(1000,(116,114,84)),(1500,(142,134,112)),(2100,(190,186,176)),(2800,(236,238,240))])
# mosaïque de champs : cellules de Voronoï très discrètes
m=26000;pt=np.stack([rng.uniform(0,h,m),rng.uniform(0,w,m)],1);seed=np.zeros((h,w),np.int32);seed[pt[:,0].astype(int),pt[:,1].astype(int)]=np.arange(1,m+1)
ind=N.distance_transform_edt(seed==0,return_distances=False,return_indices=True);cell=seed[ind[0],ind[1]];tone=rng.normal(size=m+2).astype(np.float32);hue=rng.normal(size=m+2).astype(np.float32);flat=np.clip(1-Zs/480,0,1)*np.clip(1-np.hypot(dx,dy)/14,0,1)
C+= (tone[cell]*6.5*flat)[...,None]*np.array([1,.95,.7]);C+=(hue[cell]*5*flat)[...,None]*np.array([1,-.1,-.8])
C+=(n3*2.6)[...,None]
# forêts : semis d'arbres ombrés
F=np.zeros((h,w),np.float32);yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
for la,lo,a,b in B:
    cx=((lo+2)*66.3-X0)*K;cy=((51.2-la)*100-Y0)*K;d=((xx-cx)/(a*K))**2+((yy-cy)/(b*K))**2;F=np.maximum(F,np.exp(-d*.9)*1.15)
F=np.maximum(F,np.clip((Zs-330)/420,0,.95)*np.clip((1700-Zs)/300,0,1));F+=n2*.17+n1*.12;dens=np.clip((F-.36)*3,0,1)
c0=np.array([78,88,50.]);C=C*(1-dens[...,None]*.62)+c0*dens[...,None]*.62
tr=Image.new('RGBA',(w,h));d=ImageDraw.Draw(tr);n=230000;ty=rng.integers(0,h,n);tx=rng.integers(0,w,n);ok=(rng.random(n)<dens[ty,tx]*.95)&(land[ty,tx]>.6);ty=ty[ok];tx=tx[ok];o=np.argsort(ty);cols=[(62,76,40),(72,86,46),(83,96,52),(56,68,38),(92,100,56)]
for y,x in zip(ty[o].tolist(),tx[o].tolist()):
    r=2.7+(x*7+y)%4*.45;d.ellipse((x-r+1.6,y-r+1.8,x+r+2.2,y+r+1.4),fill=(28,32,18,95));d.ellipse((x-r,y-r-1,x+r,y+r-1),fill=cols[(x*3+y)%5]+(255,));d.ellipse((x-r*.7,y-r*.9-1,x+r*.1,y-r*.1-1),fill=(138,146,82,150))
T=np.asarray(tr).astype(np.float32);a=T[...,3:]/255;C=C*(1-a)+T[...,:3]*a
# lumière
S=np.clip(sh,-.62,.55)[...,None];C=np.where(S<0,C*(1+S*1.25)+np.array([20,24,44])*(-S)*.45,C+(np.array([255,244,205])-C)*S*.85)
# hors de France : plus sourd
o=(1-frs)[...,None];lum=C.mean(-1,keepdims=True);C=C*(1-o)+(lum*.3+C*.7)*np.array([.93,.93,.93])*o
# mer
dist=N.distance_transform_edt(land<.5);sea=ramp(dist,[(0,(142,167,164)),(10,(112,146,150)),(45,(79,117,128)),(160,(55,90,105)),(420,(42,72,90))]);wv=np.sin(dist/ (3.2+dist/60)*2.1)*np.exp(-dist/36);sea+=(wv*9)[...,None]+(n2*2.4+n3*2.5)[...,None]
L=land[...,None];C=sea*(1-L)+C*L;edge=np.exp(-(N.distance_transform_edt(land>=.5)/2.2)**2)*(land>=.5);C=C*(1-edge[...,None]*.35)+np.array([232,218,172])*edge[...,None]*.35
# fleuves
SS=2;R=Image.new('L',(w*SS,h*SS));d=ImageDraw.Draw(R)
def curve(p):
    q=np.array(P(p))*SS;out=[]
    for i in range(len(q)-1):
        a,b=q[i],q[i+1];l=np.hypot(*(b-a));n=max(1,int(l/14));nn=np.array([-(b-a)[1],(b-a)[0]])/(l+1e-6)
        for k in range(n):t=k/n;out.append(tuple(a+(b-a)*t+nn*math.sin(t*math.pi*max(1,round(l/60)))*min(2.4,l*.05)*(1 if i%2 else -1)))
    return out+[tuple(q[-1])]
rv=[curve(p) for p in G['rv'] if len(p)>1]
for p in rv:d.line(p,fill=255,width=9,joint='curve')
bank=np.asarray(R.resize((w,h),Image.LANCZOS))/255.;R=Image.new('L',(w*SS,h*SS));d=ImageDraw.Draw(R)
for p in rv:d.line(p,fill=255,width=5,joint='curve')
riv=np.asarray(R.resize((w,h),Image.LANCZOS))/255.;C=C*(1-(bank*L[...,0]*.4)[...,None])+np.array([48,56,34])*(bank*L[...,0]*.4)[...,None];C=C*(1-(riv*L[...,0])[...,None])+np.array([104,144,156])*(riv*L[...,0])[...,None]
# brume et bords assombris
hz=np.clip((n1*.5+noise(150,3)*.6-1.1)*.18,0,.2)*(1-frs*.6);C=C*(1-hz[...,None])+np.array([226,222,206])*hz[...,None]
lu=np.clip((C@np.array([.3,.59,.11]))*1.04-14,0,255);lu=np.clip(128+(lu-128)*1.22,0,255)
sep=ramp(lu,[(0,(26,18,16)),(60,(66,46,34)),(110,(126,96,62)),(150,(182,146,96)),(195,(218,188,138)),(255,(246,232,204))])
C=C*(.2*L)+sep*(.8*L)+C*0*(1-L);dk=(1-frs)[...,None]*L;C=C*(1-dk*.16)
sea=ramp(dist,[(0,(214,214,200)),(6,(190,194,184)),(30,(178,186,182)),(120,(186,193,190)),(420,(160,170,174))])+(n2*3+n3*3)[...,None]
for q,a in ((3.5,.5),(7.5,.34),(12.5,.24),(18.5,.16),(26,.1)):sea=sea*(1-(np.exp(-((dist-q)/.9)**2)*a)[...,None])+np.array([70,66,60])*(np.exp(-((dist-q)/.9)**2)*a)[...,None]
C=C+sea*(1-L);ed=np.exp(-((N.distance_transform_edt(land>=.5)-1)/1.7)**2)*(land>=.5);C=C*(1-ed[...,None]*.75)+np.array([40,28,20])*ed[...,None]*.75
rb=(np.clip(N.gaussian_filter(riv,1.6)*2.2,0,1)*L[...,0])[...,None];C=C*(1-rb*.6)+np.array([44,32,24])*rb*.6;rr=(riv*L[...,0])[...,None];C=C*(1-rr)+np.array([204,208,196])*rr
C=np.clip(C,0,255).astype(np.uint8);im=Image.fromarray(C);im.save('/mnt/project-files/guerre-1870/carte.webp',quality=80,method=4);im.save('/tmp/carte.png',compress_level=1);im.resize((1470,1140),Image.LANCZOS).save('/tmp/m1.png');im.crop((1500,600,2500,1400)).save('/tmp/m2.png')
import os;print(os.path.getsize('/mnt/project-files/guerre-1870/carte.webp'),time.time()-t0)
