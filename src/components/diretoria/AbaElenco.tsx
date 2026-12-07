import { useEffect } from 'react';
import { supabase } from '../../lib/supabase';

interface AbaElencoProps {
  todosJogadores: any[];
  buscarTodosJogadores: () => Promise<void>;
  isTorneioActive: boolean;
}

export default function AbaElenco({ todosJogadores, buscarTodosJogadores, isTorneioActive }: AbaElencoProps) {
  useEffect(() => {
    buscarTodosJogadores();
  }, []);

  const atualizarNotaJogador = async (id: number, novaNota: number) => {
    if (!id) return;
    try {
      await supabase.from('jogadores').update({ nota_media: novaNota }).eq('id', id);
      alert('Nota manual atualizada com sucesso!');
      buscarTodosJogadores();
    } catch (e) { console.error(e); }
  };

  const alternarStatusPagamento = async (id: number, statusAtual: string) => {
    if (!id) return;
    const novoStatus = statusAtual === 'APTO' ? 'INAPTO' : 'APTO';
    try {
      await supabase.from('jogadores').update({ status_pagamento: novoStatus }).eq('id', id);
      buscarTodosJogadores();
    } catch (e) { console.error(e); }
  };

  return (
    <div className={`animate-fade-in rounded-2xl shadow-sm border overflow-hidden ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-800' : 'bg-white border-gray-100'}`}>
      <div className={`p-6 md:p-8 border-b text-white ${isTorneioActive ? 'bg-zinc-900 border-zinc-800' : 'bg-[#001f3f] border-gray-100'}`}>
        <h2 className="text-2xl font-extrabold">👥 Elenco Cadastrado</h2>
      </div>
      <div className="p-4 md:p-6 overflow-x-auto custom-scrollbar">
        {todosJogadores?.length > 0 ? (
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead className={`text-xs uppercase tracking-wider ${isTorneioActive ? 'bg-zinc-900 text-zinc-500' : 'bg-gray-50 text-gray-500'}`}>
              <tr><th className="px-4 py-3">Nome</th><th className="px-4 py-3">Posição</th><th className="px-4 py-3 text-center">Mensalidade</th><th className="px-4 py-3 text-center">Nota Atual</th><th className="px-4 py-3 text-right">Ação</th></tr>
            </thead>
            <tbody className={`divide-y ${isTorneioActive ? 'divide-zinc-800' : 'divide-gray-100'}`}>
              {todosJogadores.map(jog => (
                <tr key={jog.id} className={`transition-colors ${isTorneioActive ? 'hover:bg-zinc-900/50' : 'hover:bg-gray-50/50'}`}>
                  <td className={`px-4 py-4 font-bold ${isTorneioActive ? 'text-gray-300' : 'text-gray-800'}`}>{String(jog.nome)}</td>
                  <td className={`px-4 py-4 text-sm ${isTorneioActive ? 'text-zinc-500' : 'text-gray-600'}`}>{String(jog.posicao)}</td>
                  <td className="px-4 py-4 text-center">
                    <button 
                      onClick={() => alternarStatusPagamento(jog.id, jog.status_pagamento || 'APTO')}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${(!jog.status_pagamento || jog.status_pagamento === 'APTO') ? (isTorneioActive ? 'bg-green-900/30 text-green-400 border border-green-900/50' : 'bg-green-100 text-green-800 hover:bg-green-200') : (isTorneioActive ? 'bg-red-900/30 text-red-400 border border-red-900/50' : 'bg-red-100 text-red-800 hover:bg-red-200')}`}
                    >
                      {(!jog.status_pagamento || jog.status_pagamento === 'APTO') ? '🟢 Apto' : '🔴 Inapto'}
                    </button>
                  </td>
                  <td className="px-4 py-4 text-center"><span className={`font-bold px-2 py-1 rounded-md text-sm ${isTorneioActive ? 'bg-zinc-800 text-gray-300' : 'bg-orange-100 text-orange-800'}`}>{Number(jog.nota_media)} ⭐</span></td>
                  <td className="px-4 py-4 text-right flex justify-end gap-2">
                    <input type="number" step="0.1" min="1" max="10" id={`nota-${jog.id}`} defaultValue={jog.nota_media} className={`w-16 rounded-md px-2 py-1.5 text-center outline-none text-sm font-bold border ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-700 text-gray-200 focus:ring-[#D4AF37]' : 'bg-white border-gray-300 focus:ring-[#001f3f]'}`} onWheel={(e) => e.currentTarget.blur()} />
                    <button onClick={() => { const val = (document.getElementById(`nota-${jog.id}`) as HTMLInputElement).value; atualizarNotaJogador(jog.id, parseFloat(val)); }} className={`font-medium py-1.5 px-3 rounded-md text-sm ${isTorneioActive ? 'bg-zinc-800 text-gray-300 hover:bg-zinc-700' : 'bg-[#001f3f] hover:bg-slate-800 text-white'}`}>Atualizar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (<p className="text-gray-400 text-center py-10">Nenhum jogador encontrado.</p>)}
      </div>
    </div>
  );
}