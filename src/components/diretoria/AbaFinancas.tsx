import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

interface AbaFinancasProps {
  isTorneioActive: boolean;
}

export default function AbaFinancas({ isTorneioActive }: AbaFinancasProps) {
  const [transacoes, setTransacoes] = useState<any[]>([]);
  const [transacaoValor, setTransacaoValor] = useState('');
  const [transacaoDescricao, setTransacaoDescricao] = useState('');
  const [transacaoTipo, setTransacaoTipo] = useState('ENTRADA');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | number | null>(null);

  const buscarFinancas = async () => {
    try {
      const { data, error } = await supabase
        .from('financas')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setTransacoes(data);
    } catch (e) {
      console.error('Erro ao buscar finanças:', e);
    }
  };

  useEffect(() => {
    buscarFinancas();
  }, []);

  const adicionarTransacao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('financas').insert([
        {
          tipo: transacaoTipo,
          valor: parseFloat(transacaoValor),
          descricao: transacaoDescricao,
        },
      ]);
      if (error) throw error;
      setTransacaoValor('');
      setTransacaoDescricao('');
      await buscarFinancas();
    } catch (e) {
      console.error('Erro ao adicionar transação:', e);
      alert('Não foi possível salvar o lançamento.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const removerTransacao = async (id: string | number, descricao: string, valor: number) => {
    const valorFormatado = `R$ ${Number(valor).toFixed(2).replace('.', ',')}`;
    const confirmou = window.confirm(
      `Deseja mesmo excluir o lançamento "${descricao}" (${valorFormatado}) do caixa?`
    );
    if (!confirmou) return;

    setDeletingId(id);
    try {
      const { error } = await supabase.from('financas').delete().eq('id', id);
      if (error) throw error;
      setTransacoes((prev) => prev.filter((item) => item.id !== id));
    } catch (e) {
      console.error('Erro ao remover transação:', e);
      alert('Não foi possível excluir o lançamento. Verifique as permissões no Supabase.');
    } finally {
      setDeletingId(null);
    }
  };

  const saldoCaixa = transacoes.reduce(
    (acc, t) => (t.tipo === 'ENTRADA' ? acc + Number(t.valor) : acc - Number(t.valor)),
    0
  );

  return (
    <div
      className={`animate-fade-in p-6 md:p-8 rounded-2xl shadow-sm border max-w-4xl mx-auto ${
        isTorneioActive ? 'bg-[#0a0a0a] border-zinc-800' : 'bg-white border-gray-100'
      }`}
    >
      <div
        className={`text-white p-6 md:p-8 rounded-2xl mb-8 text-center shadow-lg relative overflow-hidden ${
          isTorneioActive
            ? 'bg-gradient-to-r from-zinc-900 to-black border border-zinc-800'
            : 'bg-gradient-to-r from-[#001f3f] to-slate-800'
        }`}
      >
        <div className="absolute right-0 top-0 opacity-10 text-[100px] leading-none transform translate-x-4 -translate-y-4">
          💰
        </div>
        <p
          className={`text-sm font-bold uppercase tracking-wider mb-2 relative z-10 ${
            isTorneioActive ? 'text-zinc-500' : 'text-slate-300'
          }`}
        >
          Caixa Atual do Baba
        </p>
        <h3
          className={`text-5xl md:text-6xl font-black relative z-10 ${
            saldoCaixa >= 0
              ? isTorneioActive
                ? 'text-[#D4AF37]'
                : 'text-green-400'
              : 'text-red-500'
          }`}
        >
          R$ {saldoCaixa.toFixed(2).replace('.', ',')}
        </h3>
      </div>

      <div
        className={`p-5 rounded-xl border mb-8 ${
          isTorneioActive ? 'bg-zinc-900/50 border-zinc-800' : 'bg-gray-50 border-gray-200'
        }`}
      >
        <h3
          className={`font-bold mb-4 uppercase tracking-wider text-sm flex items-center gap-2 ${
            isTorneioActive ? 'text-gray-300' : 'text-gray-700'
          }`}
        >
          ✍️ Registrar Movimentação
        </h3>
        <form onSubmit={adicionarTransacao} className="flex flex-col md:flex-row gap-3">
          <select
            value={transacaoTipo}
            onChange={(e) => setTransacaoTipo(e.target.value)}
            className={`rounded-lg px-4 py-3 font-bold outline-none md:w-1/4 border ${
              isTorneioActive
                ? 'bg-[#0a0a0a] border-zinc-700 text-gray-200 focus:ring-2 focus:ring-[#D4AF37]'
                : 'bg-white border-gray-300 text-gray-700 focus:ring-2 focus:ring-[#001f3f]'
            }`}
          >
            <option value="ENTRADA">🟢 Entrada (+)</option>
            <option value="SAIDA">🔴 Saída (-)</option>
          </select>
          <input
            type="number"
            step="0.01"
            min="0"
            value={transacaoValor}
            onChange={(e) => setTransacaoValor(e.target.value)}
            placeholder="Valor (R$)"
            required
            className={`rounded-lg px-4 py-3 font-medium outline-none md:w-1/4 border ${
              isTorneioActive
                ? 'bg-[#0a0a0a] border-zinc-700 text-gray-200 focus:ring-2 focus:ring-[#D4AF37]'
                : 'bg-white border-gray-300 text-gray-700 focus:ring-2 focus:ring-[#001f3f]'
            }`}
            onWheel={(e) => e.currentTarget.blur()}
          />
          <input
            type="text"
            value={transacaoDescricao}
            onChange={(e) => setTransacaoDescricao(e.target.value)}
            placeholder="Ex: Mensalidade Vitor / Cola pra Bola"
            required
            className={`rounded-lg px-4 py-3 font-medium outline-none md:flex-1 border ${
              isTorneioActive
                ? 'bg-[#0a0a0a] border-zinc-700 text-gray-200 focus:ring-2 focus:ring-[#D4AF37]'
                : 'bg-white border-gray-300 text-gray-700 focus:ring-2 focus:ring-[#001f3f]'
            }`}
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className={`font-bold py-3 px-6 rounded-lg transition-colors md:w-auto w-full ${
              isSubmitting
                ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                : isTorneioActive
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-[#16a34a] hover:bg-green-700 text-white shadow-md'
            }`}
          >
            {isSubmitting ? '...' : 'Salvar'}
          </button>
        </form>
      </div>

      <h3
        className={`font-bold mb-4 text-lg border-b pb-2 ${
          isTorneioActive ? 'text-gray-200 border-zinc-800' : 'text-gray-800 border-gray-100'
        }`}
      >
        Extrato Recente
      </h3>
      {transacoes.length === 0 ? (
        <p
          className={`text-center py-6 italic ${
            isTorneioActive ? 'text-zinc-600' : 'text-gray-400'
          }`}
        >
          Nenhuma movimentação registrada no caixa.
        </p>
      ) : (
        <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
          {transacoes.map((t) => (
            <div
              key={t.id}
              className={`flex justify-between items-center p-4 rounded-xl border shadow-sm group ${
                isTorneioActive
                  ? 'bg-zinc-900 border-zinc-800 hover:border-[#D4AF37]/30'
                  : 'bg-white border-gray-100 hover:shadow-md transition-shadow'
              }`}
            >
              <div>
                <span
                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full mr-3 ${
                    t.tipo === 'ENTRADA'
                      ? isTorneioActive
                        ? 'bg-green-900/30 text-green-400 border border-green-900/50'
                        : 'bg-green-100 text-green-700'
                      : isTorneioActive
                      ? 'bg-red-900/30 text-red-400 border border-red-900/50'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {t.tipo}
                </span>
                <span
                  className={`font-bold text-sm md:text-base ${
                    isTorneioActive ? 'text-gray-300' : 'text-gray-700'
                  }`}
                >
                  {t.descricao}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`font-black text-lg ${
                    t.tipo === 'ENTRADA'
                      ? isTorneioActive
                        ? 'text-green-400'
                        : 'text-green-600'
                      : isTorneioActive
                      ? 'text-red-400'
                      : 'text-red-600'
                  }`}
                >
                  {t.tipo === 'ENTRADA' ? '+' : '-'} R$ {Number(t.valor).toFixed(2).replace('.', ',')}
                </span>
                <button
                  type="button"
                  disabled={deletingId === t.id}
                  onClick={() => removerTransacao(t.id, t.descricao, t.valor)}
                  className={`px-2.5 py-1.5 rounded-lg text-sm font-bold transition-colors ${
                    deletingId === t.id
                      ? 'opacity-50 cursor-not-allowed'
                      : isTorneioActive
                      ? 'bg-zinc-800 text-red-400 hover:bg-red-950/60'
                      : 'bg-red-50 text-red-600 hover:bg-red-100'
                  }`}
                  title="Excluir lançamento"
                  aria-label="Excluir lançamento"
                >
                  {deletingId === t.id ? '...' : '🗑️'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}