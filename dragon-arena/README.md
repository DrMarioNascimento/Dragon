# Dragon Arena

Jogo de tiro em primeira pessoa, três contra três, com três missões: Rescue, Zero e Domination. Em teste aberto na página da Dragon Games.

Esta pasta é a cópia completa e independente do jogo no repositório Dragon: não usa nenhum arquivo de fora dela. O laboratório continua no LAB-RA (`lab-ra/dragon-arena/`); o que for aprovado lá é copiado para cá.

- Jogar: `dragon-arena/` (dragongames.dev.br/dragon-arena/)
- Respostas do teste aberto: projeto Firebase `dragon-arena-dg` (Firestore, coleção `arenaRespostas`); a planilha fica na pasta `dragongames.dev.br` do Google Drive
- Regras: `docs/Dragon_Arena_GDD_v1.2.pdf` e `docs/GDD-1.3-PRIMEIRA-PESSOA.md` (o que mudou para a primeira pessoa)
- O que é provisório e precisa de arte: `docs/MODELOS-E-ICONES.md`
- Como a Casa da Costa virou arena: `docs/ARENA-CASA-DA-COSTA.md`
- Estado do trabalho: `docs/ANDAMENTO.md`
- Rodadas com as escalas e simulação de ponta a ponta: `docs/AVALIACAO-ESCALAS.md`

## O que há nesta versão

- Solo: você, dois aliados virtuais e três adversários virtuais.
- Cenário: A Casa da Costa (térreo, piso de cima e jardins).
- Equipes Fogo, Gelo e Água. Sempre uma contra a outra; o par muda a cada confronto.
- Treino de 60 s, ajustes de controle, mapa da equipe e sinais para os aliados.

## Pastas

| Pasta | Conteúdo |
|---|---|
| raiz | Página publicada: `index.html`, `estilo.css`, `game.js` e `assets/` |
| `fonte/src` | Código do jogo (simulação, missões, personagens virtuais, desenho, tela) |
| `fonte/tools` | Preparação da arena, partidas de teste sem tela e testes pela interface |
| `docs` | Documentos de projeto (não aparecem para o jogador) |

## Refazer o pacote

```
cd dragon-arena/fonte
npm install
sh build.sh                                   # gera ../game.js
node tools/build-map.mjs tools/casa.config.mjs  # refaz a arena a partir da maquete
node tools/nav-pack.mjs casa
node tools/stats.mjs n=12                     # partidas só com virtuais, por missão
```

Ao publicar uma mudança, troque `VER` em `fonte/src/config.js` e o `?v=` em `index.html`, e rode antes `node tools/fumaca.mjs` (três missões inteiras, sem tela).

© Studio Dragon Games · Criação e Desenvolvimento · Prof. Mário César Nascimento, PhD
