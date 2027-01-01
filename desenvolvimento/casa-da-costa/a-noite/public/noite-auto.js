/* MOSAICO — A Casa da Costa · A NOITE
   Edição Técnica Consolidada (02/09/2026), §13 a §20.

   A reunião de fechamento passou a gastar o banco modular que mora em
   v1/casos/casa-da-costa.json: F01–F36 com função declarada, hipóteses
   concorrentes H1–H10, relações R1–R10 e proteção de fechamento por terços.

   O que mudou de verdade, e por quê:

   1. O dossiê deixou de ser sorteio uniforme. "Incorporar fragmento" pegava
      qualquer um dos dezoito, então a mesa podia receber contrato, hidrômetro
      e xícaras nos três primeiros toques e fechar a contagem antes de existir
      discussão. Agora a seleção é por função e por pergunta (§20), e a ordem
      obedece aos terços: nenhuma pista de fechamento no primeiro, no máximo
      duas no segundo (§18).

   2. O dossiê cresce pelas ATIVIDADES, não por um botão. O segundo terço abre
      quando a mesa executa uma atividade sensorial; o terceiro, quando executa
      todas. Fragmento que ninguém foi buscar não entra por outra porta — é o
      que faz o gesto custar alguma coisa.

   3. Relação só aparece quando as peças dela estão em mesa, e hipótese que a
      evidência contraria aparece riscada. Antes as relações eram um texto
      solto exibido por contagem (n/2), o que descrevia a conclusão sem que a
      mesa tivesse as peças.

   O banco é fonte única. Se o JSON vier velho, sem `fragmentos`, a lista
   embutida abaixo mantém a página em pé — mas ela é rede de segurança, não
   segunda verdade.

   CUIDADO AO PUBLICAR: este arquivo é escrito à mão e mora em v2/, que o
   `npm run publicar` APAGA INTEIRO antes de copiar o build. Ele já foi perdido
   assim uma vez. Se sumir, está no git. */
(function(){
"use strict";
const ORDEM=["sete","cinco","apagao","nome","corpo","perceber"];
const CHAVE_ROT="mosaico_casa_ultima_partida_noite";
const CHAVE_ESTADO="mosaico_noite_costa_ata_v2";


const MODULOS={sete:["janela","escuro","sala"],cinco:["vidro","escuro"],apagao:["sala","escuro","janela"],nome:["vidro","escuro"],corpo:["vidro","sala","janela"],perceber:["escuro","vidro"]};
const MODINFO={
 janela:{titulo:"A Janela do Norte",file:"modulos/janela-do-norte.html",desc:"A sombra permanece, mas sua função muda: presença, não entrada."},
 sala:{titulo:"A Sala às Escuras",file:"modulos/sala-as-escuras.html",desc:"Compare o relógio, a respiração e a volta da luz entre 21h29 e 21h31."},
 vidro:{titulo:"O Vidro Embaçado",file:"modulos/vidro-embacado.html",desc:"Procure sinais de uso continuado numa casa que deveria estar vazia."},
 escuro:{titulo:"O Mapa do Escuro",file:"modulos/mapa-do-escuro.html",desc:"Use o espaço para ligar cômodos, trajetos e pontos que não fecham com a contagem."}
};
const TERCO_ROT=["Primeiro terço","Segundo terço","Terço final"];
const FUNCAO_ROT={estrutural:"estrutural",relacional:"relacional",interpretativo:"interpretativo",contextual:"contextual"};

let CASO=null,partida="",fase="inicio",duracao="padrao",dossie=[],tercos=[[],[],[]],aberto=1,
    modsFeitos=[],respostas={},inicioTurno=0,limite=60,timer=null;
const $=s=>document.querySelector(s),app=()=>$("#app");

/* ── A MESA, QUANDO HÁ UMA ─────────────────────────────────────────────────
   room-shell.js deixa isto aqui antes de carregar este arquivo. Até
   03/09/2026 ninguém lia: o "online" d'A Noite era um saguão que sincronizava
   o "todos prontos" e depois soltava N jogos locais independentes. A fila de
   atividades era localStorage, então "Concluída pela mesa" queria dizer
   "concluída NESTE telefone" — e o terço do dossiê abria para um só.

   Agora a fila mora na sala. Cada pessoa carimba a atividade que terminou em
   `tarefas` (que é o que as regras deixam ela escrever), e quem vira a
   página é o Mestre: no ritmo automático, quando a mesa inteira terminou; no
   conduzido, quando ele libera. Ninguém avança sozinho. */
const SALA=window.MosaicoSala||null;
const ONLINE=!!(SALA&&SALA.online&&SALA.db&&SALA.roomCode);
let sequencia="",ata={},consultas=1,estudo=false;
function rodadaSala(){
 const d=SALA.roomData||{};
 return [SALA.roomCode,d.partidaId||"sete",d.criadaEmMs||0,d.iniciadaEmMs||0,d.vez||0].join("|");
}
function chavePartida(){
 return ONLINE?[CHAVE_ESTADO,rodadaSala(),meuUid()].join("|"):CHAVE_ESTADO;
}
function vincular(){
 CriteriosCasa.iniciar("noite","base",meuUid()||"local",sequencia);
}
function ordem(a,grupo){
 let h=2166136261;
 const chave=sequencia+"|"+partida+"|"+grupo;
 for(const letra of chave)h=Math.imul(h^letra.charCodeAt(0),16777619)>>>0;
 const copia=a.slice();
 for(let i=copia.length-1;i>0;i--){
  h=(Math.imul(h^(h>>>15),2246822519)+0x6D2B79F5)>>>0;
  const j=h%(i+1);
  [copia[i],copia[j]]=[copia[j],copia[i]];
 }
 return copia;
}
function avancarTerco(){
 if(fase==="dossie"&&tercoDisponivel()>=2&&aberto<2)aberto=2;
 if(tercoDisponivel()===3&&ata.assinada)aberto=3;
}
let naMesa=[],concluidos={},unsubSala=null,unsubJog=null,unsubTar=null,unsubAcoes=null;
let nomes=new Map(),publicacoes=[],enviando=false,erroTroca="",salaEncerrada=false;
function meuUid(){try{return SALA.auth.currentUser.uid}catch(e){return ""}}
function souMestre(){return ONLINE&&SALA.role==="master"}
function ritmoDaSala(){return ((SALA&&SALA.roomData)||{}).ritmo||"automatico"}
function salaRef(){return SALA.db.collection("noite").doc(SALA.roomCode)}
function quemConcluiu(id){return concluidos[id]||[]}
function euConclui(id){return quemConcluiu(id).indexOf(meuUid())>=0}
function vezDaFila(){const f=MODULOS[partida]||[];return f.find(id=>!modsFeitos.includes(id))||""}

function ouvirSala(){
 if(!ONLINE)return;
 const ref=salaRef();
 unsubSala=ref.onSnapshot(s=>{
  const d=(s.exists&&s.data())||{};
  salaEncerrada=!s.exists||d.ativa===false||(d.iniciadaEmMs&&d.iniciadaEmMs!==SALA.roomData.iniciadaEmMs);
  if(salaEncerrada){atualizarTroca();return;}
  modsFeitos=Array.isArray(d.modsFeitos)?d.modsFeitos.slice():[];
  /* o terço acompanha a mesa, como acompanhava o clique quando era local */
  avancarTerco();
  salvar();
  if(fase==="dossie")renderDossie();
 },e=>console.error("sala",e));
 unsubJog=ref.collection("jogadores").onSnapshot(s=>{
  naMesa=s.docs.map(d=>d.id);
  nomes=new Map();
  s.docs.forEach((d,i)=>{
   const p=d.data?.()||{};
   if(!p.bot&&!p.isBot&&!p.sistema)nomes.set(d.id,String(p.nome||("Participante "+(i+1))).slice(0,60));
  });
  if(fase==="dossie")renderDossie();else atualizarTroca();
  avancarSePronto();
 },e=>console.error("jogadores",e));
 unsubTar=ref.collection("tarefas").onSnapshot(s=>{
  concluidos={};
  s.docs.forEach(d=>{
   const t=d.data()||{};
   if(!t.tarefa||!t.concluidoEm||!t.jogadorId)return;
   if(t.rodada&&t.rodada!==rodadaSala())return;
   if(!MODULOS[partida]?.includes(t.tarefa)||d.id!==t.jogadorId+"_"+t.tarefa)return;
   if(!t.rodada&&t.concluidoEm<SALA.roomData?.iniciadaEmMs)return;
   (concluidos[t.tarefa]=concluidos[t.tarefa]||[]).push(t.jogadorId);
  });
  if(fase==="dossie")renderDossie();
  avancarSePronto();
 },e=>console.error("tarefas",e));
 // As regras reservam tarefas aos módulos. As ações são criadas por quem
 // assina a mensagem e ficam disponíveis apenas para quem está dentro da sala.
 const rodada=rodadaSala();
 unsubAcoes=ref.collection("acoes").where("rodada","==",rodada)
 .onSnapshot({includeMetadataChanges:true},s=>{
  publicacoes=[];
  for(const d of s.docs){
   const t=d.data();
   if(d.metadata?.hasPendingWrites||!t||t.rodada!==rodada||!t.jogadorId)continue;
   if(!["declaracao","revisao","replica"].includes(t.tipo)||d.id!==idPublicacao(t.tipo,t.jogadorId))continue;
   publicacoes.push({...t,id:d.id});
  }
  atualizarTroca();
 },e=>{console.error("ações da ata",e);erroTroca="Não foi possível consultar as revisões da sala. Reconecte-se ou prossiga com a sua via.";atualizarTroca()});
}

/* Só o Mestre grava no documento da sala — as regras não deixam outra pessoa,
   e é bom que não deixem: quem avança a mesa é uma autoridade só, senão duas
   pessoas terminando ao mesmo tempo escrevem por cima uma da outra. */
let _liberando="";
async function avancarSePronto(){
 if(salaEncerrada||!souMestre()||ritmoDaSala()==="conduzido")return;
 const vez=vezDaFila();
 if(!vez||!naMesa.length||_liberando===vez)return;
 const quem=quemConcluiu(vez);
 if(naMesa.some(uid=>quem.indexOf(uid)<0))return;
 await liberar(vez);
}
async function liberar(id){
 if(salaEncerrada||!souMestre()||!id||_liberando===id)return;
 _liberando=id;
 try{
  await salaRef().update({
   modsFeitos:firebase.firestore.FieldValue.arrayUnion(id),
   atualizadoEmMs:Date.now()
  });
 }catch(e){console.error("liberar",e);}
 finally{_liberando="";}
}

/* Carimbo da pessoa. Offline continua sendo o array local — é o mesmo jogo,
   só que a mesa é de um. */
async function marcarConcluida(id){
 if(!ONLINE){
  if(!modsFeitos.includes(id))modsFeitos.push(id);
  avancarTerco();
  salvar();
  return;
 }
 const uid=meuUid();
 if(!uid||salaEncerrada)return false;
 try{
  await salaRef().collection("tarefas").doc(uid+"_"+id)
   .set({tarefa:id,jogadorId:uid,concluidoEm:Date.now(),rodada:rodadaSala()},{merge:true});
 }catch(e){console.error("concluir",e);return false;}
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));}

