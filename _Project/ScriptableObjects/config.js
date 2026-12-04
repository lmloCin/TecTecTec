// =========================================================
// Configurações globais do TecTecTec
// Todos os módulos penduram no namespace global TTT
// (scripts clássicos => o jogo abre direto do index.html, sem servidor).
// =========================================================
window.TTT = window.TTT || {};

TTT.LARGURA = 960;
TTT.ALTURA = 540;
TTT.FONTE = '"Press Start 2P", ui-monospace, monospace';

// ?debug na URL libera atalhos de teste (teclas 1, 2, 3 ativam bônus)
TTT.DEBUG = new URLSearchParams(location.search).has('debug');

// Paleta PICO-8 — base do visual 8 bits
TTT.CORES = {
  preto: '#000000',
  fundo: '#0f0f1b',
  azul: '#1d2b53',
  roxo: '#7e2553',
  verdeEscuro: '#008751',
  marrom: '#ab5236',
  marromEscuro: '#291814',
  cinzaEscuro: '#5f574f',
  cinza: '#c2c3c7',
  branco: '#fff1e8',
  vermelho: '#ff004d',
  laranja: '#ffa300',
  amarelo: '#ffec27',
  verde: '#00e436',
  azulClaro: '#29adff',
  rosa: '#ff77a8',
  pele: '#ffccaa',
};

// Vida em BLOCOS (como corações): todo dano e cura é um número de blocos,
// em passos de meio bloco. O total de blocos depende da dificuldade (dif.vida).
// Cura paga pelo bônus de VIDA (palavra especial verde), em qualquer momento:
TTT.CURA_VIDA = 2;

// Relatório ao fim de cada onda (sobrevivência). Dois formatos:
//  - cartão grande: o jogo congela até o ESPAÇO (ou toque). Nos primeiros
//    "bloqueio" segundos o espaço é ignorado (quem estava no meio de uma palavra);
//  - faixa compacta: aparece durante o respiro e some sozinha (sem parar o jogo).
// Modos (OPÇÕES › RELATÓRIO DA ONDA):
//  - inteligente (padrão): só para nos momentos que valem a leitura (onda forte,
//    nota S ou C, melhor WPM da rodada); nas outras, faixa compacta;
//  - esperar: sempre o cartão grande;  - automatico: sempre a faixa compacta.
// Nota da onda: a primeira regra atendida vale (precisão em %, vida em blocos).
TTT.RELATORIO_ONDA = {
  bloqueio: 0.8,
  respiroCompacto: 3,   // segundos mínimos de respiro quando a faixa compacta aparece
  modos: [
    { id: 'inteligente', nome: 'INTELIGENTE', descricao: 'PARA SÓ NAS ONDAS QUE IMPORTAM' },
    { id: 'esperar',     nome: 'SEMPRE ESPERAR', descricao: 'PARA EM TODA ONDA ATÉ O ESPAÇO' },
    { id: 'automatico',  nome: 'AUTOMÁTICO', descricao: 'NUNCA PARA: SÓ UMA FAIXA RÁPIDA' },
  ],
  notas: [
    { nota: 'S', precisaoMin: 98, vidaPerdidaMax: 0, cor: 'amarelo' },
    { nota: 'A', precisaoMin: 95, vidaPerdidaMax: 1, cor: 'verde' },
    { nota: 'B', precisaoMin: 90, vidaPerdidaMax: Infinity, cor: 'azulClaro' },
    { nota: 'C', precisaoMin: 0, vidaPerdidaMax: Infinity, cor: 'cinza' },
  ],
};

// Intensidade dos efeitos visuais (OPÇÕES › JOGO e pausa). As animações dos personagens ficam sempre.
// tremor / particulas: multiplicadores | maxParticulas: teto na tela
// micropausa: congela o combate por um instante nos golpes fortes (a digitação nunca para)
// extras: rastros, confete e anéis de choque
TTT.INTENSIDADES = [
  { id: 'normal',    nome: 'NORMAL',    descricao: 'TREMOR, RASTROS E CONFETE', tremor: 1, particulas: 1, maxParticulas: 320, micropausa: true, extras: true },
  { id: 'reduzida',  nome: 'REDUZIDA',  descricao: 'POUCO TREMOR E MENOS PARTÍCULAS', tremor: 0.35, particulas: 0.5, maxParticulas: 140, micropausa: false, extras: true },
  { id: 'desligada', nome: 'DESLIGADA', descricao: 'SEM TREMOR, RASTROS NEM CONFETE', tremor: 0, particulas: 0.25, maxParticulas: 60, micropausa: false, extras: false },
];

TTT.MODOS = {
  sobrevivencia: { id: 'sobrevivencia', nome: 'SOBREVIVÊNCIA', temVida: true },
  zen:           { id: 'zen',           nome: 'ZEN',           temVida: false },
};

