from PIL import Image, ImageChops, ImageDraw
import numpy as np
T=['fuzil','compacta','carabina','estelar']
for t in T:
    a=Image.open(f'debug/arma-{t}-844-a.png').convert('RGB'); b=Image.open(f'debug/arma-{t}-844-b.png').convert('RGB')
    d=np.asarray(ImageChops.difference(a,b)).sum(axis=2)>40; h,w=d.shape; ys,xs=np.nonzero(d)
    print(f'{t}: ocupa {d.mean()*100:.1f}% · miolo {d[int(h*.3):int(h*.7),int(w*.3):int(w*.7)].mean()*100:.1f}% · mais perto da mira {np.hypot(xs-w/2,ys-h/2).min():.0f}px · x {xs.min()/w*100:.0f}-{xs.max()/w*100:.0f}% · topo y {ys.min()/h*100:.0f}%')
W=Image.new('RGB',(1500,4*250),(24,34,60))
for i,t in enumerate(T):
    pf=Image.open(f'debug/arma-{t}-perfil.png').convert('RGBA'); W.paste(pf.resize((600,250)),(0,i*250),pf.resize((600,250)))
    a=Image.open(f'debug/arma-{t}-844-a.png').convert('RGB').crop((344,160,844,390)).resize((543,250)); W.paste(a,(600,i*250))
    j=Image.open(f'debug/armaj-{t}.png').convert('RGB').resize((357,165)); W.paste(j,(1143,i*250+42))
W.save('debug/armas-folha.png')