/* NÃO HÁ MAIS REDE. Aqui morava EVIDENCIAS_ANTIGAS, dez dos trinta e seis
   fragmentos cravados no arquivo — sobra da migração de 02/09/2026, quando o
   banco ainda não tinha subido para o JSON do caso.

   Ela era inalcançável (o fetch ou traz o caso inteiro ou mostra erro) e mesmo
   assim já tinha DERIVADO: F13 dizia "O consumo" enquanto o caso diz "Consumo
   de água". É a forma nova do mesmo defeito que custou meses na Casa — uma
   cópia velha do cânone esperando um dia em que ela vença calada.

   Sem banco não há noite: melhor lançar aqui, alto, do que jogar com dez
   fragmentos de outra época. É a mesma regra que a Mesa segue em
   "sem caso não há partida". */
function banco(){
 const b=CASO&&CASO.fragmentos;
 if(!b)throw new Error('MOSAICO: o caso chegou sem banco de fragmentos.');
 return b;
}
function relacoes(){return (CASO&&CASO.relacoes)||[];}
function hipoteses(){return (CASO&&CASO.hipoteses)||[];}
function selecao(){return (CASO&&CASO.selecao&&CASO.selecao[partida])||{centrais:[],incidentais:[]};}
function duracoes(){return (CASO&&CASO.duracoes)||{padrao:{n:18,rel:4,rot:"Padrão",nota:""}};}
function cfgDuracao(){const d=duracoes();return d[duracao]||d.padrao||Object.values(d)[0];}
function fecho(c){const b=banco();return !!(b[c]&&b[c].fecho);}

function valida(id){return !!(CASO&&CASO.partidas&&CASO.partidas[id]);}
function proxima(){let u="";try{u=localStorage.getItem(CHAVE_ROT)||""}catch(e){}let i=ORDEM.indexOf(u);for(let n=1;n<=ORDEM.length;n++){let id=ORDEM[(i+n+ORDEM.length)%ORDEM.length];if(valida(id))return id}return CASO.perguntaPadrao||"sete";}
function marcarUsada(){try{localStorage.setItem(CHAVE_ROT,partida)}catch(e){}}
function salvar(){try{localStorage.setItem(chavePartida(),JSON.stringify({sequencia,ata,consultas,inicioTurno,partida,fase,duracao,dossie,tercos,aberto,modsFeitos,respostas,limite}))}catch(e){}}
function carregar(){
 try{
  let s=JSON.parse(localStorage.getItem(chavePartida())||"null");
  if(s&&(!ONLINE||s.sequencia===rodadaSala())&&valida(s.partida)&&s.fase&&s.fase!=="inicio"&&Array.isArray(s.tercos)&&s.tercos.length===3){
   sequencia=s.sequencia;ata=s.ata||{};consultas=s.consultas??1;inicioTurno=s.inicioTurno||0;
   partida=s.partida;fase=s.fase;vincular();duracao=s.duracao||"padrao";dossie=s.dossie||[];tercos=s.tercos;
   aberto=s.aberto||1;modsFeitos=s.modsFeitos||[];respostas=s.respostas||{};limite=s.limite||60;
   /* com mesa, a fila é da SALA. Restaurá-la do aparelho faria este telefone
      achar que a mesa já passou por atividades que ela não fez. */
   if(ONLINE)modsFeitos=[];
   return;
  }
 }catch(e){}
 partida=ONLINE&&valida(SALA.roomData?.partidaId)?SALA.roomData.partidaId:proxima();fase="inicio";
}
function pergunta(){return CASO.partidas[partida]||null;}

/* ── Montagem do dossiê (§20) ───────────────────────────────────────────
   Centrais da pergunta primeiro; depois o que falta para fechar o número de
   relações previsto pela duração; o resto por função, com os incidentais da
   pergunta empurrados para o fim. */
function faltantes(rel,tem){return rel.pecas.filter(g=>!g.some(c=>tem[c])).map(g=>g[0]);}
function relacaoCompleta(rel,tem){return faltantes(rel,tem).length===0;}

