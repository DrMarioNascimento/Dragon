import sys
from PIL import Image, ImageChops
import numpy as np
rot=sys.argv[1]
for W in (844,568):
    a=Image.open(f'debug/arma-{rot}-{W}-a.png').convert('RGB'); b=Image.open(f'debug/arma-{rot}-{W}-b.png').convert('RGB')
    d=np.asarray(ImageChops.difference(a,b)).sum(axis=2)>40; h,w=d.shape
    ys,xs=np.nonzero(d); cx,cy=w/2,h/2
    dist=np.hypot(xs-cx,ys-cy).min() if len(xs) else 0
    faixa=d[int(h*0.3):int(h*0.7), int(w*0.3):int(w*0.7)].mean()*100
    print(f'{rot} {W}x{h}: ocupa {d.mean()*100:.1f}% da tela · do meio da tela (30-70%) cobre {faixa:.1f}% · ponto mais perto da mira a {dist:.0f}px · vai de x={xs.min()/w*100:.0f}% a {xs.max()/w*100:.0f}%, topo em y={ys.min()/h*100:.0f}%')
