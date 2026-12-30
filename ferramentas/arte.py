import cv2, numpy as np
from PIL import Image
# desenho de quadrinho: chapa as cores, faz sombra em degraus e risca o contorno
def ink(gray, s=1.4, k=1.6, tau=.97, eps=.0, phi=90, fino=1):
    g=gray.astype(np.float32)/255; a=cv2.GaussianBlur(g,(0,0),s); b=cv2.GaussianBlur(g,(0,0),s*k); d=a-tau*b
    return np.where(d>eps,1,1+np.tanh(phi*(d-eps))).clip(0,1)
def chapado(bgr, n=5, it=4, sat=1.35):
    x=bgr.copy()
    for _ in range(it): x=cv2.bilateralFilter(x,9,28,9)
    hls=cv2.cvtColor(x,cv2.COLOR_BGR2HLS).astype(np.float32); L=hls[...,1]/255
    L=L*n; f=np.floor(L); r=L-f; r=1/(1+np.exp(-(r-.5)*16)); hls[...,1]=((f+r)/n*255).clip(0,255); hls[...,2]=(hls[...,2]*sat).clip(0,235)
    return cv2.cvtColor(hls.astype(np.uint8),cv2.COLOR_HLS2BGR)
def grade(bgr, sombra, luz, forca=.45):
    g=cv2.cvtColor(bgr,cv2.COLOR_BGR2GRAY).astype(np.float32)[...,None]/255
    s=np.array(sombra[::-1],np.float32); l=np.array(luz[::-1],np.float32); m=s*(1-g)+l*g
    return (bgr*(1-forca)+m*forca).clip(0,255).astype(np.uint8)
def curva(b,g=.8,c=1.15): y=(b.astype(np.float32)/255)**g; return (((y-.5)*c+.5).clip(0,1)*255).astype(np.uint8)
def fundo(ent,sai,sombra,luz,forca,g=.8,w=1600,q=74):
    a=cv2.imread(f'/tmp/{ent}.png')[:,:,:3]; a=curva(a,g); c=chapado(a,6); c=grade(c,sombra,luz,forca)
    e=ink(cv2.cvtColor(cv2.bilateralFilter(a,7,30,7),cv2.COLOR_BGR2GRAY),1.1); c=(c*(.25+.75*e[...,None])).astype(np.uint8)
    im=Image.fromarray(cv2.cvtColor(c,cv2.COLOR_BGR2RGB)); im.thumbnail((w,w)); im.save(f'/tmp/arte/{sai}.webp',quality=q,method=6); return im
def recorte(ent,sai,sombra,luz,forca,g=.75,lado=900,q=80):
    a=cv2.imread(f'/tmp/{ent}.png',-1); al=a[...,3]; ys,xs=np.where(al>40); m=14; y0,y1,x0,x1=max(0,ys.min()-m),ys.max()+m,max(0,xs.min()-m),xs.max()+m; a=a[y0:y1,x0:x1]; al=a[...,3]
    esc=lado/max(a.shape[:2]); 
    if esc<1: a=cv2.resize(a,None,fx=esc,fy=esc,interpolation=cv2.INTER_AREA)
    elif esc>1: a=cv2.resize(a,None,fx=esc,fy=esc,interpolation=cv2.INTER_CUBIC)
    al=a[...,3]; f=al.astype(np.float32)/255; rgb=a[...,:3].astype(np.float32); base=(rgb*f[...,None]+np.array([120,120,120])*(1-f[...,None])).clip(0,255).astype(np.uint8)
    b=curva(base,g,1.2); c=chapado(b,5,5,1.4); c=grade(c,sombra,luz,forca)
    e=ink(cv2.cvtColor(cv2.bilateralFilter(b,7,24,7),cv2.COLOR_BGR2GRAY),1.3); c=(c*(.08+.92*e[...,None])).astype(np.uint8)
    # contorno preto grosso em volta
    s=max(2,round(lado/260)); d=cv2.dilate(al,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*s+1,2*s+1))); d=cv2.GaussianBlur(d,(0,0),.8)
    k=np.zeros_like(c)+np.array([18,10,14],np.uint8); out=(c*f[...,None]+k*(1-f[...,None])).astype(np.uint8); out=np.dstack([out[...,::-1],np.maximum(d,al)])
    if ys.max()>=cv2.imread(f'/tmp/{ent}.png',-1).shape[0]-3: out=out[:out.shape[0]-m]
    im=Image.fromarray(out,'RGBA'); im.save(f'/tmp/arte/{sai}.webp',quality=q,method=6,alpha_quality=80); return im