function montarDossie(){
 const b=banco(),sel=selecao(),cfg=cfgDuracao(),tem={},lista=[];
 const por=c=>{if(b[c]&&!tem[c]){tem[c]=1;lista.push(c)}};
 embaralhar(sel.centrais||[]).forEach(por);

 let garantidas=0;
 relacoes().slice().sort((x,y)=>faltantes(x,tem).length-faltantes(y,tem).length).forEach(rel=>{
  if(garantidas>=cfg.rel)return;
  if(relacaoCompleta(rel,tem)){garantidas++;return}
  faltantes(rel,tem).forEach(por);garantidas++;
 });

 const peso={estrutural:0,interpretativo:.3,relacional:.5,contextual:1.2};
 const incid=sel.incidentais||[];
 embaralhar(Object.keys(b).filter(c=>!tem[c]))
  .sort((x,y)=>(peso[b[x].f]??1)+(incid.includes(x)?2:0)-((peso[b[y].f]??1)+(incid.includes(y)?2:0)))
  .forEach(c=>{if(lista.length<cfg.n)por(c)});

 dossie=lista;tercos=distribuirTercos(lista);aberto=1;
}
function embaralhar(a){return ordem(a,"lote-"+a.join(","))}

/* §18 — o primeiro terço não recebe pista de fechamento e o segundo recebe no
   máximo duas. Sem isso, identidade, duração e localização chegam juntas e a
   reunião acaba antes de a interpretação entrar em disputa. */
function distribuirTercos(lista){
 const lim=(CASO&&CASO.protecao&&CASO.protecao.maxFechoPorTerco)||{primeiro:0,segundo:2};
 const fechos=embaralhar(lista.filter(fecho)),livres=embaralhar(lista.filter(c=>!fecho(c)));
 const tam=Math.ceil(lista.length/3),t=[[],[],[]];
 while(t[0].length<tam&&livres.length)t[0].push(livres.shift());
 for(let i=0;i<(lim.segundo||0)&&fechos.length&&t[1].length<tam;i++)t[1].push(fechos.shift());
 while(t[1].length<tam&&livres.length)t[1].push(livres.shift());
 t[2]=livres.concat(fechos);
 return t.map(embaralhar);
}

/* O terço abre pela atividade executada, não pelo relógio nem por um botão:
   é o gesto da mesa que traz fragmento novo. */
function tercoDisponivel(){
 const total=(MODULOS[partida]||[]).length;
 if(!total)return 3;
 if(modsFeitos.length>=total)return 3;
 if(modsFeitos.length>=1)return 2;
 return 1;
}
function emMesa(){const s={};tercos.slice(0,aberto).forEach(l=>l.forEach(c=>s[c]=1));return s}
function listaEmMesa(){return tercos.slice(0,aberto).reduce((a,l)=>a.concat(l),[])}

function markers(){
 const b=banco();
 return listaEmMesa().filter(c=>b[c]&&b[c].m).map(c=>
  `<span class="marker x" style="left:${b[c].m[0]}%;top:${b[c].m[1]}%" title="${esc(b[c].t)}"></span>`).join("");
}
function descricao(c){
 if(c==="F09"&&!emMesa().F13)return "Contrato de acompanhante com pagamentos mensais durante catorze meses. O vínculo terminou. O nome coincide com a gravação.";
 return banco()[c]?.d||"";
}
function fatosHtml(){
 const b=banco();
 return tercos.slice(0,aberto).map((lote,i)=>
  `<div class="wave"><small>${TERCO_ROT[i]} · ${lote.length} fragmento${lote.length===1?"":"s"}</small>`+
  lote.map(c=>`<div class="fact f-${esc(b[c].f||"")}"><strong>${esc(b[c].t)}</strong><time>${esc(b[c].h||"—")} · ${esc(CriteriosCasa.origem(c,CASO))}</time>`+
    `<label class="muted">Acesso <select data-fonte="${c}">${["Visto no aparelho","Relatado por outra pessoa","Exibido ao grupo"].map(o=>`<option ${ata[c]===o?"selected":""}>${o}</option>`).join("")}</select></label><p>${esc(descricao(c))}</p></div>`).join("")+
  `</div>`).join("");
}
function relacoesHtml(){
 const tem=emMesa(),completas=relacoes().filter(r=>relacaoCompleta(r,tem));
 if(!completas.length)return `<p class="lead">Nenhuma relação fecha ainda. Falta peça em mesa — e nenhuma pista isolada resolve.</p>`;
 return completas.map(r=>`<div class="rel"><b>${esc(r.t)}</b><br>${esc(estudo?r.efeito:r.pecas.map(g=>g.filter(id=>tem[id]).map(id=>banco()[id].t).join(" ou ")).join(" · "))}</div>`).join("");
}
function hipotesesHtml(){
 return ordem(hipoteses(),"possibilidades").map(h=>`<div class="rel hip"><b>${esc(h.t)}</b></div>`).join("");
}

const TESTES={
 sete:"As xícaras podem ter sido usadas em ocasiões diferentes. Quem já estava dentro antes das chegadas?",
 cinco:"Uma rotina de visitas explica o consumo em todos os dias? O que o hidrômetro não revela?",
 apagao:"O que se podia observar às 21h30? A lista de chegadas localiza alguém durante o apagão?",
 nome:"A voz pertence a uma conversa ao vivo ou a uma gravação? Como situar a pessoa?",
 corpo:"Qual fenômeno pode ser reproduzido sem uma pessoa presente?",
 perceber:"Que registro separaria uma omissão de uma decisão deliberada de esconder alguém?"
};

