import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

interface AbaDesempenhoProps {
  partidaAtual: any;
  confirmados: any[];
  dadosSorteioFormatados: any;
  getNomeTimeDisplay: (nomeOriginal: string) => string;
  buscarPresencas: () => Promise<void>;
  buscarPartidaAtiva: () => Promise<void>;
  isTorneioActive: boolean;
}

export default function AbaDesempenho({
  partidaAtual,
  confirmados,
  dadosSorteioFormatados,
  getNomeTimeDisplay,
  buscarPresencas,
  buscarPartidaAtiva,
  isTorneioActive
}: AbaDesempenhoProps) {
  const [estatisticas, setEstatisticas] = useState<any>({});
  const [timeCampeao, setTimeCampeao] = useState<string>(partidaAtual?.time_campeao || 'Nenhum / Empate');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setTimeCampeao(partidaAtual?.time_campeao || 'Nenhum / Empate');
  }, [partidaAtual?.id, partidaAtual?.time_campeao]);

  const handleChangeStats = (presencaId: number, campo: string, valor: number) => {
    const valSeguro = isNaN(valor) ? 0 : valor;
    setEstatisticas((prev: any) => ({
      ...prev,
      [presencaId]: {
        ...prev[presencaId],
        [campo]: valSeguro
      }
    }));
  };

  const salvarEstatisticasECampeao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partidaAtual?.id || isSaving) return;

    setIsSaving(true);
    try {
      // 1. Salva gols, assistências e baliza zero de quem foi alterado
      for (const [presencaId, stats] of Object.entries(estatisticas) as any) {
        const atual = confirmados.find(c => c.id_presenca === Number(presencaId));
        await supabase
          .from('presencas')
          .update({
            gols: stats.gols !== undefined ? stats.gols : (atual?.gols || 0),
            assistencias: stats.assistencias !== undefined ? stats.assistencias : (atual?.assistencias || 0),
            baliza_zero: stats.baliza_zero !== undefined ? stats.baliza_zero : (atual?.baliza_zero || 0)
          })
          .eq('id', presencaId);
      }

      // 2. Salva o Time Campeão imediatamente na partida (sem encerrar as avaliações)
      await supabase
        .from('partidas')
        .update({ time_campeao: timeCampeao })
        .eq('id', partidaAtual.id);

      alert("Estatísticas e Time Campeão salvos com sucesso! O ranking já está atualizado.");
      await buscarPresencas();
      await buscarPartidaAtiva();
    } catch (e) {
      console.error(e);
      alert("Erro ao salvar estatísticas.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className={`animate-fade-in p-6 md:p-8 rounded-2xl shadow-sm border max-w-4xl mx-auto ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-800' : 'bg-white border-gray-100'}`}>
      <h2 className={`text-2xl font-extrabold mb-2 flex items-center gap-2 ${isTorneioActive ? 'text-gray-200' : 'text-gray-800'}`}>
        📈 Lançar Estatísticas & Campeão
      </h2>
      <p className={`mb-6 ${isTorneioActive ? 'text-zinc-500' : 'text-gray-500'}`}>
        Registre os gols, assistências, balizas a zero e o time campeão assim que o {partidaAtual.tipo_partida === 'TORNEIO' ? 'torneio' : 'baba'} acabar — sem precisar esperar o fim das avaliações.
      </p>

      <form onSubmit={salvarEstatisticasECampeao}>
        {/* SELETOR DE TIME CAMPEÃO */}
        <div className={`p-5 rounded-xl border mb-6 ${isTorneioActive ? 'bg-zinc-900/60 border-[#D4AF37]/40' : 'bg-yellow-50 border-yellow-200'}`}>
          <label className={`text-xs font-black uppercase tracking-wider block mb-2 ${isTorneioActive ? 'text-[#D4AF37]' : 'text-yellow-800'}`}>
            🏆 Time Campeão do Dia
          </label>
          <select
            value={timeCampeao}
            onChange={(e) => setTimeCampeao(e.target.value)}
            className={`w-full rounded-xl px-4 py-3 font-bold outline-none cursor-pointer border ${isTorneioActive ? 'bg-black border-zinc-700 text-gray-200 focus:ring-2 focus:ring-[#D4AF37]' : 'bg-white border-yellow-300 text-gray-800 focus:ring-2 focus:ring-yellow-500'}`}
          >
            <option value="Nenhum / Empate">Nenhum / Empate</option>
            {Object.keys(dadosSorteioFormatados?.times || {}).map(nome => (
              <option key={nome} value={getNomeTimeDisplay(nome)}>
                🏆 Campeão: {getNomeTimeDisplay(nome)}
              </option>
            ))}
          </select>
        </div>

        {/* LISTA DE JOGADORES */}
        <div className={`rounded-xl border p-2 md:p-4 max-h-[500px] overflow-y-auto custom-scrollbar ${isTorneioActive ? 'bg-zinc-900/50 border-zinc-800' : 'bg-gray-50 border-gray-200'}`}>
          {confirmados?.map(c => (
            <div key={c.id_presenca} className={`flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-lg shadow-sm border mb-3 ${isTorneioActive ? 'bg-black border-zinc-800' : 'bg-white border-gray-100'}`}>
              <div className="md:w-1/3">
                <p className={`font-bold ${isTorneioActive ? 'text-gray-200' : 'text-gray-800'}`}>{String(c.nome)}</p>
                <p className={`text-xs uppercase tracking-wider ${isTorneioActive ? 'text-zinc-600' : 'text-gray-400'}`}>{String(c.posicao)}</p>
              </div>
              <div className="flex gap-4 w-full md:w-auto">
                <div className="flex-1 md:flex-none">
                  <label className={`text-xs font-bold block mb-1 ${isTorneioActive ? 'text-zinc-500' : 'text-gray-500'}`}>⚽ Gols</label>
                  <input
                    type="number"
                    min="0"
                    className={`w-full md:w-20 rounded-lg px-3 py-2 text-center outline-none font-bold border ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-700 text-gray-200 focus:ring-[#D4AF37]' : 'bg-gray-50 border-gray-200 focus:ring-green-400'}`}
                    defaultValue={c.gols || 0}
                    onChange={(e) => handleChangeStats(c.id_presenca, 'gols', parseInt(e.target.value))}
                    onWheel={(e) => e.currentTarget.blur()}
                  />
                </div>
                <div className="flex-1 md:flex-none">
                  <label className={`text-xs font-bold block mb-1 ${isTorneioActive ? 'text-zinc-500' : 'text-gray-500'}`}>👟 Assist.</label>
                  <input
                    type="number"
                    min="0"
                    className={`w-full md:w-20 rounded-lg px-3 py-2 text-center outline-none font-bold border ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-700 text-gray-200 focus:ring-[#D4AF37]' : 'bg-gray-50 border-gray-200 focus:ring-green-400'}`}
                    defaultValue={c.assistencias || 0}
                    onChange={(e) => handleChangeStats(c.id_presenca, 'assistencias', parseInt(e.target.value))}
                    onWheel={(e) => e.currentTarget.blur()}
                  />
                </div>
                <div className="flex-1 md:flex-none">
                  <label className={`text-xs font-bold block mb-1 ${isTorneioActive ? 'text-zinc-500' : 'text-gray-500'}`}>🧱 B. Zero</label>
                  <input
                    type="number"
                    min="0"
                    className={`w-full md:w-20 rounded-lg px-3 py-2 text-center outline-none font-bold border ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-700 text-gray-200 focus:ring-[#D4AF37]' : 'bg-gray-50 border-gray-200 focus:ring-green-400'}`}
                    defaultValue={c.baliza_zero || 0}
                    onChange={(e) => handleChangeStats(c.id_presenca, 'baliza_zero', parseInt(e.target.value))}
                    onWheel={(e) => e.currentTarget.blur()}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className={`w-full font-bold py-4 rounded-xl shadow-lg mt-6 transition-transform hover:-translate-y-1 text-lg ${isSaving ? 'bg-gray-400 text-white cursor-not-allowed' : (isTorneioActive ? 'bg-[#D4AF37] text-black hover:bg-[#eadd87]' : 'bg-green-600 text-white hover:bg-green-700')}`}
        >
          {isSaving ? 'SALVANDO...' : '💾 SALVAR ESTATÍSTICAS E CAMPEÃO'}
        </button>
      </form>
    </div>
  );
}