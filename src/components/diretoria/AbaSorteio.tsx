import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { gerarSorteio } from '../../utils/sorteio';

const parseSeguro = (jsonString: string | null) => {
  if (!jsonString) return { times: {}, goleiros_fixos: false, lista_goleiros: [] };
  try {
    return JSON.parse(jsonString) || { times: {}, goleiros_fixos: false, lista_goleiros: [] };
  } catch (e) {
    return { times: {}, goleiros_fixos: false, lista_goleiros: [] };
  }
};

interface AbaSorteioProps {
  partidaAtual: any;
  confirmados: any[];
  dadosSorteioFormatados: any;
  getNomeTimeDisplay: (nomeOriginal: string) => string;
  buscarPartidaAtiva: () => Promise<void>;
  isTorneioActive: boolean;
}

export default function AbaSorteio({
  partidaAtual,
  confirmados,
  dadosSorteioFormatados,
  getNomeTimeDisplay,
  buscarPartidaAtiva,
  isTorneioActive
}: AbaSorteioProps) {
  const [sorteioTemp, setSorteioTemp] = useState<any>(null);
  const [modoSorteio, setModoSorteio] = useState<'AUTO' | 'MANUAL'>('AUTO');
  const [timesManuais, setTimesManuais] = useState<{ [key: number]: string }>({});
  const [agruparConvidados, setAgruparConvidados] = useState(true);

  const simularSorteio = () => {
    try {
      const qtdTimes = partidaAtual?.tipo_partida === 'TORNEIO' ? 3 : undefined;
      const { sorteio, erro } = gerarSorteio(confirmados, agruparConvidados, qtdTimes);
      if (erro) alert(erro);
      else setSorteioTemp(parseSeguro(sorteio!));
    } catch (e) { console.error(e); }
  };

  const confirmarSorteioOficial = async () => {
    if (!partidaAtual?.id || !sorteioTemp) return;
    try {
      const { error } = await supabase.from('partidas').update({ times_sorteados: JSON.stringify(sorteioTemp), status: 'FECHADA' }).eq('id', partidaAtual.id);
      if (!error) { alert("Equipes oficializadas!"); buscarPartidaAtiva(); }
    } catch (e) { console.error(e); }
  };

  const confirmarSorteioManual = async () => {
    if (!partidaAtual?.id) return;
    try {
      const timesFormatados: any = { 
        'Time 1': { Goleiros: [], Titulares: [], Reservas: [] }, 
        'Time 2': { Goleiros: [], Titulares: [], Reservas: [] }, 
        'Time 3': { Goleiros: [], Titulares: [], Reservas: [] },
        'Time 4': { Goleiros: [], Titulares: [], Reservas: [] }
      };
      let listaGoleiros: any[] = [];
      let goleirosFixos = false;

      confirmados.forEach(c => {
        const dest = timesManuais[c.id_presenca] || 'Nenhum';
        if (dest === 'Goleiro Fixo') {
          listaGoleiros.push(c);
          goleirosFixos = true;
        } else if (dest.startsWith('Time') && timesFormatados[dest]) {
          if (c.posicao === 'Goleiro') timesFormatados[dest].Goleiros.push(c);
          else if (timesFormatados[dest].Titulares.length < 5) timesFormatados[dest].Titulares.push(c);
          else timesFormatados[dest].Reservas.push(c);
        }
      });

      delete timesFormatados['Time 4'];
      if (timesFormatados['Time 3'].Goleiros.length === 0 && timesFormatados['Time 3'].Titulares.length === 0 && timesFormatados['Time 3'].Reservas.length === 0) {
        delete timesFormatados['Time 3'];
      }

      const resultadoFinal = { times: timesFormatados, goleiros_fixos: goleirosFixos, lista_goleiros: listaGoleiros };
      const { error } = await supabase.from('partidas').update({ times_sorteados: JSON.stringify(resultadoFinal), status: 'FECHADA' }).eq('id', partidaAtual.id);
      if (!error) { alert("Equipes manuais oficializadas!"); buscarPartidaAtiva(); }
    } catch (e) { console.error(e); }
  };

  const anularSorteio = async () => {
    if (!partidaAtual?.id) return;
    try {
      await supabase.from('partidas').update({ times_sorteados: null, status: 'ABERTA' }).eq('id', partidaAtual.id);
      setSorteioTemp(null); setTimesManuais({}); buscarPartidaAtiva();
    } catch (e) { console.error(e); }
  };

  return (
    <div className="animate-fade-in">
      <h2 className={`text-2xl font-extrabold mb-6 flex items-center gap-2 ${isTorneioActive ? 'text-gray-200' : 'text-gray-800'}`}>🔀 Divisão de Equipes</h2>
      {!partidaAtual ? (
        <div className={`p-8 rounded-2xl shadow-sm border text-center ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-800' : 'bg-white border-gray-100'}`}><p className={isTorneioActive ? 'text-zinc-500' : 'text-gray-500'}>Crie uma partida primeiro na aba Gestão.</p></div>
      ) : partidaAtual.times_sorteados ? (
        <div>
          <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center p-5 rounded-2xl mb-6 shadow-sm gap-4 border ${isTorneioActive ? 'bg-green-900/10 border-green-900/50' : 'bg-green-50 border-green-200'}`}>
            <div><h3 className={`font-bold text-lg flex items-center gap-2 ${isTorneioActive ? 'text-green-400' : 'text-green-800'}`}>✅ Equipes Oficializadas!</h3><p className={`text-sm ${isTorneioActive ? 'text-green-600' : 'text-green-600'}`}>Os jogadores já podem ver os times no painel deles.</p></div>
            <button onClick={anularSorteio} className={`font-bold py-2 px-4 rounded-lg transition-colors text-sm shadow-sm whitespace-nowrap border ${isTorneioActive ? 'bg-zinc-900 border-zinc-700 text-gray-300 hover:bg-zinc-800' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`}>🔄 Anular Divisão e Refazer</button>
          </div>
          {dadosSorteioFormatados.goleiros_fixos && (
            <div className={`p-4 rounded-xl mb-6 shadow-sm flex items-center gap-3 border ${isTorneioActive ? 'bg-yellow-900/10 border-yellow-900/50 text-yellow-500' : 'bg-yellow-50 border-yellow-200 text-yellow-800'}`}>
              <span className="text-2xl">🧤</span><div><p className="font-bold text-sm uppercase tracking-wider">Goleiros Fixos da Rodada</p><p className="font-medium">{dadosSorteioFormatados.lista_goleiros?.map((g: any) => g.nome).join(', ') || '-'}</p></div>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.entries(dadosSorteioFormatados.times || {}).map(([nomeTime, elenco]: any) => (
              <div key={nomeTime} className={`rounded-2xl shadow-sm border overflow-hidden ${isTorneioActive ? 'bg-[#08152b]/95 border-sky-400/35 text-slate-100' : 'bg-white border-gray-100'}`}>
                {isTorneioActive && (
                  <div className="h-2 w-full bg-gradient-to-r from-blue-600/40 via-sky-200 to-blue-600/40"></div>
                )}
                <div className={`p-4 text-center ${isTorneioActive ? 'bg-[#061124] border-b border-sky-900/80 text-white' : 'bg-[#001f3f] text-white'}`}>
                  {isTorneioActive && (
                    <span className="text-[9px] font-black uppercase tracking-[0.25em] text-sky-300/70 block mb-1">
                      ★ {nomeTime}
                    </span>
                  )}
                  <h3 className="text-xl font-black uppercase tracking-widest">{getNomeTimeDisplay(nomeTime)}</h3>
                </div>
                <div className="p-5">
                  {elenco.Goleiros.length > 0 && (
                    <div className={`mb-4 pb-3 border-b ${isTorneioActive ? 'border-sky-900/60' : 'border-gray-100'}`}>
                      <p className={`text-xs font-bold uppercase mb-1 ${isTorneioActive ? 'text-sky-300/70' : 'text-gray-400'}`}>Goleiro</p>
                      <p className={`font-bold flex items-center gap-2 ${isTorneioActive ? 'text-sky-200' : 'text-gray-800'}`}>🧤 {elenco.Goleiros[0].nome}</p>
                    </div>
                  )}
                  <div className="mb-4">
                    <p className={`text-xs font-bold uppercase mb-2 ${isTorneioActive ? 'text-sky-300/70' : 'text-gray-400'}`}>Titulares</p>
                    <ul className="space-y-2">
                      {elenco.Titulares.map((t: any) => (
                        <li key={t.id_presenca} className={`flex justify-between items-center px-3 py-2 rounded-lg ${isTorneioActive ? 'bg-[#040c1a]/80 border border-sky-900/60' : 'bg-gray-50'}`}>
                          <span className={`font-bold ${isTorneioActive ? 'text-slate-200' : 'text-gray-700'}`}>{t.nome}</span>
                          <span className={`text-xs font-medium flex items-center gap-1 ${isTorneioActive ? 'text-slate-400' : 'text-gray-500'}`}>
                            {t.posicao_escalada || t.posicao} 
                            {(t.posicao_escalada && t.posicao_escalada !== t.posicao) && (
                              <span className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold ${isTorneioActive ? 'text-sky-300 bg-sky-500/15' : 'bg-orange-100 text-orange-600'}`} title="Improvisado na Secundária">{isTorneioActive ? '*' : '🔄 Improv.'}</span>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {elenco.Reservas.length > 0 && (
                    <div className={`pt-4 border-t ${isTorneioActive ? 'border-sky-900/60' : 'border-gray-100'}`}>
                      <p className={`text-xs font-bold uppercase mb-2 ${isTorneioActive ? 'text-sky-300/70' : 'text-orange-500'}`}>Reservas</p>
                      <ul className="space-y-2">
                        {elenco.Reservas.map((r: any) => (
                          <li key={r.id_presenca} className={`flex items-center gap-2 text-sm px-2 ${isTorneioActive ? 'text-slate-400' : 'text-gray-600'}`}>
                            <span className={isTorneioActive ? 'text-sky-300' : ''}>{isTorneioActive ? '▶' : '🔄'}</span> <span className="font-medium">{r.nome}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div className={`flex gap-2 p-1.5 rounded-xl w-fit mb-8 shadow-inner border ${isTorneioActive ? 'bg-[#07152c] border-sky-400/25' : 'bg-gray-100 border-transparent'}`}>
            <button onClick={() => setModoSorteio('AUTO')} className={`px-6 py-2.5 rounded-lg font-bold text-sm transition-all ${modoSorteio === 'AUTO' ? (isTorneioActive ? 'bg-gradient-to-r from-sky-300 via-white to-slate-200 text-[#040b18] shadow-md font-black' : 'bg-white shadow-md text-[#001f3f]') : (isTorneioActive ? 'text-sky-200/75 hover:text-white hover:bg-sky-400/10' : 'text-gray-500 hover:text-gray-800')}`}>🤖 Sorteio Automático</button>
            <button onClick={() => setModoSorteio('MANUAL')} className={`px-6 py-2.5 rounded-lg font-bold text-sm transition-all ${modoSorteio === 'MANUAL' ? (isTorneioActive ? 'bg-gradient-to-r from-sky-300 via-white to-slate-200 text-[#040b18] shadow-md font-black' : 'bg-white shadow-md text-[#001f3f]') : (isTorneioActive ? 'text-sky-200/75 hover:text-white hover:bg-sky-400/10' : 'text-gray-500 hover:text-gray-800')}`}>✍️ Divisão Manual</button>
          </div>

          {modoSorteio === 'AUTO' ? (
            <div>
              <div className={`p-4 rounded-xl mb-6 flex items-center justify-between shadow-sm border ${isTorneioActive ? 'bg-[#08152b]/90 border-sky-400/30' : 'bg-blue-50 border-blue-200'}`}>
                <div>
                  <h4 className={`font-bold text-sm ${isTorneioActive ? 'text-sky-200' : 'text-blue-800'}`}>Regra do Revezamento</h4>
                  <p className={`text-xs ${isTorneioActive ? 'text-sky-300/75' : 'text-blue-600'}`}>Padrinhos e seus convidados caem sempre no mesmo time.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" checked={agruparConvidados} onChange={(e) => setAgruparConvidados(e.target.checked)} className="sr-only peer" />
                  <div className={`w-11 h-6 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all ${isTorneioActive ? 'bg-[#040c1a] border border-sky-400/30 peer-checked:bg-sky-400' : 'bg-gray-300 peer-checked:bg-blue-600'}`}></div>
                </label>
              </div>

              <button onClick={simularSorteio} className={`w-full md:w-auto font-black py-4 px-8 rounded-xl shadow-lg transition-transform hover:-translate-y-1 mb-8 text-lg ${isTorneioActive ? 'bg-gradient-to-r from-sky-300 via-white to-slate-200 hover:opacity-95 text-[#040b18]' : 'bg-[#001f3f] hover:bg-slate-800 text-white'}`}>⚽ GERAR SORTEIO (RASCUNHO)</button>
              
              {sorteioTemp && (
                <div className={`border-2 border-dashed rounded-2xl p-6 md:p-8 relative ${isTorneioActive ? 'bg-[#061124]/95 border-sky-400/50' : 'bg-orange-50 border-orange-300'}`}>
                  <div className={`absolute top-0 right-0 text-xs font-black px-3 py-1 rounded-bl-xl rounded-tr-xl uppercase tracking-wider ${isTorneioActive ? 'bg-gradient-to-r from-sky-300 via-white to-slate-200 text-[#040b18]' : 'bg-orange-500 text-white'}`}>👀 Pré-visualização</div>
                  <div className="flex flex-col sm:flex-row gap-3 mb-8 mt-2"> 
                    <button onClick={confirmarSorteioOficial} className={`font-bold py-3 px-6 rounded-xl shadow-md transition-colors flex-1 sm:flex-none ${isTorneioActive ? 'bg-sky-500 hover:bg-sky-400 text-[#040b18] font-black' : 'bg-green-600 hover:bg-green-700 text-white'}`}>✅ OFICIALIZAR EQUIPES</button>
                    <button onClick={simularSorteio} className={`font-bold py-3 px-6 rounded-xl shadow-sm transition-colors border ${isTorneioActive ? 'bg-[#091933] border-sky-400/35 text-sky-200 hover:bg-[#0e254b]' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}>🔀 Misturar Novamente</button>
                  </div>
                  {sorteioTemp.goleiros_fixos && (
                    <div className={`p-4 rounded-xl mb-6 flex items-center gap-3 border ${isTorneioActive ? 'bg-[#091933] border-sky-400/35 text-sky-200' : 'bg-yellow-100 border-yellow-300 text-yellow-800'}`}>
                      <span className="text-2xl">🧤</span><div><p className="font-bold text-sm uppercase tracking-wider">Goleiros Fixos</p><p className="font-medium">{sorteioTemp.lista_goleiros?.map((g: any) => g.nome).join(', ') || '-'}</p></div>
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(sorteioTemp.times || {}).map(([nomeTime, elenco]: any) => (
                      <div key={nomeTime} className={`rounded-xl shadow-sm border overflow-hidden opacity-95 ${isTorneioActive ? 'bg-[#08152b]/90 border-sky-900/80' : 'bg-white border-gray-200'}`}>
                        <div className={`p-3 text-center border-b ${isTorneioActive ? 'bg-[#040c1a] text-white border-sky-900/80' : 'bg-gray-100 text-gray-800 border-gray-200'}`}><h3 className="font-black uppercase tracking-wider">{getNomeTimeDisplay(nomeTime)}</h3></div>
                        <div className="p-4">
                          {elenco.Goleiros && elenco.Goleiros.length > 0 && <p className={`font-bold text-sm mb-3 border-b pb-2 ${isTorneioActive ? 'text-sky-200 border-sky-900/60' : 'text-gray-800 border-gray-100'}`}>🧤 {elenco.Goleiros[0].nome}</p>}
                          <ul className="space-y-1.5 mb-3">
                            {elenco.Titulares?.map((t: any) => (
                              <li key={t.id_presenca} className={`flex justify-between items-center text-sm px-2 py-1 rounded ${isTorneioActive ? 'bg-[#040c1a]/80 border border-sky-900/50' : 'bg-gray-50'}`}>
                                <span className={`font-bold ${isTorneioActive ? 'text-slate-200' : 'text-gray-600'}`}>{t.nome}</span>
                                <span className={`text-xs flex items-center gap-1 ${isTorneioActive ? 'text-slate-400' : 'text-gray-400'}`}>
                                  {t.posicao_escalada || t.posicao}
                                  {(t.posicao_escalada && t.posicao_escalada !== t.posicao) && (
                                    <span className={`text-[8px] px-1 py-0.5 rounded uppercase font-bold ${isTorneioActive ? 'text-sky-300 bg-sky-500/15' : 'bg-orange-100 text-orange-600'}`} title="Improvisado">🔄</span>
                                  )}
                                </span>
                              </li>
                            ))}
                          </ul>
                          {elenco.Reservas && elenco.Reservas.length > 0 && (
                            <div className={`pt-2 border-t ${isTorneioActive ? 'border-sky-900/60' : 'border-gray-100'}`}><p className={`text-[10px] font-bold uppercase mb-1 ${isTorneioActive ? 'text-sky-300/70' : 'text-gray-400'}`}>Reservas</p><ul className={`space-y-1 text-sm ${isTorneioActive ? 'text-slate-400' : 'text-gray-500'}`}>{elenco.Reservas.map((r: any) => <li key={r.id_presenca}>🔄 {r.nome}</li>)}</ul></div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className={`rounded-2xl shadow-sm border overflow-hidden ${isTorneioActive ? 'bg-[#08152b]/90 border-sky-400/30' : 'bg-white border-gray-200'}`}>
              <div className={`p-6 border-b flex flex-col md:flex-row justify-between items-center gap-4 ${isTorneioActive ? 'bg-[#061124] border-sky-900/80 text-white' : 'bg-[#001f3f] border-gray-100 text-white'}`}>
                <div><h3 className="text-xl font-black uppercase tracking-widest">✍️ Modo Manual</h3><p className={`text-xs mt-1 ${isTorneioActive ? 'text-sky-200/75' : 'text-slate-300'}`}>Coloque os jogadores nas equipes após tirarem par/ímpar.</p></div>
                <button onClick={confirmarSorteioManual} className={`w-full md:w-auto font-bold py-3 px-6 rounded-lg shadow-sm transition-colors text-sm ${isTorneioActive ? 'bg-gradient-to-r from-sky-300 via-white to-slate-200 text-[#040b18] font-black hover:opacity-95' : 'bg-green-500 hover:bg-green-600 text-white'}`}>✅ Oficializar Equipes</button>
              </div>
              <div className="p-4 md:p-6 overflow-x-auto custom-scrollbar">
                <table className="w-full text-left border-collapse min-w-[500px]">
                  <thead><tr className={`text-xs uppercase tracking-wider ${isTorneioActive ? 'bg-[#040c1a] text-sky-300/80' : 'bg-gray-50 text-gray-500'}`}><th className="px-4 py-3">Jogador (Posição)</th><th className="px-4 py-3">Escolha a Equipa</th></tr></thead>
                  <tbody className={`divide-y ${isTorneioActive ? 'divide-sky-900/60' : 'divide-gray-100'}`}>
                    {confirmados?.map(c => (
                      <tr key={c.id_presenca} className={isTorneioActive ? 'hover:bg-[#091933]/70' : 'hover:bg-gray-50/50'}>
                        <td className={`px-4 py-3 font-bold ${isTorneioActive ? 'text-slate-200' : 'text-gray-800'}`}>{c.nome} <span className={`text-xs font-normal ml-1 ${isTorneioActive ? 'text-sky-300/70' : 'text-gray-500'}`}>({c.posicao})</span></td>
                        <td className="px-4 py-3">
                          <select value={timesManuais[c.id_presenca] || 'Nenhum'} onChange={(e) => setTimesManuais({ ...timesManuais, [c.id_presenca]: e.target.value })} className={`w-full md:w-64 rounded-md px-3 py-2 text-sm font-bold outline-none cursor-pointer border ${isTorneioActive ? 'bg-[#040c1a] border-sky-800 text-slate-100 focus:ring-2 focus:ring-sky-400' : 'bg-gray-50 border-gray-200 text-gray-700 focus:ring-[#ea580c]'}`}>

                            <option value="Nenhum">-- Não Escalado --</option>
                            <option value="Time 1">🛡️ {getNomeTimeDisplay('Time 1')}</option>
                            <option value="Time 2">🛡️ {getNomeTimeDisplay('Time 2')}</option>
                            <option value="Time 3">🛡️ {getNomeTimeDisplay('Time 3')}</option>
                            <option value="Goleiro Fixo">🧤 Goleiro Fixo</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}