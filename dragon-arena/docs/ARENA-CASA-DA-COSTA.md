# A Casa da Costa como arena

Documento de projeto. A maquete original não foi alterada. A arena é gerada dela por `fonte/tools/build-map.mjs` com `fonte/tools/casa.config.mjs`.

## Medidas

| | Maquete | Arena |
|---|---|---|
| Triângulos | 47.730 | 45.574 |
| Peças desenhadas | 3.206 | 76 |
| Arquivo | 6,5 MB | 2,4 MB |
| Malha de navegação | — | 31.697 pontos a cada 0,25 m |

A casa tem cerca de 24 × 26 m; o terreno, 50 × 55 m. A escala já era a real.

## O que foi adaptado

1. Portas: 28 folhas e maçanetas retiradas; cada porta virou vão livre. Grades dos dois portões do pátio retiradas.
2. Escada principal: os degraus são pranchas soltas. Entrou uma rampa só na colisão, por cima de cada lance. O corrimão e os balaústres saíram, porque fechavam a entrada lateral dos primeiros degraus.
3. Topo da escada: a mesinha do telefone vermelho ficava no último degrau. Saiu da arena.
4. Piso de cima: o patamar da escada não tinha saída. Foram abertos dois vãos de porta (parede da galeria e parede entre os quartos norte e oeste) e retirada uma guarda do vazio.
5. Quartos norte e oeste: a cama tapava a porta. Cama e mesa de cabeceira mudaram de lugar.
6. Soleiras sem laje (frestas de até 1 m entre lajes): ligadas na navegação e fechadas com remendo invisível na colisão.
7. Porão: fora da arena. O terreno atravessa o volume do porão na maquete. O alçapão ganhou uma tampa.
8. Passagem oculta: fora da arena (tem trechos com 0,85 m de altura).
9. Folhagem e objetos menores que 0,25 m não bloqueiam movimento nem tiro. Vidro bloqueia tiro, mas não a visão dos virtuais.

## Bases, portais e setores

Bases em diagonal (canto noroeste e canto sudeste), fora da área pontuável. O tempo até o piso de cima é igual para as duas: 16,8 s até os Quartos do sul e 15,5 s até os Quartos do oeste.

| Setor | Peso |
|---|---|
| Jardim interno | 12% |
| Ala oeste | 8% |
| Ala leste (com cozinha) | 5% |
| Vestíbulo | 9% |
| Salas | 11% |
| Quartos do sul | 13% |
| Quartos do oeste | 9% |
| Jardim oeste | 14% |
| Jardim leste | 19% |

Pesos pela área caminhável, somando 100%.

## Conferido

- 3 alturas ligadas por caminho: jardins, térreo e piso de cima.
- 15 partidas só com virtuais (5 por missão): 24 destravamentos em 2.871 s, a maioria no alpendre oeste.
- 140 partidas de Domination com as bases alternadas: 58 a 82 entre as duas equipes.

## Limites conhecidos

- A maquete foi feita para ser vista de cima. De dentro, várias salas têm pouco detalhe.
- No alpendre oeste um virtual ainda trava ao descer pela ponta sul e é reposicionado.
- O sótão da ala leste aparece, mas não é acessível.
