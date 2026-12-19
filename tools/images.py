"""Pravi web verzije slika (webp, vise sirina) i racuna boju pozadine po ivicama slike.
Upotreba: python3 tools/images.py <folder sa originalima> public/img src/data/images.json"""
import os,json,sys
from statistics import median_high
from PIL import Image,ImageOps
from concurrent.futures import ProcessPoolExecutor
S,O,J=sys.argv[1:4]
W=[96,240,480,960,1600]
def side(px,t):
    v=[];miss=n=0
    for o in(1,2):
        for s in range(1,47):
            x={'left':o,'right':47-o}.get(t,s);y={'top':o,'bottom':47-o}.get(t,s)
            n+=1;p=px[x,y]
            if p[3]<200: miss+=1;continue
            v.append(p)
    if not v or miss/n>.3: return None
    m=[median_high([p[i] for p in v]) for i in range(3)]
    q=sum(max(abs(p[i]-m[i]) for i in range(3))<=28 for p in v)/len(v)
    return m,q,q>=.7
def pozadina(im):
    px=im.convert('RGBA').resize((48,48),Image.BILINEAR).load()
    a=[side(px,t) for t in('top','bottom','left','right')]
    if all(x is None for x in a): return None
    Z=([0,0,0],0,False);t,b,l,r=[x or Z for x in a]
    c,d,f=(t,b,'to bottom') if im.width/im.height>=.8 else (l,r,'to right')
    light=all(x[2] and .2126*x[0][0]+.7152*x[0][1]+.0722*x[0][2]>215 for x in(t,b,l,r))
    if not c[2] and not d[2]: return None
    g=lambda e:'rgb(%d,%d,%d)'%tuple(e[0])
    if c[2] and d[2] and max(abs(i-j) for i,j in zip(c[0],d[0]))<=48:
        return {'bg':f'linear-gradient({f},{g(c)} 0 50%,{g(d)} 50% 100%)','light':light}
    h=c if c[1]>=d[1] else d
    return {'bg':f'linear-gradient({g(h)},{g(h)})','light':light}
def one(n):
    try:
        im=ImageOps.exif_transpose(Image.open(os.path.join(S,n)));rg=im.convert('RGBA');al=rg.getextrema()[3][0]<250
        im=rg if al else im.convert('RGB');w,h=im.size;b=os.path.splitext(n)[0][-36:].strip('-_');out=[]
        for t in W:
            tw=min(t,w)
            if out and tw<out[-1]*1.15: break
            r=im if tw==w else im.resize((tw,max(1,round(h*tw/w))),Image.LANCZOS)
            r.save(os.path.join(O,f'{b}-{tw}.webp'),quality=82,method=4);out.append(tw)
            if t>=w: break
        return n,{'b':b,'w':out,'r':[w,h],**(pozadina(im) or {})}
    except Exception as x: return n,{'err':str(x)}
if __name__=='__main__':
    os.makedirs(O,exist_ok=True)
    with ProcessPoolExecutor() as p: R=dict(p.map(one,sorted(os.listdir(S)),chunksize=8))
    old=json.load(open(J)) if os.path.exists(J) else {}
    old.update({v.pop('b'):v for v in R.values() if 'err' not in v})
    json.dump(old,open(J,'w'),indent=0);print(len(R),'slika, greske:',[k for k,v in R.items() if 'err' in v])
