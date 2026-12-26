# Gera a roupa tática do personagem pintando a textura por região do corpo (posição de cada ponto da malha em repouso).
# Saídas: site/assets/agente-tatico.webp (cores neutras) e site/assets/agente-equipe.webp (onde entra a cor da equipe).
import json, numpy as np
from PIL import Image, ImageFilter
R = '/home/claude/dragon-arena/'
d = json.load(open(R + 'debug/malha.json')); P = np.array(d['P'], dtype=np.float64).reshape(-1, 3); U = np.array(d['U'], dtype=np.float64).reshape(-1, 2); I = np.array(d['I']).reshape(-1, 3)
orig = np.asarray(Image.open(R + 'debug/agente-cor.png').convert('RGB')).astype(np.float64); T = 1024
pos = np.zeros((T, T, 3)); cob = np.zeros((T, T), bool)
uv = U * (T - 1)
for tri in I:
    a, b, c = uv[tri]; pa, pb, pc = P[tri]
    x0, x1 = int(np.floor(min(a[0], b[0], c[0]))) - 1, int(np.ceil(max(a[0], b[0], c[0]))) + 1; y0, y1 = int(np.floor(min(a[1], b[1], c[1]))) - 1, int(np.ceil(max(a[1], b[1], c[1]))) + 1
    x0, y0, x1, y1 = max(0, x0), max(0, y0), min(T - 1, x1), min(T - 1, y1)
    if x1 < x0 or y1 < y0: continue
    xs, ys = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if abs(den) < 1e-12: continue
    w0 = ((b[1] - c[1]) * (xs - c[0]) + (c[0] - b[0]) * (ys - c[1])) / den; w1 = ((c[1] - a[1]) * (xs - c[0]) + (a[0] - c[0]) * (ys - c[1])) / den; w2 = 1 - w0 - w1
    m = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)   # folga pequena para cobrir a borda da ilha
    if not m.any(): continue
    pp = w0[..., None] * pa + w1[..., None] * pb + w2[..., None] * pc
    pos[ys[m], xs[m]] = pp[m]; cob[ys[m], xs[m]] = True
