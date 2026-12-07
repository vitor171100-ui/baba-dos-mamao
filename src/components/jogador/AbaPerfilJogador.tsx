import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

interface AbaPerfilJogadorProps {
  usuario: any;
  setUsuario: (user: any) => void;
  isTorneioActive: boolean;
}

export default function AbaPerfilJogador({ usuario, setUsuario, isTorneioActive }: AbaPerfilJogadorProps) {
  const [minhasStats, setMinhasStats] = useState({ partidas: 0, gols: 0, assistencias: 0, balizaZero: 0 });
  const [posicaoPrimariaEdit, setPosicaoPrimariaEdit] = useState(usuario?.posicao || 'Goleiro');
  const [posicaoSecundariaEdit, setPosicaoSecundariaEdit] = useState(usuario?.posicao_secundaria || 'Nenhuma');

  useEffect(() => {
    if (usuario?.id) {
      setPosicaoPrimariaEdit(usuario.posicao || 'Goleiro');
      setPosicaoSecundariaEdit(usuario.posicao_secundaria || 'Nenhuma');
      buscarMinhasEstatisticas(usuario.id);
    }
  }, [usuario?.id]);

  const buscarMinhasEstatisticas = async (idJogador: number) => {
    try {
      const { data, error } = await supabase
        .from('presencas')
        .select('gols, assistencias, baliza_zero')
        .eq('jogador_id', idJogador);

      if (data && !error) {
        const partidas = data.length;
        const gols = data.reduce((acc, p) => acc + (p.gols || 0), 0);
        const assistencias = data.reduce((acc, p) => acc + (p.assistencias || 0), 0);
        const balizaZero = data.reduce((acc, p) => acc + (p.baliza_zero || 0), 0);

        setMinhasStats({ partidas, gols, assistencias, balizaZero });
      }
    } catch (e) { console.error(e); }
  };

  const salvarPerfil = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await supabase.from('jogadores').update({ posicao: posicaoPrimariaEdit, posicao_secundaria: posicaoSecundariaEdit }).eq('id', usuario.id);
      const userAtualizado = { ...usuario, posicao: posicaoPrimariaEdit, posicao_secundaria: posicaoSecundariaEdit };
      localStorage.setItem('usuarioLogado', JSON.stringify(userAtualizado));
      setUsuario(userAtualizado);
      alert("Posições atualizadas com sucesso!");
    } catch (error) { console.error(error); alert("Erro ao atualizar o perfil."); }
  };

  return (
    <div className="animate-fade-in space-y-6 max-w-2xl mx-auto">
      <div className={`text-white p-6 rounded-2xl shadow-sm border ${isTorneioActive ? 'bg-zinc-900 border-zinc-800' : 'bg-gradient-to-r from-[#001f3f] to-slate-800 border-gray-100'}`}>
        <div className={`flex items-center justify-between mb-4 border-b pb-3 ${isTorneioActive ? 'border-zinc-800' : 'border-slate-700'}`}>
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">📊 Suas Estatísticas no Baba</h3>
            <p className={`text-xs ${isTorneioActive ? 'text-zinc-500' : 'text-slate-300'}`}>Números acumulados da sua jornada até aqui</p>
          </div>
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${isTorneioActive ? 'bg-[#D4AF37] text-black' : 'bg-orange-500 text-white'}`}>Atleta</span>
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className={`rounded-xl p-3 text-center border ${isTorneioActive ? 'bg-black/50 border-zinc-800' : 'bg-white/10 border-white/5'}`}>
            <span className={`text-xs font-bold block uppercase mb-1 ${isTorneioActive ? 'text-zinc-500' : 'text-slate-300'}`}>🏟️ Partidas</span>
            <span className="text-2xl font-black text-white">{minhasStats.partidas}</span>
          </div>
          <div className={`rounded-xl p-3 text-center border ${isTorneioActive ? 'bg-black/50 border-zinc-800' : 'bg-white/10 border-white/5'}`}>
            <span className={`text-xs font-bold block uppercase mb-1 ${isTorneioActive ? 'text-zinc-500' : 'text-slate-300'}`}>⚽ Gols</span>
            <span className={`text-2xl font-black ${isTorneioActive ? 'text-[#D4AF37]' : 'text-green-400'}`}>{minhasStats.gols}</span>
          </div>
          <div className={`rounded-xl p-3 text-center border ${isTorneioActive ? 'bg-black/50 border-zinc-800' : 'bg-white/10 border-white/5'}`}>
            <span className={`text-xs font-bold block uppercase mb-1 ${isTorneioActive ? 'text-zinc-500' : 'text-slate-300'}`}>👟 Assist.</span>
            <span className={`text-2xl font-black ${isTorneioActive ? 'text-[#D4AF37]' : 'text-blue-400'}`}>{minhasStats.assistencias}</span>
          </div>
          <div className={`rounded-xl p-3 text-center border ${isTorneioActive ? 'bg-black/50 border-zinc-800' : 'bg-white/10 border-white/5'}`}>
            <span className={`text-xs font-bold block uppercase mb-1 ${isTorneioActive ? 'text-zinc-500' : 'text-slate-300'}`}>🧱 B. Zero</span>
            <span className={`text-2xl font-black ${isTorneioActive ? 'text-[#D4AF37]' : 'text-yellow-400'}`}>{minhasStats.balizaZero}</span>
          </div>
        </div>
      </div>

      <div className={`p-8 rounded-2xl shadow-sm border ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-800' : 'bg-white border-gray-100'}`}>
        <div className="text-center mb-8">
          <span className="text-5xl block mb-4">⚙️</span>
          <h2 className={`text-2xl font-extrabold ${isTorneioActive ? 'text-gray-200' : 'text-gray-800'}`}>Editar Perfil Tático</h2>
          <p className={`text-sm mt-2 ${isTorneioActive ? 'text-zinc-500' : 'text-gray-500'}`}>Altera as tuas posições para ajudar a diretoria no sorteio das equipes.</p>
        </div>
        
        <form onSubmit={salvarPerfil} className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-5">
            <div className="flex-1">
              <label className={`text-sm font-bold mb-2 block ${isTorneioActive ? 'text-gray-300' : 'text-gray-700'}`}>Posição Primária (Tua Preferência)</label>
              <select 
                value={posicaoPrimariaEdit} 
                onChange={(e) => setPosicaoPrimariaEdit(e.target.value)} 
                className={`w-full rounded-xl px-4 py-3 outline-none cursor-pointer font-medium ${isTorneioActive ? 'bg-zinc-900 border border-zinc-800 text-gray-200 focus:ring-2 focus:ring-[#D4AF37]' : 'bg-gray-50 border border-gray-200 text-gray-700 focus:ring-2 focus:ring-[#ea580c]'}`}
              >
                <option value="Goleiro">🧤 Goleiro</option><option value="Zagueiro">🛡️ Zagueiro</option><option value="Lateral">🏃‍♂️ Lateral</option><option value="Meio-campo">🧠 Meio-campo</option><option value="Atacante">⚽ Atacante</option>
              </select>
            </div>
            <div className="flex-1">
              <label className={`text-sm font-bold mb-2 block ${isTorneioActive ? 'text-gray-300' : 'text-gray-700'}`}>Secundária (Se precisar, eu faço)</label>
              <select 
                value={posicaoSecundariaEdit} 
                onChange={(e) => setPosicaoSecundariaEdit(e.target.value)} 
                className={`w-full rounded-xl px-4 py-3 outline-none cursor-pointer font-medium ${isTorneioActive ? 'bg-zinc-900 border border-zinc-800 text-gray-200 focus:ring-2 focus:ring-[#D4AF37]' : 'bg-gray-50 border border-gray-200 text-gray-700 focus:ring-2 focus:ring-[#ea580c]'}`}
              >
                <option value="Nenhuma">❌ Nenhuma</option><option value="Goleiro">🧤 Goleiro</option><option value="Zagueiro">🛡️ Zagueiro</option><option value="Lateral">🏃‍♂️ Lateral</option><option value="Meio-campo">🧠 Meio-campo</option><option value="Atacante">⚽ Atacante</option>
              </select>
            </div>
          </div>

          <div className={`p-4 rounded-xl border ${isTorneioActive ? 'bg-zinc-900/50 border-zinc-800' : 'bg-orange-50 border-orange-200'}`}>
            <p className={`text-xs font-medium ${isTorneioActive ? 'text-zinc-400' : 'text-orange-800'}`}>
              <strong>Nota:</strong> O algoritmo tentará colocar-te sempre na tua posição primária. A posição secundária só será usada se houver um desequilíbrio grave na distribuição.
            </p>
          </div>

          <button type="submit" className={`w-full font-bold py-4 rounded-xl shadow-lg transform hover:-translate-y-1 transition-all flex justify-center items-center gap-2 ${isTorneioActive ? 'bg-[#D4AF37] hover:bg-[#eadd87] text-black' : 'bg-[#001f3f] hover:bg-slate-800 text-white'}`}>
            💾 SALVAR ALTERAÇÕES
          </button>
        </form>
      </div>
    </div>
  );
}