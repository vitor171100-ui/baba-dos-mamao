import { useState, useEffect } from 'react';
import TelaVitoriaTorneio from '../torneio/TelaVitoriaTorneio';

interface AbaTorneioJogadorProps {
  partidaAtual: any;
  confirmados: any[];
  getNomeTimeDisplay: (nomeOriginal: string) => string;
  formatarHora: (hora: string) => string;
  copiarListaParaWhatsApp: () => void;
}

type TelaTorneioJogador = 'CONVOCADOS' | 'TIMES' | 'VITORIA';

export default function AbaTorneioJogador({
  partidaAtual,
  confirmados,
  getNomeTimeDisplay,
  formatarHora,
  copiarListaParaWhatsApp
}: AbaTorneioJogadorProps) {
  const [gerandoImagem, setGerandoImagem] = useState(false);

  const dadosSorteio = (() => {
    if (!partidaAtual?.times_sorteados) return { times: {} as Record<string, any> };
    try {
      const parsed = JSON.parse(partidaAtual.times_sorteados);
      return { times: parsed?.times || {} };
    } catch {
      return { times: {} as Record<string, any> };
    }
  })();

  const timesEntries = Object.entries(dadosSorteio.times || {}).slice(0, 3);
  const timesSorteadosExistem = timesEntries.length > 0;
  const torneioEncerrado = partidaAtual?.status === 'ENCERRADA';

  const [telaAtiva, setTelaAtiva] = useState<TelaTorneioJogador>(() =>
    torneioEncerrado ? 'VITORIA' : 'CONVOCADOS'
  );

  useEffect(() => {
    if (torneioEncerrado) {
      setTelaAtiva('VITORIA');
    } else if (telaAtiva === 'VITORIA') {
      setTelaAtiva('CONVOCADOS');
    }
  }, [torneioEncerrado]);

  useEffect(() => {
    if (!timesSorteadosExistem && telaAtiva === 'TIMES') {
      setTelaAtiva('CONVOCADOS');
    }
  }, [timesSorteadosExistem, telaAtiva]);

  const carregarImagem = (src: string): Promise<HTMLImageElement | null> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  };

  const desenharRetanguloArredondado = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  const baixarImagemConvocados = async () => {
    if (!partidaAtual || confirmados.length === 0 || gerandoImagem) return;
    setGerandoImagem(true);

    try {
      const colunas = confirmados.length > 14 ? 2 : 1;
      const linhas = Math.ceil(confirmados.length / colunas);
      const largura = 1080;
      const alturaCabecalho = 360;
      const alturaItem = 64;
      const gapItem = 14;
      const alturaRodape = 110;
      const altura = Math.max(
        1080,
        alturaCabecalho + linhas * (alturaItem + gapItem) + alturaRodape
      );

      const canvas = document.createElement('canvas');
      canvas.width = largura;
      canvas.height = altura;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const bgGrad = ctx.createLinearGradient(0, 0, 0, altura);
      bgGrad.addColorStop(0, '#071b3e');
      bgGrad.addColorStop(0.45, '#040e22');
      bgGrad.addColorStop(1, '#020611');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, largura, altura);

      ctx.save();
      const numRaios = 11;
      for (let i = 0; i < numRaios; i++) {
        const angulo = -0.65 + (i / (numRaios - 1)) * 1.3;
        const raioGrad = ctx.createLinearGradient(
          largura / 2,
          0,
          largura / 2 + Math.sin(angulo) * 900,
          620
        );
        raioGrad.addColorStop(0, 'rgba(125, 211, 252, 0.22)');
        raioGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.06)');
        raioGrad.addColorStop(1, 'rgba(4, 14, 34, 0)');

        ctx.fillStyle = raioGrad;
        ctx.beginPath();
        ctx.moveTo(largura / 2 - 22, 0);
        ctx.lineTo(largura / 2 + 22, 0);
        ctx.lineTo(largura / 2 + Math.sin(angulo) * 920 + 95, 640);
        ctx.lineTo(largura / 2 + Math.sin(angulo) * 920 - 95, 640);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      ctx.translate(largura - 140, 170);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 170, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const sx = Math.cos(a) * 85;
        const sy = Math.sin(a) * 85;
        ctx.beginPath();
        for (let p = 0; p < 10; p++) {
          const r = p % 2 === 0 ? 34 : 14;
          const pa = a + (p * Math.PI) / 5;
          const px = sx + Math.cos(pa) * r;
          const py = sy + Math.sin(pa) * r;
          if (p === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(224, 242, 254, 0.06)';
        ctx.fill();
      }
      ctx.restore();

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.25)';
      ctx.lineWidth = 2;
      desenharRetanguloArredondado(ctx, 28, 28, largura - 56, altura - 56, 28);
      ctx.stroke();

      const logoImg = await carregarImagem('/logo-champions.png');
      let cursorY = 62;
      if (logoImg) {
        const logoH = 115;
        const logoW = (logoImg.width / logoImg.height) * logoH;
        ctx.drawImage(logoImg, (largura - logoW) / 2, cursorY, logoW, logoH);
        cursorY += logoH + 22;
      } else {
        cursorY += 24;
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '800 18px sans-serif';
      ctx.fillText('UEFA CHAMPIONS LEAGUE • BABA DOS MAMÃO', largura / 2, cursorY);
      cursorY += 46;

      const titleGrad = ctx.createLinearGradient(0, cursorY - 36, 0, cursorY + 8);
      titleGrad.addColorStop(0, '#ffffff');
      titleGrad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = titleGrad;
      ctx.font = '900 46px sans-serif';
      ctx.fillText('CONVOCADOS OFICIAIS', largura / 2, cursorY);
      cursorY += 36;

      const horaFmt = formatarHora(partidaAtual.hora_partida);
      ctx.fillStyle = '#bae6fd';
      ctx.font = '600 21px sans-serif';
      ctx.fillText(
        `${partidaAtual.data_partida || ''} • ${horaFmt} • ${partidaAtual.local || ''} (${confirmados.length} atletas)`,
        largura / 2,
        cursorY
      );

      cursorY += 28;
      const lineGrad = ctx.createLinearGradient(120, cursorY, largura - 120, cursorY);
      lineGrad.addColorStop(0, 'rgba(125,211,252,0)');
      lineGrad.addColorStop(0.5, 'rgba(224,242,254,0.65)');
      lineGrad.addColorStop(1, 'rgba(125,211,252,0)');
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(120, cursorY);
      ctx.lineTo(largura - 120, cursorY);
      ctx.stroke();

      const inicioListaY = cursorY + 32;
      const margemX = 64;
      const gapColuna = 24;
      const larguraCard =
        colunas === 2 ? (largura - margemX * 2 - gapColuna) / 2 : largura - margemX * 2;

      const ordenados = [...confirmados].sort((a, b) => {
        if (a.posicao === 'Goleiro' && b.posicao !== 'Goleiro') return -1;
        if (a.posicao !== 'Goleiro' && b.posicao === 'Goleiro') return 1;
        return String(a.nome || '').localeCompare(String(b.nome || ''));
      });

      ordenados.forEach((atleta, idx) => {
        const col = colunas === 2 ? idx % 2 : 0;
        const row = colunas === 2 ? Math.floor(idx / 2) : idx;
        const x = margemX + col * (larguraCard + gapColuna);
        const y = inicioListaY + row * (alturaItem + gapItem);

        ctx.fillStyle = 'rgba(9, 25, 51, 0.88)';
        desenharRetanguloArredondado(ctx, x, y, larguraCard, alturaItem, 14);
        ctx.fill();

        ctx.strokeStyle =
          atleta.posicao === 'Goleiro'
            ? 'rgba(125, 211, 252, 0.55)'
            : 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#38bdf8';
        ctx.font = '800 18px monospace';
        ctx.fillText(String(idx + 1).padStart(2, '0'), x + 18, y + 38);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 22px sans-serif';
        const nomeBase = String(atleta.nome || 'Atleta');
        const nomeExibido = nomeBase.length > 22 ? `${nomeBase.slice(0, 21)}…` : nomeBase;
        ctx.fillText(nomeExibido, x + 56, y + 39);

        const posTexto = String(atleta.posicao || 'Linha').toUpperCase();
        ctx.font = '800 14px sans-serif';
        const badgeW = Math.max(108, ctx.measureText(posTexto).width + 26);
        const badgeH = 32;
        const badgeX = x + larguraCard - badgeW - 14;
        const badgeY = y + (alturaItem - badgeH) / 2;

        ctx.fillStyle =
          atleta.posicao === 'Goleiro'
            ? 'rgba(125, 211, 252, 0.22)'
            : 'rgba(4, 12, 26, 0.9)';
        desenharRetanguloArredondado(ctx, badgeX, badgeY, badgeW, badgeH, 8);
        ctx.fill();

        ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = atleta.posicao === 'Goleiro' ? '#e0f2fe' : '#93c5fd';
        ctx.fillText(posTexto, badgeX + badgeW / 2, badgeY + 21);
      });

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
      ctx.font = '600 16px sans-serif';
      ctx.fillText(
        'UEFA CHAMPIONS LEAGUE EDITION • BABA DOS MAMÃO',
        largura / 2,
        altura - 48
      );

      const link = document.createElement('a');
      link.download = `convocados-champions-${partidaAtual.data_partida || 'torneio'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Erro ao gerar imagem dos convocados:', err);
      alert('Não foi possível gerar a imagem dos convocados.');
    } finally {
      setGerandoImagem(false);
    }
  };

  const timesEntriesTyped = timesEntries as [string, any][];

  return (
    <div className="animate-fade-in bg-[#040b18] text-slate-100 p-6 md:p-10 rounded-3xl border border-sky-400/25 shadow-[0_0_50px_rgba(14,116,144,0.22)] relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-500/20 via-[#061329] to-[#030712] pointer-events-none"></div>
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-56 bg-cyan-400/15 rounded-full blur-[110px] pointer-events-none"></div>
      <div className="absolute -right-24 -bottom-24 w-96 h-96 bg-blue-700/20 rounded-full blur-[110px] pointer-events-none"></div>

      <div className="relative z-10">
        {/* CABEÇALHO CHAMPIONS */}
        <div className="text-center mb-8">
          <img
            src="/logo-champions.png"
            alt="UEFA Champions League"
            className="w-32 md:w-44 mx-auto mb-5 drop-shadow-[0_0_18px_rgba(186,230,253,0.45)]"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
          <span className="inline-block text-[10px] font-black tracking-[0.28em] uppercase text-sky-300 bg-sky-500/10 border border-sky-400/30 px-3.5 py-1 rounded-full mb-3">
            UEFA Champions League • 3 Equipes
          </span>
          <h2 className="text-3xl md:text-5xl font-black tracking-[0.16em] bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent uppercase mb-2">
            Champions League
          </h2>
          <p className="text-sky-200/70 font-semibold tracking-[0.22em] text-xs md:text-sm uppercase">
            Baba dos Mamão • {partidaAtual?.data_partida || ''} às {formatarHora(partidaAtual?.hora_partida)} • {partidaAtual?.local || ''}
          </p>
        </div>

        {torneioEncerrado ? (
          <TelaVitoriaTorneio
            partidaAtual={partidaAtual}
            confirmados={confirmados}
            timesEntries={timesEntriesTyped}
            getNomeTimeDisplay={getNomeTimeDisplay}
            badgeLabel="Campeão da Champions"
          />
        ) : (
          <>
            {/* NAVEGAÇÃO DAS TELAS DO TORNEIO (JOGADOR) */}
            <div className="flex flex-wrap justify-center gap-2 mb-10 bg-[#07152c]/90 border border-sky-400/25 p-2 rounded-2xl">
              <button
                type="button"
                onClick={() => setTelaAtiva('CONVOCADOS')}
                className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
                  telaAtiva === 'CONVOCADOS'
                    ? 'bg-gradient-to-r from-sky-300 via-white to-slate-200 text-[#040b18] shadow-md'
                    : 'text-sky-200/80 hover:bg-sky-400/10'
                }`}
              >
                1. Convocados ({confirmados.length})
              </button>

              {timesSorteadosExistem && (
                <button
                  type="button"
                  onClick={() => setTelaAtiva('TIMES')}
                  className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
                    telaAtiva === 'TIMES'
                      ? 'bg-gradient-to-r from-sky-300 via-white to-slate-200 text-[#040b18] shadow-md'
                      : 'text-sky-200/80 hover:bg-sky-400/10'
                  }`}
                >
                  2. Times
                </button>
              )}
            </div>

            {/* TELA 1: CONVOCADOS */}
            {telaAtiva === 'CONVOCADOS' && (
              <div className="animate-fade-in">
                <div className="bg-[#091933]/90 border border-sky-400/30 rounded-2xl p-6 md:p-8 mb-8 flex flex-col md:flex-row items-center justify-between gap-6 backdrop-blur-sm">
                  <div className="text-left">
                    <span className="text-[10px] font-black tracking-widest text-[#040b18] bg-gradient-to-r from-sky-300 via-white to-slate-300 px-3 py-1 rounded-sm uppercase mb-2 inline-block">
                      Convocação Oficial
                    </span>
                    <h3 className="text-xl font-bold text-white">
                      {partidaAtual.data_partida} às {formatarHora(partidaAtual.hora_partida)}
                    </h3>
                    <p className="text-sky-300 text-sm mt-1">📍 {partidaAtual.local}</p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                    <button
                      type="button"
                      onClick={copiarListaParaWhatsApp}
                      className="w-full sm:w-auto bg-transparent hover:bg-sky-400/10 text-slate-200 font-bold py-2.5 px-4 rounded-lg border border-sky-400/35 transition-colors text-xs"
                    >
                      📋 Copiar Lista
                    </button>
                    <button
                      type="button"
                      onClick={baixarImagemConvocados}
                      disabled={gerandoImagem || confirmados.length === 0}
                      className="w-full sm:w-auto bg-gradient-to-r from-sky-300 via-white to-slate-200 hover:opacity-95 disabled:opacity-50 text-[#040b18] font-black py-2.5 px-4 rounded-lg transition-opacity text-xs shadow-[0_0_15px_rgba(125,211,252,0.3)]"
                    >
                      {gerandoImagem ? '⏳ Gerando Arte...' : '🖼️ Baixar Arte Convocados'}
                    </button>
                  </div>
                </div>

                {confirmados.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {confirmados.map((c) => (
                      <div
                        key={c.id_presenca}
                        className="bg-[#08152b]/80 border border-sky-900/80 p-4 rounded-lg flex justify-between items-center hover:border-sky-400/50 transition-colors group"
                      >
                        <div>
                          <span className="font-bold text-slate-100 group-hover:text-white transition-colors">
                            {c.nome}
                          </span>
                          {c.tipo === 'Convidado' && (
                            <span className="block text-[9px] text-sky-300/80 uppercase tracking-widest mt-0.5">
                              Convidado
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-300 font-black uppercase tracking-widest bg-[#040c1a] border border-sky-900/70 px-2 py-1 rounded group-hover:text-sky-300 group-hover:border-sky-400/40 transition-colors">
                          {c.posicao}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-slate-500 py-10 font-medium">
                    Nenhum jogador convocado para este torneio ainda.
                  </p>
                )}
              </div>
            )}

            {/* TELA 2: TIMES (SÓ QUANDO SORTEADOS) */}
            {telaAtiva === 'TIMES' && timesSorteadosExistem && (
              <div className="animate-fade-in">
                <div className="text-center mb-8">
                  <span className="text-[10px] font-black tracking-widest text-[#040b18] bg-gradient-to-r from-sky-300 via-white to-slate-300 px-3 py-1 rounded-sm uppercase mb-2 inline-block">
                    Equipes Sorteadas
                  </span>
                  <h3 className="bg-gradient-to-r from-sky-200 via-white to-slate-300 bg-clip-text text-transparent font-black text-2xl md:text-3xl uppercase tracking-[0.18em]">
                    Clubes da Champions
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {timesEntries.map(([nomeTime, elenco]: any) => (
                    <div
                      key={nomeTime}
                      className="bg-[#08152b]/95 border border-sky-400/35 rounded-2xl overflow-hidden shadow-2xl relative group hover:border-sky-200/70 transition-all duration-300"
                    >
                      <div className="h-2 w-full bg-gradient-to-r from-blue-600/40 via-sky-200 to-blue-600/40"></div>
                      <div className="py-5 px-4 text-center border-b border-sky-900/80 bg-[#061124]">
                        <span className="text-[9px] font-black uppercase tracking-[0.25em] text-sky-300/70 block mb-1">
                          ★ {nomeTime}
                        </span>
                        <h4 className="text-xl font-black text-white uppercase tracking-widest">
                          {getNomeTimeDisplay(nomeTime)}
                        </h4>
                      </div>

                      <div className="p-6">
                        {elenco.Goleiros?.length > 0 && (
                          <div className="mb-5 pb-4 border-b border-sky-900/60">
                            <p className="text-[10px] text-sky-300/70 font-bold uppercase tracking-widest mb-1.5">
                              Muralha
                            </p>
                            <p className="font-bold text-sky-200 flex items-center gap-2">
                              🧤 {elenco.Goleiros[0].nome}
                            </p>
                          </div>
                        )}

                        <div className="mb-5">
                          <p className="text-[10px] text-sky-300/70 font-bold uppercase tracking-widest mb-2">
                            Linha
                          </p>
                          <ul className="space-y-2">
                            {(elenco.Titulares || []).map((t: any) => (
                              <li
                                key={t.id_presenca}
                                className="flex justify-between items-center text-sm"
                              >
                                <span className="font-bold text-slate-200">{t.nome}</span>
                                <span className="text-[10px] font-medium text-slate-400 uppercase">
                                  {t.posicao_escalada || t.posicao}
                                  {t.posicao_escalada && t.posicao_escalada !== t.posicao && (
                                    <span className="text-sky-300 ml-1 font-black" title="Improvisado">
                                      *
                                    </span>
                                  )}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {elenco.Reservas?.length > 0 && (
                          <div className="pt-4 border-t border-sky-900/60">
                            <p className="text-[10px] text-sky-300/70 font-bold uppercase tracking-widest mb-2">
                              Banco
                            </p>
                            <ul className="space-y-1.5">
                              {elenco.Reservas.map((r: any) => (
                                <li
                                  key={r.id_presenca}
                                  className="flex items-center gap-2 text-xs text-slate-400"
                                >
                                  <span className="text-sky-300">▶</span>
                                  <span className="font-medium">{r.nome}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}