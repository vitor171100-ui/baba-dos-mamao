import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

const parseSeguro = (jsonString: string | null) => {
  if (!jsonString) return { times: {}, goleiros_fixos: false, lista_goleiros: [] };
  try {
    return JSON.parse(jsonString) || { times: {}, goleiros_fixos: false, lista_goleiros: [] };
  } catch (e) {
    return { times: {}, goleiros_fixos: false, lista_goleiros: [] };
  }
};

interface AbaAvaliacaoProps {
  usuario: any;
  partidaAtual: any;
  confirmados: any[];
  jaConfirmou: boolean;
}

export default function AbaAvaliacao({
  usuario,
  partidaAtual,
  confirmados,
  jaConfirmou
}: AbaAvaliacaoProps) {
  const [jaVotou, setJaVotou] = useState(false);
  const [colegasEquipa, setColegasEquipa] = useState<any[]>([]);
  const [notas, setNotas] = useState<any>({});
  const [craqueId, setCraqueId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (partidaAtual?.id && partidaAtual?.status === 'EM AVALIAÇÃO') {
      verificarSeJaVotou();
      descobrirColegasEquipa();
    } else {
      setColegasEquipa([]);
    }
  }, [partidaAtual?.id, partidaAtual?.status, usuario?.id]);

  const verificarSeJaVotou = async () => {
    if (!usuario?.id || !partidaAtual?.id) return;
    try {
      const { data } = await supabase.from('avaliacoes').select('id').eq('partida_id', partidaAtual.id).eq('avaliador_id', usuario.id);
      if (data && data.length > 0) setJaVotou(true);
    } catch (e) { console.error(e); }
  };

  const descobrirColegasEquipa = () => {
    if (!partidaAtual?.times_sorteados || !usuario?.id) return;
    try {
      const dadosSorteio = parseSeguro(partidaAtual.times_sorteados);
      const times = dadosSorteio.times || {};
      const listaGoleiros = dadosSorteio.lista_goleiros || [];
      let meusColegas: any[] = [];
      
      const euSouGoleiroFixo = dadosSorteio.goleiros_fixos && listaGoleiros.find((g: any) => g.jogador_id === usuario.id);

      if (euSouGoleiroFixo) {
        for (const elenco of Object.values(times) as any) {
          meusColegas.push(...(elenco.Goleiros || []), ...(elenco.Titulares || []), ...(elenco.Reservas || []));
        }
      } else {
        let achouNoTime = false;
        for (const elenco of Object.values(times) as any) {
          const todosDesteTime = [...(elenco.Goleiros || []), ...(elenco.Titulares || []), ...(elenco.Reservas || [])];
          if (todosDesteTime.find((j: any) => j.jogador_id === usuario.id)) {
            meusColegas = [...todosDesteTime];
            achouNoTime = true;
            break;
          }
        }
        if (dadosSorteio.goleiros_fixos && achouNoTime) meusColegas.push(...listaGoleiros);
      }

      meusColegas = meusColegas.filter((j: any) => j.jogador_id !== usuario.id);
      const unicos = meusColegas.filter((v, i, a) => a.findIndex(t => t.id_presenca === v.id_presenca) === i);
      setColegasEquipa(unicos);

      const notasIniciais: any = {};
      unicos.forEach(c => { notasIniciais[c.id_presenca] = 5; });
      setNotas(notasIniciais);
    } catch (e) { console.error(e); }
  };

  const alterarNota = (id_presenca: number, valor: number) => {
    setNotas((prev: any) => ({ ...prev, [id_presenca]: valor }));
  };

  const enviarAvaliacoes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuario?.id || !partidaAtual?.id || isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      if (colegasEquipa.length > 0) {
        const insercoes = colegasEquipa.map(c => ({ partida_id: partidaAtual.id, avaliador_id: usuario.id, avaliado_presenca_id: c.id_presenca, nota: notas[c.id_presenca] }));
        await supabase.from('avaliacoes').insert(insercoes);
      }
      if (craqueId) {
        await supabase.from('votos_craque').insert([{ partida_id: partidaAtual.id, eleitor_id: usuario.id, escolhido_presenca_id: parseInt(craqueId) }]);
      }
      alert("Avaliações enviadas com sucesso!");
      setJaVotou(true);
    } catch (e) { console.error(e); } finally { setIsSubmitting(false); }
  };

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100 animate-fade-in max-w-3xl mx-auto">
      <h2 className="text-2xl font-extrabold text-gray-800 mb-2">📝 Avaliação Pós-Jogo (Diretoria)</h2>
      <p className="text-gray-500 mb-8">Dê a sua nota honesta sobre o desempenho dos seus colegas hoje.</p>
      {!jaConfirmou ? (
        <div className="bg-red-50 border border-red-200 p-6 rounded-xl text-center">
          <span className="text-4xl mb-3 block">🔒</span>
          <h3 className="text-lg font-bold text-red-800 mb-1">Avaliação Bloqueada</h3>
          <p className="text-red-600 text-sm">Apenas jogadores que colocaram o nome na lista e participaram do baba podem avaliar e votar no Craque.</p>
        </div>
      ) : jaVotou ? (
        <div className="bg-green-50 border border-green-200 p-6 rounded-xl text-center"><span className="text-4xl mb-3 block">✅</span><h3 className="text-lg font-bold text-green-800 mb-1">Avaliações Enviadas!</h3></div>
      ) : (
        <form onSubmit={enviarAvaliacoes} className="space-y-8">
          {colegasEquipa.length === 0 ? (
            <div className="bg-gray-50 p-6 rounded-xl text-center text-gray-500 font-medium border border-gray-200">Você não foi sorteado em nenhuma equipa oficial ou é um convidado.</div>
          ) : (
            <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
              <h3 className="font-bold text-gray-700 mb-6 uppercase tracking-wider text-sm">Notas da Equipa (1 a 10)</h3>
              <div className="space-y-6">
                {colegasEquipa.map(c => (
                  <div key={c.id_presenca} className="flex flex-col sm:flex-row sm:items-center gap-4 bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                    <div className="w-full sm:w-1/4 font-bold text-gray-800">{String(c.nome)}</div>
                    <input type="range" min="1" max="10" value={notas[c.id_presenca] || 5} onChange={(e) => alterarNota(c.id_presenca, parseInt(e.target.value))} className="w-full flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-yellow-500" />
                    <div className="w-12 text-center bg-yellow-100 text-yellow-700 font-black py-1 px-2 rounded-lg">{Number(notas[c.id_presenca] || 5)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="bg-yellow-50 p-6 rounded-xl border border-yellow-200">
            <h3 className="font-bold text-yellow-800 mb-2 uppercase tracking-wider text-sm flex items-center gap-2">🏆 Voto de Craque do Baba</h3>
            <select value={craqueId} onChange={(e) => setCraqueId(e.target.value)} required className="w-full bg-white border border-yellow-300 rounded-xl px-4 py-3 text-gray-800 focus:ring-2 focus:ring-yellow-500 outline-none shadow-sm font-medium cursor-pointer mt-3">
              <option value="" disabled>Selecione o Craque...</option>
              {confirmados?.filter(j => j.jogador_id !== usuario?.id).map(j => <option key={j.id_presenca} value={j.id_presenca}>{String(j.nome)} ({String(j.posicao)})</option>)}
            </select>
          </div>
          <button 
            type="submit" 
            disabled={isSubmitting}
            className={`w-full text-white font-bold py-4 px-8 rounded-xl transition-all shadow-lg text-lg flex justify-center items-center gap-2 ${isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#001f3f] hover:bg-slate-800 transform hover:-translate-y-1'}`}
          >
            <span>⭐</span> {isSubmitting ? 'ENVIANDO AVALIAÇÕES...' : 'ENVIAR AVALIAÇÕES'}
          </button>
        </form>
      )}
    </div>
  );
}