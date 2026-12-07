import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

interface AbaFinancasJogadorProps {
  isTorneioActive: boolean;
}

export default function AbaFinancasJogador({ isTorneioActive }: AbaFinancasJogadorProps) {
  const [transacoes, setTransacoes] = useState<any[]>([]);

  const buscarFinancas = async () => {
    try {
      const { data } = await supabase.from('financas').select('*').order('created_at', { ascending: false });
      if (data) setTransacoes(data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    buscarFinancas();
  }, []);

  const saldoCaixa = transacoes.reduce((acc, t) => t.tipo === 'ENTRADA' ? acc + Number(t.valor) : acc - Number(t.valor), 0);

  return (
    <div className={`animate-fade-in p-6 md:p-8 rounded-2xl shadow-sm border max-w-4xl mx-auto ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-800' : 'bg-white border-gray-100'}`}>
      <div className={`text-white p-6 md:p-8 rounded-2xl mb-8 text-center shadow-lg relative overflow-hidden ${isTorneioActive ? 'bg-gradient-to-r from-zinc-900 to-black border border-zinc-800' : 'bg-gradient-to-r from-[#001f3f] to-slate-800'}`}>
        <div className="absolute right-0 top-0 opacity-10 text-[100px] leading-none transform translate-x-4 -translate-y-4">💰</div>
        <p className={`text-sm font-bold uppercase tracking-wider mb-2 relative z-10 ${isTorneioActive ? 'text-zinc-500' : 'text-slate-300'}`}>Caixa Atual do Baba</p>
        <h3 className={`text-5xl md:text-6xl font-black relative z-10 ${saldoCaixa >= 0 ? (isTorneioActive ? 'text-[#D4AF37]' : 'text-green-400') : 'text-red-500'}`}>
          R$ {saldoCaixa.toFixed(2).replace('.', ',')}
        </h3>
      </div>
      <h3 className={`font-bold mb-4 text-lg border-b pb-2 ${isTorneioActive ? 'text-gray-200 border-zinc-800' : 'text-gray-800 border-gray-100'}`}>Prestação de Contas (Extrato)</h3>
      {transacoes.length === 0 ? (
        <p className="text-gray-500 text-center py-6 italic">Nenhuma movimentação registrada no caixa.</p>
      ) : (
        <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
          {transacoes.map((t) => (
            <div key={t.id} className={`flex justify-between items-center p-4 rounded-xl border shadow-sm ${isTorneioActive ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-gray-100'}`}>
              <div>
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full mr-3 ${t.tipo === 'ENTRADA' ? (isTorneioActive ? 'bg-zinc-800 text-green-400' : 'bg-green-100 text-green-700') : (isTorneioActive ? 'bg-zinc-800 text-red-400' : 'bg-red-100 text-red-700')}`}>
                  {t.tipo}
                </span>
                <span className={`font-bold text-sm md:text-base ${isTorneioActive ? 'text-gray-300' : 'text-gray-700'}`}>{t.descricao}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className={`font-black text-lg ${t.tipo === 'ENTRADA' ? (isTorneioActive ? 'text-green-400' : 'text-green-600') : 'text-red-500'}`}>
                  {t.tipo === 'ENTRADA' ? '+' : '-'} R$ {Number(t.valor).toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}