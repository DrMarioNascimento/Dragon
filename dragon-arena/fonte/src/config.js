// Números do GDD 1.2 (atributos comuns aos seis participantes e regras das três missões).
export const VER = '0.8.1';
export const C = {
  STEP: 1 / 30,
  HP: 100, SPEED: 4, EYE: 1.55, RADIUS: 0.27, HEIGHT: 1.7,
  DODGE_DIST: 2, DODGE_TIME: 0.2, DODGE_CD: 4,
  CHARGES: 3, DAMAGE: 25, RANGE: 8, FIRE_GAP: 0.4, RECHARGE: 1.5, PULSE_SPEED: 34,
  INTERACT_RANGE: 1.5,
  SPAWN_PROTECT: 2,
  AIM_ASSIST_DEG: 4,
  // Domination
  DOM_TIME: 180, DOM_CAPTURE: [0, 5, 3, 2], DOM_NEUTRALIZE: 3, DOM_OVERTIME: 30,
  // Zero
  ZERO_PREP: 30, ZERO_CLOCK: 120, ZERO_PLANT: 2, ZERO_PANEL_OPEN: 1, ZERO_EVAC: 1, ZERO_PULSE_RANGE: 8.5,
  // Rescue
  RES_TIME: 180, RES_HELP: { autonoma: 1, assustada: 3, transporte: 2 }, RES_EXTRACT: 2, RES_CARRY_SLOW: 0.8,
  RES_DOWN: 5, RES_REVIVE: 2, RES_REVIVE_HP: 40,
};
export const multSobreviventes = (n) => [0, 1, 1.5, 2][Math.max(0, Math.min(3, n))];
// Domination: fator coletivo por mortes equivalentes em 180 s
// AJ.teto e AJ.retorno: ajustes de sala que o GDD prevê (bônus de 0 a 30%; retorno fixo de 3 a 15 s ou progressivo, com retorno 0)
// Em uso desde a 0.4.0: teto de 15% e retorno fixo de 3 s. Com 30% e retorno progressivo, só caçar rendia o mesmo que conquistar setores.
export const AJ = { teto: 0.15, retorno: 3 };
export function fatorDominio(mortes, duracao = 180) {
  const eq = Math.ceil(mortes * 180 / duracao); let f;
  if (eq <= 0) f = 1.30; else if (eq <= 3) f = 1.25; else if (eq <= 6) f = 1.20; else if (eq <= 9) f = 1.15; else if (eq <= 12) f = 1.10; else if (eq <= 15) f = 1.05; else f = 1.00;
  return +(1 + (f - 1) * AJ.teto / 0.30).toFixed(3);
}
export const esperaRetorno = (queda) => AJ.retorno > 0 ? AJ.retorno : Math.min(10, 2 + queda);

export const EQUIPES = {
  fogo: { id: 'fogo', nome: 'Equipe Fogo', curto: 'Fogo', cor: '#ff6a2b', cor2: '#ffd24a', escura: '#5a1608', padrao: 'diagonais' },
  gelo: { id: 'gelo', nome: 'Equipe Gelo', curto: 'Gelo', cor: '#c9efff', cor2: '#7fb6ff', escura: '#16324d', padrao: 'pontos' },
  agua: { id: 'agua', nome: 'Equipe Água', curto: 'Água', cor: '#1fa8e0', cor2: '#59e0d0', escura: '#062a48', padrao: 'ondas' },
};
// Sempre uma equipe contra a outra, alternando o par a cada partida.
export const CONFRONTOS = [['fogo', 'gelo'], ['gelo', 'agua'], ['agua', 'fogo']];

export const NIVEIS = [
  { id: 'aprendiz', nome: 'Aprendiz', reacao: 0.9, erro: 12 },
  { id: 'iniciante', nome: 'Iniciante', reacao: 0.7, erro: 9 },
  { id: 'normal', nome: 'Normal', reacao: 0.5, erro: 6 },
  { id: 'avancado', nome: 'Avançado', reacao: 0.35, erro: 4 },
  { id: 'especialista', nome: 'Especialista', reacao: 0.25, erro: 2 },
];
export const PERFIS = [
  { id: 'ousado', nome: 'Ousado', dica: 'Aceita mais risco para agir cedo.' },
  { id: 'cauteloso', nome: 'Cauteloso', dica: 'Prefere continuar na partida.' },
  { id: 'cooperativo', nome: 'Cooperativo', dica: 'Atende primeiro o pedido de quem joga junto.' },
  { id: 'competitivo', nome: 'Competitivo', dica: 'Procura o confronto que muda a disputa.' },
  { id: 'estrategista', nome: 'Estrategista', dica: 'Compara objetivo, distância e tempo.' },
  { id: 'explorador', nome: 'Explorador', dica: 'Vai conferir o que ninguém viu ainda.' },
  { id: 'protetor', nome: 'Protetor', dica: 'Acompanha quem já está fazendo algo.' },
  { id: 'imprevisivel', nome: 'Imprevisível', dica: 'Alterna entre opções que servem.' },
];
export const ORDENS = [
  { id: 'acompanhe', nome: 'Acompanhe', icone: '👣' }, { id: 'proteja', nome: 'Proteja', icone: '🛡️' }, { id: 'aguarde', nome: 'Aguarde', icone: '✋' },
  { id: 'investigue', nome: 'Investigue', icone: '🔎' }, { id: 'ajuda', nome: 'Ajuda', icone: '🆘' }, { id: 'reagrupar', nome: 'Reagrupar', icone: '🔁' },
];
// gerador determinístico (a semente do cenário fica registrada no resultado)
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
