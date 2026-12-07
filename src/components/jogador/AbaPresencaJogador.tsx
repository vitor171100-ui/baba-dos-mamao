import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

interface AbaPresencaJogadorProps {
  usuario: any;
  partidaAtual: any;
  confirmados: any[];
  jaConfirmou: boolean;
  quemJaVotou: number[];
  buscarPresencas: () => Promise<void>;
  copiarListaParaWhatsApp: () => void;
}

export default function AbaPresencaJogador({
  usuario,
  partidaAtual,
  confirmados,
  jaConfirmou,
  quemJaVotou,
  buscarPresencas,
  copiarListaParaWhatsApp
}: AbaPresencaJogadorProps) {
  const [nomeConv, setNomeConv] = useState('');
  const [posicaoConv, setPosicaoConv] = useState('Goleiro');
  const [posicaoSecundariaConv, setPosicaoSecundariaConv] = useState('Nenhuma');
  const [notaConv, setNotaConv] = useState(5);
  const [convidadosIndicados, setConvidadosIndicados] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (partidaAtual?.id && usuario?.id) {
      buscarConvidadosIndicados();
    } else {
      setConvidadosIndicados([]);
    }
  }, [partidaAtual?.id, usuario?.id]);

  const buscarConvidadosIndicados = async () => {
    if (!partidaAtual || !usuario) return;
    try {
      const { data } = await supabase.from('convidados_pendentes').select('*').eq('partida_id', partidaAtual.id).eq('indicado_por', usuario.id).order('id', { ascending: false });
      if (data) setConvidadosIndicados(data);
    } catch (e) { console.error(e); }
  };

  const confirmarMinhaPresenca = async () => {
    if (isSubmitting) return;
    if (confirmados.length >= 21) return alert("A lista já atingiu o limite de 21 jogadores!");
    
    setIsSubmitting(true);
    try {
      const { data: jogadorData } = await supabase.from('jogadores_publico').select('status_pagamento').eq('id', usuario.id).single();

      if (jogadorData?.status_pagamento === 'INAPTO') {
        alert("Pcr, tu tem pendências referentes à mensalidade do baba. Quita elas com a diretoria para poder colocar o nome na lista!");
        return; 
      }

      await supabase.from('presencas').insert([{ partida_id: partidaAtual.id, jogador_id: usuario.id }]);
      await buscarPresencas();
    } catch (e) {
      console.error("Erro ao confirmar presença:", e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const removerMinhaPresenca = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await supabase.from('presencas').delete().eq('partida_id', partidaAtual.id).eq('jogador_id', usuario.id);
      await buscarPresencas();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleIndicarConvidado = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !partidaAtual) return;
    setIsSubmitting(true);
    try {
      await supabase.from('convidados_pendentes').insert([{
        partida_id: partidaAtual.id, indicado_por: usuario.id, nome: nomeConv,
        posicao: posicaoConv, posicao_secundaria: posicaoSecundariaConv, nota: notaConv, status: 'PENDENTE'
      }]);
      alert('Convidado indicado com sucesso! Aguarde a avaliação da diretoria.');
      setNomeConv(''); setPosicaoSecundariaConv('Nenhuma'); setNotaConv(5);
      buscarConvidadosIndicados();
    } catch (error) { console.error(error); } finally { setIsSubmitting(false); }
  };

  return (
    <div className="animate-fade-in grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        {!partidaAtual ? (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center">
            <div className="text-6xl mb-4">⚽</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Nenhuma partida ativa no momento</h2>
            <p className="text-gray-500">Aguarde a Diretoria abrir uma nova lista para confirmar a sua presença.</p>
          </div>
        ) : (
          <>
            <div className="bg-gradient-to-r from-[#001f3f] to-slate-800 rounded-2xl p-6 shadow-lg text-white mb-6 flex flex-col md:flex-row justify-between items-center gap-4">
              <div>
                <span className="bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-3 inline-block">Partida Aberta</span>
                <h3 className="text-2xl font-bold mb-1">Data: {partidaAtual.data_partida} às {partidaAtual.hora_partida}</h3>
                <p className="text-slate-300 flex items-center gap-2">📍 Local: {partidaAtual.local}</p>
              </div>
              
              <div className="w-full md:w-auto">
                {jaConfirmou ? (
                  <div className="text-center md:text-right flex flex-col md:items-end">
                    <span className="bg-green-500/20 text-green-400 font-bold px-4 py-2 rounded-lg inline-block mb-2 border border-green-500/30">✅ Presença Confirmada</span>
                    <button onClick={copiarListaParaWhatsApp} className="w-full md:w-auto bg-white/10 hover:bg-white/20 text-white font-bold py-2.5 px-4 rounded-lg border border-white/20 transition-colors text-sm mb-2 flex items-center justify-center gap-2">📋 Copiar Lista Atualizada</button>
                    {partidaAtual.status === 'ABERTA' && (
                      <button onClick={removerMinhaPresenca} disabled={isSubmitting} className={`block w-full text-sm font-medium underline mt-1 transition-colors ${isSubmitting ? 'text-gray-400 cursor-not-allowed' : 'text-red-400 hover:text-red-300'}`}>
                        {isSubmitting ? 'Cancelando...' : 'Desistir do jogo'}
                      </button>
                    )}
                  </div>
                ) : (
                  partidaAtual.status === 'ABERTA' ? (
                    <button onClick={confirmarMinhaPresenca} disabled={isSubmitting} className={`w-full md:w-auto font-bold py-3 px-8 rounded-xl shadow-lg transition-transform ${isSubmitting ? 'bg-gray-400 text-gray-200 cursor-not-allowed' : 'bg-[#ea580c] hover:bg-[#c24100] hover:-translate-y-1 text-white'}`}>
                      {isSubmitting ? 'CONFIRMANDO...' : 'VOU JOGAR!'}
                    </button>
                  ) : (
                    <span className="bg-red-500/20 text-red-400 font-bold px-4 py-2 rounded-lg inline-block border border-red-500/30">🔒 Lista Fechada</span>
                  )
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <h3 className="text-lg font-bold text-gray-800">📋 Jogadores Confirmados</h3>
                <span className="bg-orange-100 text-orange-800 text-sm font-bold px-3 py-1 rounded-full">{confirmados.length} / 21</span>
              </div>
              {confirmados.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-4 font-semibold">Nome do Atleta</th>
                        <th className="px-6 py-4 font-semibold">Posição</th>
                        {partidaAtual.status === 'EM AVALIAÇÃO' && partidaAtual.tipo_partida !== 'TORNEIO' && (
                          <th className="px-6 py-4 font-semibold text-center">Já avaliou/votou</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {confirmados.map(c => (
                        <tr key={c.id_presenca} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-bold text-gray-800">{c.nome}</div>
                            {c.tipo === 'Convidado' && <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded uppercase font-bold mt-1 inline-block">Convidado</span>}
                          </td>
                          <td className="px-6 py-4 text-gray-600 font-medium">
                            {c.posicao}
                            {c.posicao_secundaria && c.posicao_secundaria !== 'Nenhuma' && (<div className="text-[10px] text-gray-400 font-bold uppercase mt-0.5">Sec: {c.posicao_secundaria}</div>)}
                          </td>
                          {partidaAtual.status === 'EM AVALIAÇÃO' && partidaAtual.tipo_partida !== 'TORNEIO' && (
                            <td className="px-6 py-4 text-center">
                              {c.tipo === 'Convidado' ? (
                                <span className="text-xs text-gray-400 font-medium">—</span>
                              ) : quemJaVotou.includes(c.jogador_id) ? (
                                <span className="text-xl" title="Já avaliou/votou">✅</span>
                              ) : (
                                <span className="text-xl" title="Ainda não avaliou/votou">❌</span>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-10 text-center text-gray-400">Ninguém confirmou presença ainda.</div>
              )}
            </div>
          </>
        )}
      </div>

      <div className="lg:col-span-1 space-y-6">
        {partidaAtual && partidaAtual.status === 'ABERTA' && (
          <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 shadow-sm">
            <h3 className="font-bold text-blue-900 mb-2 flex items-center gap-2">➕ Indicar Convidado</h3>
            <p className="text-xs text-blue-700 mb-4">A diretoria avaliará as indicações e colocará o nome na lista se aprovado.</p>
            <form onSubmit={handleIndicarConvidado} className="space-y-3">
              <input type="text" placeholder="Nome do Convidado" value={nomeConv} onChange={(e) => setNomeConv(e.target.value)} required className="w-full bg-white border border-blue-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-400 outline-none text-sm" />
              <div className="flex gap-2">
                <select value={posicaoConv} onChange={(e) => setPosicaoConv(e.target.value)} className="w-full bg-white border border-blue-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-400 outline-none text-[11px] font-bold cursor-pointer text-gray-600">
                  <option value="Goleiro">🧤 Goleiro</option><option value="Zagueiro">🛡️ Zagueiro</option><option value="Lateral">🏃‍♂️ Lateral</option><option value="Meio-campo">🧠 Meio-campo</option><option value="Atacante">⚽ Atacante</option>
                </select>
                <select value={posicaoSecundariaConv} onChange={(e) => setPosicaoSecundariaConv(e.target.value)} className="w-full bg-white border border-blue-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-400 outline-none text-[11px] font-bold cursor-pointer text-gray-500">
                  <option value="Nenhuma">❌ Sec: Nenhuma</option><option value="Goleiro">🧤 Sec: Goleiro</option><option value="Zagueiro">🛡️ Sec: Zagueiro</option><option value="Lateral">🏃‍♂️ Sec: Lateral</option><option value="Meio-campo">🧠 Sec: Meio-campo</option><option value="Atacante">⚽ Sec: Atacante</option>
                </select>
              </div>
              <div><label className="text-xs font-bold text-blue-800 mb-1 block">Nota Estimada (1 a 10)</label><input type="number" min="1" max="10" value={notaConv} onChange={(e) => setNotaConv(Number(e.target.value))} required className="w-full bg-white border border-blue-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-400 outline-none text-sm" onWheel={(e) => e.currentTarget.blur()} /></div>
              <button type="submit" disabled={isSubmitting} className={`w-full font-bold py-2.5 rounded-lg shadow-sm transition-colors mt-2 text-sm ${isSubmitting ? 'bg-gray-400 text-white cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>Enviar para a Diretoria</button>
            </form>
            {convidadosIndicados.length > 0 && (
              <div className="mt-6 border-t border-blue-200 pt-4">
                <h4 className="text-xs font-bold text-blue-900 mb-3 uppercase tracking-wider">📋 Meus Indicados</h4>
                <ul className="space-y-2">
                  {convidadosIndicados.map(conv => (
                    <li key={conv.id} className="bg-white p-3 rounded-lg border border-blue-100 flex justify-between items-center shadow-sm">
                      <div><p className="font-bold text-gray-800 text-sm">{conv.nome}</p><p className="text-[10px] text-gray-500 uppercase">{conv.posicao}</p></div>
                      <span className={`text-[9px] font-black px-2 py-1 rounded uppercase ${conv.status === 'APROVADO' ? 'bg-green-100 text-green-700' : conv.status === 'RECUSADO' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{conv.status}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}