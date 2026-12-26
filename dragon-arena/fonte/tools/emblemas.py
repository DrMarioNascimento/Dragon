import cv2, numpy as np, subprocess, os, sys
from PIL import Image
U='/mnt/user-data/uploads/'
def alpha(bgr, interno=False):
    b=bgr.astype(np.int16); mx=b.max(2); mn=b.min(2)
    cand=((mx-mn)<16)&(mx>178)                      # quadriculado claro e sem cor
    h,w=cand.shape; m=np.zeros((h+2,w+2),np.uint8); c=cand.astype(np.uint8)*255; seen=np.zeros((h,w),np.uint8)
    n,lab=cv2.connectedComponents(c,connectivity=4)
    borda=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(borda))
    if interno:  # quadriculado preso dentro do aro: sai também
        st=cv2.connectedComponentsWithStats(c,connectivity=4)[2]
        for i in range(1,n):
            if i in borda: continue
            if st[i,cv2.CC_STAT_AREA] > 0.0012*h*w: bg|=(lab==i)
    a=np.where(bg,0,255).astype(np.uint8)
    a=cv2.erode(a,np.ones((3,3),np.uint8),iterations=1); a=cv2.GaussianBlur(a,(0,0),0.9)
    return a
def recorta(bgr,a,pad=6):
    ys,xs=np.where(a>20); y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max(); return max(0,y0-pad),min(a.shape[0],y1+pad),max(0,x0-pad),min(a.shape[1],x1+pad)
def fundo(q):  # disco azul-noite atrás do dragão, onde a arte veio vazada
    s=q.shape[0]; d=np.zeros((s,s,4),np.uint8); cv2.circle(d,(s//2,int(s*0.47)),int(s*0.40),(58,28,8,255),-1,cv2.LINE_AA); cv2.circle(d,(s//2,int(s*0.40)),int(s*0.26),(96,52,16,255),-1,cv2.LINE_AA); d[:,:,:3]=cv2.GaussianBlur(d[:,:,:3],(0,0),s*0.05)
    af=q[:,:,3:4].astype(np.float32)/255; out=d.astype(np.float32); out[:,:,:3]=q[:,:,:3]*af+d[:,:,:3]*(1-af); out[:,:,3:4]=np.maximum(q[:,:,3:4],d[:,:,3:4]); return out.astype(np.uint8)
fotos={'agua':'58298a8e-image.jpg','fogo':'c53a10db-image.jpg','gelo':'6dc5be92-image.jpg'}
videos={'gelo':'698d35d2-mCBkS.mp4','fogo':'c2c45a03-ARjtH.mp4','agua':'bb1d5a49-ueTaW.mp4'}
for k,f in fotos.items():
    im=cv2.imread(U+f); a=alpha(im, k=='agua'); y0,y1,x0,x1=recorta(im,a); im=im[y0:y1,x0:x1]; a=a[y0:y1,x0:x1]
    s=max(im.shape[:2]); q=np.zeros((s,s,4),np.uint8); oy=(s-im.shape[0])//2; ox=(s-im.shape[1])//2; q[oy:oy+im.shape[0],ox:ox+im.shape[1],:3]=im; q[oy:oy+im.shape[0],ox:ox+im.shape[1],3]=a
    if k=='agua': q=fundo(q)
    for size,name in ((640,''),(160,'-p')):
        r=cv2.resize(q,(size,size),interpolation=cv2.INTER_AREA); Image.fromarray(cv2.cvtColor(r,cv2.COLOR_BGRA2RGBA)).save(f'../assets/equipes/{k}{name}.webp',quality=88,method=5)
    print(k,'foto',q.shape)
for k,f in videos.items():
    d=f'tmp/{k}'; os.makedirs(d,exist_ok=True); subprocess.run(['ffmpeg','-v','error','-y','-i',U+f,'-map','0:v:0','-vf','fps=12',f'{d}/%03d.png'],check=True)
    fr=sorted(os.listdir(d)); out=[]; box=None
    for n in fr:
        im=cv2.imread(f'{d}/{n}'); a=alpha(im, k=='agua')
        if box is None: box=recorta(im,a,8)
        y0,y1,x0,x1=box; rgba=np.dstack([cv2.cvtColor(im[y0:y1,x0:x1],cv2.COLOR_BGR2RGB),a[y0:y1,x0:x1]]); s=max(rgba.shape[:2]); q=np.zeros((s,s,4),np.uint8); oy=(s-rgba.shape[0])//2; ox=(s-rgba.shape[1])//2; q[oy:oy+rgba.shape[0],ox:ox+rgba.shape[1]]=rgba
        if k=='agua': q=cv2.cvtColor(fundo(cv2.cvtColor(q,cv2.COLOR_RGBA2BGRA)),cv2.COLOR_BGRA2RGBA)
        out.append(Image.fromarray(cv2.resize(q,(300,300),interpolation=cv2.INTER_AREA)))
    out[0].save(f'../assets/equipes/{k}-anim.webp',save_all=True,append_images=out[1:],duration=83,loop=0,quality=62,method=4)
    print(k,'animação',len(out),'quadros',os.path.getsize(f'../assets/equipes/{k}-anim.webp')//1024,'KB')