x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]; ax = np.abs(x)
rng = np.random.default_rng(7); ruido = rng.normal(0, 1, (T, T)); ruido = np.asarray(Image.fromarray(((ruido * 30) + 128).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float64) / 128 - 1
out = orig.copy(); eq = np.zeros((T, T))
def pinta(m, cor, var=0.10):
    out[m] = np.array(cor, dtype=np.float64) * (1 + ruido[m][:, None] * var)
# o braço desce em diagonal: mede ao longo do braço (0 no ombro, 1 no pulso)
ombro = np.array([0.19, 1.32]); pulso = np.array([0.60, 1.172]); eixo = pulso - ombro; L = np.linalg.norm(eixo); eixo /= L
tb = ((ax - ombro[0]) * eixo[0] + (y - ombro[1]) * eixo[1]) / L
braco = cob & (ax >= 0.205) & (y > 1.05)
cabeca = cob & (y >= 1.425) & (ax < 0.205)
tronco = cob & ~braco & ~cabeca & (y >= 0.96)
cinto = cob & ~braco & (y >= 0.895) & (y < 0.96)
perna = cob & ~braco & (y >= 0.185) & (y < 0.895)
bota = cob & ~braco & (y < 0.185)
CAMISA = (62, 70, 60); CALCA = (58, 64, 58); COLETE = (36, 40, 46); PRETO = (24, 25, 28); COURO = (52, 44, 36); CINZA = (150, 156, 166)
pinta(tronco, CAMISA); pinta(braco, CAMISA); pinta(perna, CALCA); pinta(cinto, PRETO, 0.05); pinta(bota, (30, 28, 27), 0.08)
pinta(bota & (y < 0.03), (16, 16, 17), 0.03)                                   # sola
pinta(bota & (y > 0.155), (20, 20, 22), 0.04)                                 # cano da bota
# calça: bolso cargo na coxa, joelheira, costura
pinta(perna & (y > 0.60) & (y < 0.74) & (ax > 0.145), (54, 60, 54), 0.08)
pinta(perna & (y > 0.735) & (y < 0.75) & (ax > 0.145), (38, 42, 38), 0.03)
pinta(perna & (y > 0.435) & (y < 0.575) & (z > -0.035), PRETO, 0.07)
pinta(perna & (y > 0.49) & (y < 0.52) & (z > 0.0), (48, 50, 55), 0.04)
# colete: placa, faixas horizontais (molle), bolsos, alças
col = tronco & (y > 1.015) & (y < 1.365) & (ax < 0.185)
pinta(col, COLETE, 0.07)
faixa = col & (((y - 1.02) % 0.052) < 0.014) & (y < 1.19)
pinta(faixa, (50, 55, 62), 0.05)
alca = tronco & (y >= 1.33) & (ax > 0.07) & (ax < 0.15); pinta(alca, COLETE, 0.06)
for cx in (-0.095, 0.0, 0.095):                                               # três bolsos de carregador na frente
    b = col & (z > 0.02) & (np.abs(x - cx) < 0.04) & (y > 1.035) & (y < 1.15); pinta(b, (28, 31, 36), 0.05)
    pinta(b & (y > 1.118), (58, 62, 70), 0.04)
# faixa da equipe: peito, costas e braçadeira
peito = col & (y > 1.215) & (y < 1.325) & (ax < 0.105)
eq[peito] = 1; pinta(peito, CINZA, 0.05)
pinta(col & (y > 1.205) & (y < 1.335) & (ax < 0.115) & ~peito, (16, 17, 19), 0.02)   # moldura
bracadeira = braco & (tb > 0.17) & (tb < 0.36); eq[bracadeira] = 1; pinta(bracadeira, CINZA, 0.05)
pinta(braco & (((tb > 0.155) & (tb <= 0.17)) | ((tb >= 0.36) & (tb < 0.375))), (16, 17, 19), 0.02)
pinta(braco & (tb > 0.50) & (tb < 0.66), (44, 48, 46), 0.06)                   # cotoveleira
luva = braco & (tb >= 0.93); pinta(luva, PRETO, 0.08)
pinta(braco & (tb >= 0.90) & (tb < 0.93), (60, 62, 66), 0.03)                 # punho da luva
# gola: o que era camiseta azul na base do pescoço vira gola escura
ro, go, bo = orig[..., 0], orig[..., 1], orig[..., 2]
pinta(cabeca & (y < 1.50) & (bo > ro + 12), (40, 44, 42), 0.05)
# gola alta escura no pescoço
pinta(cob & (y >= 1.385) & (y < 1.425) & (ax < 0.12), (40, 44, 42), 0.05)
out = out.clip(0, 255)
# preenche o entorno das ilhas com a cor mais próxima (evita linha clara nas emendas)
img = Image.fromarray(out.astype(np.uint8)); msk = Image.fromarray((cob * 255).astype(np.uint8)); eqi = Image.fromarray((eq * 255).astype(np.uint8))
arr = np.asarray(img).astype(np.float64); c = cob.copy(); e = eq.copy()
for _ in range(6):
    novo = np.zeros_like(arr); n = np.zeros((T, T)); ne = np.zeros((T, T))
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        s = np.roll(np.roll(arr, dy, 0), dx, 1); sc = np.roll(np.roll(c, dy, 0), dx, 1); se = np.roll(np.roll(e, dy, 0), dx, 1)
        novo += s * sc[..., None]; n += sc; ne += se * sc
    f = (~c) & (n > 0); arr[f] = novo[f] / n[f][:, None]; e[f] = (ne[f] / n[f] > 0.5); c = c | f
Image.fromarray(arr.clip(0, 255).astype(np.uint8)).save(R + 'site/assets/agente-tatico.webp', quality=88, method=6)
Image.fromarray((e * 255).astype(np.uint8)).save(R + 'site/assets/agente-equipe.webp', quality=80, method=6)
print('coberto', cob.mean().round(3), 'equipe', eq.mean().round(4))
