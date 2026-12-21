// Mosaico Vila · fim de partida como jogo: título da vila e selos. Tudo sai do estado final; nada muda nas regras.
// Selos da vila (coletivos) aparecem no telão e no celular. Selos pessoais só aparecem no celular da própria pessoa,
// porque dizem o que ela escolheu (as escolhas individuais nunca vão para o telão).
import { patrimonio, precisaLotes, VITORIA, COLAPSO } from "./regras.js";

const lista = (st) => Object.values(st.fams || {});
const mataFrac = (st) => (st.teto ? st.mata / st.teto : 0);
const giniFinal = (st) => st.historico?.at(-1)?.gini ?? 0;

// Título da vila: uma frase de efeito para a partida, do melhor caso para o pior.
export function tituloDaVila(st) {
  const g = giniFinal(st), m = mataFrac(st);
  if (st.vitoria && g < 0.15 && m >= 0.5) return { nome: "Vila Modelo", frase: "Meta batida, mata viva e ninguém muito atrás." };
  if (st.vitoria) return { nome: "Vila Unida", frase: "A meta foi batida. A vila ficou de pé." };
  if (m < COLAPSO) return { nome: "Vila Sem Sombra", frase: "A mata acabou e levou a renda junto." };
  if (g >= 0.25) return { nome: "Vila dos Desníveis", frase: "Algumas famílias ficaram muito à frente." };
  return { nome: "Vila em Obras", frase: "Quase lá. Faltou pouco para a meta." };
}

// Selos coletivos. "ganho" diz se a vila conquistou; o que não foi conquistado aparece apagado, como desafio para a próxima.
export function selosDaVila(st) {
  const fs = lista(st);
  if (!fs.length) return [];
  const todosComTeto = fs.every((f) => f.lotes >= precisaLotes(f));
  const pp = fs.map((f) => patrimonio(f, st.publico) / f.membros.length), media = pp.reduce((a, b) => a + b, 0) / pp.length;
  const pessoas = fs.reduce((a, f) => a + f.membros.length, 0) || 1;
  const medio = fs.reduce((a, f) => a + patrimonio(f, st.publico), 0) / pessoas;
  return [
    { id: "unida", icone: "trofeu", nome: "Vila unida", desc: "Bateu a meta da regra.", ganho: !!st.vitoria },
    { id: "verde", icone: "arvore-dourada", nome: "Vila verde", desc: "Terminou com a mata em 50% ou mais.", ganho: mataFrac(st) >= 0.5 },
    { id: "susto", icone: "toco", nome: "Susto superado", desc: "A mata caiu abaixo de 30% e voltou.", ganho: !!st.colapsouAlguma && !st.colapsou },
    { id: "praca", icone: "publico-3-academia", nome: "Cidade de verdade", desc: "O bem público chegou ao nível 3 ou mais.", ganho: (st.publico || 0) >= 3 },
    { id: "teto", icone: "moradia-cabana", nome: "Teto para todos", desc: "Nenhuma família terminou sem os lotes de que precisava.", ganho: todosComTeto },
    { id: "ninguem", icone: "grupos", nome: "Ninguém ficou para trás", desc: "A família mais pobre terminou com 70% da média ou mais.", ganho: Math.min(...pp) >= VITORIA.pobreSobreMedia * media },
    { id: "cofre", icone: "moeda", nome: "Cofre cheio", desc: `Patrimônio médio de ${VITORIA.patrimonioPorPessoa} por pessoa ou mais.`, ganho: medio >= VITORIA.patrimonioPorPessoa },
    { id: "voto", icone: "balanca", nome: "Mudou de rumo", desc: "A turma votou e trocou de regra no meio do caminho.", ganho: !!st.votoTrocou },
  ];
}

