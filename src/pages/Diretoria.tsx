import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import PainelEstatisticas from '../components/PainelEstatisticas';

import AbaFinancas from '../components/diretoria/AbaFinancas';
import AbaPerfil from '../components/diretoria/AbaPerfil';
import AbaElenco from '../components/diretoria/AbaElenco';
import AbaAcessos from '../components/diretoria/AbaAcessos';
import AbaDesempenho from '../components/diretoria/AbaDesempenho';
import AbaAvaliacao from '../components/diretoria/AbaAvaliacao';
import AbaTorneio from '../components/diretoria/AbaTorneio';
import AbaSorteio from '../components/diretoria/AbaSorteio';
import AbaGestao from '../components/diretoria/AbaGestao';

const parseSeguro = (jsonString: string | null) => {
  if (!jsonString) return { times: {}, goleiros_fixos: false, lista_goleiros: [] };
  try {
    return JSON.parse(jsonString) || { times: {}, goleiros_fixos: false, lista_goleiros: [] };
  } catch (e) {
    return { times: {}, goleiros_fixos: false, lista_goleiros: [] };
  }
};

const formatarHora = (hora: string) => {
  if (!hora) return '-';
  return hora.substring(0, 5);
};

export default function Diretoria() {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState<any>(null);

  const [partidaNormal, setPartidaNormal] = useState<any>(null);
  const [partidaTorneio, setPartidaTorneio] = useState<any>(null);
  const [focoAtivo, setFocoAtivo] = useState<'NORMAL' | 'TORNEIO'>('NORMAL');
  const partidaAtual = focoAtivo === 'NORMAL' ? partidaNormal : partidaTorneio;

  const [ultimaPartidaEncerrada, setUltimaPartidaEncerrada] = useState<any>(null);
  const [abaAtiva, setAbaAtiva] = useState('Gestao');

  const [confirmados, setConfirmados] = useState<any[]>([]);
  const [jaConfirmou, setJaConfirmou] = useState(false);
  const [todosJogadores, setTodosJogadores] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const ehMestre = usuario?.perfil === 'MESTRE';

  useEffect(() => {
    try {
      const userLogado = localStorage.getItem('usuarioLogado');
      if (!userLogado) navigate('/');
      else {
        const user = JSON.parse(userLogado);
        setUsuario(user);
        buscarPartidaAtiva();
        buscarTodosJogadores();
      }
    } catch (e) {
      navigate('/');
    }
  }, [navigate]);

  useEffect(() => {
    if (partidaAtual?.id) {
      buscarPresencas();
    } else {
      setConfirmados([]);
      setJaConfirmou(false);
    }
  }, [partidaAtual?.id, partidaAtual?.status, usuario?.id]);

// EFEITO DO ÁUDIO DA CHAMPIONS LEAGUE NA DIRETORIA
  useEffect(() => {
    const audio = document.getElementById('audio-champions-dir') as HTMLAudioElement;
    if (audio) {
      if (abaAtiva === 'Torneio') {
        audio.volume = 0.15;
        audio.play().catch(e => console.log('Autoplay bloqueado pelo navegador', e));
      } else {
        audio.pause();
        audio.currentTime = 0;
      }
    }
  }, [abaAtiva]);

  const getNomeTimeDisplay = (nomeOriginal: string) => {
    if (partidaAtual?.tipo_partida !== 'TORNEIO') return nomeOriginal;
    if (nomeOriginal === 'Time 1') return partidaAtual.nome_time_1 || 'Equipe 1';
    if (nomeOriginal === 'Time 2') return partidaAtual.nome_time_2 || 'Equipe 2';
    if (nomeOriginal === 'Time 3') return partidaAtual.nome_time_3 || 'Equipe 3';
    return nomeOriginal;
  };

  const buscarPartidaAtiva = async () => {
    try {
      const { data, error } = await supabase.from('partidas').select('*').in('status', ['ABERTA', 'FECHADA', 'EM AVALIAÇÃO']);
      if (error) throw error;

      const normalAtiva = data?.find(p => p.tipo_partida === 'NORMAL') || null;
      let torneioAtual = data?.find(p => p.tipo_partida === 'TORNEIO') || null;

      if (!torneioAtual) {
        const { data: lastTorneio } = await supabase
          .from('partidas')
          .select('*')
          .eq('tipo_partida', 'TORNEIO')
          .eq('status', 'ENCERRADA')
          .order('id', { ascending: false })
          .limit(1);
        if (lastTorneio && lastTorneio.length > 0) torneioAtual = lastTorneio[0];
      }

      setPartidaNormal(normalAtiva);
      setPartidaTorneio(torneioAtual);

      if (!normalAtiva) {
        const { data: lastData } = await supabase.from('partidas').select('*').eq('status', 'ENCERRADA').eq('tipo_partida', 'NORMAL').order('id', { ascending: false }).limit(1);
        if (lastData && lastData.length > 0) setUltimaPartidaEncerrada(lastData[0]);
      } else {
        setUltimaPartidaEncerrada(null);
      }
    } catch (e) {
      console.error("Erro ao buscar partida:", e);
    }
  };

  const buscarPresencas = async () => {
    if (!partidaAtual?.id) return;
    try {
      const { data: presData } = await supabase.from('presencas').select('*').eq('partida_id', partidaAtual.id);
      if (!presData || !Array.isArray(presData)) return;

      const idsJogadores = presData.filter(p => p.jogador_id).map(p => p.jogador_id);
      let jogData: any[] = [];

      if (idsJogadores.length > 0) {
        const { data } = await supabase.from('jogadores_publico').select('id, nome, posicao, posicao_secundaria, nota_media, status_pagamento').in('id', idsJogadores);
        if (data) jogData = data;
      }

      const listaFinal = presData.map(pres => {
        if (pres.jogador_id) {
          const jog = jogData.find(j => j.id === pres.jogador_id);
          return {
            id_presenca: pres.id, nome: jog?.nome || 'Jogador Removido', tipo: 'Fixo', posicao: jog?.posicao || 'Desconhecida',
            posicao_secundaria: jog?.posicao_secundaria || 'Nenhuma', nota: jog?.nota_media || 5, status_pagamento: jog?.status_pagamento || 'APTO',
            jogador_id: pres.jogador_id, gols: pres.gols || 0, assistencias: pres.assistencias || 0, baliza_zero: pres.baliza_zero || 0
          };
        } else {
          return {
            id_presenca: pres.id, nome: pres.nome_convidado || 'Convidado', tipo: 'Convidado', posicao: pres.posicao_convidado || 'Desconhecida',
            posicao_secundaria: pres.posicao_secundaria_convidado || 'Nenhuma', nota: pres.nota_convidado || 5, status_pagamento: 'APTO',
            indicado_por: pres.indicado_por, jogador_id: null, gols: pres.gols || 0, assistencias: pres.assistencias || 0, baliza_zero: pres.baliza_zero || 0
          };
        }
      });

      setConfirmados(listaFinal);
      if (usuario?.id) setJaConfirmou(listaFinal.some(p => p.jogador_id === usuario.id));
    } catch (e) { console.error(e); }
  };

  const buscarTodosJogadores = async () => {
    try {
      const { data } = await supabase.from('jogadores_publico').select('*').order('nome', { ascending: true });
      if (data) setTodosJogadores(data);
    } catch (e) { console.error(e); }
  };

  const convocarJogadorTorneio = async (jogadorId: number) => {
    if (!partidaAtual?.id || isSubmitting) return;
    if (confirmados.some(c => c.jogador_id === jogadorId)) return;
    setIsSubmitting(true);
    try {
      await supabase.from('presencas').insert([{ partida_id: partidaAtual.id, jogador_id: jogadorId }]);
      await buscarPresencas();
    } catch (e) {
      console.error("Erro ao convocar jogador:", e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const desconvocarJogadorTorneio = async (id_presenca: number, nomeJogador: string) => {
    if (!id_presenca || isSubmitting) return;
    if (window.confirm(`Deseja DESCONVOCAR ${nomeJogador} da Champions League? A aba do torneio deixará de aparecer para ele.`)) {
      setIsSubmitting(true);
      try {
        await supabase.from('presencas').delete().eq('id', id_presenca);
        await buscarPresencas();
      } catch (e) {
        console.error("Erro ao desconvocar jogador:", e);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const copiarListaParaWhatsApp = () => {
    if (!partidaAtual) return;
    const goleiros = confirmados.filter(c => c.posicao === 'Goleiro' && c.tipo !== 'Convidado');
    const linhas = confirmados.filter(c => c.posicao !== 'Goleiro' && c.tipo !== 'Convidado');
    const convidados = confirmados.filter(c => c.tipo === 'Convidado');

    let dataFormatada = '';
    if (partidaAtual.data_partida) {
      const [, mes, dia] = partidaAtual.data_partida.split('-');
      dataFormatada = `${dia}/${mes}`;
    }
    const hora = formatarHora(partidaAtual.hora_partida);

    let texto = partidaAtual.tipo_partida === 'TORNEIO'
      ? `⭐ CONVOCADOS - CHAMPIONS LEAGUE (3 TIMES) ⭐\nAcompanhe no app: https://baba-dos-mamao.vitor171100.workers.dev/\n${hora} (${dataFormatada})\n\n`
      : `Lista baba Sábado\nConfirme presença no app: https://baba-dos-mamao.vitor171100.workers.dev/\nQUEM TIVER COM O COLETE 🦺 FAVOR UTILIZAR\n${hora} (${dataFormatada})\n\n`;

    texto += `Goleiros:\n`;
    const qtdGoleiros = partidaAtual.tipo_partida === 'TORNEIO' ? Math.max(3, goleiros.length) : 3;
    for (let i = 0; i < qtdGoleiros; i++) { texto += `- ${goleiros[i] ? goleiros[i].nome : ''}\n`; }
    texto += `\nLinhas:\n`;
    const qtdLinhas = partidaAtual.tipo_partida === 'TORNEIO' ? Math.max(18, linhas.length) : 18;
    for (let i = 0; i < qtdLinhas; i++) { texto += `${i + 1}- ${linhas[i] ? linhas[i].nome : ''}\n`; }

    if (partidaAtual.tipo_partida !== 'TORNEIO') {
      texto += `\nSUPLENTES\n`;
      const todosSuplentes = [...goleiros.slice(3), ...linhas.slice(18)];
      for (let i = 0; i < 4; i++) { texto += `${i + 1}- ${todosSuplentes[i] ? todosSuplentes[i].nome : ''}\n`; }
    }

    texto += `\nCONVIDADOS\n`;
    const numConvidados = Math.max(1, convidados.length);
    for (let i = 0; i < numConvidados; i++) { texto += `${i + 1} - ${convidados[i] ? convidados[i].nome : ''}\n`; }

    if (partidaAtual.tipo_partida !== 'TORNEIO') {
      texto += `\nConvidados só devem ser adicionados no sábado pela manhã e os suplentes devem inserir o nome em caso de preenchimento total da lista e aguardar a desistência de alguma vaga até sábado\n\nAOS DEVEDORES, REGULARIZAR A SITUAÇÃO O QUANTO ANTES COM A DIRETORIA`;
    }

    navigator.clipboard.writeText(texto).then(() => { alert('Lista copiada para a área de transferência com sucesso!'); }).catch(err => console.error(err));
  };

  const fazerLogout = () => {
    localStorage.removeItem('usuarioLogado');
    navigate('/');
  };

  if (!usuario) return null;

  const dadosSorteioFormatados = parseSeguro(partidaAtual?.times_sorteados);

  const isTorneioActive = abaAtiva === 'Torneio';
  const themeBgClass = isTorneioActive ? 'bg-[#030712] text-slate-100' : 'bg-gray-50 text-gray-800';
  const navBgClass = isTorneioActive ? 'bg-[#050e1f] border-b border-sky-400/25' : 'bg-white';
  const navTextClass = isTorneioActive ? 'text-sky-200' : 'text-[#001f3f]';
  const navUserTextClass = isTorneioActive ? 'text-slate-100' : 'text-gray-900';

  return (
    <div className={`min-h-screen font-sans transition-colors duration-700 ${themeBgClass}`}>
      <audio id="audio-champions-dir" src="/hino-champions.mp3" preload="auto" />

      <nav className={`shadow-sm sticky top-0 z-50 transition-colors duration-700 ${navBgClass}`}>
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img src="/logo.jpg" alt="Logo" className="w-10 h-10 rounded-full object-contain border border-gray-200" onError={(e) => (e.currentTarget.style.display = 'none')} />
            <h1 className={`text-xl font-extrabold hidden sm:block ${navTextClass}`}>Painel da Diretoria</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right flex items-center gap-2">
              <div className="hidden md:block">
                <p className={`text-sm font-bold leading-none ${navUserTextClass}`}>{usuario?.nome || 'Diretor'}</p>
                <p className="text-xs text-gray-500 mt-1 flex items-center justify-end gap-1">
                  Diretor • {usuario?.posicao}
                  {usuario?.posicao_secundaria && usuario.posicao_secundaria !== 'Nenhuma' && (
                    <span className={`text-[9px] px-1 py-0.5 rounded uppercase font-bold ${isTorneioActive ? 'bg-[#D4AF37]/20 text-[#D4AF37]' : 'bg-orange-100 text-orange-600'}`}>Sec: {usuario.posicao_secundaria}</span>
                  )}
                </p>
              </div>
              {ehMestre && <span className="bg-yellow-100 text-yellow-800 text-[10px] font-black uppercase px-2 py-1 rounded-md border border-yellow-300">👑 Mestre</span>}
            </div>
            <button onClick={fazerLogout} className="bg-red-50 text-red-600 hover:bg-red-100 font-bold py-2 px-4 rounded-lg transition-colors text-sm">Sair</button>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2 custom-scrollbar">
          {partidaTorneio && (
            <button
              onClick={() => {
                setFocoAtivo('TORNEIO');
                setAbaAtiva('Torneio');
              }}
              className={`px-5 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all border ${abaAtiva === 'Torneio' ? 'bg-gradient-to-r from-sky-300 via-white to-slate-200 text-[#040b18] border-sky-200 shadow-[0_0_18px_rgba(125,211,252,0.45)]' : 'bg-[#061329] text-sky-200 border-sky-400/40 hover:bg-[#0c2042]'}`}
            >
              ⭐ Champions League
            </button>
          )}

          <button onClick={() => setAbaAtiva('Gestao')} className={`px-5 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Gestao' ? 'bg-[#ea580c] text-white shadow-md' : (isTorneioActive ? 'bg-[#111] text-gray-400 border border-zinc-800 hover:text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50')}`}>📅 Gestão da Partida</button>
          <button onClick={() => setAbaAtiva('Sorteio')} className={`px-5 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Sorteio' ? 'bg-[#ea580c] text-white shadow-md' : (isTorneioActive ? 'bg-[#111] text-gray-400 border border-zinc-800 hover:text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50')}`}>🔀 Divisão de Equipes</button>
          <button onClick={() => setAbaAtiva('Financas')} className={`px-5 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Financas' ? 'bg-[#16a34a] text-white shadow-md' : (isTorneioActive ? 'bg-[#111] text-gray-400 border border-zinc-800 hover:text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50')}`}>💰 Caixa / Finanças</button>

          {partidaAtual?.status === 'EM AVALIAÇÃO' && partidaAtual?.tipo_partida !== 'TORNEIO' && (
            <button onClick={() => setAbaAtiva('Avaliacao')} className={`px-5 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Avaliacao' ? 'bg-[#eab308] text-white shadow-md' : (isTorneioActive ? 'bg-yellow-900/30 text-yellow-700 border border-yellow-900/50 hover:bg-yellow-900/50' : 'bg-yellow-50 text-yellow-700 border border-yellow-200 hover:bg-yellow-100')}`}>⭐ Avaliação Pós-Jogo</button>
          )}

          {(partidaAtual?.status === 'FECHADA' || partidaAtual?.status === 'EM AVALIAÇÃO') && (
            <button onClick={() => setAbaAtiva('Desempenho')} className={`px-5 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Desempenho' ? 'bg-[#22c55e] text-white shadow-md' : (isTorneioActive ? 'bg-[#111] text-gray-400 border border-zinc-800 hover:text-white' : 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100')}`}>📈 Desempenho & Campeão</button>
          )}

          <button onClick={() => setAbaAtiva('Estatisticas')} className={`px-5 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Estatisticas' ? 'bg-[#ea580c] text-white shadow-md' : (isTorneioActive ? 'bg-[#111] text-gray-400 border border-zinc-800 hover:text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50')}`}>📊 Estatísticas / Time do Mês</button>
          <button onClick={() => setAbaAtiva('Elenco')} className={`px-5 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Elenco' ? 'bg-[#001f3f] text-white shadow-md' : (isTorneioActive ? 'bg-[#111] text-gray-400 border border-zinc-800 hover:text-white' : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200')}`}>👥 Elenco Geral</button>
          <button onClick={() => setAbaAtiva('Perfil')} className={`px-5 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Perfil' ? 'bg-[#001f3f] text-white shadow-md' : (isTorneioActive ? 'bg-[#111] text-gray-400 border border-zinc-800 hover:text-white' : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200')}`}>👤 Meu Perfil</button>
          {ehMestre && (
            <button onClick={() => setAbaAtiva('Acessos')} className={`px-5 py-2.5 rounded-full font-black text-sm whitespace-nowrap transition-all ${abaAtiva === 'Acessos' ? 'bg-yellow-400 text-yellow-900 shadow-md' : (isTorneioActive ? 'bg-[#111] text-gray-400 border border-zinc-800 hover:text-white' : 'bg-white text-gray-600 border border-yellow-400 hover:bg-yellow-50')}`}>👑 Acessos</button>
          )}
        </div>

        {['Gestao', 'Sorteio', 'Avaliacao', 'Desempenho'].includes(abaAtiva) && (
          <div className={`flex p-1 rounded-xl w-fit mb-8 shadow-inner mx-auto lg:mx-0 ${isTorneioActive ? 'bg-zinc-900' : 'bg-gray-200'}`}>
            <button
              onClick={() => setFocoAtivo('NORMAL')}
              className={`px-6 py-2.5 rounded-lg font-bold text-sm transition-all ${focoAtivo === 'NORMAL' ? (isTorneioActive ? 'bg-zinc-800 text-gray-200 shadow-md' : 'bg-white text-[#ea580c] shadow-md') : (isTorneioActive ? 'text-zinc-600 hover:text-zinc-400' : 'text-gray-500 hover:text-gray-800')}`}
            >
              ⚽ Gerenciar Baba Regular
            </button>
            <button
              onClick={() => setFocoAtivo('TORNEIO')}
              className={`px-6 py-2.5 rounded-lg font-bold text-sm transition-all ${focoAtivo === 'TORNEIO' ? 'bg-[#071733] text-sky-200 shadow-md border border-sky-400/35' : (isTorneioActive ? 'text-slate-500 hover:text-slate-300' : 'text-gray-500 hover:text-gray-800')}`}
            >
              ⭐ Gerenciar Champions
            </button>
          </div>
        )}

        {abaAtiva === 'Financas' && (
          <AbaFinancas isTorneioActive={isTorneioActive} />
        )}

        {abaAtiva === 'Perfil' && (
          <AbaPerfil usuario={usuario} setUsuario={setUsuario} isTorneioActive={isTorneioActive} />
        )}

        {abaAtiva === 'Torneio' && partidaAtual?.tipo_partida === 'TORNEIO' && (
          <AbaTorneio
            partidaAtual={partidaAtual}
            confirmados={confirmados}
            getNomeTimeDisplay={getNomeTimeDisplay}
            formatarHora={formatarHora}
            copiarListaParaWhatsApp={copiarListaParaWhatsApp}
            desconvocarJogadorTorneio={desconvocarJogadorTorneio}
            isSubmitting={isSubmitting}
            ehDiretoria={true}
            onAtualizarPartida={buscarPartidaAtiva}
          />
        )}

        {abaAtiva === 'Gestao' && (
          <AbaGestao
            usuario={usuario}
            ehMestre={ehMestre}
            focoAtivo={focoAtivo}
            setFocoAtivo={setFocoAtivo}
            setAbaAtiva={setAbaAtiva}
            partidaAtual={partidaAtual}
            setPartidaNormal={setPartidaNormal}
            setPartidaTorneio={setPartidaTorneio}
            ultimaPartidaEncerrada={ultimaPartidaEncerrada}
            confirmados={confirmados}
            jaConfirmou={jaConfirmou}
            todosJogadores={todosJogadores}
            dadosSorteioFormatados={dadosSorteioFormatados}
            isTorneioActive={isTorneioActive}
            isSubmitting={isSubmitting}
            setIsSubmitting={setIsSubmitting}
            buscarPartidaAtiva={buscarPartidaAtiva}
            buscarPresencas={buscarPresencas}
            copiarListaParaWhatsApp={copiarListaParaWhatsApp}
            getNomeTimeDisplay={getNomeTimeDisplay}
            formatarHora={formatarHora}
            convocarJogadorTorneio={convocarJogadorTorneio}
          />
        )}

        {abaAtiva === 'Sorteio' && (
          <AbaSorteio
            partidaAtual={partidaAtual}
            confirmados={confirmados}
            dadosSorteioFormatados={dadosSorteioFormatados}
            getNomeTimeDisplay={getNomeTimeDisplay}
            buscarPartidaAtiva={buscarPartidaAtiva}
            isTorneioActive={isTorneioActive}
          />
        )}

        {abaAtiva === 'Avaliacao' && partidaAtual?.status === 'EM AVALIAÇÃO' && partidaAtual?.tipo_partida !== 'TORNEIO' && (
          <AbaAvaliacao
            usuario={usuario}
            partidaAtual={partidaAtual}
            confirmados={confirmados}
            jaConfirmou={jaConfirmou}
          />
        )}

        {abaAtiva === 'Desempenho' && (partidaAtual?.status === 'FECHADA' || partidaAtual?.status === 'EM AVALIAÇÃO') && (
          <AbaDesempenho
            partidaAtual={partidaAtual}
            confirmados={confirmados}
            dadosSorteioFormatados={dadosSorteioFormatados}
            getNomeTimeDisplay={getNomeTimeDisplay}
            buscarPresencas={buscarPresencas}
            buscarPartidaAtiva={buscarPartidaAtiva}
            isTorneioActive={isTorneioActive}
          />
        )}

        {abaAtiva === 'Estatisticas' && (
          <div className={`${isTorneioActive ? 'bg-[#0a0a0a] rounded-3xl p-6 shadow-[0_0_30px_rgba(0,0,0,1)] border border-zinc-800/50 text-white' : ''}`}>
            <PainelEstatisticas isDiretor={true} />
          </div>
        )}

        {abaAtiva === 'Elenco' && (
          <AbaElenco
            todosJogadores={todosJogadores}
            buscarTodosJogadores={buscarTodosJogadores}
            isTorneioActive={isTorneioActive}
          />
        )}

        {abaAtiva === 'Acessos' && ehMestre && (
          <AbaAcessos
            usuario={usuario}
            todosJogadores={todosJogadores}
            buscarTodosJogadores={buscarTodosJogadores}
            isTorneioActive={isTorneioActive}
          />
        )}
      </main>
    </div>
  );
}