import sys,json
t=sys.stdin.read()
try:
  R=json.loads(t.strip().split('\n')[-1]); print(R['tela'],R['modo'],'nota',R['nota'],'menor letra',R.get('menorLetra'),R.get('ondeLetra'))
  for k,v in R['itens'].items():
    if not v['ok'] or '-v' in sys.argv: print(' ',k,'OK ' if v['ok'] else 'FALHA',v['obs'][:300])
  for m in R['medidas']:
    if m['peq'] or m['foraT'] or m['sobre'] or m['cobre'] or m['rolagemLateral']: print('  ',m['nome'],'peq',m['peq'],'fora',m['foraT'],'sobre',m['sobre'],'cobre',m['cobre'])
except Exception as e: print('ERRO',t[-1200:])