// As funções se invertem entre a ata e a resposta. O sorteio é estável
// entre aparelhos. O silêncio de um colega não bloqueia a outra posição.
// A frase escolhida define qual documento será confrontado na última leva.
// O veredito está limitado ao trecho transcrito, não ao narrador do epílogo.
const PONTOS={
 sete:[['Ninguém estava na casa antes dos seis.','F22',1],['Sete xícaras foram usadas ao mesmo tempo.','F01',2],['A entrada pelo jardim está em condições de uso.','F34',0]],
 cinco:[['O consumo ocorreu todos os dias.','F13',0],['Só o Morador gastou água.','F13',2],['O boiler só ligou nos dias de visita.','F14',1]],
 apagao:[['O aviso de chegada localiza quem o recebeu às 21h30.','F29',2],['A sombra das 21h52 ocorreu no apagão.','F25',1],['A colher já tinha caído às 21h28.','F24',0]],
 nome:[['A mensagem já existia antes da volta da luz.','F27',0],['O aparelho reproduziu uma ligação ao vivo ao reiniciar.','F27',1],['A anotação situa a pessoa na casa naquela noite.','F28',2]],
 corpo:[['O terceiro degrau range sob peso.','F04',1],['A posição do relógio identifica quem encostou nele.','F20',2],['A parada do relógio exige uma causa mecânica.','F26',0]],
 perceber:[['A falta de vistoria foi deliberada.','F35',2],['O término do vínculo incluiu vistoria.','F35',1],['O aviso chegou depois das 19h30.','F29',0]]
};
const MARGEM=['O trecho confirma a frase','O trecho contradiz a frase','O trecho é insuficiente para decidir'];
// A ata privada fica neste aparelho. Cada pessoa pode publicar uma declaração,
// uma revisão de outra pessoa e uma resposta a quem revisou sua declaração.
// A identidade vem da sala e do documento, jamais de um nome digitado na ata.
const ACOES_REVISAO=['Contesto a declaração','Proponho uma ressalva','Concordo com a declaração'];
const POSICOES=['Mantenho a leitura','Retifico a leitura','Resta uma dúvida'];
function idPublicacao(tipo,uid){
 return uid+"_"+tipo+"_"+rodadaSala();
}
function textoValido(texto){
 return typeof texto==="string"&&!!texto.trim()&&texto.length<=180;
}
function intercambio(){
 const eu=meuUid();
 const validas=publicacoes.filter(x=>nomes.has(x.jogadorId));
 const declaracoes=validas.filter(x=>x.tipo==="declaracao"&&x.autorId===x.jogadorId&&
    Number.isInteger(x.ponto)&&PONTOS[partida][x.ponto]&&textoValido(x.texto));
 const revisoes=validas.filter(x=>x.tipo==="revisao"&&x.revisorId===x.jogadorId&&x.autorId!==x.revisorId&&
    declaracoes.some(d=>d.id===x.declaracaoId&&d.autorId===x.autorId)&&
    ACOES_REVISAO.includes(x.parecer)&&listaEmMesa().includes(x.fonte)&&textoValido(x.motivo));
 const respostas=validas.filter(x=>x.tipo==="replica"&&x.autorId===x.jogadorId&&POSICOES.includes(x.posicao)&&
    revisoes.some(r=>r.id===x.revisaoId&&r.autorId===x.autorId&&r.revisorId===x.revisorId));
 const recebidas=revisoes.filter(r=>r.autorId===eu);
 const revisao=revisoes.find(r=>r.revisorId===eu);
 const outras=declaracoes.filter(d=>d.autorId!==eu);
 const escolha=outras.find(d=>d.id===(revisao?.declaracaoId||ata.alvo))||outras[0];
 return {minha:declaracoes.find(d=>d.autorId===eu),outras,escolha,revisao,recebidas,
  replica:respostas.find(x=>x.autorId===eu),retorno:respostas.find(x=>x.revisorId===eu)};
}
function opcaoTroca(valor,texto,escolhida){
 return '<option value="'+esc(valor)+'" '+(escolhida===valor?'selected':'')+'>'+esc(texto)+'</option>';
}
function resumoRevisao(r){
 return '<p><b>'+esc(nomes.get(r.revisorId))+' · '+esc(r.parecer)+'</b></p><p>“'+esc(r.motivo)+'”</p><p>Registro citado · '+esc(banco()[r.fonte].t)+' · '+esc(descricao(r.fonte))+'</p>';
}
function trocaHtml(){
 if(!ONLINE||!ata.assinada||aberto!==3)return "";
 const {minha,outras,escolha,revisao,recebidas,replica,retorno}=intercambio();
 const edita=fase==="dossie"&&!inicioTurno&&!estudo&&!salaEncerrada;
 if(!minha&&!revisao&&!edita)return "";
 if(!minha&&nomes.size<2&&!erroTroca)return "";
 const opcoes=(opts,v)=>opts.map(x=>opcaoTroca(x,x,v)).join("");
 let h='<section class="quote troca"><h3>Revisão entre participantes</h3>';
 if(minha){
  h+='<b>Sua declaração na sala</b><p>“'+esc(minha.texto)+'”</p>';
  if(!recebidas.length)h+='<p class="muted">Ainda não chegou uma revisão da sua declaração.</p>';
  for(const r of recebidas){
   h+=resumoRevisao(r);
   if(replica?.revisaoId===r.id)h+='<p>Sua resposta a '+esc(nomes.get(r.revisorId))+' · '+esc(replica.posicao)+'</p>';
  }
  if(edita&&recebidas.length&&!replica){
   h+='<label class="campo">A quem responder?<select id="responder-a">'+recebidas.map(r=>opcaoTroca(r.id,nomes.get(r.revisorId),ata.responderA)).join("")+'</select></label>'+
      '<label class="campo">O que muda diante da revisão?<select id="posicao-sala"><option value="">Escolha sua posição</option>'+opcoes(POSICOES,ata.posicaoSala)+'</select></label>'+
      '<p class="muted">A sala verá sua resposta. Na decisão final você ainda poderá rever sua posição em particular.</p><button class="btn btn-gold" id="responder-sala">Responder à revisão</button>';
  }
 }else if(edita){
  h+='<p>Você pode compartilhar a frase escolhida e sua primeira resposta, “'+esc(ata.hipotese)+'”. A alternativa, o teste e a nota na margem ficam no seu aparelho.</p>'+
     '<button class="btn btn-ghost" id="publicar-ata">Compartilhar declaração com a sala</button>';
 }
 if(escolha&&(edita||revisao)){
  h+='<h3>Declaração de '+esc(nomes.get(escolha.autorId))+'</h3>';
  if(!revisao&&outras.length>1)h+='<label class="campo">De quem é a declaração que você quer revisar?<select id="autor-ata">'+outras.map(d=>opcaoTroca(d.id,nomes.get(d.autorId),escolha.id)).join("")+'</select></label>';
  h+='<p>Frase em exame · '+esc(PONTOS[partida][escolha.ponto][0])+'</p><p>“'+esc(escolha.texto)+'”</p>';
  if(revisao){
   h+=resumoRevisao(revisao);
   h+=retorno?'<p>Resposta de '+esc(nomes.get(escolha.autorId))+' · '+esc(retorno.posicao)+'</p>':'<p class="muted">Sua revisão foi enviada à sala.</p>';
  }else{
   h+='<label class="campo">Que leitura você faz da declaração?<select id="parecer-sala"><option value="">Escolha seu parecer</option>'+opcoes(ACOES_REVISAO,ata.parecerSala)+'</select></label>'+
      '<label class="campo">Qual registro sustenta a revisão?<select id="fonte-sala"><option value="">Escolha um registro</option>'+listaEmMesa().map(id=>opcaoTroca(id,banco()[id].t,ata.fonteSala)).join("")+'</select></label>'+
      '<p id="conferir-fonte">'+esc(descricao(ata.fonteSala))+'</p>'+
      '<label class="campo">Explique o que o registro muda na declaração<input id="motivo-sala" type="text" maxlength="180" value="'+esc(ata.motivoSala)+'"></label>'+
      '<button class="btn btn-gold" id="contestar-sala">Enviar revisão à sala</button>';
  }
 }else if(edita)h+='<p class="muted">Quando alguém compartilhar uma declaração, você poderá revisá-la aqui.</p>';
 return h+'<p role="status" id="estado-troca">'+esc(enviando?'Enviando à sala…':erroTroca)+'</p>'+
   (edita?'<p class="muted">A troca é opcional. Cada participante envia uma declaração, uma revisão e uma resposta por rodada. Ao iniciar a decisão, você encerra seus envios.</p>':'')+'</section>';
}
function atualizarTroca(){
 const area=$("#troca-ata");
 if(!area)return;
 const alvo=document.activeElement;
 const foco=area.contains(alvo)?alvo.id:"";
 const cursor=alvo?.selectionStart;
 area.innerHTML=trocaHtml();ligarTroca();
 if(foco&&document.getElementById(foco)){
  const novo=document.getElementById(foco);
  novo.focus({preventScroll:true});
  if(cursor!=null)novo.setSelectionRange(cursor,cursor);
 }
}
async function publicar(tipo,dados,origem){
 if(enviando||salaEncerrada||fase!=="dossie"||inicioTurno||!ata.assinada||aberto!==3)return;
 const uid=meuUid();
 if(!nomes.has(uid)||origem?.jogadorId===uid)return;
 const rodada=rodadaSala(),docId=idPublicacao(tipo,uid);
 const colecao=salaRef().collection("acoes");
 const registro={jogadorId:uid,tipo,rodada,ms:Date.now(),...dados};
 enviando=true;erroTroca="";atualizarTroca();
 try{
  await SALA.db.runTransaction(async tx=>{
   const ref=colecao.doc(docId);
   if((await tx.get(ref)).exists)throw new Error("duplicada");
   if(origem){
    const anterior=await tx.get(colecao.doc(origem.id));
    const doc=anterior.exists&&anterior.data();
    if(!doc||Object.keys(origem).some(k=>k!=="id"&&doc[k]!==origem[k]))throw new Error("desatualizada");
   }
   tx.set(ref,registro);
  });
  if(tipo==="replica"&&!inicioTurno){respostas.revisao=dados.posicao;salvar();}
 }catch(e){
  erroTroca=e.message==="duplicada"?"Já há um envio seu para esta etapa. Aguarde a atualização da sala.":
   "A sala não confirmou o envio. Sua via foi preservada. Tente novamente ou siga para a decisão individual.";
 }finally{enviando=false;atualizarTroca();}
}
function ligarTroca(){
 if(!ONLINE||!$("#troca-ata"))return;
 const {escolha,recebidas}=intercambio();
 const bind=(id,campo,extra)=>{
  const el=$(id);
  if(!el)return;
  el[el.tagName==="INPUT"?"oninput":"onchange"]=()=>{
   ata[campo]=el.value;extra?.();salvar();
  };
 };
 bind("#autor-ata","alvo",()=>{
  ata.motivoSala=ata.parecerSala=ata.fonteSala="";atualizarTroca();
 });
 bind("#parecer-sala","parecerSala");bind("#motivo-sala","motivoSala");
 bind("#fonte-sala","fonteSala",()=>{$("#conferir-fonte").textContent=descricao(ata.fonteSala)});
 bind("#responder-a","responderA");bind("#posicao-sala","posicaoSala");
 const compartilhar=$("#publicar-ata"),contestar=$("#contestar-sala"),responder=$("#responder-sala");
 if(compartilhar)compartilhar.onclick=()=>publicar("declaracao",{autorId:meuUid(),ponto:ata.ponto,texto:ata.hipotese.trim()});
 if(contestar){
  ata.alvo=escolha.id;
  contestar.onclick=()=>{
   const motivo=(ata.motivoSala||"").trim(),parecer=ata.parecerSala,fonte=ata.fonteSala;
   if(!textoValido(motivo)||!ACOES_REVISAO.includes(parecer)||!listaEmMesa().includes(fonte)){
    $("#estado-troca").textContent="Escolha o parecer, cite um registro e explique a revisão.";return;
   }
   return publicar("revisao",{revisorId:meuUid(),autorId:escolha.autorId,declaracaoId:escolha.id,motivo,parecer,fonte},escolha);
  };
 }
 if(responder)responder.onclick=()=>{
  const r=recebidas.find(x=>x.id===$("#responder-a").value);
  if(!r||!POSICOES.includes(ata.posicaoSala)){$("#estado-troca").textContent="Escolha a revisão e sua posição.";return;}
  return publicar("replica",{autorId:meuUid(),revisorId:r.revisorId,revisaoId:r.id,posicao:ata.posicaoSala},r);
 };
 for(const b of [compartilhar,contestar,responder])if(b)b.disabled=enviando;
}

