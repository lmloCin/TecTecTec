// =========================================================
// Definições dos bônus: nome, etiqueta e o que fazem no jogo.
// A lógica de ativar fica em Scripts/jogo/bonus.js.
// Bônus chegam como palavra especial colorida no texto: digitá-la
// sem nenhum erro paga o bônus dela (cumulativo, sem timer).
// =========================================================
TTT.BONUS = {
  autocompletar: {
    nome: 'AUTO-COMPLETAR (TAB)',
    etiqueta: 'COMPLETAR (TAB)',
    cor: 'rosa',
    usos: 3, // TAB termina a palavra atual (exige 2+ letras certas)
    ativar(jogo) { jogo.usosTab += TTT.BONUS.autocompletar.usos; },
    desativar() { /* sem timer: acumula até o jogador usar */ },
  },
  escudo: {
    nome: 'ESCUDO (ENTER)',
    etiqueta: 'ESCUDO (ENTER)',
    cor: 'azulClaro',
    usos: 1, // ENTER empurra os borrões próximos e apaga a tinta da página
    ativar(jogo) { jogo.usosEscudo += TTT.BONUS.escudo.usos; },
    desativar() { /* sem timer: acumula até o jogador usar */ },
  },
  vida: {
    nome: 'VIDA',
    etiqueta: 'VIDA',
    cor: 'verde',
    instantaneo: true, // cura na hora, sem usos nem timer
    cura: TTT.CURA_VIDA,
    ativar(jogo) { jogo._curar(TTT.BONUS.vida.cura); }, // em blocos de vida
    desativar() { /* não persiste: o efeito é imediato */ },
  },
  // TODO bônus negativos (ex.: neblina, letras embaralhadas, palavras mais rápidas)
};