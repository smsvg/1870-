# Relief réel (tuiles terrarium), peint à la manière d'une carte illustrée du XIXe
import numpy as np, math, json, re, time
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as N
t0=time.time()
X0,Y0,W,H=-80,-120,980,760;K=3.0;w,h=int(W*K),int(H*K)
xs=range(125,137);ys=None
import os
T=[tuple(map(int,f[:-4].split('_'))) for f in os.listdir('.') if re.match(r'\d+_\d+\.png$',f)]
x0=min(t[0] for t in T);x1=max(t[0] for t in T);y0=min(t[1] for t in T);y1=max(t[1] for t in T)
D=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
for x,y in T:
    a=np.asarray(Image.open(f'{x}_{y}.png').convert('RGB')).astype(np.float32);D[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
X=(np.arange(w)+.5)/K+X0;Y=(np.arange(h)+.5)/K+Y0
lon=X/66.3-2;lat=51.2-Y/100
px=((lon+180)/360*256-x0)*256;r=np.radians(lat);py=((1-np.arcsinh(np.tan(r))/math.pi)/2*256-y0)*256
gy,gx=np.meshgrid(py,px,indexing='ij');Z=N.map_coordinates(D,[gy,gx],order=1,mode='nearest')
np.save('/tmp/Z.npy',Z.astype(np.float32));print(Z.shape,Z.min(),Z.max(),time.time()-t0)