// velocidade:      px/s dos borrões na onda 1
// aceleracao:      +% de velocidade por onda
// ritmo:           multiplica o intervalo entre borrões (menor = mais borrões)
// vidaInimigo:     vida do borrão na onda 1 (cada letra certa tira 1, × combo)
// vidaPorOnda:     vida extra por onda
// velProjetil:     multiplica a velocidade das gotas de tinta
// pavio:           segundos até a palavra corrompida explodir
// maxCorrompidas:  quantas palavras podem estar corrompidas ao mesmo tempo
// chanceBonus:     chance de uma palavra do texto ser especial (colorida: paga bônus)
// orcamento:       pontos para "comprar" os borrões da onda: base + porOnda × (onda − 1)
//                  (cada 4ª onda é FORTE: ×1,35; a seguinte é mais leve: ×0,85)
// maxNaTela:       teto de borrões vivos ao mesmo tempo: base + porOnda × (onda − 1), até "teto"
// respiro:         segundos de calma entre uma onda e a próxima
// inimigos:        tipos especiais { tipo: { onda, peso, max } }: onda em que é liberado,
//                  peso no sorteio (o comum pesa 10) e máximo por onda (opcional;
//                  maxDepois: { onda, max } troca o máximo a partir de uma onda).
//                  Na onda em que é liberado, o tipo entra garantido uma vez (para ensinar).
//                  O custo de cada tipo fica em TTT.INIMIGOS.
// maxEspelhadas:   quantas palavras podem estar espelhadas pela traça ao mesmo tempo
// vida:            blocos de vida no começo (e máximo)
// dano:            blocos perdidos: borrão que chega / tinta que explode /
//                  palavra FECHADA errada / tecla errada. A punição fica na palavra
//                  fechada errada: errar a letra e corrigir antes do espaço não custa vida.
// curaCapitulo:    blocos recuperados ao concluir um capítulo
// Custo de cada borrão no orçamento da onda (o mais forte custa mais)
//   comum     (roxo)   desce até o macaco
//   respingo  (verde)  estoura em 3 gotinhas rápidas ao morrer
//   traca     (marrom) lança traças que espelham palavras à frente
//   atirador  (vermelho) lança tinta que corrompe palavras (pavio)
//   grande    (roxo)   o dobro de vida, mais lento
//   corretivo (branco) enquanto vivo, só a palavra atual e a próxima aparecem
//   carimbo   (cinza)  3 camadas de papel: cada tiro tira uma, depois a vida (o "chefinho")
TTT.INIMIGOS = {
  comum:     { custo: 1,   peso: 10 },
  respingo:  { custo: 1.5 },
  traca:     { custo: 1.5 },
  atirador:  { custo: 2 },
  grande:    { custo: 2 },
  corretivo: { custo: 3 },
  carimbo:   { custo: 5 },
};

TTT.DIFICULDADES = {
  facil: {
    id: 'facil', nome: 'FÁCIL',
    velocidade: 13, aceleracao: 0.06, ritmo: 1.25,
    vidaInimigo: 6, vidaPorOnda: 1.5,
    velProjetil: 0.8,
    pavio: 9, maxCorrompidas: 1,
    chanceBonus: 0.05,
    orcamento: { base: 4, porOnda: 1.2 },
    maxNaTela: { base: 3, porOnda: 0.5, teto: 7 },
    respiro: 4,
    inimigos: {
      traca:     { onda: 2, peso: 4 },
      respingo:  { onda: 3, peso: 3 },
      grande:    { onda: 4, peso: 2 },
      corretivo: { onda: 7, peso: 1, max: 1 },
      carimbo:   { onda: 9, peso: 0.5, max: 1 },
    },
    maxEspelhadas: 1,
    vida: 12, curaCapitulo: 1,
    dano: { borrao: 2, tinta: 1, palavraErrada: 0.5, tecla: 0 },
  },
  normal: {
    id: 'normal', nome: 'NORMAL',
    velocidade: 17, aceleracao: 0.08, ritmo: 1,
    vidaInimigo: 8, vidaPorOnda: 2,
    velProjetil: 1,
    pavio: 7, maxCorrompidas: 2,
    chanceBonus: 0.04,
    orcamento: { base: 5, porOnda: 1.6 },
    maxNaTela: { base: 4, porOnda: 0.5, teto: 9 },
    respiro: 3,
    inimigos: {
      traca:     { onda: 2, peso: 8 },
      respingo:  { onda: 2, peso: 3 },
      atirador:  { onda: 3, peso: 3, max: 3 },
      grande:    { onda: 4, peso: 2 },
      corretivo: { onda: 5, peso: 1.5, max: 1 },
      carimbo:   { onda: 7, peso: 0.6, max: 1, maxDepois: { onda: 12, max: 2 } },
    },
    maxEspelhadas: 2,
    vida: 10, curaCapitulo: 1,
    dano: { borrao: 2, tinta: 1, palavraErrada: 0.5, tecla: 0 },
  },
  dificil: {
    id: 'dificil', nome: 'DIFÍCIL',
    velocidade: 22, aceleracao: 0.1, ritmo: 0.75,
    vidaInimigo: 10, vidaPorOnda: 2.5,
    velProjetil: 1.3,
    pavio: 5, maxCorrompidas: 3,
    chanceBonus: 0.03,
    orcamento: { base: 6, porOnda: 2 },
    maxNaTela: { base: 5, porOnda: 0.6, teto: 11 },
    respiro: 2.5,
    inimigos: {
      traca:     { onda: 1, peso: 10 },
      respingo:  { onda: 1, peso: 4 },
      atirador:  { onda: 2, peso: 4, max: 4 },
      grande:    { onda: 3, peso: 2 },
      corretivo: { onda: 4, peso: 2, max: 1 },
      carimbo:   { onda: 5, peso: 1, max: 2 },
    },
    maxEspelhadas: 3,
    vida: 8, curaCapitulo: 1,
    dano: { borrao: 2, tinta: 1.5, palavraErrada: 1, tecla: 0 },
  },
};

// Layout do teclado do jogador. Sem acentos, as palavras chegam já sem
// acento e sem cedilha ("coração" vira "coracao").
TTT.TECLADOS = {
  abnt2: { id: 'abnt2', nome: 'ABNT2', descricao: 'COM ACENTOS E Ç', acentos: true },
  us:    { id: 'us',    nome: 'US',    descricao: 'SEM ACENTOS NEM Ç', acentos: false },
};