// Selos pessoais: só o celular da própria pessoa mostra.
export function selosDaPessoa(st, id) {
  const anos = Object.keys(st.props || {});
  const rep = anos.filter((a) => (st.props[a]?.[id]?.rep || 0) > 0 && !st.props[a][id].auto).length;
  const pub = anos.filter((a) => (st.props[a]?.[id]?.pub || 0) >= 20 && !st.props[a][id].auto).length;
  const respostas = [st.pequena?.votos?.[id], st.alvara?.votos?.[id]].filter((v) => v != null);
  const atalhos = respostas.filter(Boolean).length;
  const out = [];
  const e = estiloDaPessoa(st, id);
  if (st.marca?.[id]) out.push({ id: "marca", icone: "meta", nome: "Palavra cumprida", desc: `Sua marca era ${st.marca[id]}, e foi isso que você fez.`, ganho: e?.nome === st.marca[id] });
  out.push({ id: "plantou", icone: "arvore-redonda", nome: "Mão na terra", desc: "Propôs replantio em 3 anos ou mais.", ganho: rep >= 3 });
  out.push({ id: "pub", icone: "publico-1-praca", nome: "Pé na praça", desc: "Propôs 20% ou mais para o bem público em 3 anos ou mais.", ganho: pub >= 3 });
  if (respostas.length >= 2) out.push({ id: "reto", icone: "meta", nome: "Fora dos atalhos", desc: "Recusou os atalhos que apareceram.", ganho: atalhos === 0 });
  return out;
}

// Estilo de jogo da pessoa (só no celular dela): um apelido pelo que mais fez na vila. É brincadeira de jogo, não avaliação.
export function estiloDaPessoa(st, id) {
  const anos = Object.keys(st.props || {}).filter((a) => st.props[a]?.[id] && !st.props[a][id].auto);
  if (!anos.length) return null;
  const media = (c) => anos.reduce((a, k) => a + (st.props[k][id][c] || 0), 0) / anos.length;
  const rep = media("rep"), pub = media("pub"), car = media("car");
  const lances = Object.values(st.lances || {}).filter((l) => l?.[id]).length;
  const pontos = [
    ["Guardião da mata", "Você cuidou da mata: replantou e pensou na vila antes de pensar no caixa.", rep / 10],
    ["Construtor da praça", "Você pôs a mão no bolso para o bem público, e todo mundo ganhou com isso.", pub / 25],
    ["Lenhador de risco", "Você apostou na madeira. Rendeu para a família, mas a mata sentiu.", car / 2],
    ["Comerciante de lotes", "Você foi ao mercado e disputou lotes. Sabia o que queria.", lances / 2],
  ].sort((a, b) => b[2] - a[2]);
  return pontos[0][2] < 0.3 ? { nome: "Equilibrista", desc: "Você não foi para nenhum extremo: mexeu um pouco em tudo." } : { nome: pontos[0][0], desc: pontos[0][1] };
}

// "Na vida real": até 3 frases do dia a dia ligadas ao que aconteceu nesta vila. Sem nome de teoria, sem autor, sem data.
export function naVidaReal(st) {
  const L = [], g = giniFinal(st), m = mataFrac(st);
  if (st.colapsouAlguma || m < 0.3) L.push("Quando cada um tira só um pouquinho do que é de todos, acaba mais rápido do que parece. Pense na água da casa, na quadra, na fila do laboratório.");
  else L.push("Quando a turma combinou de cuidar do que é de todos, sobrou para todo mundo. Isso acontece em condomínio, em time e em grupo de trabalho.");
  if (g >= 0.2) L.push("Quem começa na frente tende a ficar mais na frente, porque o aluguel e os lotes juntam em poucas mãos. Na vida, regras diferentes dão resultados diferentes para os mesmos jogadores.");
  else L.push("Com as famílias mais perto umas das outras, a vila aguentou melhor os sustos. Quando muita gente fica para trás, o grupo inteiro paga.");
  L.push(st.votoTrocou ? "A turma mudou a regra no meio do caminho. Regra não é natureza: quem joga pode votar e trocar." : "A turma manteve a regra. Manter também é escolher, e dá para mudar na próxima votação.");
  return L;
}
