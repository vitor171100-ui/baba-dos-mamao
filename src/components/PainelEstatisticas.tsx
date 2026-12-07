import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import AtualCampeaoCard from './estatisticas/AtualCampeaoCard';
import TopDestaquesGrid from './estatisticas/TopDestaquesGrid';
import SelecaoDoMes from './estatisticas/SelecaoDoMes';

interface PainelProps {
  isDiretor?: boolean;
}

const MESES_NOMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function formatarMesAno(mesAno: string) {
  if (!mesAno || !mesAno.includes('-')) return '';
  const [ano, mes] = mesAno.split('-');
  return `${MESES_NOMES[parseInt(mes, 10) - 1] || mes} / ${ano}`;
}

export default function PainelEstatisticas({ isDiretor = false }: PainelProps) {
  const [ultimoCampeao, setUltimoCampeao] = useState<any>(null);
  const [craqueData, setCraqueData] = useState<{ nome: string; cardUrl: string } | null>(null);
  const [statsGeral, setStatsGeral] = useState<{ topGols: any[]; topAssistencias: any[]; topBalizaZero: any[] }>({
    topGols: [],
    topAssistencias: [],
    topBalizaZero: []
  });
  const [statsPorMes, setStatsPorMes] = useState<Record<string, { topGols: any[]; topAssistencias: any[]; topBalizaZero: any[] }>>({});
  const [tipoFiltro, setTipoFiltro] = useState<'GERAL' | 'MENSAL'>('GERAL');
  const [mesesDisponiveis, setMesesDisponiveis] = useState<string[]>([]);
  const [mesSelecionado, setMesSelecionado] = useState<string>('');

  useEffect(() => {
    buscarEstatisticas();
  }, []);

  const buscarEstatisticas = async () => {
    // BLINDAGEM: Busca apenas campeões de partidas 'NORMAL'
    const { data: campData } = await supabase
      .from('partidas')
      .select('*')
      .eq('status', 'ENCERRADA')
      .eq('tipo_partida', 'NORMAL')
      .not('time_campeao', 'eq', 'Nenhum / Empate')
      .not('time_campeao', 'is', null)
      .order('id', { ascending: false })
      .limit(1);

    if (campData && campData.length > 0) {
      const ultimaPartida = campData[0];
      setUltimoCampeao(ultimaPartida);

      const { data: votos } = await supabase
        .from('votos_craque')
        .select('escolhido_presenca_id')
        .eq('partida_id', ultimaPartida.id);

      if (votos && votos.length > 0) {
        const contagem: Record<string, number> = {};
        votos.forEach((v: any) => {
          const id = String(v.escolhido_presenca_id);
          contagem[id] = (contagem[id] || 0) + 1;
        });

        const maisVotado = Object.keys(contagem).reduce((a, b) => (contagem[a] > contagem[b] ? a : b));

        if (maisVotado) {
          const { data: presData } = await supabase
            .from('presencas')
            .select('jogador_id, nome_convidado')
            .eq('id', maisVotado)
            .single();

          if (presData) {
            if (presData.jogador_id) {
              const { data: jogData } = await supabase
                .from('jogadores_publico')
                .select('nome, card_url')
                .eq('id', presData.jogador_id)
                .single();

              setCraqueData({
                nome: jogData?.nome || 'Desconhecido',
                cardUrl: jogData?.card_url || '/image_251a60.jpg'
              });
            } else {
              setCraqueData({
                nome: presData.nome_convidado || 'Convidado',
                cardUrl: '/image_251a60.jpg'
              });
            }
          }
        }
      }
    }

    const { data: presencas } = await supabase.from('presencas').select('*').not('jogador_id', 'is', null);

    // BLINDAGEM: Filtra apenas as partidas 'ENCERRADA' do tipo 'NORMAL' para os cálculos
    const { data: partidas } = await supabase.from('partidas').select('id, data_partida').eq('tipo_partida', 'NORMAL').eq('status', 'ENCERRADA');
    const { data: jogadores } = await supabase.from('jogadores_publico').select('id, nome, card_url');

    if (presencas && jogadores) {
      const statsMapGeral: Record<string, any> = {};
      const statsMapMensalAux: Record<string, Record<string, any>> = {};
      const mesesSet = new Set<string>();
      const partidasMap: Record<number, string> = {};

      if (partidas) {
        partidas.forEach((partida: any) => {
          if (partida.data_partida) {
            partidasMap[partida.id] = partida.data_partida;
          }
        });
      }

      presencas.forEach((p: any) => {
        const dataPartidaStr = partidasMap[p.partida_id];
        if (!dataPartidaStr) return;

        const jog = jogadores.find((j: any) => j.id === p.jogador_id);
        if (!jog) return;

        const nome = jog.nome;
        const cardUrl = jog.card_url || '/image_251a60.jpg';
        const gols = p.gols || 0;
        const assistencias = p.assistencias || 0;
        const balizaZero = p.baliza_zero || 0;

        if (!statsMapGeral[nome]) {
          statsMapGeral[nome] = {
            nome,
            card_url: cardUrl,
            gols: 0,
            assistencias: 0,
            baliza_zero: 0,
            _partidasSet: new Set<number>()
          };
        }
        statsMapGeral[nome].gols += gols;
        statsMapGeral[nome].assistencias += assistencias;
        statsMapGeral[nome].baliza_zero += balizaZero;
        if (p.partida_id != null) statsMapGeral[nome]._partidasSet.add(p.partida_id);

        const mesAno = dataPartidaStr.substring(0, 7);
        mesesSet.add(mesAno);
        if (!statsMapMensalAux[mesAno]) statsMapMensalAux[mesAno] = {};
        if (!statsMapMensalAux[mesAno][nome]) {
          statsMapMensalAux[mesAno][nome] = {
            nome,
            card_url: cardUrl,
            gols: 0,
            assistencias: 0,
            baliza_zero: 0,
            _partidasSet: new Set<number>()
          };
        }
        statsMapMensalAux[mesAno][nome].gols += gols;
        statsMapMensalAux[mesAno][nome].assistencias += assistencias;
        statsMapMensalAux[mesAno][nome].baliza_zero += balizaZero;
        if (p.partida_id != null) statsMapMensalAux[mesAno][nome]._partidasSet.add(p.partida_id);
      });

      const ordenarPorEficiencia = (lista: any[], campo: 'gols' | 'assistencias' | 'baliza_zero') =>
        lista
          .map(item => ({
            ...item,
            partidas: item._partidasSet ? item._partidasSet.size : 0
          }))
          .sort((a, b) => {
            if (b[campo] !== a[campo]) return b[campo] - a[campo];
            return a.partidas - b.partidas;
          })
          .filter(x => x[campo] > 0)
          .slice(0, 5);

      const listaGeral = Object.values(statsMapGeral);
      const geralFormatado = {
        topGols: ordenarPorEficiencia(listaGeral, 'gols'),
        topAssistencias: ordenarPorEficiencia(listaGeral, 'assistencias'),
        topBalizaZero: ordenarPorEficiencia(listaGeral, 'baliza_zero')
      };
      setStatsGeral(geralFormatado);

      const statsFinaisPorMes: Record<string, { topGols: any[]; topAssistencias: any[]; topBalizaZero: any[] }> = {};
      for (const mes in statsMapMensalAux) {
        const listaMensal = Object.values(statsMapMensalAux[mes]);
        statsFinaisPorMes[mes] = {
          topGols: ordenarPorEficiencia(listaMensal, 'gols'),
          topAssistencias: ordenarPorEficiencia(listaMensal, 'assistencias'),
          topBalizaZero: ordenarPorEficiencia(listaMensal, 'baliza_zero')
        };
      }
      setStatsPorMes(statsFinaisPorMes);

      const mesesArray = Array.from(mesesSet).sort().reverse();
      setMesesDisponiveis(mesesArray);
      if (mesesArray.length > 0) setMesSelecionado(mesesArray[0]);
    }
  };

  const dadosAtuais =
    tipoFiltro === 'GERAL'
      ? statsGeral
      : (statsPorMes[mesSelecionado] || { topGols: [], topAssistencias: [], topBalizaZero: [] });

  return (
    <div className="animate-fade-in pb-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h2 className="text-2xl font-extrabold text-gray-800">📊 Estatísticas e Histórico</h2>

        <div className="flex bg-gray-200 p-1 rounded-xl shadow-inner flex-wrap">
          <button
            onClick={() => setTipoFiltro('GERAL')}
            className={`px-4 py-2.5 rounded-lg font-bold text-xs transition-all ${
              tipoFiltro === 'GERAL' ? 'bg-[#001f3f] text-white shadow-md' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            🏆 Total Histórico
          </button>

          <div className={`flex items-center rounded-lg transition-all ${tipoFiltro === 'MENSAL' ? 'bg-[#ea580c] text-white shadow-md' : 'text-gray-600 hover:text-gray-900'}`}>
            <button onClick={() => setTipoFiltro('MENSAL')} className="px-4 py-2.5 font-bold text-xs">
              📅 Mensal
            </button>

            {tipoFiltro === 'MENSAL' && mesesDisponiveis.length > 0 && (
              <select
                value={mesSelecionado}
                onChange={(e) => setMesSelecionado(e.target.value)}
                className={`bg-transparent font-bold text-xs outline-none cursor-pointer pr-2 border-l pl-2 py-1 ${
                  tipoFiltro === 'MENSAL' ? 'text-white border-white/30' : 'text-gray-600 border-gray-300'
                }`}
              >
                {mesesDisponiveis.map(m => (
                  <option key={m} value={m} className="text-gray-800 bg-white">
                    {formatarMesAno(m)}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      <AtualCampeaoCard ultimoCampeao={ultimoCampeao} craqueData={craqueData} />

      <h3 className="text-xl font-extrabold text-gray-800 mb-6 flex items-center gap-2">
        🔥 Top 5{' '}
        <span className="text-gray-400 font-medium text-lg">
          {tipoFiltro === 'GERAL' ? 'Maiores da História' : `Destaques de ${formatarMesAno(mesSelecionado)}`}
        </span>
      </h3>

      <TopDestaquesGrid dados={dadosAtuais} />

      <SelecaoDoMes
        isDiretor={isDiretor}
        statsGeral={statsGeral}
        statsPorMes={statsPorMes}
        mesesDisponiveis={mesesDisponiveis}
        mesInicial={mesesDisponiveis[0] || ''}
      />
    </div>
  );
}