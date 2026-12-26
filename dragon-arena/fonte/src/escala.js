// Teste aberto: depois da terceira partida o jogo convida a pessoa a dar nota e sugestão.
// A resposta é anônima. Vai para o banco do Dragon Arena e para a planilha do teste; se não houver rede, fica guardada e segue na próxima abertura.
export const TESTE = { banco: 'https://firestore.googleapis.com/v1/projects/dragon-arena-dg/databases/(default)/documents/arenaRespostas', planilha: '', depoisDe: 3 };
// o banco (Firestore) pede cada campo com o tipo escrito
const campo = (v) => typeof v === 'number' ? { integerValue: String(Math.round(v)) } : typeof v === 'string' ? { stringValue: v } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, campo(x)])) } };
// notas de 1 a 5; em "dificuldade" o meio (3) é o ideal
export const ITENS = [
  { id: 'controles', p: 'Os controles fazem o que você quer?', a: 'Brigam comigo', b: 'Obedecem bem' },
  { id: 'mira', p: 'Dá para mirar e acertar?', a: 'Quase nunca', b: 'Com facilidade' },
  { id: 'objetivo', p: 'Você entendeu o que fazer em cada missão?', a: 'Fiquei sem saber', b: 'Ficou claro' },
  { id: 'dificuldade', p: 'Como estava a dificuldade?', a: 'Fácil demais', b: 'Difícil demais', meio: 'Na medida' },
  { id: 'equipe', p: 'Os aliados virtuais ajudaram você?', a: 'Atrapalharam', b: 'Ajudaram muito' },
  { id: 'tela', p: 'Botões e avisos na tela: ajudam ou atrapalham?', a: 'Atrapalham', b: 'Ajudam' },
  { id: 'visual', p: 'O que você achou do visual (casa, personagens, armas)?', a: 'Fraco', b: 'Muito bom' },
  { id: 'liso', p: 'O jogo rodou liso no seu aparelho?', a: 'Travou muito', b: 'Rodou liso' },
  { id: 'diversao', p: 'Você se divertiu?', a: 'Nada', b: 'Muito' },
  { id: 'voltar', p: 'Você jogaria de novo?', a: 'Não', b: 'Com certeza' },
];
const corta = (s, n) => String(s || '').trim().slice(0, n);
export function quemSou(guarda) { let q = guarda.le('quem', ''); if (!q) { q = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); guarda.grava('quem', q); } return q; }
// o que o jogo anota sozinho, sem nome e sem e-mail: aparelho, tela, ajustes de controle e as últimas partidas
export function automatico(J) {
  const a = J.ajustes, n = navigator; const ua = n.userAgent || ''; const ap = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'outro';
  return { site: location.host, resposta: J.guarda.le('nResp', 0) + 1, aparelho: ap, navegador: /CriOS|Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : 'outro', tela: screen.width + 'x' + screen.height, janela: innerWidth + 'x' + innerHeight, toque: !!J.toque,
    controle: a.modo, legenda: a.legenda, arma: a.armaTipo, botoes: Math.round((a.bs || 1) * 100), movidos: Object.keys(a.b || {}).length, ajudaMira: !!a.assist, qualidade: a.qualidade, partidas: J.guarda.le('historico', []).slice(-8) };
}
export function monta(J, r) { return { t: Date.now(), v: J.VERSAO, quem: quemSou(J.guarda), notas: r.notas, missao: corta(r.missao, 16), gostou: corta(r.gostou, 800), mudaria: corta(r.mudaria, 800), auto: JSON.stringify(automatico(J)).slice(0, 3000) }; }
async function manda(d) {
  let ok = false;
  try { const r = await fetch(TESTE.banco, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(campo(d).mapValue) }); ok = r.ok; } catch (e) { /* sem rede: fica na fila */ }
  // a planilha recebe como formulário simples (sem resposta legível), para não depender de permissão entre sites
  if (TESTE.planilha) { try { await fetch(TESTE.planilha, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) }); ok = true; } catch (e) { /* tenta de novo depois */ } }
  return ok;
}
export async function envia(J, r) { const d = monta(J, r); const fila = J.guarda.le('fila', []); fila.push(d); J.guarda.grava('fila', fila); J.guarda.grava('respondeu', Date.now()); J.guarda.grava('respondeuEm', J.guarda.le('jogadas', 0)); J.guarda.grava('nResp', J.guarda.le('nResp', 0) + 1); return despacha(J); }
export async function despacha(J) { const fila = J.guarda.le('fila', []); if (!fila.length) return true; const resto = []; for (const d of fila) { if (!(await manda(d))) resto.push(d); } J.guarda.grava('fila', resto.slice(-5)); return !resto.length; }
// convida a cada três partidas: na 3ª, na 6ª, na 9ª... contando a partir da última resposta ou do último "Depois"
export function deveConvidar(J) { const g = J.guarda, ad = g.le('adiou', []); const base = Math.max(g.le('respondeuEm', 0), ad.length ? ad[ad.length - 1] : 0); return g.le('jogadas', 0) - base >= TESTE.depoisDe; }
export function adia(J) { const ad = J.guarda.le('adiou', []); ad.push(J.guarda.le('jogadas', 0)); J.guarda.grava('adiou', ad.slice(-6)); }
