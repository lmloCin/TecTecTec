// =========================================================
// Dicas na hora: aparecem na PRIMEIRA vez que algo acontece
// numa partida (e nunca mais, salvo em OPÇÕES › REVER DICAS).
// Ensinam no momento em que a regra importa, sem interromper.
// Os gatilhos ficam em Scripts/jogo/jogo.js (this._dica(id)).
// =========================================================
TTT.DICAS = {
  erro_letra:          'BACKSPACE CORRIGE · CTRL+BACKSPACE APAGA A PALAVRA',
  palavra_errada:      'PALAVRA FECHADA ERRADA CUSTA VIDA. CORRIJA ANTES DO ESPAÇO',
  combo10:             'COMBO 10: TIROS ×1,5! CHEGUE A 25 PARA ×2',
  bonus_autocompletar: 'TAB: COM 2 LETRAS CERTAS, COMPLETA A PALAVRA',
  bonus_escudo:        'ENTER: EMPURRA OS BORRÕES E LIMPA A TINTA',
  tinta:               'DIGITE A PALAVRA QUE PISCA ANTES DO PAVIO ACABAR',
  espelhada:           'TRAÇA! DIGITE A PALAVRA COMO ESTÁ ESCRITA',
  inimigo_corretivo:   'CORRETIVO: SÓ 2 PALAVRAS FICAM LEGÍVEIS. DERRUBE-O',
  inimigo_carimbo:     'CARIMBO: CADA TIRO TIRA 1 CAMADA. PALAVRA CURTA SERVE',
  inimigo_respingo:    'RESPINGO: CUIDADO COM AS GOTINHAS QUANDO ELE ESTOURA',
  vida_baixa:          'VIDA BAIXA! A PALAVRA VERDE CURA',
};

// Almanaque do manual (OPÇÕES › COMO JOGAR): uma linha por borrão.
// Tipos ainda não encontrados aparecem como "???".
TTT.ALMANAQUE = [
  { tipo: 'comum',     nome: 'BORRÃO',    texto: 'DESCE ATÉ O MACACO. CADA PALAVRA CERTA É UM TIRO.' },
  { tipo: 'grande',    nome: 'GRANDE',    texto: 'O DOBRO DE VIDA, MAIS LENTO.' },
  { tipo: 'atirador',  nome: 'ATIRADOR',  texto: 'JOGA TINTA NO TEXTO: DIGITE A PALAVRA ANTES DO PAVIO.' },
  { tipo: 'respingo',  nome: 'RESPINGO',  texto: 'AO MORRER, ESTOURA EM 3 GOTINHAS RÁPIDAS.' },
  { tipo: 'traca',     nome: 'TRAÇA',     texto: 'ESPELHA PALAVRAS: DIGITE COMO ESTÁ ESCRITO.' },
  { tipo: 'corretivo', nome: 'CORRETIVO', texto: 'ESCONDE O TEXTO: SÓ 2 PALAVRAS FICAM LEGÍVEIS.' },
  { tipo: 'carimbo',   nome: 'CARIMBO',   texto: '3 CAMADAS: CADA TIRO TIRA UMA, DEPOIS A VIDA.' },
];
