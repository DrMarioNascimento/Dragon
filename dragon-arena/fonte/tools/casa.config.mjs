export default {
  id: 'casa',
  src: '../biblioteca/dragon/jogos/casa-da-costa/o-impostor/maquete/assets/ac/casa-o-impostor-pisos.glb',
  out: '../assets',
  debug: './debug',
  scale: 1,
  // portas viram vãos livres: sai a folha e a maçaneta
  remove: [/\/porta[^/]*-(folha|macaneta)$/, /\/portinha[^/]*-(folha|macaneta)$/, /portao-(interno|externo)-(barra|travessa)$/, /\/passagem-oculta(\/|$)/, /\/telefone-vermelho(\/|$)/, /\/guarda-do-vazio-b$/, /escada-principal\/(balaustre|corrimao-do-primeiro-lance|corrimao-do-segundo-lance|patamar-corrimao)$/],
  // folhagem e miudezas não travam movimento nem tiro
  noCollide: [/folhagem|tufo|\bflor\b|-flor|rosa|petala|caule|musgo|jasmim|poeira|agua-caindo|oleo_recente|teia|fumaca/],
  seeThrough: [/\|glass$|vidro/],
  minSize: 0.25,
  // camas que tapavam a porta do quarto
  moves: [{ node: /quarto-norte\/(cama|mesa-de-cabeceira|castical|vela-de-cabeceira)$/, by: [0, 0, -2.0] }, { node: /quarto-oeste\/cama$/, by: [0, 0, 1.4] }, { node: /quarto-oeste\/(mesa-de-cabeceira|castical|vela-de-cabeceira)$/, by: [0, 0, -2.9] }],
  // vão novo: liga o corredor de cima ao patamar da escada
  openings: [{ node: /parede-galeria-sul-2-seg$/, axis: 'x', from: -11.2, to: -10.0, top: 6.1 },
    { node: /parede-quartos-norte-oeste-seg$/, axis: 'x', from: -8.4, to: -7.2, top: 6.1 }],
  // alçapão do porão fechado (o porão fica fora da arena)
  blocks: [{ pos: [0.24, 0.45, -9.05], size: [1.3, 0.1, 1.6] }],
  nav: { step: 0.25, radius: 0.29, height: 1.75, maxStep: 0.56, bounds: [-24.5, 24.5, -24.5, 27.5], yTop: 30, yMin: -2.3, yMax: 12,
    debugScale: 44, view: [-15, 13, -13, 16],
    bands: [{ name: 'porao', y: [-2.3, -0.9], cut: -1.0 }, { name: 'terreo', y: [-0.9, 2.5], cut: 1.5 }, { name: 'piso2', y: [2.5, 6.5], cut: 4.7 }, { name: 'alto', y: [6.5, 12], cut: 8 }] },
};
