// =========================================================
// Animações do macaco (dados). Quem executa é Scripts/jogo/macaco.js.
//
//  dur         segundos em que a pose vale (depois volta a digitar/respirar)
//  prioridade  uma animação só é trocada por outra de prioridade igual ou maior
//  maoE, maoD  alvo das mãos [x, y] em pixels do sprite, a partir do centro do topo
//              da máquina (y negativo = para cima). Sem elas, as mãos seguem digitando
//  olhos       'abertos' | 'fechados' | 'apertados' | 'felizes'
//  boca        'neutra' | 'sorriso' | 'aberta' | 'careta'
//  corpo       pose do corpo: { x, y, sx, sy } (sx/sy = esticar e achatar)
//  impulso     empurrão inicial nas molas do corpo: { x, y, sx, sy }
//  tremer      amplitude do tremor, em pixels do sprite (some ao longo da animação)
//  pulo        { altura, hz }: pulinhos
//  brilho      nome da cor (TTT.CORES) das faíscas em volta
//  folhas      quantas folhas são jogadas para o alto
//
// As transições entre poses são feitas por molas: nada troca de um quadro para o outro.
// =========================================================
TTT.ANIMACOES = TTT.ANIMACOES || {};

TTT.ANIMACOES.macaco = {
  erro: {
    dur: 0.25, prioridade: 2,
    olhos: 'apertados', boca: 'careta', impulso: { x: 14 },
  },
  palavraErrada: { // mão na testa
    dur: 0.55, prioridade: 3,
    maoD: [2, -12], olhos: 'fechados', boca: 'careta',
    corpo: { y: 0.6 }, impulso: { sy: -2, sx: 1.5 },
  },
  dano: { // as duas mãos na cabeça
    dur: 0.85, prioridade: 6,
    maoE: [-5, -14], maoD: [5, -14], olhos: 'apertados', boca: 'aberta',
    corpo: { y: 0.8, sy: 0.94, sx: 1.04 }, impulso: { sy: -6, sx: 5 }, tremer: 0.8,
  },
  bonus: { // braços para cima
    dur: 0.65, prioridade: 3,
    maoE: [-8, -15], maoD: [8, -15], olhos: 'felizes', boca: 'sorriso',
    impulso: { y: -30, sy: 3, sx: -2 },
  },
  cura: {
    dur: 0.9, prioridade: 3,
    olhos: 'felizes', boca: 'sorriso', impulso: { sy: 2.5, sx: -1.5 }, brilho: 'verde',
  },
  escudo: { // empurra para a frente
    dur: 0.5, prioridade: 4,
    maoE: [-10, -8], maoD: [10, -8], olhos: 'apertados', boca: 'careta',
    impulso: { sy: -3, sx: 4 }, brilho: 'azulClaro',
  },
  capitulo: { // punho para o alto
    dur: 0.8, prioridade: 3,
    maoD: [8, -16], olhos: 'felizes', boca: 'sorriso', impulso: { y: -28, sy: 3, sx: -2 },
  },
  combo10: { dur: 0.8, prioridade: 2, olhos: 'felizes', boca: 'sorriso', impulso: { sy: 3, sx: -2 } },
  combo25: { dur: 1.2, prioridade: 3, olhos: 'felizes', boca: 'sorriso', pulo: { altura: 2.5, hz: 2.5 } },
  derrota: { // cai sobre a máquina
    dur: Infinity, prioridade: 9,
    maoE: [-9, 2], maoD: [9, 2], olhos: 'fechados', boca: 'careta',
    corpo: { y: 4, sy: 0.72, sx: 1.12 }, impulso: { y: -20, sy: 4 },
  },
  vitoria: { // joga as folhas para o alto
    dur: Infinity, prioridade: 9,
    maoE: [-8, -16], maoD: [8, -16], olhos: 'felizes', boca: 'sorriso',
    impulso: { y: -30, sy: 4, sx: -3 }, pulo: { altura: 2, hz: 2.2 }, folhas: 14,
  },
};
