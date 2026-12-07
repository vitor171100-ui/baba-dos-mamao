import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import PainelEstatisticas from '../components/PainelEstatisticas';

import AbaFinancasJogador from '../components/jogador/AbaFinancasJogador';
import AbaPerfilJogador from '../components/jogador/AbaPerfilJogador';
import AbaTimesJogador from '../components/jogador/AbaTimesJogador';
import AbaTorneioJogador from '../components/jogador/AbaTorneioJogador';
import AbaAvaliacaoJogador from '../components/jogador/AbaAvaliacaoJogador';
import AbaPresencaJogador from '../components/jogador/AbaPresencaJogador';

export default function Jogador() {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState<any>(null);

  const [partidaNormal, setPartidaNormal] = useState<any>(null);
  const [partidaTorneio, setPartidaTorneio] = useState<any>(null);
  const [convocadoTorneio, setConvocadoTorneio] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState('Presenca');

  const partidaAtual = abaAtiva === 'Torneio'
    ? partidaTorneio
    : (['Presenca', 'Times', 'Avaliacao'].includes(abaAtiva) ? partidaNormal : null);

  const [confirmados, setConfirmados] = useState<any[]>([]);
  const [jaConfirmou, setJaConfirmou] = useState(false);
  const [quemJaVotou, setQuemJaVotou] = useState<number[]>([]);

  useEffect(() => {
    const userLogado = localStorage.getItem('usuarioLogado');
    if (!userLogado) {
      navigate('/');
    } else {
      const user = JSON.parse(userLogado);
      setUsuario(user);
      buscarPartidaAtiva();
    }
  }, [navigate]);

  useEffect(() => {
    if (partidaAtual?.id) {
      buscarPresencas();

      if (partidaAtual.status === 'EM AVALIAÇÃO' && partidaAtual.tipo_partida !== 'TORNEIO') {
        buscarQuemJaVotou();
      } else {
        setQuemJaVotou([]);
      }
    } else {
      setConfirmados([]);
      setJaConfirmou(false);
      setQuemJaVotou([]);
    }
  }, [partidaAtual?.id, partidaAtual?.status, usuario?.id]);

  // EFEITO DO ÁUDIO DA CHAMPIONS LEAGUE
  useEffect(() => {
    const audio = document.getElementById('audio-champions') as HTMLAudioElement;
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

  useEffect(() => {
    const verificarConvocacaoTorneio = async () => {
      if (!partidaTorneio?.id || !usuario?.id) {
        setConvocadoTorneio(false);
        return;
      }
      const { data } = await supabase
        .from('presencas')
        .select('id')
        .eq('partida_id', partidaTorneio.id)
        .eq('jogador_id', usuario.id);

      const estaConvocado = Boolean(data && data.length > 0);
      setConvocadoTorneio(estaConvocado);
      if (!estaConvocado && abaAtiva === 'Torneio') {
        setAbaAtiva('Presenca');
      }
    };
    verificarConvocacaoTorneio();
  }, [partidaTorneio?.id, usuario?.id]);

  const getNomeTimeDisplay = (nomeOriginal: string) => {
    if (partidaAtual?.tipo_partida !== 'TORNEIO') return nomeOriginal;
    if (nomeOriginal === 'Time 1') return partidaAtual.nome_time_1 || 'Equipe 1';
    if (nomeOriginal === 'Time 2') return partidaAtual.nome_time_2 || 'Equipe 2';
    if (nomeOriginal === 'Time 3') return partidaAtual.nome_time_3 || 'Equipe 3';
    return nomeOriginal;
  };

  const formatarHora = (hora: string) => {
    if (!hora) return '';
    return hora.slice(0, 5);
  };

  const buscarPartidaAtiva = async () => {
    try {
      const { data } = await supabase.from('partidas').select('*').in('status', ['ABERTA', 'FECHADA', 'EM AVALIAÇÃO']);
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
    } catch (e) {
      console.error("Erro ao buscar partidas:", e);
    }
  };

  const buscarPresencas = async () => {
    if (!partidaAtual) return;
    const { data: presData } = await supabase.from('presencas').select('*').eq('partida_id', partidaAtual.id);
    if (!presData) return;

    const idsJogadores = presData.filter(p => p.jogador_id).map(p => p.jogador_id);
    let jogData: any[] = [];
    if (idsJogadores.length > 0) {
      const { data } = await supabase.from('jogadores_publico').select('id, nome, posicao, posicao_secundaria, nota_media').in('id', idsJogadores);
      if (data) jogData = data;
    }

    const listaFinal = presData.map(pres => {
      if (pres.jogador_id) {
        const jog = jogData.find(j => j.id === pres.jogador_id);
        return {
          id_presenca: pres.id, nome: jog?.nome, tipo: 'Fixo', posicao: jog?.posicao,
          posicao_secundaria: jog?.posicao_secundaria || 'Nenhuma', nota: jog?.nota_media, jogador_id: pres.jogador_id,
          gols: pres.gols || 0, assistencias: pres.assistencias || 0, baliza_zero: pres.baliza_zero || 0
        };
      } else {
        return {
          id_presenca: pres.id, nome: pres.nome_convidado, tipo: 'Convidado', posicao: pres.posicao_convidado,
          posicao_secundaria: pres.posicao_secundaria_convidado || 'Nenhuma', nota: pres.nota_convidado, jogador_id: null,
          gols: pres.gols || 0, assistencias: pres.assistencias || 0, baliza_zero: pres.baliza_zero || 0
        };
      }
    });

    setConfirmados(listaFinal);
    if (usuario) setJaConfirmou(listaFinal.some(p => p.jogador_id === usuario.id));
  };

  const buscarQuemJaVotou = async () => {
    if (!partidaAtual?.id) return;
    try {
      const [{ data: avData }, { data: craqueData }] = await Promise.all([
        supabase.from('avaliacoes').select('avaliador_id').eq('partida_id', partidaAtual.id),
        supabase.from('votos_craque').select('eleitor_id').eq('partida_id', partidaAtual.id)
      ]);
      const ids = new Set<number>();
      avData?.forEach((a: any) => a.avaliador_id && ids.add(a.avaliador_id));
      craqueData?.forEach((v: any) => v.eleitor_id && ids.add(v.eleitor_id));
      setQuemJaVotou(Array.from(ids));
    } catch (e) { console.error(e); }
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
    const hora = partidaAtual.hora_partida || '';

    let texto = partidaAtual.tipo_partida === 'TORNEIO'
      ? `⭐ LISTA CHAMPIONS LEAGUE (3 TIMES) ⭐\nConfirme presença no app: https://baba-dos-mamao.vitor171100.workers.dev/\n${hora} (${dataFormatada})\n\n`
      : `Lista baba Sábado\nConfirme presença no app: https://baba-dos-mamao.vitor171100.workers.dev/\nQUEM TIVER COM O COLETE 🦺 FAVOR UTILIZAR\n${hora} (${dataFormatada})\n\n`;

    texto += `Goleiros:\n`;
    for (let i = 0; i < 3; i++) { texto += `- ${goleiros[i] ? goleiros[i].nome : ''}\n`; }
    texto += `\nLinhas:\n`;
    for (let i = 0; i < 18; i++) { texto += `${i + 1}- ${linhas[i] ? linhas[i].nome : ''}\n`; }
    texto += `\nSUPLENTES\n`;
    const todosSuplentes = [...goleiros.slice(3), ...linhas.slice(18)];
    for (let i = 0; i < 4; i++) { texto += `${i + 1}- ${todosSuplentes[i] ? todosSuplentes[i].nome : ''}\n`; }
    texto += `\nCONVIDADOS\n`;
    const numConvidados = Math.max(1, convidados.length);
    for (let i = 0; i < numConvidados; i++) { texto += `${i + 1} - ${convidados[i] ? convidados[i].nome : ''}\n`; }
    texto += `\nConvidados só devem ser adicionados no sábado pela manhã e os suplentes devem inserir o nome em caso de preenchimento total da lista e aguardar a desistência de alguma vaga até sábado\n\nAOS DEVEDORES, REGULARIZAR A SITUAÇÃO O QUANTO ANTES COM A DIRETORIA`;

    navigator.clipboard.writeText(texto).then(() => alert('Lista copiada para a área de transferência com sucesso!')).catch(err => console.error(err));
  };

  const fazerLogout = () => {
    localStorage.removeItem('usuarioLogado');
    navigate('/');
  };

  if (!usuario) return null;

  const isTorneioActive = abaAtiva === 'Torneio';
  const themeBgClass = isTorneioActive ? 'bg-[#030712] text-slate-100' : 'bg-gray-50 text-gray-800';
  const navBgClass = isTorneioActive ? 'bg-[#050e1f] border-b border-sky-400/25' : 'bg-white';
  const navTextClass = isTorneioActive ? 'text-sky-200' : 'text-[#001f3f]';
  const navUserTextClass = isTorneioActive ? 'text-slate-100' : 'text-gray-900';

  return (
    <div className={`min-h-screen font-sans transition-colors duration-700 ${themeBgClass}`}>
      <audio id="audio-champions" src="/hino-champions.mp3" preload="auto" />

      <nav className={`shadow-sm sticky top-0 z-50 transition-colors duration-700 ${navBgClass}`}>
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img src="/logo.jpg" alt="Logo" className="w-10 h-10 rounded-full object-contain border border-gray-200" onError={(e) => (e.currentTarget.style.display = 'none')} />
            <h1 className={`text-xl font-extrabold hidden sm:block ${navTextClass}`}>Painel do Jogador</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className={`text-sm font-bold leading-none ${navUserTextClass}`}>{usuario.nome}</p>
              <p className="text-xs text-gray-500 mt-1 flex items-center justify-end gap-1">
                {usuario.posicao}
                {usuario.posicao_secundaria && usuario.posicao_secundaria !== 'Nenhuma' && (
                  <span className={`text-[9px] px-1 py-0.5 rounded uppercase font-bold ${isTorneioActive ? 'bg-[#D4AF37]/20 text-[#D4AF37]' : 'bg-orange-100 text-orange-600'}`}>Sec: {usuario.posicao_secundaria}</span>
                )}
              </p>
            </div>
            <button onClick={fazerLogout} className="bg-red-50 text-red-600 hover:bg-red-100 font-bold py-2 px-4 rounded-lg transition-colors text-sm">
              Sair
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 md:px-6 py-8">
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2 custom-scrollbar">
          {partidaTorneio && convocadoTorneio && (
            <button
              onClick={() => setAbaAtiva('Torneio')}
              className={`px-6 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all border ${abaAtiva === 'Torneio' ? 'bg-gradient-to-r from-sky-300 via-white to-slate-200 text-[#040b18] border-sky-200 shadow-[0_0_18px_rgba(125,211,252,0.45)]' : 'bg-[#061329] text-sky-200 border-sky-400/40 hover:bg-[#0c2042]'}`}
            >
              ⭐ Champions League
            </button>
          )}

          <button
            onClick={() => setAbaAtiva('Presenca')}
            className={`px-6 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Presenca' ? 'bg-[#ea580c] text-white shadow-md' : (isTorneioActive ? 'bg-[#111] text-gray-400 border border-zinc-800 hover:text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50')}`}
          >
            📋 Lista de Presença
          </button>
          <button
            onClick={() => setAbaAtiva('Times')}
            className={`px-6 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Times' ? 'bg-[#ea580c] text-white shadow-md' : (isTorneioActive ? 'bg-[#111] text-gray-400 border border-zinc-800 hover:text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50')}`}
          >
            🛡️ Equipes Sorteadas
          </button>
          <button
            onClick={() => setAbaAtiva('Financas')}
            className={`px-6 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Financas' ? 'bg-[#16a34a] text-white shadow-md' : (isTorneioActive ? 'bg-[#111] text-gray-400 border border-zinc-800 hover:text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50')}`}
          >
            💰 Caixa / Finanças
          </button>

          {partidaNormal?.status === 'EM AVALIAÇÃO' && (
            <button
              onClick={() => setAbaAtiva('Avaliacao')}
              className={`px-6 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Avaliacao' ? 'bg-[#eab308] text-white shadow-md' : (isTorneioActive ? 'bg-yellow-900/30 text-yellow-700 border border-yellow-900/50 hover:bg-yellow-900/50' : 'bg-yellow-50 text-yellow-700 border border-yellow-200 hover:bg-yellow-100')}`}
            >
              ⭐ Avaliação Pós-Jogo
            </button>
          )}

          <button
            onClick={() => setAbaAtiva('Estatisticas')}
            className={`px-6 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Estatisticas' ? 'bg-[#ea580c] text-white shadow-md' : (isTorneioActive ? 'bg-[#111] text-gray-400 border border-zinc-800 hover:text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50')}`}
          >
            📊 Estatísticas
          </button>

          <button
            onClick={() => setAbaAtiva('Perfil')}
            className={`px-6 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-all ${abaAtiva === 'Perfil' ? (isTorneioActive ? 'bg-[#D4AF37] text-black shadow-md' : 'bg-[#001f3f] text-white shadow-md') : (isTorneioActive ? 'bg-[#111] text-gray-400 border border-zinc-800 hover:text-white' : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200')}`}
          >
            👤 Meu Perfil
          </button>
        </div>

        {abaAtiva === 'Torneio' && partidaAtual?.tipo_partida === 'TORNEIO' && convocadoTorneio && (
          <AbaTorneioJogador
            partidaAtual={partidaAtual}
            confirmados={confirmados}
            getNomeTimeDisplay={getNomeTimeDisplay}
            formatarHora={formatarHora}
            copiarListaParaWhatsApp={copiarListaParaWhatsApp}
          />
        )}

        {abaAtiva === 'Financas' && (
          <AbaFinancasJogador isTorneioActive={isTorneioActive} />
        )}

        {abaAtiva === 'Perfil' && (
          <AbaPerfilJogador usuario={usuario} setUsuario={setUsuario} isTorneioActive={isTorneioActive} />
        )}

        {abaAtiva === 'Presenca' && (
          <AbaPresencaJogador
            usuario={usuario}
            partidaAtual={partidaAtual}
            confirmados={confirmados}
            jaConfirmou={jaConfirmou}
            quemJaVotou={quemJaVotou}
            buscarPresencas={buscarPresencas}
            copiarListaParaWhatsApp={copiarListaParaWhatsApp}
          />
        )}

        {abaAtiva === 'Times' && (
          <AbaTimesJogador partidaAtual={partidaAtual} />
        )}

        {abaAtiva === 'Avaliacao' && partidaAtual?.status === 'EM AVALIAÇÃO' && partidaAtual?.tipo_partida !== 'TORNEIO' && (
          <AbaAvaliacaoJogador
            usuario={usuario}
            partidaAtual={partidaAtual}
            confirmados={confirmados}
            jaConfirmou={jaConfirmou}
            buscarQuemJaVotou={buscarQuemJaVotou}
          />
        )}

        {abaAtiva === 'Estatisticas' && (
          <div className={`${isTorneioActive ? 'bg-[#0a0a0a] rounded-3xl p-6 shadow-[0_0_30px_rgba(0,0,0,1)] border border-zinc-800/50 text-white' : ''}`}>
            <PainelEstatisticas />
          </div>
        )}
      </main>
    </div>
  );
}