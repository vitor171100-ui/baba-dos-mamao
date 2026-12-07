// src/utils/calculoNota.ts

/**
 * Calcula a média ponderada/amortecida de um jogador.
 * Se ele tem menos partidas que o limite, a nota base preenche o "vazio" na média.
 * 
 * @param notaInicial - Nota definida pela diretoria no cadastro.
 * @param historicoNotas - Array com as notas reais recebidas nas últimas partidas.
 * @param limitePartidas - Tamanho da janela para amortecimento (padrão: 10).
 * @returns Média final calculada e formatada com 1 casa decimal.
 */
export function calcularNotaAmortecida(
  notaInicial: number, 
  historicoNotas: number[], 
  limitePartidas: number = 10
): number {
  // Pega apenas as notas das últimas partidas até o limite definido
  const notasRecentes = historicoNotas.slice(-limitePartidas);
  const quantidadeJogada = notasRecentes.length;
  
  // Soma as notas reais recebidas
  let somaNotas = notasRecentes.reduce((acc, nota) => acc + nota, 0);
  
  // Se o jogador não atingiu o limite de partidas, "preenchemos" o peso restante com a nota inicial
  if (quantidadeJogada < limitePartidas) {
    const pesoFaltante = limitePartidas - quantidadeJogada;
    somaNotas += (notaInicial * pesoFaltante);
  }
  
  // A divisão é sempre pelo limite (ex: 10), garantindo o amortecimento
  const media = somaNotas / limitePartidas;
  
  return Number(media.toFixed(1));
}