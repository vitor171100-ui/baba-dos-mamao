import { useEffect } from 'react';
import { supabase } from '../../lib/supabase';

interface AbaAcessosProps {
  usuario: any;
  todosJogadores: any[];
  buscarTodosJogadores: () => Promise<void>;
  isTorneioActive: boolean;
}

export default function AbaAcessos({ usuario, todosJogadores, buscarTodosJogadores, isTorneioActive }: AbaAcessosProps) {
  useEffect(() => {
    buscarTodosJogadores();
  }, []);

  const alterarPerfilJogador = async (id: number, perfil: string) => {
    if (!id) return;
    try {
      await supabase.from('jogadores').update({ perfil }).eq('id', id);
      alert('Permissão alterada com sucesso!');
      buscarTodosJogadores();
    } catch (e) { console.error(e); }
  };

  const excluirJogador = async (id: number) => {
    if (!id) return;
    if (window.confirm("ATENÇÃO: Tem certeza que deseja excluir este jogador permanentemente?")) {
      try {
        await supabase.from('presencas').delete().eq('jogador_id', id);
        await supabase.from('jogadores').delete().eq('id', id);
        alert('Jogador excluído!');
        buscarTodosJogadores();
      } catch (e) { console.error(e); }
    }
  };

  return (
    <div className={`animate-fade-in rounded-2xl shadow-sm border overflow-hidden ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-800' : 'bg-white border-yellow-200'}`}>
      <div className={`p-6 md:p-8 border-b ${isTorneioActive ? 'bg-zinc-900 border-zinc-800 text-[#D4AF37]' : 'bg-gradient-to-r from-yellow-400 to-yellow-500 border-yellow-200 text-yellow-900'}`}>
        <h2 className="text-2xl font-black">👑 Acessos: Mestre</h2>
      </div>
      <div className="p-4 md:p-6 overflow-x-auto custom-scrollbar">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead className={`text-xs uppercase tracking-wider ${isTorneioActive ? 'bg-zinc-900 text-zinc-500' : 'bg-gray-50 text-gray-500'}`}>
            <tr><th className="px-4 py-3">Jogador</th><th className="px-4 py-3">Perfil</th><th className="px-4 py-3 text-right">Zona de Perigo</th></tr>
          </thead>
          <tbody className={`divide-y ${isTorneioActive ? 'divide-zinc-800' : 'divide-gray-100'}`}>
            {todosJogadores?.filter(j => j.id !== usuario?.id).map(jog => (
              <tr key={jog.id} className={`transition-colors ${isTorneioActive ? 'hover:bg-zinc-900/50' : 'hover:bg-yellow-50/30'}`}>
                <td className="px-4 py-4">
                  <div className={`font-bold ${isTorneioActive ? 'text-gray-300' : 'text-gray-800'}`}>{String(jog.nome)}</div>
                  <div className={`text-xs uppercase mt-0.5 ${isTorneioActive ? 'text-zinc-600' : 'text-gray-400'}`}>{String(jog.posicao)}</div>
                </td>
                <td className="px-4 py-4 flex gap-2">
                  <select id={`perfil-${jog.id}`} defaultValue={jog.perfil} className={`rounded-md px-3 py-1.5 text-sm font-bold outline-none border ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-700 text-gray-300' : 'bg-gray-50 border-gray-200 text-gray-700'}`}>
                    <option value="JOGADOR">👤 JOGADOR</option>
                    <option value="DIRETORIA">👔 DIRETORIA</option>
                  </select>
                  <button onClick={() => { const val = (document.getElementById(`perfil-${jog.id}`) as HTMLSelectElement).value; alterarPerfilJogador(jog.id, val); }} className={`font-medium py-1.5 px-3 rounded-md text-sm border ${isTorneioActive ? 'bg-zinc-800 border-zinc-700 text-gray-300 hover:bg-zinc-700' : 'bg-white border-gray-300 hover:border-yellow-400 text-gray-600'}`}>Salvar</button>
                </td>
                <td className="px-4 py-4 text-right">
                  <button onClick={() => excluirJogador(jog.id)} className={`font-bold py-1.5 px-4 rounded-md text-sm ml-auto border transition-colors ${isTorneioActive ? 'bg-red-900/10 border-red-900/50 text-red-400 hover:bg-red-900/30' : 'bg-red-50 hover:bg-red-600 hover:text-white text-red-500 border-red-200'}`}>🗑️ Excluir</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}