import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

interface AbaAvaliacaoJogadorProps {
  usuario: any;
  partidaAtual: any;
  confirmados: any[];
  jaConfirmou: boolean;
  buscarQuemJaVotou: () => Promise<void>;
}

export default function AbaAvaliacaoJogador({
  usuario,
  partidaAtual,
  confirmados,
  jaConfirmou,
  buscarQuemJaVotou
}: AbaAvaliacaoJogadorProps) {
  const [jaVotou, setJaVotou] = useState(false);
  const [colegasEquipa, setColegasEquipa] = useState<any[]>([]);
  const [notas, setNotas] = useState<any>({});
  const [craqueId, setCraqueId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (partidaAtual?.id && partidaAtual?.status === 'EM AVALIAÇÃO' && partidaAtual?.tipo_partida !== 'TORNEIO') {
      verificarSeJaVotou();
      descobrirColegasEquipa();
    } else {
      setColegasEquipa([]);
    }
  }, [partidaAtual?.id, partidaAtual?.status, usuario?.id]);

  const verificarSeJaVotou = async () => {
    if (!usuario || !partidaAtual) return;
    const { data } = await supabase.from('avaliacoes').select('id').eq('partida_id', partidaAtual.id).eq('avaliador_id', usuario.id);
    if (data && data.length > 0) setJaVotou(true);
  };

  const descobrirColegasEquipa = () => {
    if (!partidaAtual?.times_sorteados || !usuario) return;
    const dadosSorteio = JSON.parse(partidaAtual.times_sorteados);
    const times = dadosSorteio.times;
    const goleirosFixos = dadosSorteio.goleiros_fixos;
    const listaGoleiros = dadosSorteio.lista_goleiros || [];
    
    let meusColegas: any[] = [];
    let euSouGoleiroFixo = false;

    if (goleirosFixos && listaGoleiros.find((g: any) => g.jogador_id === usuario.id)) euSouGoleiroFixo = true;

    if (euSouGoleiroFixo) {
      for (const elenco of Object.values(times) as any) meusColegas.push(...elenco.Goleiros, ...elenco.Titulares, ...elenco.Reservas);
    } else {
      let achouNoTime = false;
      for (const [_, elenco] of Object.entries(times) as any) {
        const todosDesteTime = [...elenco.Goleiros, ...elenco.Titulares, ...elenco.Reservas];
        if (todosDesteTime.find((j: any) => j.jogador_id === usuario.id)) {
          meusColegas = [...todosDesteTime];
          achouNoTime = true;
          break;
        }
      }
      if (goleirosFixos && achouNoTime) meusColegas.push(...listaGoleiros);
    }

    meusColegas = meusColegas.filter((j: any) => j.jogador_id !== usuario.id);
    const unicos = meusColegas.filter((v, i, a) => a.findIndex(t => (t.id_presenca === v.id_presenca)) === i);
    setColegasEquipa(unicos);

    const notasIniciais: any = {};
    unicos.forEach(c => { notasIniciais[c.id_presenca] = 5; });
    setNotas(notasIniciais);
  };

  const alterarNota = (id_presenca: number, valor: number) => {
    setNotas((prev: any) => ({ ...prev, [id_presenca]: valor }));
  };

  const enviarAvaliacoes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      if (colegasEquipa.length > 0) {
        const insercoes = colegasEquipa.map(c => ({ partida_id: partidaAtual.id, avaliador_id: usuario.id, avaliado_presenca_id: c.id_presenca, nota: notas[c.id_presenca] }));
        await supabase.from('avaliacoes').insert(insercoes);
      }
      if (craqueId) await supabase.from('votos_craque').insert([{ partida_id: partidaAtual.id, eleitor_id: usuario.id, escolhido_presenca_id: parseInt(craqueId) }]);
      alert("Avaliações enviadas com sucesso! Obrigado.");
      setJaVotou(true);
      buscarQuemJaVotou();
    } finally { setIsSubmitting(false); }
  };

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100 animate-fade-in max-w-3xl mx-auto">
      <h2 className="text-2xl font-extrabold text-gray-800 mb-2">📝 Avaliação Pós-Jogo</h2>
      <p className="text-gray-500 mb-8">Dá a tua nota honesta sobre o desempenho dos teus colegas hoje.</p>
      {!jaConfirmou ? (
        <div className="bg-red-50 border border-red-200 p-6 rounded-xl text-center">
          <span className="text-4xl mb-3 block">🔒</span>
          <h3 className="text-lg font-bold text-red-800 mb-1">Avaliação Bloqueada</h3>
          <p className="text-red-600 text-sm">Apenas jogadores que colocaram o nome na lista e participaram do baba podem avaliar e votar no Craque.</p>
        </div>
      ) : jaVotou ? (
        <div className="bg-green-50 border border-green-200 p-6 rounded-xl text-center">
          <span className="text-4xl mb-3 block">✅</span>
          <h3 className="text-lg font-bold text-green-800 mb-1">Avaliações Enviadas!</h3>
          <p className="text-green-600 text-sm">Obrigado pela tua participação. Aguarda a diretoria encerrar o baba.</p>
        </div>
      ) : (
        <form onSubmit={enviarAvaliacoes} className="space-y-8">
          {colegasEquipa.length === 0 ? (
            <div className="bg-gray-50 p-6 rounded-xl text-center text-gray-500 font-medium border border-gray-200">Tu não foste sorteado em nenhuma equipa oficial hoje ou és um convidado.</div>
          ) : (
            <div className="bg-gray-50 p-6 rounded-xl border border-gray-100">
              <h3 className="font-bold text-gray-700 mb-6 uppercase tracking-wider text-sm">Notas da Equipa (1 a 10)</h3>
              <div className="space-y-6">
                {colegasEquipa.map(c => (
                  <div key={c.id_presenca} className="flex flex-col sm:flex-row sm:items-center gap-4 bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                    <div className="w-full sm:w-1/4 font-bold text-gray-800">{c.nome}</div>
                    <input type="range" min="1" max="10" value={notas[c.id_presenca] || 5} onChange={(e) => alterarNota(c.id_presenca, parseInt(e.target.value))} className="w-full flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#ea580c]" />
                    <div className="w-12 text-center bg-orange-100 text-[#ea580c] font-black py-1 px-2 rounded-lg">{notas[c.id_presenca] || 5}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="bg-yellow-50 p-6 rounded-xl border border-yellow-100">
            <h3 className="font-bold text-yellow-800 mb-2 uppercase tracking-wider text-sm flex items-center gap-2">🏆 Voto de Craque do Baba</h3>
            <p className="text-xs text-yellow-700 mb-4">Quem desequilibrou o jogo hoje? Podes escolher qualquer jogador que esteve em campo.</p>
            <select value={craqueId} onChange={(e) => setCraqueId(e.target.value)} required className="w-full bg-white border border-yellow-200 rounded-xl px-4 py-3 text-gray-800 focus:ring-2 focus:ring-yellow-500 outline-none shadow-sm font-medium cursor-pointer">
              <option value="" disabled>Selecione o Craque...</option>
              {confirmados.filter(j => j.jogador_id !== usuario.id).map(j => <option key={j.id_presenca} value={j.id_presenca}>{j.nome} ({j.posicao})</option>)}
            </select>
          </div>
          <button type="submit" disabled={isSubmitting} className={`w-full text-white font-bold py-4 px-8 rounded-xl transition-all shadow-lg text-lg flex justify-center items-center gap-2 ${isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#001f3f] hover:bg-slate-800 transform hover:-translate-y-1'}`}>
            <span>⭐</span> {isSubmitting ? 'ENVIANDO AVALIAÇÕES...' : 'ENVIAR AVALIAÇÕES'}
          </button>
        </form>
      )}
    </div>
  );
}