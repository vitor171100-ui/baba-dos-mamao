export function gerarSorteio(listaPresenca: any[], agruparConvidados: boolean = false, qtdTimesFixa?: number) {
  const totalJogadores = listaPresenca.length;
  if (totalJogadores < 10) return { erro: "Poucos jogadores confirmados (Mínimo 10)." };

  const goleiros = listaPresenca.filter(j => j.posicao === 'Goleiro');
  const linha = listaPresenca.filter(j => j.posicao !== 'Goleiro');
  
  const numTimes = qtdTimesFixa ? Math.min(3, qtdTimesFixa) : (linha.length >= 13 ? 3 : 2);

  let goleirosFixos = false;
  if (numTimes === 3 && goleiros.length === 2) {
    goleirosFixos = true;
  }

  const timesGoleiros: { [key: number]: any[] } = { 1: [], 2: [], 3: [] };
  const timesLinha: { [key: number]: any[] } = { 1: [], 2: [], 3: [] };

  // Distribui Goleiros
  if (!goleirosFixos) {
    const goleirosEmbaralhados = [...goleiros].sort(() => Math.random() - 0.5);
    goleirosEmbaralhados.forEach((gol, idx) => {
      timesGoleiros[(idx % numTimes) + 1].push(gol);
    });
  }

  // REGRA: REMANEJAMENTO INTELIGENTE (POSIÇÃO SECUNDÁRIA)
  const vagasPorPosicao: any = {
    'Zagueiro': numTimes * 1,
    'Lateral': numTimes * 2,
    'Meio-campo': numTimes * 1,
    'Atacante': numTimes * 1
  };

  linha.forEach(j => { 
    j.posicao_escalada = j.posicao; 
    j.jaSorteado = false; // FLAG para controle de pares padrinho/convidado
  });
  
  const posicoesOrdem = ['Zagueiro', 'Lateral', 'Meio-campo', 'Atacante', 'Não informada'];

  // Tira os excessos e joga para a secundária
  for (const pos of posicoesOrdem) {
    const jogadoresNestaPos = linha.filter(j => j.posicao_escalada === pos);
    const vagas = vagasPorPosicao[pos] || 99;

    if (jogadoresNestaPos.length > vagas) {
      jogadoresNestaPos.sort((a, b) => {
        const aTemSec = (a.posicao_secundaria && a.posicao_secundaria !== 'Nenhuma') ? 1 : 0;
        const bTemSec = (b.posicao_secundaria && b.posicao_secundaria !== 'Nenhuma') ? 1 : 0;
        if (aTemSec !== bTemSec) return aTemSec - bTemSec; 
        
        const pesoFixoA = a.tipo === 'Fixo' ? 100 : 0;
        const pesoFixoB = b.tipo === 'Fixo' ? 100 : 0;
        if (pesoFixoA !== pesoFixoB) return pesoFixoB - pesoFixoA; 
        
        return (Number(b.nota) || 0) - (Number(a.nota) || 0);
      });

      for (let i = vagas; i < jogadoresNestaPos.length; i++) {
        const jog = jogadoresNestaPos[i];
        if (jog.posicao_secundaria && jog.posicao_secundaria !== 'Nenhuma' && jog.posicao_secundaria !== jog.posicao_escalada) {
          jog.posicao_escalada = jog.posicao_secundaria; 
        }
      }
    }
  }

// DISTRIBUIÇÃO DINÂMICA POR POTES
  let timesBase = Array.from({ length: numTimes }, (_, i) => i + 1);

  for (const pos of posicoesOrdem) {
    let jogadoresPos = linha.filter(j => j.posicao_escalada === pos && !j.jaSorteado);
    
    // Adiciona um fator alto de aleatoriedade para embaralhar jogadores de níveis similares
    jogadoresPos.sort((a, b) => {
      const pesoFixoA = a.tipo === 'Fixo' ? 100 : 0;
      const pesoFixoB = b.tipo === 'Fixo' ? 100 : 0;
      const notaFinalA = pesoFixoA + (Number(a.nota) || 0) + (Math.random() * 2);
      const notaFinalB = pesoFixoB + (Number(b.nota) || 0) + (Math.random() * 2);
      return notaFinalB - notaFinalA; 
    });

    jogadoresPos.forEach(jog => {
      if (jog.jaSorteado) return; // Pula se já foi puxado pelo par

      // Descobre qual time tem MENOS jogadores no momento para manter o equilíbrio de quantidade
      const tamanhos = timesBase.map(t => ({ t, count: timesLinha[t].length }));
      const minSize = Math.min(...tamanhos.map(x => x.count));
      const timesMenores = tamanhos.filter(x => x.count === minSize).map(x => x.t);
      
      // Sorteia entre os times mais vazios
      const timeEscolhido = timesMenores[Math.floor(Math.random() * timesMenores.length)];
      
      timesLinha[timeEscolhido].push(jog);
      jog.jaSorteado = true;

      // REGRA: PUXAR O PARCEIRO PRO MESMO TIME
      if (agruparConvidados) {
        let par = null;
        if (jog.tipo === 'Convidado' && jog.indicado_por) {
          // Sorteou convidado -> puxa o padrinho
          par = linha.find(j => j.jogador_id === jog.indicado_por && !j.jaSorteado);
        } else if (jog.jogador_id) { 
          // Sorteou padrinho -> puxa o convidado dele
          par = linha.find(j => j.tipo === 'Convidado' && j.indicado_por === jog.jogador_id && !j.jaSorteado);
        }

        if (par) {
          timesLinha[timeEscolhido].push(par);
          par.jaSorteado = true;
        }
      }
    });
  }

  // EQUALIZADOR 1: QUANTIDADE DE JOGADORES
  let balanceadoQtd = false;
  let maxIteracoesQtd = 10;
  
  while (!balanceadoQtd && maxIteracoesQtd > 0) {
    const tamanhos = timesBase.map(t => timesLinha[t].length);
    const maxTamanho = Math.max(...tamanhos);
    const minTamanho = Math.min(...tamanhos);

    if (maxTamanho - minTamanho <= 1) {
      balanceadoQtd = true;
    } else {
      const timeMaior = timesBase.find(t => timesLinha[t].length === maxTamanho)!;
      const timeMenor = timesBase.find(t => timesLinha[t].length === minTamanho)!;
      
      // Pega um jogador aleatório da base do time maior (reserva)
      const randomIndex = Math.floor(Math.random() * Math.floor(timesLinha[timeMaior].length / 2)) + Math.floor(timesLinha[timeMaior].length / 2);
      const jogadorTransferido = timesLinha[timeMaior].splice(randomIndex, 1)[0];
      timesLinha[timeMenor].push(jogadorTransferido);
    }
    maxIteracoesQtd--;
  }

  // EQUALIZADOR 2: REFINAMENTO POR MÉDIA DE NOTAS (NOVO)
  let balanceadoForca = false;
  let maxIteracoesForca = 20;
  const diferencaAceitavel = 0.4; // Margem de erro aceitável entre a média dos times

  // Função para saber se o jogador não pode ser trocado de time (se tem vínculo de padrinho/convidado)
  const temVinculo = (jog: any) => {
    if (!agruparConvidados) return false;
    if (jog.tipo === 'Convidado' && jog.indicado_por) return true;
    if (jog.jogador_id && linha.some(j => j.tipo === 'Convidado' && j.indicado_por === jog.jogador_id)) return true;
    return false;
  };

  while (!balanceadoForca && maxIteracoesForca > 0) {
    const medias = timesBase.map(t => {
      const time = timesLinha[t];
      const soma = time.reduce((acc, j) => acc + (Number(j.nota) || 5), 0);
      return { t, media: time.length > 0 ? soma / time.length : 0 };
    });

    // Ordena do time de maior média para o de menor
    medias.sort((a, b) => b.media - a.media);
    const timeForte = medias[0];
    const timeFraco = medias[medias.length - 1];

    if (timeForte.media - timeFraco.media <= diferencaAceitavel) {
      balanceadoForca = true;
      break;
    }

    let trocou = false;
    const jogadoresForte = timesLinha[timeForte.t];
    const jogadoresFraco = timesLinha[timeFraco.t];

    // Ordenar do melhor pro pior no time Forte, e do pior pro melhor no time Fraco
    const indicesForte = jogadoresForte.map((_, i) => i).sort((a, b) => (Number(jogadoresForte[b].nota) || 5) - (Number(jogadoresForte[a].nota) || 5));
    const indicesFraco = jogadoresFraco.map((_, i) => i).sort((a, b) => (Number(jogadoresFraco[a].nota) || 5) - (Number(jogadoresFraco[b].nota) || 5));

    for (const i of indicesForte) {
      for (const k of indicesFraco) {
        const jForte = jogadoresForte[i];
        const jFraco = jogadoresFraco[k];

        // Regras para a troca acontecer de forma justa:
        // 1. Devem atuar na mesma posição para não desconfigurar a tática
        // 2. A nota do jogador do Time Forte tem que ser maior (para a troca fazer sentido matemático)
        // 3. Nenhum dos dois pode estar agrupado com padrinho/convidado
        if (
          jForte.posicao_escalada === jFraco.posicao_escalada &&
          (Number(jForte.nota) || 5) > (Number(jFraco.nota) || 5) &&
          !temVinculo(jForte) &&
          !temVinculo(jFraco)
        ) {
          // Efetua a troca (Trade)
          jogadoresForte[i] = jFraco;
          jogadoresFraco[k] = jForte;
          trocou = true;
          break;
        }
      }
      if (trocou) break;
    }

    // Se varreu o elenco e não achou ninguém da mesma posição sem vínculo para trocar, para o loop.
    if (!trocou) break;

    maxIteracoesForca--;
  }


  // FORMATAÇÃO FINAL PARA A TELA
  const timesFormatados: any = {};
  for (let tNum = 1; tNum <= numTimes; tNum++) {
    timesLinha[tNum].sort((a, b) => {
      const isFixoA = a.tipo === 'Fixo' ? 0 : 1;
      const isFixoB = b.tipo === 'Fixo' ? 0 : 1;
      if (isFixoA !== isFixoB) return isFixoA - isFixoB;
      return (Number(b.nota) || 0) - (Number(a.nota) || 0);
    });

    timesFormatados[`Time ${tNum}`] = {
      Goleiros: timesGoleiros[tNum] || [],
      Titulares: timesLinha[tNum].slice(0, 5),
      Reservas: timesLinha[tNum].slice(5)
    };
  }

  // Remove o Time 4 se existir e remove o Time 3 se estiver vazio (quando tem só 2 times jogando)
  delete timesFormatados['Time 4'];
  if (timesFormatados['Time 3'] && timesFormatados['Time 3'].Goleiros.length === 0 && timesFormatados['Time 3'].Titulares.length === 0 && timesFormatados['Time 3'].Reservas.length === 0) {
    delete timesFormatados['Time 3'];
  }

  const resultadoFinal = {
    times: timesFormatados,
    goleiros_fixos: goleirosFixos,
    lista_goleiros: goleiros
  };

  return { sorteio: JSON.stringify(resultadoFinal) };
}