function papelInicial(){
 if(ata.papelInicial)return ata.papelInicial;
 const participantes=(naMesa.length?naMesa:(SALA?.players||[]).map(p=>p.id)).slice().sort();
 const minhaPosicao=Math.max(0,participantes.indexOf(meuUid()));
 return (minhaPosicao+ORDEM.indexOf(partida))%2===0?'Apresentar':'Contestar';
}
function papelAtual(){
 const primeiro=papelInicial();
 return !ata.assinada?primeiro:primeiro==='Apresentar'?'Contestar':'Apresentar';
}
function ponto(){
 return PONTOS[partida][ata.ponto||0][0];
}
function revisaoDaAta(){
 const acao=papelAtual(), pontoAtual=ponto();
 const [,id,correta]=PONTOS[partida][ata.ponto||0], documento=banco()[id];
 const confronto=fase==='resultado'?
   `<p>Na margem · ${esc(ata.margem||"Sem registro")}</p><p><b>${ata.margem===MARGEM[correta]?"Revisão fundamentada":"Ponto a rever"}</b> · ${esc(MARGEM[correta])}</p>`:
   `<label class="campo">Que nota deixar na margem?<select id="margem"><option value="">Sem nota</option>${ordem(MARGEM,"margem").map(t=>`<option ${t===ata.margem?"selected":""}>${esc(t)}</option>`).join("")}</select></label>`;
 return `<section class="quote" data-papel="${acao}"><b>${acao} · segunda leitura</b>
  <p>Trecho em exame · “${esc(pontoAtual)}”</p>
  <p>${acao==='Contestar'?'Procure o limite da afirmação. Qual registro enfraquece a leitura inicial?':'Volte à afirmação depois da objeção. Que parte da conclusão ainda é defensável?'}</p>
  <p>Confira a transcrição de ${esc(documento.t)} · ${esc(descricao(id))}</p>
  ${confronto}
  <p class="muted">Esta nota fica na sua via da ata.</p></section>`;
}
function pautaLocal(){
 if(ONLINE)return '<div class="quote">O Mestre escolheu o ponto de revisão desta noite.</div>';
 return '<label class="campo">O que você quer rever?<select id="pauta">'+ORDEM.filter(valida).map(id=>'<option value="'+id+'" '+(partida===id?'selected':'')+'>'+esc(CASO.partidas[id].titulo)+'</option>').join('')+'</select></label>';
}
function formularioAta(){
 if(aberto<2)return "";
 if(ata.assinada){
  const resumo=`<div class="quote"><b>Ata provisória · ${esc(papelInicial())}</b><p>${esc(ata.hipotese)}</p><p>Alternativa · ${esc(ata.rival)}</p><p>Conferir · ${esc(ata.teste)}</p></div>`;
  return resumo+(aberto===3?(ONLINE?'<div id="troca-ata">'+trocaHtml()+'</div>':'')+revisaoDaAta():'');
 }
 const acao=papelInicial();
 const campos=acao==="Apresentar"
  ?[["hipotese","O que você levaria à mesa?"],["rival","Que objeção alguém poderia fazer?"],["teste","Que prova separaria as leituras?"]]
  :[["hipotese","Qual é a sua objeção?"],["rival","Como alguém defenderia a frase?"],["teste","O que faria você mudar de ideia?"]];
 return `<section class="quote" data-papel="${acao}"><h3>${acao} · primeira leitura</h3><p>${esc(TESTES[partida])}</p>
   <label class="campo">Que frase da minuta merece revisão?<select id="ponto-ata">${PONTOS[partida].map(([x],i)=>`<option value="${i}" ${(ata.ponto||0)===i?"selected":""}>${esc(x)}</option>`).join("")}</select></label>
   <p class="muted">Os trechos estão em discussão. Escolha um para examinar e registre seu parecer individual. Na última leva, os papéis se invertem.</p>`+
 campos.map(([id,t])=>`<label class="campo">${t}<input type="text" data-ata="${id}" maxlength="180" value="${esc(ata[id])}"></label>`).join("")+
 `<div class="toolbar"><button class="btn btn-gold" id="assinar">Registrar ata provisória</button></div><p class="muted" role="status" id="retornoAta"></p></section>`;
}
function ligarMargem(){
 const m=$("#margem");
 if(m)m.onchange=()=>{ata.margem=m.value;salvar()};
}
function ligarAta(){
 ligarMargem();ligarTroca();
 const pontoAta=$("#ponto-ata");
 if(pontoAta)pontoAta.onchange=()=>{ata.ponto=Number(pontoAta.value);salvar()};
 document.querySelectorAll("[data-ata]").forEach(el=>el.oninput=()=>{ata[el.dataset.ata]=el.value;salvar()});
 document.querySelectorAll("[data-fonte]").forEach(el=>{el.disabled=estudo;el.onchange=()=>{ata[el.dataset.fonte]=el.value;salvar()}});
 const assinar=$("#assinar");
 if(assinar)assinar.onclick=()=>{
  const itens=["hipotese","rival","teste"].map(k=>String(ata[k]||"").trim().toLowerCase());
  if(itens.some(v=>!v)||new Set(itens).size!==3){$("#retornoAta").textContent="Registre a hipótese, uma interpretação diferente e a prova que falta.";return;}
  ata.papelInicial=papelInicial();ata.ponto=ata.ponto||0;ata.trecho=ponto();ata.assinada=true;avancarTerco();salvar();renderDossie();
 };
}
function citacao(){
 const opcoes=listaEmMesa().map(id=>[id,banco()[id].t+" · "+(banco()[id].h||"sem hora")]);
 return formularioAta()+`<p>${esc(CriteriosCasa.objetivo(partida,CASO))}</p>`+[["origemA","Primeira observação"],["origemB","Confronto independente"]].map(([id,t])=>
  `<label class="campo">${t}<select data-c="${id}"><option value="">Escolha o registro</option>${opcoes.map(([k,n])=>`<option value="${k}" ${respostas[id]===k?"selected":""}>${esc(n)}</option>`).join("")}</select></label>`).join("")+
 `<label class="campo">Minha posição sobre a leitura inicial<select data-c="revisao"><option value="">Escolha uma posição</option>${POSICOES.map(v=>`<option ${respostas.revisao===v?"selected":""}>${v}</option>`).join("")}</select></label>`;
}
function fontesValidas(){
 const {origemA:a,origemB:b}=respostas;
 if(!respostas.revisao||![a,b].every(x=>listaEmMesa().includes(x))||CriteriosCasa.origem(a,CASO)===CriteriosCasa.origem(b,CASO))return false;
 return CriteriosCasa.confronto(partida,CASO,[a,b]);
}
/* A MESA FAZ AS ATIVIDADES JUNTA, E NA ORDEM QUE A PERGUNTA DEFINE.
   Antes esta grade dava um "Abrir atividade" a cada uma das três ao mesmo
   tempo, e quem estivesse com o telefone na mão escolhia por qual começar.
   Duas coisas quebravam com isso:

   · a ordem de MODULOS[partida] não é decorativa — ela é o percurso da
     pergunta (em "sete" a Janela vem antes do Escuro, em "apagao" é o
     contrário), e escolher fora de ordem entrega o espaço antes do tempo;
   · cada atividade concluída ABRE UM TERÇO do dossiê. Com três botões
     abertos, a mesa podia abrir dois terços sem nunca ter feito a primeira
     junto — o gesto coletivo virava clique de um só.

   Agora só a PRÓXIMA da fila tem botão. As anteriores ficam marcadas como
   feitas, as seguintes ficam em espera dizendo a sua vez.

   E, com mesa, a atividade da vez fica ABERTA PARA TODOS ao mesmo tempo:
   quem termina espera os outros, e a fila só anda quando a mesa inteira
   terminou (ritmo automático) ou quando o Mestre libera (conduzido). */
