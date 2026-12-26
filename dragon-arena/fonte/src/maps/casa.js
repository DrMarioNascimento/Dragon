// A Casa da Costa como arena. A maquete dá a arquitetura; aqui ficam bases, setores e pontos de missão.
import { VER } from '../config.js';
const q = '?v=' + VER;
export default {
  // grade do alpendre oeste: a malha deixava descer por cima dela
  navCortes: [[-14.3, -3.4, -14.3, 0.85]],
  id: 'casa', nome: 'A Casa da Costa', arquivos: { glb: 'assets/casa.glb' + q, col: 'assets/casa-col.bin' + q, los: 'assets/casa-los.bin' + q, nav: 'assets/casa-nav.bin' + q },
  limites: { x: [-21, 20.8], z: [-21.7, 25.9] },
  ceu: 0x9ec3e6, neblina: [0xb9d3ea, 40, 110],
  // bases fora da área pontuável, em diagonal: tempos de acesso equivalentes (inclusive à escada)
  bases: [
    { nome: 'Canto noroeste', pontos: [[-17.2, -13.6], [-15.4, -15.2], [-13.6, -13.6]], olhar: [0.6, 0.8] },
    { nome: 'Canto sudeste', pontos: [[11.2, 21.4], [13.0, 23.0], [14.8, 21.4]], olhar: [-0.6, -0.8] },
  ],
  portais: [{ nome: 'Portal noroeste', p: [-14.6, -11.2] }, { nome: 'Portal sudeste', p: [12.4, 18.8] }],
  // nove setores contínuos, seguindo a arquitetura. y separa térreo e piso de cima.
  setores: [
    { id: 'jardim', nome: 'Jardim interno', rets: [[-3.8, 4.9, -7.8, 4.95]], y: [-1, 3] },
    { id: 'oeste', nome: 'Ala oeste', rets: [[-12.45, -3.8, -8.3, 5.1]], y: [-1, 3] },
    { id: 'leste', nome: 'Ala leste', rets: [[4.9, 10.7, -7.8, 3.4], [-3.8, 10.7, -12.3, -7.8]], y: [-1, 3] },
    { id: 'vestibulo', nome: 'Vestíbulo', rets: [[-12.45, -1.0, 5.1, 15.7], [-3.8, -1.0, 4.95, 5.1]], y: [-1, 3] },
    { id: 'salas', nome: 'Salas', rets: [[-1.0, 12.7, 4.95, 15.7], [4.9, 12.7, 3.4, 4.95]], y: [-1, 3] },
    { id: 'cimasul', nome: 'Quartos do sul', rets: [[-13.5, 13, 4.9, 16]], y: [3, 8] },
    { id: 'cimaoeste', nome: 'Quartos do oeste', rets: [[-13.5, 13, -9, 4.9]], y: [3, 8] },
    { id: 'joeste', nome: 'Jardim oeste', rets: [[-17.5, -12.45, -9, 16]], y: [-1.5, 3] },
    { id: 'jleste', nome: 'Jardim leste', rets: [[10.7, 17.5, -13, 3.4], [12.7, 17.5, 3.4, 16]], y: [-1.5, 3] },
  ],
  // bases holográficas permitidas para o núcleo do Zero (a sala sorteia de 4 a 6)
  zero: [
    { nome: 'Sala do relógio', p: [-8.2, 0.5, -4.2] }, { nome: 'Biblioteca', p: [-7.4, 0.5, 2.2] }, { nome: 'Rouparia', p: [7.0, 0.5, -5.4] },
    { nome: 'Sala de jantar', p: [8.4, 0.5, 7.6] }, { nome: 'Sala de visitas', p: [2.2, 0.5, 9.0] }, { nome: 'Jardim interno', p: [0.6, 0.5, -1.6] },
    { nome: 'Quarto sul', p: [-2.9, 4.0, 9.2] }, { nome: 'Sala de mapas', p: [-7.4, 4.0, 10.6] },
  ],
  // lugares onde uma vítima do Rescue pode estar (a sala sorteia três)
  vitimas: [
    { nome: 'Sala do relógio', p: [-9.0, 0.5, -3.0] }, { nome: 'Biblioteca', p: [-6.2, 0.5, 3.4] }, { nome: 'Lavanderia', p: [7.2, 0.5, 1.4] },
    { nome: 'Sala de estar', p: [-3.0, 0.5, 11.4] }, { nome: 'Cozinha', p: [6.6, 0.5, -10.9] }, { nome: 'Quarto leste', p: [1.6, 4.0, 8.4] },
    { nome: 'Quarto oeste', p: [-7.6, 4.0, 2.4] }, { nome: 'Sala de jantar', p: [8.6, 0.5, 9.4] },
  ],
  // tampa do alçapão do porão (o porão fica fora da arena)
  props: [{ tipo: 'tampa', pos: [0.24, 0.52, -9.05], tam: [1.2, 0.06, 1.5], cor: 0x5b3d26 }],
  treino: { alvos: [[-10, -11.5], [-7, -15], [-17, -7], [-12, -17.5], [-4, -13]] },
};
