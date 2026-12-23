# python scripts/models/moon.py <out.webp>  (needs numpy and Pillow)
# The moon behind the footer, original, computed here: height field on a sphere cap, craters, one low sun. CPU only.
import sys
import numpy as np
from PIL import Image
rng=np.random.default_rng(11); W,H=2400,620; SS=1
# view: orthographic, looking slightly down on a sphere of radius R whose top is at (W/2, top)
R=2650.; top=70.
def vnoise(x,y,seed):
    xi=np.floor(x).astype(np.int64);yi=np.floor(y).astype(np.int64);fx=x-xi;fy=y-yi;fx=fx*fx*fx*(fx*(fx*6-15)+10);fy=fy*fy*fy*(fy*(fy*6-15)+10)
    def h(a,b):
        n=(a*374761393+b*668265263+seed*1274126177)&0xffffffff;n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&0xffff)/65535.
    return (h(xi,yi)*(1-fx)+h(xi+1,yi)*fx)*(1-fy)+(h(xi,yi+1)*(1-fx)+h(xi+1,yi+1)*fx)*fy
def fbm(x,y,o,seed,g=.5):
    v=0;a=1;t=0
    for k in range(o): v=v+a*vnoise(x*2**k,y*2**k,seed+k);t+=a;a*=g
    return v/t
yy,xx=np.mgrid[0:H,0:W].astype(np.float64)
X=xx-W/2; Yd=yy-top                 # screen offset from the crest
# point on the sphere seen from a camera tipped down by e
e=np.radians(20.)
# orthographic: screen up = cos e * y + sin e * (-z) ; solve sphere x^2+y^2+z^2=R^2 for the front hit
sup=R-Yd                            # screen height above centre
r2=X**2+sup**2; mask=r2<R*R
d=np.sqrt(np.maximum(0,R*R-r2))     # toward viewer
ny=(sup*np.cos(e)+d*np.sin(e))/R; nz=(-sup*np.sin(e)+d*np.cos(e))/R; nx=X/R
# surface coordinates in pixels along the ground
u=np.arcsin(np.clip(nx,-1,1))*R; v=np.arctan2(nz,ny)*R
def craters(u,v):
    h=np.zeros_like(u); alb=np.zeros_like(u)
    for n,lo,hi in [(26,70,190),(120,24,70),(620,8,24),(2600,3,8)]:
        cu=rng.uniform(u.min(),u.max(),n);cv=rng.uniform(v.min(),v.max(),n);cr=lo*(hi/lo)**(rng.random(n)**2.2)
        for a,b,r in zip(cu,cv,cr):
            if abs(a)<230 and r>30 and abs(b-np.median(v[mask]))<9e9 and b<420: continue   # keep the landing field clear of big holes
            du=u-a;dv=v-b;m=(np.abs(du)<r*2.4)&(np.abs(dv)<r*2.4)
            if not m.any(): continue
            q=np.sqrt(du[m]**2+dv[m]**2)/r*(1+.10*(vnoise(u[m]/r*2.2+a,v[m]/r*2.2+b,5)-.5))
            depth=.17*r if r<60 else .11*r
            bowl=np.where(q<1,(q**2-1)*depth,0); rim=.30*depth*np.exp(-((q-1.02)/.17)**2)+.10*depth*np.exp(-np.maximum(0,q-1)*2.3)*(q>=1)
            h[m]+=bowl+rim; alb[m]+=.10*np.exp(-np.maximum(0,q-1)*2.6)*(q>=.96)*(rng.random()<.35)
    return h,alb
h=(fbm(u/420,v/420,3,1)-.5)*46+(fbm(u/70,v/70,4,9)-.5)*13+(fbm(u/9,v/9,3,21)-.5)*2.6
ch,alb=craters(u,v); flat=np.exp(-(u/210)**2-((v-v[int(top+70),W//2])/230)**2); h=h*(1-.75*flat)+ch
# normals from the height field in surface coordinates (du,dv per pixel)
def grad(f,s):
    fy,fx=np.gradient(f);ux=np.gradient(u,axis=1);vy=np.gradient(v,axis=0);return fx/np.maximum(ux,.3),fy/np.where(np.abs(vy)<.3,.3,vy)
hu,hv=grad(h,1); 
sun=np.array([.84,.26,.40]);sun/=np.linalg.norm(sun)   # the beam comes from the upper right of the dock: one low key
tu=np.stack([ny*0+np.sqrt(np.maximum(0,1-nx**2)),-nx*ny/np.sqrt(np.maximum(1e-6,1-nx**2)),-nx*nz/np.sqrt(np.maximum(1e-6,1-nx**2))],-1)
N0=np.stack([nx,ny,nz],-1); tv=np.cross(tu,N0); tv=-tv
N=N0-hu[...,None]*tu-hv[...,None]*np.where((tv[...,2:3]>0),tv,-tv); N/=np.linalg.norm(N,axis=-1,keepdims=True)
lam=np.clip((N@sun),0,1)
# cast shadows: march toward the sun across the height field along screen x (the sun is almost level from the right)
sh=np.ones_like(h); slope=.50
for s in list(range(2,40,2))+list(range(40,190,8)):
    a=np.roll(h,-s,axis=1); a[:,-s:]=-1e9
    sh=np.minimum(sh,np.clip(1-(a-h-s*slope)/2.2,0,1))
ao=np.clip(1+ (h-0)*0,0,1)
from PIL import ImageFilter
def blur(f,r): 
    lo,hi=f.min(),f.max(); im=Image.fromarray(((f-lo)/(hi-lo)*65535).astype(np.int32).astype(np.float32)); 
    k=np.exp(-np.arange(-3*r,3*r+1)**2/(2*r*r));k/=k.sum(); g=np.apply_along_axis(lambda m:np.convolve(m,k,'same'),1,f); return np.apply_along_axis(lambda m:np.convolve(m,k,'same'),0,g)
ao=np.clip(1+(h-blur(h,9))*.05,.55,1.12)
# regolith: no gloss, slightly brighter at full light; grain; dark seas
alb0=.40+.20*(fbm(u/260,v/260,4,33)-.5)+alb+.05*(rng.random(h.shape)-.5)+.10*(fbm(u/3.2,v/3.2,2,40)-.5)
key=np.array([1.,.96,1.05]);fill=np.array([.30,.27,.52])
L=(lam**.85*sh)[...,None]*key*1.45+(ao*(.055+.05*np.clip(N[...,1],0,1)))[...,None]*fill*1.6
# pool of warm-white light around the dock
c=L*alb0[...,None]
rimlight=np.exp(-np.maximum(0,np.sqrt(np.maximum(0,R*R-r2)))/520.)[...,None]*np.array([.30,.24,.55])*.10*(ao[...,None]); c=c+rimlight
# the small world turns away from the light: a soft night side on the left
day=np.clip((u+760)/1150,0,1);day=day*day*(3-2*day);c=c*(.10+.90*day)[...,None]*np.array([.93,.90,1.06])
c=1-np.exp(-c*1.12)
# quiet and dark where the footer text stands
fade=np.clip((yy-300)/220,0,1); c=c*(1-.80*(fade*fade*(3-2*fade)))[...,None]
c=np.clip(c,0,1)**(1/2.2)
edge=np.clip((R-np.sqrt(r2))/1.6+.5,0,1)
side=np.clip(np.minimum(xx,W-1-xx)/260,0,1); side=side*side*(3-2*side)
A=edge*(.0+1.*side)
im=Image.fromarray((np.dstack([c,A])*255+.5).astype(np.uint8),'RGBA'); im.save(sys.argv[1],quality=74,method=6)