/* O rodapé da atividade DA VEZ. Sem mesa é um botão e pronto. Com mesa ele
   conta gente: quem terminou vê quantos faltam, e o Mestre no ritmo conduzido
   ganha o botão de liberar — que só aparece quando todos terminaram, porque
   liberar antes é o mesmo que deixar um clique valer pela mesa. */
function esperaDaMesa(id){
 if(!ONLINE)return `<button class="btn btn-ember" data-mod="${id}">Abrir atividade</button>`;
 const total=naMesa.length||1,feitos=naMesa.filter(uid=>quemConcluiu(id).includes(uid)).length,todos=feitos===total;
 if(!euConclui(id)){
  return `<button class="btn btn-ember" data-mod="${id}">Abrir atividade</button>`
   +`<p class="tool-estado">${feitos} de ${total} já concluíram.</p>`;
 }
 if(souMestre()&&ritmoDaSala()==="conduzido"){
  return `<button class="btn btn-gold" id="liberarMod" data-liberar="${id}" ${todos?"":"disabled"}>`
   +`${todos?"Liberar a próxima":"Aguardando a mesa"}</button>`
   +`<p class="tool-estado">${feitos} de ${total} concluíram.</p>`;
 }
 return `<p class="tool-estado">Você concluiu. ${todos?"A mesa vai avançar.":`Faltam ${total-feitos} na mesa.`}</p>`
  +`<button class="btn btn-ghost" data-mod="${id}">Rever a atividade</button>`;
}

function modulosHtml(){
 const fila=MODULOS[partida]||[];
 const vez=fila.findIndex(id=>!modsFeitos.includes(id));
 return fila.map((id,i)=>{
  const m=MODINFO[id],feita=modsFeitos.includes(id),agora=(i===vez);
  const estado=feita?"done":agora?"agora":"espera";
  const rodape=feita
   ? `<p class="tool-estado">Concluída pela mesa.</p>`
   : agora
    ? esperaDaMesa(id)
    : `<p class="tool-estado">${i===fila.length-1?"Por último.":i-vez===1?"Depois desta.":`${i-vez}ª na fila.`}</p>`;
  return `<div class="tool ${estado}"><b>${esc(m.titulo)}</b><p>${esc(m.desc)}</p>${rodape}</div>`;
 }).join("");
}

function renderInicio(){
 if(!partida)partida=proxima();
 const p=pergunta(),ds=duracoes();
 app().innerHTML=`<section class="hero shell"><span class="eyebrow">MOSAICO · A NOITE</span><h1>A Casa da Costa</h1>`+
  `<p class="lead">O levantamento terminou. Agora os fatos precisam sustentar uma conclusão.</p>`+
  pautaLocal()+
  `<div class="question"><b>${esc(p.natureza)} · pergunta-mãe</b><p>${esc(p.pergunta)}</p></div>`+
  `<p class="lead">${esc(p.titulo)}</p>`+
  `<h2>Extensão do dossiê</h2>${ONLINE?"<p class='muted'>Todos consultam os mesmos lotes. Na última etapa, você poderá compartilhar sua declaração e revisar a de outra pessoa.</p>":""}<div class="toolbar">`+
   Object.keys(ds).filter(k=>!ONLINE||k==="padrao").map(k=>`<button class="btn ${duracao===k?"btn-gold":"btn-ghost"}" data-dur="${k}">${esc(ds[k].rot||k)}</button>`).join("")+
  `</div><p class="muted">${esc(cfgDuracao().nota||"")}</p>`+
  `<h2>Ritmo da decisão</h2><div class="toolbar">`+
   `<button class="btn ${limite===60?"btn-gold":"btn-ghost"}" data-ritmo="60">Calma · 60 s</button>`+
   `<button class="btn ${limite===30?"btn-gold":"btn-ember"}" data-ritmo="30">Sob pressão · 30 s</button>`+
  `</div>`+
  `<div class="toolbar"><button class="btn btn-gold" id="comecar">Abrir dossiê</button></div>`+
  `<p class="muted">Discuta a primeira leitura. Na última leva, quem apresentou passa a contestar e quem contestou assume a apresentação.</p></section>`;
 const pauta=$("#pauta");
 if(pauta)pauta.onchange=()=>{if(valida(pauta.value)){partida=pauta.value;renderInicio()}};
 document.querySelectorAll("[data-ritmo]").forEach(b=>b.onclick=()=>{limite=Number(b.dataset.ritmo);renderInicio()});
 document.querySelectorAll("[data-dur]").forEach(b=>b.onclick=()=>{duracao=b.dataset.dur;renderInicio()});
 $("#comecar").onclick=async()=>{
  if(!ONLINE)modsFeitos=[];
  if(ONLINE)duracao="padrao";
  sequencia=ONLINE?rodadaSala():partida+"|"+Date.now()+"|"+Math.random();
  consultas=1;ata={};estudo=false;inicioTurno=0;
  marcarUsada();vincular();respostas={};montarDossie();fase="dossie";avancarTerco();salvar();render();
 };
}

