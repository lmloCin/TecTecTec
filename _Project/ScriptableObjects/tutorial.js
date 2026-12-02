// =========================================================
// TUTORIAL da primeira partida: só o núcleo do jogo, em 3 cartões.
// As ondas esperam até o fim. O resto (Backspace, bônus, tinta,
// inimigos especiais) é ensinado na hora, pelas dicas (dicas.js).
//
// Passo: { texto, destaque, alvo, preparar(jogo), garantir(jogo), concluido(jogo, base), duracao }
//   texto:     frase do cartão; "destaque" é o trecho pintado de amarelo
//   alvo:      'palavra' | 'inimigo' | null — onde fica o holofote
//   preparar:  roda ao entrar no passo
//   garantir:  roda a cada quadro (recoloca o que sumiu: o passo nunca trava)
//   concluido: compara com "base" (estatísticas no início do passo)
//   duracao:   passo final, que termina sozinho depois de N segundos
// =========================================================
TTT.TUTORIAL = {
  passos: [
    {
      texto: 'DIGITE A PALAVRA ILUMINADA E APERTE ESPAÇO',
      destaque: 'APERTE ESPAÇO',
      alvo: 'palavra',
      concluido: (j, base) => j.stats.palavras - base.palavras >= 2,
    },
    {
      texto: 'CADA PALAVRA CERTA VIRA UM TIRO. DERRUBE O BORRÃO!',
      destaque: 'VIRA UM TIRO',
      alvo: 'inimigo',
      preparar: (j) => j.tutorialCriarBorrao(),
      garantir: (j) => { if (!j.inimigos.length) j.tutorialCriarBorrao(); },
      concluido: (j, base) => j.stats.abatidos > base.abatidos,
    },
    {
      texto: 'ISSO! AGORA VÊM AS ONDAS. ESC PAUSA.',
      destaque: 'ISSO!',
      alvo: null,
      duracao: 2.5,
    },
  ],
};
