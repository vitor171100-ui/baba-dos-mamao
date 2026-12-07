import { useState } from 'react';
import SlidesLateraisChampions from './SlidesLateraisChampions';

interface TelaVitoriaTorneioProps {
  partidaAtual: any;
  confirmados: any[];
  timesEntries: [string, any][];
  getNomeTimeDisplay: (nomeOriginal: string) => string;
  badgeLabel?: string;
}

export default function TelaVitoriaTorneio({
  partidaAtual,
  confirmados,
  timesEntries,
  getNomeTimeDisplay,
  badgeLabel = 'Campeão da Champions'
}: TelaVitoriaTorneioProps) {
  const [ocultarEstatisticasVitoria, setOcultarEstatisticasVitoria] = useState(false);
  const [erroFotoCampeao, setErroFotoCampeao] = useState(false);

  const elencoCampeao = (() => {
    if (!partidaAtual?.time_campeao || partidaAtual.time_campeao === 'Nenhum / Empate') {
      return [] as any[];
    }
    const entrada = timesEntries.find(
      ([nomeChave]) =>
        getNomeTimeDisplay(nomeChave).toLowerCase() ===
        String(partidaAtual.time_campeao).toLowerCase()
    );
    if (!entrada) return [] as any[];
    const [, elenco] = entrada as [string, any];
    return [
      ...(elenco?.Goleiros || []),
      ...(elenco?.Titulares || []),
      ...(elenco?.Reservas || [])
    ];
  })();

  const jogadoresComEstatisticas = (confirmados || []).filter(
    (c) =>
      Number(c.gols || 0) > 0 ||
      Number(c.assistencias || 0) > 0 ||
      Number(c.baliza_zero || 0) > 0
  );

  return (
    <div className="animate-fade-in relative">
      {/* SLIDES LATERAIS AUTOMÁTICOS COM BORDA ESFUMAÇADA E TOM AZULADO */}
      <SlidesLateraisChampions />

      <div className="relative z-10 bg-gradient-to-b from-[#0b234a] via-[#071733] to-[#040c1a] border-2 border-sky-300/50 rounded-3xl p-8 text-center shadow-2xl mb-10">
        <span className="text-[10px] font-black tracking-[0.28em] uppercase text-sky-300 bg-sky-500/15 border border-sky-400/30 px-3.5 py-1 rounded-full inline-block mb-4">
          {badgeLabel}
        </span>
        <div className="text-5xl mb-3">🏆</div>
        <h3 className="text-3xl md:text-5xl font-black uppercase tracking-wider bg-gradient-to-r from-amber-200 via-white to-sky-200 bg-clip-text text-transparent">
          {partidaAtual?.time_campeao || 'Nenhum / Empate'}
        </h3>

        <div className="mt-8 pt-6 border-t border-sky-400/20 max-w-2xl mx-auto">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-sky-300 mb-4">
            Elenco Campeão
          </p>
          {elencoCampeao.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
              {elencoCampeao.map((jogador: any) => (
                <div
                  key={jogador.id_presenca || jogador.nome}
                  className="bg-[#040c1a]/85 border border-sky-800/70 rounded-xl px-4 py-2.5 flex items-center justify-between"
                >
                  <span className="font-bold text-white text-sm">{jogador.nome}</span>
                  <span className="text-[10px] font-black uppercase text-sky-300">
                    {jogador.posicao_escalada || jogador.posicao}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              {partidaAtual?.time_campeao === 'Nenhum / Empate'
                ? 'Partida encerrada sem campeão definido.'
                : 'Sorteio não vinculado a este elenco.'}
            </p>
          )}

          {/* FOTO OFICIAL DO TIME CAMPEÃO (public/timecampeao.png) */}
          {!erroFotoCampeao && (
            <div className="mt-7 flex justify-center">
              <div className="relative rounded-2xl overflow-hidden border-2 border-sky-300/40 shadow-[0_0_35px_rgba(56,189,248,0.28)] bg-[#040c1a] max-w-md w-full">
                <img
                  src="/timecampeao.png"
                  alt={`Time Campeão - ${partidaAtual?.time_campeao || 'Champions'}`}
                  className="w-full h-auto object-cover block"
                  onError={() => setErroFotoCampeao(true)}
                />
                <div className="bg-gradient-to-t from-[#040c1a] via-[#040c1a]/80 to-transparent px-4 py-2.5 text-center border-t border-sky-400/20">
                  <span className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-200">
                    ★ Campeões da Champions • Baba dos Mamão ★
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ESTATÍSTICAS FINAIS DO TORNEIO */}
      <div className="relative z-10 border-t border-sky-400/20 pt-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
          <div className="text-center sm:text-left">
            <h4 className="text-xl md:text-2xl font-black uppercase tracking-widest text-white">
              Estatísticas do Torneio
            </h4>
            <p className="text-[11px] text-sky-300/70 uppercase tracking-wider mt-0.5">
              Exclusivas da Champions (não entram nas estatísticas gerais do baba)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOcultarEstatisticasVitoria((prev) => !prev)}
            className="bg-[#091933] hover:bg-[#0e254b] text-sky-200 border border-sky-400/35 font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-lg transition-colors"
          >
            {ocultarEstatisticasVitoria ? '👁️ Mostrar Estatísticas' : '🙈 Ocultar Estatísticas'}
          </button>
        </div>

        {!ocultarEstatisticasVitoria && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#08152b]/90 border border-sky-900/80 rounded-xl p-6 shadow-xl">
              <h5 className="text-sky-300 font-black uppercase tracking-widest text-sm mb-4 border-b border-sky-900/70 pb-2">
                ⚽ Gols
              </h5>
              {jogadoresComEstatisticas.filter((c) => Number(c.gols || 0) > 0).length > 0 ? (
                <ul className="space-y-2.5">
                  {jogadoresComEstatisticas
                    .filter((c) => Number(c.gols || 0) > 0)
                    .sort((a, b) => Number(b.gols || 0) - Number(a.gols || 0))
                    .map((c) => (
                      <li key={c.id_presenca} className="flex justify-between items-center text-sm">
                        <span className="font-bold text-slate-200">{c.nome}</span>
                        <span className="font-black text-sky-200 bg-sky-400/15 px-2.5 py-0.5 rounded">
                          {Number(c.gols || 0)}
                        </span>
                      </li>
                    ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">Nenhum gol registrado.</p>
              )}
            </div>

            <div className="bg-[#08152b]/90 border border-sky-900/80 rounded-xl p-6 shadow-xl">
              <h5 className="text-sky-300 font-black uppercase tracking-widest text-sm mb-4 border-b border-sky-900/70 pb-2">
                👟 Assistências
              </h5>
              {jogadoresComEstatisticas.filter((c) => Number(c.assistencias || 0) > 0).length > 0 ? (
                <ul className="space-y-2.5">
                  {jogadoresComEstatisticas
                    .filter((c) => Number(c.assistencias || 0) > 0)
                    .sort((a, b) => Number(b.assistencias || 0) - Number(a.assistencias || 0))
                    .map((c) => (
                      <li key={c.id_presenca} className="flex justify-between items-center text-sm">
                        <span className="font-bold text-slate-200">{c.nome}</span>
                        <span className="font-black text-sky-200 bg-sky-400/15 px-2.5 py-0.5 rounded">
                          {Number(c.assistencias || 0)}
                        </span>
                      </li>
                    ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">Nenhuma assistência registrada.</p>
              )}
            </div>

            <div className="bg-[#08152b]/90 border border-sky-900/80 rounded-xl p-6 shadow-xl">
              <h5 className="text-sky-300 font-black uppercase tracking-widest text-sm mb-4 border-b border-sky-900/70 pb-2">
                🧱 Baliza Zero
              </h5>
              {jogadoresComEstatisticas.filter((c) => Number(c.baliza_zero || 0) > 0).length > 0 ? (
                <ul className="space-y-2.5">
                  {jogadoresComEstatisticas
                    .filter((c) => Number(c.baliza_zero || 0) > 0)
                    .sort((a, b) => Number(b.baliza_zero || 0) - Number(a.baliza_zero || 0))
                    .map((c) => (
                      <li key={c.id_presenca} className="flex justify-between items-center text-sm">
                        <span className="font-bold text-slate-200">{c.nome}</span>
                        <span className="font-black text-sky-200 bg-sky-400/15 px-2.5 py-0.5 rounded">
                          {Number(c.baliza_zero || 0)}
                        </span>
                      </li>
                    ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">Nenhuma baliza zero registrada.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}