function renderDossie(){
 const p=pergunta(),disp=tercoDisponivel(),total=(MODULOS[partida]||[]).length;
 const foco=document.activeElement?.dataset?.ata, cursor=foco?document.activeElement.selectionStart:0;
 const podeAbrir=aberto<disp&&(aberto<2||ata.assinada);
 const proximoExige=aberto>=disp&&aberto<3
  ? (aberto===1?"Execute uma atividade para o segundo terço abrir.":"Execute as atividades restantes para o terço final abrir.")
  : "";
 app().innerHTML=`<main class="stage shell">`+
  `<div class="question"><b>Pergunta-mãe · ${esc(p.natureza)}</b><p>${esc(p.pergunta)}</p></div>`+
  (estudo?"":CriteriosCasa.botao())+
  (inicioTurno&&!estudo?`<div class="quote" id="tempo"></div>`:"")+
  `<div class="statusline"><span class="chip">Dossiê: ${listaEmMesa().length}/${dossie.length}</span>`+
   `<span class="chip">${esc(cfgDuracao().rot||"")}</span>`+
   `<span class="chip">Atividades: ${modsFeitos.length}/${total}</span>`+
   `<span class="chip">Ritmo: ${limite}s</span></div>`+
  (estudo?"":`<nav aria-label="Atalhos do dossiê" class="toolbar atalhos-noite">
   ${aberto>=2?`<button class="btn btn-ghost" data-ir="ata-noite">${ata.assinada&&aberto===3?"Revisar a ata":"Ir à ata"}</button>`:""}
   ${disp<3?'<button class="btn btn-ghost" data-ir="atividade-noite">Ir à atividade</button>':""}
   ${ata.assinada&&aberto===3?'<button class="btn btn-ghost" data-ir="decidir">Ir à decisão</button>':""}
  </nav>`)+
  `<section class="dossie"><div class="dossie-head"><h3>Memória do caso</h3>`+
   (podeAbrir?`<button class="btn btn-ghost" id="abrirTerco">Abrir ${TERCO_ROT[aberto].toLowerCase()}</button>`:"")+
   `</div><div class="facts">${fatosHtml()}</div>`+
   (proximoExige?`<p class="muted">${proximoExige}</p>`:"")+
  `</section>`+
  '<div id="ata-noite">'+formularioAta()+'</div>'+
  `<h2 id="atividade-noite">Ferramentas da reunião</h2><p class="muted">A mesa faz uma de cada vez, junta, na ordem desta pergunta.</p><div class="grid modules">${modulosHtml()}</div>`+
  `<h2>Mapa coletivo</h2><div class="mapwrap"><img src="../a-mesa/img/casa-da-costa-planta-1867.svg?v=20260902-selo" alt="Planta esquemática da Casa da Costa, construída em 1867">${markers()}</div>`+
  `<h2>Conjuntos para confrontar</h2><div class="relacoes">${relacoesHtml()}</div>`+
  `<h2>Hipóteses concorrentes</h2><div class="relacoes">${hipotesesHtml()}</div>`+
  (estudo?`<button id="retornar" class="btn btn-ghost">Voltar ao resultado</button>`:
   `<div class="toolbar"><button class="btn btn-gold" id="decidir" ${!ata.assinada||aberto<3?"disabled":""}>${inicioTurno?"Retomar decisão":"Fechar decisão"}</button></div>`+
   (!ata.assinada?`<p class="muted">Após a primeira atividade, registre sua ata provisória.</p>`:aberto<3?`<p class="muted">Conclua as atividades para conferir os últimos registros e decidir.</p>`:""))+
  `</main>`;
 ligarAta();
 document.querySelectorAll(".atalhos-noite [data-ir]").forEach(b=>b.onclick=()=>{
  const destino=document.getElementById(b.dataset.ir);
  destino.tabIndex=-1;destino.focus({preventScroll:true});destino.scrollIntoView?.({block:"start"});
 });
 if(foco){const input=document.querySelector(`[data-ata="${foco}"]`);if(input){input.focus({preventScroll:true});input.setSelectionRange(cursor,cursor)}}
 if(estudo){$("#retornar").onclick=()=>{estudo=false;finalizar()};return;}
 const bt=$("#abrirTerco");if(bt)bt.onclick=()=>{avancarTerco();salvar();renderDossie()};
 $("#decidir").onclick=()=>{if(!ata.assinada||aberto<3)return;fase="decisao";if(!inicioTurno)inicioTurno=Date.now();salvar();render()};
 if(inicioTurno)relogioAta();
 document.querySelectorAll("[data-mod]").forEach(b=>b.onclick=()=>abrirModulo(b.dataset.mod));
 const lib=$("#liberarMod");if(lib)lib.onclick=()=>liberar(lib.dataset.liberar);
}

function abrirModulo(id){
 const m=MODINFO[id];
 $("#modal").classList.remove("hide");
 $("#modal-title").textContent=m.titulo;
 $("#modframe").src=m.file+"?embed=0&noite=1&v=20261217-r6&partida="+encodeURIComponent(partida);
 /* Concluir a atividade não sorteia fragmento: ela LIBERA o próximo terço,
    que já estava montado com a proteção de fechamento aplicada. */
 $("#moddone").textContent="Concluir";
 $("#moddone").onclick=async()=>{
  /* Concluir não avança mais a fila por conta própria: carimba a sua parte e
     espera a mesa. Quem vira a página é o Mestre — ver avancarSePronto(). */
  if(await marcarConcluida(id)===false){
   $("#moddone").textContent="Falha ao salvar. Tentar de novo";
   return;
  }
  fecharModulo();renderDossie();
 };
}
function fecharModulo(){$("#modal").classList.add("hide");$("#modframe").src="about:blank"}

function renderDecisao(){
 if(inicioTurno && Date.now()-inicioTurno>=limite*1000)return finalizar();
 const p=pergunta();
 app().innerHTML=`<main class="stage shell"><div class="question"><b>Decisão final</b><p>${esc(p.pergunta)}</p></div>`+
  `<div id="tempo" class="quote">Tempo para sustentar sua conclusão: <b>${limite}s</b></div>`+
  citacao()+
  `<div class="fields">${p.campos.map(c=>`<div class="campo"><label>${esc(c.rotulo)}</label><select data-c="${esc(c.id)}"><option value="">Selecione…</option>${ordem(c.opcoes,c.id).map(o=>`<option ${respostas[c.id]===o?"selected":""}>${esc(o)}</option>`).join("")}</select></div>`).join("")}</div>`+
  `<div class="toolbar"><button class="btn btn-gold" id="enviar">Registrar conclusão</button><button class="btn btn-ghost" id="voltar">Voltar ao dossiê</button></div></main>`;
 document.querySelectorAll("[data-c]").forEach(s=>s.onchange=()=>{respostas[s.dataset.c]=s.value;salvar()});
 ligarMargem();
 $("#enviar").onclick=finalizar;
 $("#voltar").disabled=!consultas;
 $("#voltar").textContent=consultas?"Rever o dossiê · uma consulta, tempo correndo":"Consulta utilizada";
 $("#voltar").onclick=()=>{if(!consultas)return;consultas--;fase="dossie";salvar();render()};
 relogioAta();
}
function relogioAta(){
 clearInterval(timer);
 if(!inicioTurno)inicioTurno=Date.now();
 timer=setInterval(()=>{
  const rest=Math.max(0,limite-Math.floor((Date.now()-inicioTurno)/1000)),t=$("#tempo");
  if(t)t.innerHTML=`Tempo para sustentar sua conclusão: <b>${rest}s</b>`;
  if(!rest)finalizar()
 },250);
}

// Esta leitura é individual. A ata de terceiros e as mensagens da mesa ficam de fora.
function passosDaNoite(acertos,total){
 const passos=[];
 if(ata.assinada){
  passos.push({titulo:"Primeira leitura",texto:ata.hipotese});
  passos.push({titulo:"Interpretação alternativa",texto:ata.rival+" · Prova que você pediu para conferir — "+ata.teste});
 }
 if(ata.margem){
  const [,id,esperada]=PONTOS[partida][ata.ponto||0];
  passos.push({titulo:"Segunda leitura · "+banco()[id].t,texto:ata.margem+". "+
   (ata.margem===MARGEM[esperada]?"Sua leitura respeitou o alcance do trecho.":"Releia o trecho e compare com a frase da ata. O que ele permite afirmar?")});
 }
 if(!consultas)passos.push({titulo:"Retorno ao dossiê",texto:"Você usou a consulta de revisão enquanto o tempo da decisão continuava correndo."});
 const citadas=[respostas.origemA,respostas.origemB].filter(x=>banco()[x]).map(x=>banco()[x].t);
 passos.push({titulo:respostas.revisao||"Posição final em aberto",texto:(citadas.length?"Registros citados — "+citadas.join(" e ")+". ":"Você não citou registros. ")+
   (fontesValidas()?"Duas origens pertinentes sustentam o confronto.":"Confira a posição final e se os registros têm origens diferentes e pertinentes à pergunta.")});
 passos.push({titulo:"Fechamento do dossiê",reflexao:true,texto:"Você acertou "+acertos+" de "+total+" campos. "+
  (acertos===total&&fontesValidas()?"Que pista faria você reconsiderar a conclusão?":"Volte à hipótese inicial. Que detalhe distinguiria as duas leituras?")});
 return passos;
}
function finalizar(){
 clearInterval(timer);
 if(fase!=="resultado")fecharModulo();
 const p=pergunta(),total=p.campos.length,tem=emMesa();
 let acertos=0;p.campos.forEach(c=>{if(CriteriosCasa.corresponde(respostas[c.id],c.resposta))acertos++});
 const sel=selecao(),hSobrevive=hipoteses().find(h=>h.id===sel.hipotese);
 /* Pelo NOME, não pelo código: a tela de resultado era onde a mesa mais
    olhava, e listar "H1 · H4 · H7" ensinava o código antes de ensinar o fato. */
 const caidas=hipoteses().filter(h=>!h.canonica&&(h.enfraquece||[]).some(c=>tem[c])).map(h=>h.t);
 const abertasRel=relacoes().filter(r=>relacaoCompleta(r,tem)).map(r=>r.t);
 fase="resultado";salvar();
 app().innerHTML=`<main class="stage shell"><section class="result"><span class="eyebrow">Fechamento do dossiê</span>`+
  `<h2>${esc(p.titulo)}</h2><div class="big">${acertos}/${total}</div>`+
  (typeof window.MosaicoCaso?.abrirBalanco==="function"&&(!SALA?.role||["master","guest","player"].includes(SALA.role))?
    '<button type="button" class="btn btn-ghost" id="balancoNoite">Minha investigação</button>':"")+
  formularioAta()+`<p>Decisão · ${esc(respostas.revisao||"Sem parecer final")}</p><p>${[respostas.origemA,respostas.origemB].filter(x=>banco()[x]).map(x=>esc(banco()[x].t+" · "+(ata[x]||"Visto no aparelho"))).join(" / ")}</p>`+
  `<h3>${fontesValidas()&&acertos===total?"Conclusão com dois registros pertinentes":fontesValidas()?"Fontes pertinentes. Reveja os campos da conclusão.":"Ata em aberto. Faltam duas origens pertinentes ou a posição final."}</h3>`+
  CriteriosCasa.fecho()+`<p class="muted">Reconstituição da casa</p>`+
  `<p class="lead">${esc(p.revelacao)}</p>`+
  (hSobrevive?`<div class="rel"><b>Hipótese da reconstituição</b><br>${esc(hSobrevive.t)} — ${esc(hSobrevive.d)}</div>`:"")+
  `<div class="rel"><b>Leituras questionadas pelas pistas</b><br>${caidas.length?esc(caidas.join(" · ")):"Nenhuma. A mesa fechou sem contrariar nenhuma leitura concorrente."}</div>`+
  `<div class="rel"><b>Relações abertas</b><br>${abertasRel.length?esc(abertasRel.join(" · ")):"Nenhuma relação chegou a fechar."}</div>`+
  `<div class="quote">A verdade não mudou. Mudou a pergunta — e, com ela, o que precisava ser demonstrado.</div>`+
  `<div class="toolbar"><button class="btn btn-gold" id="outra">${ONLINE?"Voltar à entrada":"Outra pergunta sobre esta noite"}</button><button class="btn btn-ghost" id="rever">Rever dossiê</button></div></section></main>`;
 $("#outra").onclick=()=>{if(ONLINE){location.reload();return;}ata={};consultas=1;inicioTurno=0;partida=ONLINE&&valida(SALA.roomData?.partidaId)?SALA.roomData.partidaId:proxima();fase="inicio";dossie=[];tercos=[[],[],[]];aberto=1;modsFeitos=[];respostas={};salvar();render()};
 const balanco=$("#balancoNoite");
 if(balanco)balanco.onclick=()=>window.MosaicoCaso.abrirBalanco(passosDaNoite(acertos,total));
 $("#rever").onclick=()=>{estudo=true;renderDossie()};
}

function render(){
 if(fase==="inicio")renderInicio();
 else if(fase==="dossie"){if(!dossie.length)montarDossie();renderDossie()}
 else if(fase==="decisao")renderDecisao();
 else if(fase==="resultado")finalizar();
}

/* A folha da Noite já respeita o padrão noturno — `.fact p` é #eef4f8 em 1rem.
   O acréscimo segue a mesma régua: nada de `opacity` em texto (ela derruba o
   contraste sem aparecer no CSS) e tracking curto em corpo pequeno. A hipótese
   derrubada recua pela cor assada e pelo risco, não por transparência. */
const estilo=document.createElement("style");
estilo.textContent=`
 .troca select,.troca input,#margem,#pauta,#ponto-ata,[data-ata],[data-fonte],[data-c]{display:block;width:100%;min-height:44px;margin:5px 0 12px;border:1px solid #88764f;background:#171d24;color:#f8f3e2;border-radius:8px;padding:8px;font-size:16px}
 #app label.campo{display:block;min-width:0;margin:14px 0;padding:0;border:none;background:none;box-shadow:none;color:var(--gold2);font:600 .95rem/1.4 var(--sans)}
 #app select{-webkit-appearance:none;appearance:none;color-scheme:dark;min-width:0;max-width:100%;padding-right:32px;font:400 16px/1.4 var(--sans);background-color:#171d24;color:#f8f3e2;
   background-image:linear-gradient(45deg,transparent 50%,var(--gold2) 50%),linear-gradient(135deg,var(--gold2) 50%,transparent 50%);
   background-position:right 17px center,right 11px center;background-size:6px 6px;background-repeat:no-repeat}
 #app select:focus-visible,#app input:focus-visible{outline:2px solid var(--gold2);outline-offset:2px}
 #ata-noite,#atividade-noite,#decidir{scroll-margin-top:80px}
 #app .atalhos-noite button{flex:1 1 120px;min-height:44px;padding:10px;text-transform:none;letter-spacing:0}
 .quote{overflow-wrap:anywhere}
 .troca{border-left:4px solid var(--gold);font:400 1rem/1.5 var(--sans)}
 .troca h3{margin:14px 0 8px;color:var(--gold2);font:700 1.45rem/1.2 var(--serif)}
 .troca p{margin:10px 0}
 .troca button{max-width:100%;white-space:normal;height:auto;text-transform:none;letter-spacing:0}
 .quote[data-papel="Apresentar"]{border-left:4px solid var(--gold)}
 .quote[data-papel="Contestar"]{border-left:4px solid var(--blue)}
 #ponto-ata{white-space:normal;height:auto}
 .wave{display:grid;gap:9px;margin-bottom:14px}
 .wave>small{display:block;color:var(--gold);font:800 .7rem/1.2 var(--sans);letter-spacing:.14em;text-transform:uppercase}
 .fact.f-estrutural{border-left-color:var(--gold)}
 .fact.f-relacional{border-left-color:var(--blue)}
 .fact.f-interpretativo{border-left-color:#b79ad6}
 .fact.f-contextual{border-left-color:#8f9aa6}
 .fact time{display:block;color:var(--muted);font:700 .7rem/1.35 var(--sans);letter-spacing:.1em;text-transform:uppercase;margin:1px 0 5px}
 .rel.hip.caiu{border-color:rgba(198,182,159,.22);color:var(--muted)}
 .rel.hip.caiu b{color:var(--muted);text-decoration:line-through}
`;
document.head.appendChild(estilo);

fetch("../a-mesa/casos/casa-da-costa.json?v=20261217")
 .then(r=>r.ok?r.json():Promise.reject())
 .then(c=>{CASO=CriteriosCasa.preparar(c);carregar();ouvirSala();render()})
 .catch(()=>{app().innerHTML='<main class="stage shell"><h2>Não foi possível abrir o caso.</h2><p class="lead">Recarregue quando a conexão estiver disponível.</p></main>'});

window.MosaicoNoite={fecharModulo};
})();
