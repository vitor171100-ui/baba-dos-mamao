import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { calcularNotaAmortecida } from '../../utils/calculoNota';

interface AbaGestaoProps {
  usuario: any;
  ehMestre: boolean;
  focoAtivo: 'NORMAL' | 'TORNEIO';
  setFocoAtivo: (foco: 'NORMAL' | 'TORNEIO') => void;
  setAbaAtiva: (aba: string) => void;
  partidaAtual: any;
  setPartidaNormal: (p: any) => void;
  setPartidaTorneio: (p: any) => void;
  ultimaPartidaEncerrada: any;
  confirmados: any[];
  jaConfirmou: boolean;
  todosJogadores: any[];
  dadosSorteioFormatados: any;
  isTorneioActive: boolean;
  isSubmitting: boolean;
  setIsSubmitting: (v: boolean) => void;
  buscarPartidaAtiva: () => Promise<void>;
  buscarPresencas: () => Promise<void>;
  copiarListaParaWhatsApp: () => void;
  getNomeTimeDisplay: (nomeOriginal: string) => string;
  formatarHora: (hora: string) => string;
  convocarJogadorTorneio: (jogadorId: number) => Promise<void>;
}

export default function AbaGestao({
  usuario,
  ehMestre,
  focoAtivo,
  setFocoAtivo,
  setAbaAtiva,
  partidaAtual,
  setPartidaNormal,
  setPartidaTorneio,
  ultimaPartidaEncerrada,
  confirmados,
  jaConfirmou,
  todosJogadores,
  dadosSorteioFormatados,
  isTorneioActive,
  isSubmitting,
  setIsSubmitting,
  buscarPartidaAtiva,
  buscarPresencas,
  copiarListaParaWhatsApp,
  getNomeTimeDisplay,
  formatarHora,
  convocarJogadorTorneio
}: AbaGestaoProps) {
  const [dataBaba, setDataBaba] = useState('');
  const [horaBaba, setHoraBaba] = useState('');
  const [localBaba, setLocalBaba] = useState('');
  const [nomeTime1, setNomeTime1] = useState('Equipe 1');
  const [nomeTime2, setNomeTime2] = useState('Equipe 2');
  const [nomeTime3, setNomeTime3] = useState('Equipe 3');
  const [buscaConvocacao, setBuscaConvocacao] = useState('');
  const [editTime1, setEditTime1] = useState('');
  const [editTime2, setEditTime2] = useState('');
  const [editTime3, setEditTime3] = useState('');
  const [salvandoNomesTimes, setSalvandoNomesTimes] = useState(false);

  useEffect(() => {
    if (partidaAtual?.tipo_partida === 'TORNEIO') {
      setEditTime1(partidaAtual.nome_time_1 || 'Equipe 1');
      setEditTime2(partidaAtual.nome_time_2 || 'Equipe 2');
      setEditTime3(partidaAtual.nome_time_3 || 'Equipe 3');
    }
  }, [partidaAtual?.id, partidaAtual?.nome_time_1, partidaAtual?.nome_time_2, partidaAtual?.nome_time_3, partidaAtual?.tipo_partida]);

  const handleSalvarNomesTimes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partidaAtual?.id || !ehMestre || salvandoNomesTimes) return;
    setSalvandoNomesTimes(true);
    try {
      const { error } = await supabase
        .from('partidas')
        .update({
          nome_time_1: editTime1.trim() || 'Equipe 1',
          nome_time_2: editTime2.trim() || 'Equipe 2',
          nome_time_3: editTime3.trim() || 'Equipe 3',
          nome_time_4: null
        })
        .eq('id', partidaAtual.id);

      if (error) {
        alert(`Erro ao atualizar nomes das equipes: ${error.message}`);
        return;
      }
      await buscarPartidaAtiva();
      alert('Nomes das 3 equipes atualizados com sucesso!');
    } catch (err) {
      console.error(err);
    } finally {
      setSalvandoNomesTimes(false);
    }
  };

  const [nomeConv, setNomeConv] = useState('');
  const [posicaoConv, setPosicaoConv] = useState('Goleiro');
  const [posicaoSecundariaConv, setPosicaoSecundariaConv] = useState('Nenhuma');
  const [notaConv, setNotaConv] = useState(5);
  const [indicadoPorConv, setIndicadoPorConv] = useState<string>('');
  const [convidadosPendentes, setConvidadosPendentes] = useState<any[]>([]);
  const [quemJaVotou, setQuemJaVotou] = useState<number[]>([]);
  const [isEncerrando, setIsEncerrando] = useState(false);

  useEffect(() => {
    if (partidaAtual?.id) {
      buscarConvidadosPendentes();
      if (partidaAtual.status === 'EM AVALIAÇÃO' && partidaAtual.tipo_partida !== 'TORNEIO') {
        buscarQuemJaVotou();
      } else {
        setQuemJaVotou([]);
      }
    } else {
      setConvidadosPendentes([]);
      setQuemJaVotou([]);
    }
  }, [partidaAtual?.id, partidaAtual?.status]);

  const buscarConvidadosPendentes = async () => {
    if (!partidaAtual?.id) return;
    try {
      const { data } = await supabase.from('convidados_pendentes').select('*').eq('partida_id', partidaAtual.id).eq('status', 'PENDENTE');
      if (data) setConvidadosPendentes(data);
    } catch (e) { console.error(e); }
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

  const handleCriarPartida = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await supabase.from('partidas')
        .update({ status: 'ENCERRADA' })
        .in('status', ['ABERTA', 'FECHADA', 'EM AVALIAÇÃO'])
        .eq('tipo_partida', focoAtivo);
        
      const payload = {
        data_partida: dataBaba,
        hora_partida: horaBaba,
        local: localBaba,
        status: 'ABERTA',
        tipo_partida: focoAtivo,
        nome_time_1: focoAtivo === 'TORNEIO' ? nomeTime1 : null,
        nome_time_2: focoAtivo === 'TORNEIO' ? nomeTime2 : null,
        nome_time_3: focoAtivo === 'TORNEIO' ? nomeTime3 : null,
        nome_time_4: null,
      };

      const { error } = await supabase.from('partidas').insert([payload]);
      
      if (!error) { 
        alert(focoAtivo === 'TORNEIO' ? 'Torneio Aberto! Agora convoque os atletas participantes.' : 'Baba aberto!'); 
        buscarPartidaAtiva();
        setFocoAtivo(focoAtivo);
      } else {
        alert(`Erro ao criar partida: ${error.message}`);
      }
    } catch (e) { console.error(e); }
  };

  const cancelarPartida = async () => {
    if (!partidaAtual?.id) return;
    if (window.confirm(`ATENÇÃO: Tem certeza que deseja CANCELAR este ${partidaAtual.tipo_partida === 'TORNEIO' ? 'torneio' : 'baba'}? A lista será descartada e encerrada.`)) {
      try {
        await supabase.from('partidas').update({ status: 'CANCELADA' }).eq('id', partidaAtual.id);
        alert(`${partidaAtual.tipo_partida === 'TORNEIO' ? 'Torneio cancelado' : 'Baba cancelado'} com sucesso!`);
        
        if (partidaAtual.tipo_partida === 'TORNEIO') {
          setPartidaTorneio(null);
          setAbaAtiva('Gestao');
          setFocoAtivo('NORMAL');
        } else {
          setPartidaNormal(null);
        }
        buscarPartidaAtiva();
      } catch (e) { console.error(e); }
    }
  };

  const aprovarConvidado = async (convidado: any, notaFinal: number) => {
    if (partidaAtual?.tipo_partida !== 'TORNEIO' && confirmados.length >= 21) return alert("Lista já está cheia (21 jogadores)!");
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('presencas').insert([{ 
        partida_id: partidaAtual.id,
        nome_convidado: convidado.nome,
        posicao_convidado: convidado.posicao,
        posicao_secundaria_convidado: convidado.posicao_secundaria,
        nota_convidado: notaFinal,
        indicado_por: convidado.indicado_por ? Number(convidado.indicado_por) : null
      }]);
      if (error) {
        alert(`Erro ao inserir convidado na presença: ${error.message}`);
        return;
      }
      await supabase.from('convidados_pendentes').update({ status: 'APROVADO', nota: notaFinal }).eq('id', convidado.id);
      await buscarPresencas();
      await buscarConvidadosPendentes();
    } catch (e) { console.error(e); } finally { setIsSubmitting(false); }
  };

  const recusarConvidado = async (id: number) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await supabase.from('convidados_pendentes').update({ status: 'RECUSADO' }).eq('id', id);
      await buscarConvidadosPendentes();
    } catch (e) { console.error(e); } finally { setIsSubmitting(false); }
  };

  const confirmarMinhaPresenca = async () => {
    if (!usuario?.id || !partidaAtual?.id || isSubmitting) return;
    const statusAtleta = todosJogadores.find(j => j.id === usuario.id)?.status_pagamento || 'APTO';
    if (statusAtleta === 'INAPTO') return alert("Você está INAPTO por pendências financeiras. Procura a diretoria!");
    if (confirmados.length >= 21) return alert("Lista cheia!");
    
    setIsSubmitting(true);
    try {
      await supabase.from('presencas').insert([{ partida_id: partidaAtual.id, jogador_id: usuario.id }]);
      await buscarPresencas();
    } catch (e) { console.error(e); } finally { setIsSubmitting(false); }
  };

  const removerMinhaPresenca = async () => {
    if (!usuario?.id || !partidaAtual?.id || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await supabase.from('presencas').delete().eq('partida_id', partidaAtual.id).eq('jogador_id', usuario.id);
      await buscarPresencas();
    } catch (e) { console.error(e); } finally { setIsSubmitting(false); }
  };

  const removerQualquerPresenca = async (id_presenca: number) => {
    if (!id_presenca) return;
    const msg = partidaAtual?.tipo_partida === 'TORNEIO'
      ? "ATENÇÃO: Deseja DESCONVOCAR este jogador da Champions League?"
      : "ATENÇÃO: Deseja remover este jogador da lista desta partida?";
    if (window.confirm(msg)) {
      try {
        await supabase.from('presencas').delete().eq('id', id_presenca);
        buscarPresencas();
      } catch (e) { console.error(e); }
    }
  };

  const adicionarConvidado = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partidaAtual?.id) return;
    if (partidaAtual.tipo_partida !== 'TORNEIO' && confirmados.length >= 21) return alert("Lista cheia!");
    try {
      const { error } = await supabase.from('presencas').insert([{ 
        partida_id: partidaAtual.id,
        nome_convidado: nomeConv,
        posicao_convidado: posicaoConv,
        posicao_secundaria_convidado: posicaoSecundariaConv,
        nota_convidado: notaConv,
        indicado_por: indicadoPorConv ? Number(indicadoPorConv) : null
      }]);
      if (error) {
        alert(`Erro ao inserir convidado: ${error.message}`);
        return;
      }
      setNomeConv(''); setPosicaoSecundariaConv('Nenhuma'); setNotaConv(5); setIndicadoPorConv('');
      await buscarPresencas();
    } catch (e) { console.error(e); }
  };

  const iniciarAvaliacao = async () => {
    if (!partidaAtual?.id) return;
    try {
      await supabase.from('partidas').update({ status: 'EM AVALIAÇÃO' }).eq('id', partidaAtual.id);
      if (partidaAtual.tipo_partida === 'TORNEIO') {
        alert("Fase final do torneio habilitada! Lembre-se de registrar as estatísticas.");
      } else {
        alert("Avaliação iniciada! Os jogadores já podem dar as notas.");
      }
      buscarPartidaAtiva();
    } catch (e) { console.error(e); }
  };

  const reabrirAvaliacao = async () => {
    if (!ultimaPartidaEncerrada?.id || !ehMestre) return;
    if (window.confirm("ATENÇÃO MESTRE: Deseja reabrir o pós-jogo desta partida? Ela voltará para a fase 'EM AVALIAÇÃO'.")) {
      try {
        await supabase.from('partidas').update({ status: 'EM AVALIAÇÃO', time_campeao: null }).eq('id', ultimaPartidaEncerrada.id);
        alert("Avaliação reaberta com sucesso!");
        buscarPartidaAtiva();
      } catch (e) { console.error(e); }
    }
  };

  const encerrarPartida = async (timeCampeao: string) => {
    if (!partidaAtual?.id || isEncerrando) return;
    if (partidaAtual.status === 'ENCERRADA') {
      alert("Esta partida já foi encerrada.");
      return;
    }

    const msgConfirm = partidaAtual.tipo_partida === 'TORNEIO'
      ? "ATENÇÃO: Deseja realmente ENCERRAR o torneio?"
      : "ATENÇÃO: Deseja ENCERRAR as avaliações e processar as novas notas dos jogadores?";
    if (!window.confirm(msgConfirm)) return;

    setIsEncerrando(true);
    try {
      if (partidaAtual.tipo_partida !== 'TORNEIO') {
        const [{ data: avaliacoes, error: errAv }, { data: presencasPartida, error: errPres }] = await Promise.all([
          supabase.from('avaliacoes').select('avaliado_presenca_id, nota').eq('partida_id', partidaAtual.id),
          supabase.from('presencas').select('id, jogador_id').eq('partida_id', partidaAtual.id)
        ]);

        if (errAv) throw errAv;
        if (errPres) throw errPres;

        if (avaliacoes && avaliacoes.length > 0) {
          const mapaPresencas = new Map<number, number | null>(
            (presencasPartida || []).map(p => [p.id, p.jogador_id])
          );
          const presencasAvaliadas = [...new Set(avaliacoes.map(a => a.avaliado_presenca_id))];

          for (const presId of presencasAvaliadas) {
            const jogadorId = mapaPresencas.get(presId);
            if (!jogadorId) continue;

            const notasDesteJogador = avaliacoes.filter(a => a.avaliado_presenca_id === presId).map(a => Number(a.nota));
            if (notasDesteJogador.length === 0) continue;

            const mediaDestaPartida = notasDesteJogador.reduce((a, b) => a + b, 0) / notasDesteJogador.length;

            const { data: jogData, error: errJog } = await supabase
              .from('jogadores_publico')
              .select('nota_inicial, historico_notas')
              .eq('id', jogadorId)
              .single();

            if (errJog) throw errJog;

            const notaInicial = Number(jogData?.nota_inicial ?? 5);
            let historicoBase: number[] = [];
            if (Array.isArray(jogData?.historico_notas)) {
              historicoBase = jogData.historico_notas.map(Number);
            } else if (typeof jogData?.historico_notas === 'string') {
              try {
                const parsed = JSON.parse(jogData.historico_notas);
                if (Array.isArray(parsed)) historicoBase = parsed.map(Number);
              } catch (_) {
                historicoBase = [];
              }
            }

            const historicoAtual = [...historicoBase, mediaDestaPartida];
            const novaNotaAmortecida = calcularNotaAmortecida(notaInicial, historicoAtual, 10);

            const { error: errUpd } = await supabase
              .from('jogadores')
              .update({ nota_media: novaNotaAmortecida, historico_notas: historicoAtual })
              .eq('id', jogadorId);

            if (errUpd) throw errUpd;
          }
        }
      }

      const { error: errPartida } = await supabase
        .from('partidas')
        .update({ status: 'ENCERRADA', time_campeao: timeCampeao })
        .eq('id', partidaAtual.id);

      if (errPartida) throw errPartida;

      alert(partidaAtual.tipo_partida === 'TORNEIO' ? "Torneio Champions League encerrado!" : "Baba encerrado! Notas atualizadas com sucesso!");
      await buscarPartidaAtiva();
    } catch (e) {
      console.error("Erro ao encerrar partida:", e);
      alert("Erro ao encerrar partida e consolidar notas. Verifique o console.");
    } finally {
      setIsEncerrando(false);
    }
  };

  const jogadoresDisponiveisTorneio = todosJogadores.filter(
    j => !confirmados.some(c => c.jogador_id === j.id) &&
         j.nome?.toLowerCase().includes(buscaConvocacao.toLowerCase())
  );

  return (
    <div className="animate-fade-in">
      {!partidaAtual ? (
        <div className="max-w-2xl mx-auto">
          {ehMestre && ultimaPartidaEncerrada && focoAtivo === 'NORMAL' && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-5 mb-8 flex flex-col sm:flex-row justify-between items-center gap-4 shadow-sm animate-fade-in">
              <div>
                <h3 className="text-red-800 font-black flex items-center gap-2">⚠️ Baba Encerrado</h3>
                <p className="text-red-600 text-sm font-medium mt-1">Alguém encerrou sem querer? Você tem o poder de reabrir.</p>
              </div>
              <button onClick={reabrirAvaliacao} className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-5 rounded-xl shadow-md transition-transform hover:-translate-y-1 whitespace-nowrap flex justify-center items-center gap-2">
                <span>🔄</span> Reabrir Avaliações
              </button>
            </div>
          )}

          <div className={`p-8 rounded-2xl shadow-sm border ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-800' : 'bg-white border-gray-100'}`}>
            <div className="text-center mb-8">
              <span className="text-5xl block mb-2">{focoAtivo === 'TORNEIO' ? '🏆' : '🏟️'}</span>
              <h2 className={`text-2xl font-extrabold ${isTorneioActive ? 'text-gray-200' : 'text-gray-800'}`}>Criar Novo {focoAtivo === 'TORNEIO' ? 'Torneio' : 'Baba'}</h2>
              <p className={`text-sm ${isTorneioActive ? 'text-zinc-500' : 'text-gray-500'}`}>
                {focoAtivo === 'TORNEIO' ? 'Defina as 3 equipes e os detalhes para iniciar a convocação.' : 'Define os detalhes para abrir a lista de presenças.'}
              </p>
            </div>

            <form onSubmit={handleCriarPartida} className="space-y-5">
              {focoAtivo === 'TORNEIO' && (
                <div className="bg-sky-50 border border-sky-200 p-5 rounded-xl mb-4 animate-fade-in shadow-inner">
                  <h4 className="font-black text-sky-950 text-sm mb-3 uppercase tracking-wider flex items-center gap-2">⭐ Nomes das 3 Equipes</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs text-sky-900 font-bold mb-1 block">Equipe 1</label>
                      <input type="text" value={nomeTime1} onChange={(e)=>setNomeTime1(e.target.value)} required className="w-full bg-white border border-sky-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-sky-500 outline-none text-sm font-bold text-gray-800" />
                    </div>
                    <div>
                      <label className="text-xs text-sky-900 font-bold mb-1 block">Equipe 2</label>
                      <input type="text" value={nomeTime2} onChange={(e)=>setNomeTime2(e.target.value)} required className="w-full bg-white border border-sky-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-sky-500 outline-none text-sm font-bold text-gray-800" />
                    </div>
                    <div>
                      <label className="text-xs text-sky-900 font-bold mb-1 block">Equipe 3</label>
                      <input type="text" value={nomeTime3} onChange={(e)=>setNomeTime3(e.target.value)} required className="w-full bg-white border border-sky-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-sky-500 outline-none text-sm font-bold text-gray-800" />
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={`block text-sm font-bold mb-1 ${isTorneioActive ? 'text-gray-300' : 'text-gray-700'}`}>Data</label>
                  <input type="date" value={dataBaba} onChange={(e) => setDataBaba(e.target.value)} required className={`w-full rounded-lg px-4 py-3 outline-none transition-all ${isTorneioActive ? 'bg-zinc-900 border border-zinc-800 text-gray-200 focus:ring-2 focus:ring-[#D4AF37]' : 'bg-gray-50 border border-gray-200 text-gray-800 focus:ring-2 focus:ring-[#ea580c]'}`} />
                </div>
                <div>
                  <label className={`block text-sm font-bold mb-1 ${isTorneioActive ? 'text-gray-300' : 'text-gray-700'}`}>Hora</label>
                  <input type="time" value={horaBaba} onChange={(e) => setHoraBaba(e.target.value)} required className={`w-full rounded-lg px-4 py-3 outline-none transition-all ${isTorneioActive ? 'bg-zinc-900 border border-zinc-800 text-gray-200 focus:ring-2 focus:ring-[#D4AF37]' : 'bg-gray-50 border border-gray-200 text-gray-800 focus:ring-2 focus:ring-[#ea580c]'}`} />
                </div>
              </div>
              <div>
                <label className={`block text-sm font-bold mb-1 ${isTorneioActive ? 'text-gray-300' : 'text-gray-700'}`}>Local / Quadra</label>
                <input type="text" placeholder="Onde vai ser o jogo?" value={localBaba} onChange={(e) => setLocalBaba(e.target.value)} required className={`w-full rounded-lg px-4 py-3 outline-none transition-all ${isTorneioActive ? 'bg-zinc-900 border border-zinc-800 text-gray-200 focus:ring-2 focus:ring-[#D4AF37]' : 'bg-gray-50 border border-gray-200 text-gray-800 focus:ring-2 focus:ring-[#ea580c]'}`} />
              </div>
              
              <button type="submit" className={`w-full font-bold py-4 rounded-xl shadow-lg transform hover:-translate-y-1 transition-all ${focoAtivo === 'TORNEIO' ? 'bg-[#D4AF37] hover:bg-[#eadd87] text-black' : 'bg-[#ea580c] hover:bg-[#c24100] text-white'}`}>
                {focoAtivo === 'TORNEIO' ? 'ABRIR CONVOCAÇÃO DO TORNEIO' : 'ABRIR LISTA DE PRESENÇA'}
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className={`rounded-2xl p-6 shadow-lg text-white flex flex-col lg:flex-row justify-between items-center gap-6 ${partidaAtual.tipo_partida === 'TORNEIO' ? 'bg-gradient-to-r from-[#071936] via-[#0c2957] to-[#051126] border-2 border-sky-400/50' : 'bg-gradient-to-r from-[#001f3f] to-slate-800'}`}>
            <div>
              <span className={`${partidaAtual.tipo_partida === 'TORNEIO' ? 'bg-gradient-to-r from-sky-300 via-white to-slate-200 text-[#040b18]' : 'bg-orange-500 text-white'} text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider mb-3 inline-block`}>
                {partidaAtual.tipo_partida === 'TORNEIO' ? '⭐ CHAMPIONS ATIVA (3 TIMES)' : 'Partida Ativa'}
              </span>
              <h3 className="text-2xl font-bold mb-1">Data: {partidaAtual.data_partida || '-'} às {formatarHora(partidaAtual.hora_partida)}</h3>
              <p className="text-slate-300 flex items-center gap-2 mb-2 text-white/80">📍 Local: {partidaAtual.local || '-'}</p>
              <p className="text-sm font-medium"><span className="bg-black/30 px-2 py-1 rounded">Status: {partidaAtual.status}</span></p>
            </div>
            <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm w-full lg:w-auto border border-white/10">
              <p className="text-xs font-bold uppercase tracking-wider text-white/70 mb-3">Painel de Controle</p>
              {partidaAtual.status === 'FECHADA' && (
                <button onClick={iniciarAvaliacao} className={`w-full font-bold py-3 px-6 rounded-lg shadow-md transition-colors flex justify-center items-center gap-2 mb-3 ${partidaAtual.tipo_partida === 'TORNEIO' ? 'bg-yellow-500 hover:bg-yellow-400 text-yellow-900' : 'bg-[#ea580c] hover:bg-orange-500 text-white'}`}>
                  {partidaAtual.tipo_partida === 'TORNEIO' ? '⏱️ Ir Para Lançamento de Estatísticas' : '⏱️ Iniciar Avaliação Pós-Jogo'}
                </button>
              )}
              {partidaAtual.status === 'EM AVALIAÇÃO' && (
                <div className="flex flex-col gap-2 mb-3">
                  {partidaAtual.time_campeao && (
                    <p className="text-xs text-green-300 font-bold">
                      ✅ Campeão já registrado: {partidaAtual.time_campeao}
                    </p>
                  )}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <select
                      id="select-campeao"
                      key={partidaAtual.time_campeao || 'sem-campeao'}
                      defaultValue={partidaAtual.time_campeao || 'Nenhum / Empate'}
                      className="bg-black/40 border-none text-white rounded-lg px-4 py-3 focus:ring-2 focus:ring-green-400 outline-none font-bold"
                    >
                      <option value="Nenhum / Empate">Nenhum / Empate</option>
                      {Object.keys(dadosSorteioFormatados.times || {}).map(nome => (
                        <option key={nome} value={getNomeTimeDisplay(nome)}>🏆 Campeão: {getNomeTimeDisplay(nome)}</option>
                      ))}
                    </select>
                    <button
                      disabled={isEncerrando}
                      onClick={() => {
                        const select = document.getElementById('select-campeao') as HTMLSelectElement;
                        encerrarPartida(select?.value || 'Nenhum / Empate');
                      }}
                      className={`font-bold py-3 px-6 rounded-lg shadow-md transition-colors whitespace-nowrap ${isEncerrando ? 'bg-gray-500 text-gray-200 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700 text-white'}`}
                    >
                      {isEncerrando ? '⏳ PROCESSANDO...' : `🏁 ${partidaAtual.tipo_partida === 'TORNEIO' ? 'Encerrar Torneio' : 'Encerrar Avaliações'}`}
                    </button>
                  </div>
                </div>
              )}
              
              <button onClick={cancelarPartida} className={`w-full font-bold py-2 px-6 rounded-lg border transition-colors text-xs flex justify-center items-center gap-2 ${partidaAtual.tipo_partida === 'TORNEIO' ? 'border-red-900/50 text-red-300 hover:bg-red-900/30' : 'border-red-400/50 text-red-300 hover:bg-red-500/20'}`}>
                ❌ Cancelar Evento
              </button>

              {partidaAtual.status === 'ABERTA' && <p className="text-xs text-white/60 italic mt-3 text-center">Vá à aba "Divisão de Equipes" para oficializar o sorteio.</p>}
            </div>
          </div>

          {ehMestre && partidaAtual.tipo_partida === 'TORNEIO' && (
            <form
              onSubmit={handleSalvarNomesTimes}
              className="bg-[#071733] border border-sky-400/35 rounded-2xl p-5 shadow-md text-slate-100"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-sky-300 flex items-center gap-2">
                  👑 Edição Rápida dos 3 Times (Exclusivo Mestre)
                </h4>
                <span className="text-[10px] text-slate-400">
                  Alteração imediata sem recriar o torneio nem desconvocar ninguém
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Nome Equipe 1</label>
                  <input
                    type="text"
                    value={editTime1}
                    onChange={(e) => setEditTime1(e.target.value)}
                    required
                    className="w-full bg-[#040c1a] border border-sky-800/80 rounded-lg px-3 py-2 text-sm font-bold text-white outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Nome Equipe 2</label>
                  <input
                    type="text"
                    value={editTime2}
                    onChange={(e) => setEditTime2(e.target.value)}
                    required
                    className="w-full bg-[#040c1a] border border-sky-800/80 rounded-lg px-3 py-2 text-sm font-bold text-white outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Nome Equipe 3</label>
                  <input
                    type="text"
                    value={editTime3}
                    onChange={(e) => setEditTime3(e.target.value)}
                    required
                    className="w-full bg-[#040c1a] border border-sky-800/80 rounded-lg px-3 py-2 text-sm font-bold text-white outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={salvandoNomesTimes}
                className="bg-gradient-to-r from-sky-300 via-white to-slate-200 text-[#040b18] font-black text-xs uppercase tracking-wider px-5 py-2.5 rounded-lg hover:opacity-95 transition-opacity disabled:opacity-50"
              >
                {salvandoNomesTimes ? 'Salvando nomes...' : '💾 Salvar Nomes dos Times'}
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-6 lg:col-span-1">
              
              {partidaAtual.tipo_partida === 'TORNEIO' ? (
                <div className="p-6 rounded-2xl shadow-sm border bg-white border-sky-200">
                  <h3 className="font-black text-sky-950 mb-1 border-b border-sky-100 pb-2 flex items-center gap-2">⭐ Convocar Atletas</h3>
                  <p className="text-xs text-gray-500 mb-3">Apenas atletas convocados terão acesso à aba da Champions League.</p>

                  <input
                    type="text"
                    placeholder="Buscar atleta pelo nome..."
                    value={buscaConvocacao}
                    onChange={(e) => setBuscaConvocacao(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-yellow-500 mb-3"
                  />
                  <div className="max-h-72 overflow-y-auto custom-scrollbar space-y-2 pr-1">
                    {jogadoresDisponiveisTorneio.length > 0 ? (
                      jogadoresDisponiveisTorneio.map(jog => (
                        <div key={jog.id} className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 border border-gray-100 hover:border-yellow-300 transition-colors">
                          <div>
                            <p className="font-bold text-sm text-gray-800 leading-tight">{jog.nome}</p>
                            <p className="text-[10px] text-gray-500 uppercase font-semibold">{jog.posicao}</p>
                          </div>
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => convocarJogadorTorneio(jog.id)}
                            className="bg-black hover:bg-zinc-800 text-[#D4AF37] border border-[#D4AF37]/50 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                          >
                            + Convocar
                          </button>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-gray-400 text-center py-4 italic">Nenhum atleta disponível para convocar.</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className={`p-6 rounded-2xl shadow-sm border ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-800' : 'bg-white border-gray-100'}`}>
                  <h3 className={`font-bold mb-4 border-b pb-2 ${isTorneioActive ? 'text-gray-200 border-zinc-800' : 'text-gray-800 border-gray-100'}`}>🙋‍♂️ Minha Presença</h3>
                  {jaConfirmou ? (
                    <div className="text-center flex flex-col items-center">
                      <span className={`font-bold px-4 py-2 rounded-lg inline-block mb-3 border ${isTorneioActive ? 'bg-zinc-900 text-green-400 border-green-900/50' : 'bg-green-50 text-green-600 border-green-200'}`}>✅ Presença Confirmada</span>
                      {partidaAtual.status === 'ABERTA' && (
                        <button 
                          onClick={removerMinhaPresenca} 
                          disabled={isSubmitting}
                          className={`block w-full py-2 rounded-lg transition-colors text-sm font-medium ${isSubmitting ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : (isTorneioActive ? 'bg-zinc-900 hover:bg-zinc-800 text-red-400' : 'bg-gray-100 hover:bg-gray-200 text-gray-700')}`}
                        >
                          ❌ {isSubmitting ? 'Cancelando...' : 'Desistir'}
                        </button>
                      )}
                    </div>
                  ) : (
                    partidaAtual.status === 'ABERTA' ? (
                      <button 
                        onClick={confirmarMinhaPresenca} 
                        disabled={isSubmitting}
                        className={`w-full font-bold py-3 rounded-xl transition-all shadow-md ${isSubmitting ? 'bg-gray-400 text-gray-200 cursor-not-allowed' : (isTorneioActive ? 'bg-[#D4AF37] hover:bg-[#eadd87] text-black' : 'bg-[#001f3f] hover:bg-slate-800 text-white')}`}
                      >
                        ✅ {isSubmitting ? 'CONFIRMANDO...' : 'CONFIRMAR PRESENÇA'}
                      </button>
                    ) : <div className={`text-center p-3 rounded-lg border font-medium text-sm ${isTorneioActive ? 'bg-red-900/20 text-red-400 border-red-900/50' : 'bg-red-50 text-red-500 border-red-100'}`}>🔒 Lista Fechada</div>
                  )}
                </div>
              )}

              {(partidaAtual.status === 'ABERTA' || partidaAtual.tipo_partida === 'TORNEIO') && (
                <div className={`p-6 rounded-2xl border shadow-sm ${isTorneioActive ? 'bg-zinc-900 border-zinc-800' : 'bg-blue-50 border-blue-100'}`}>
                  <h3 className={`font-bold mb-4 flex items-center gap-2 ${isTorneioActive ? 'text-gray-200' : 'text-blue-900'}`}>➕ Convidado (Diretoria)</h3>
                  <form onSubmit={adicionarConvidado} className="space-y-3">
                    <input type="text" placeholder="Nome do Convidado" value={nomeConv} onChange={(e) => setNomeConv(e.target.value)} required className={`w-full rounded-lg px-4 py-2 outline-none text-sm ${isTorneioActive ? 'bg-[#0a0a0a] border border-zinc-700 text-gray-200 focus:ring-2 focus:ring-[#D4AF37]' : 'bg-white border border-blue-200 focus:ring-2 focus:ring-blue-400'}`} />
                    <div className="flex gap-2">
                      <select value={posicaoConv} onChange={(e) => setPosicaoConv(e.target.value)} className={`w-full rounded-lg px-3 py-2 outline-none text-[11px] font-bold cursor-pointer ${isTorneioActive ? 'bg-[#0a0a0a] border border-zinc-700 text-gray-300 focus:ring-2 focus:ring-[#D4AF37]' : 'bg-white border border-blue-200 text-gray-600 focus:ring-2 focus:ring-blue-400'}`}>
                        <option value="Goleiro">🧤 Goleiro</option><option value="Zagueiro">🛡️ Zagueiro</option><option value="Lateral">🏃‍♂️ Lateral</option><option value="Meio-campo">🧠 Meio-campo</option><option value="Atacante">⚽ Atacante</option>
                      </select>
                      <select value={posicaoSecundariaConv} onChange={(e) => setPosicaoSecundariaConv(e.target.value)} className={`w-full rounded-lg px-3 py-2 outline-none text-[11px] font-bold cursor-pointer ${isTorneioActive ? 'bg-[#0a0a0a] border border-zinc-700 text-gray-400 focus:ring-2 focus:ring-[#D4AF37]' : 'bg-white border border-blue-200 text-gray-500 focus:ring-2 focus:ring-blue-400'}`}>
                        <option value="Nenhuma">❌ Sec: Nenhuma</option><option value="Goleiro">🧤 Sec: Goleiro</option><option value="Zagueiro">🛡️ Sec: Zagueiro</option><option value="Lateral">🏃‍♂️ Sec: Lateral</option><option value="Meio-campo">🧠 Sec: Meio-campo</option><option value="Atacante">⚽ Sec: Atacante</option>
                      </select>
                    </div>
                    <div>
                      <label className={`text-xs font-bold mb-1 block ${isTorneioActive ? 'text-zinc-500' : 'text-blue-800'}`}>Quem Convidou? (Padrinho)</label>
                      <select value={indicadoPorConv} onChange={(e) => setIndicadoPorConv(e.target.value)} className={`w-full rounded-lg px-4 py-2 outline-none text-sm font-medium ${isTorneioActive ? 'bg-[#0a0a0a] border border-zinc-700 text-gray-300 focus:ring-2 focus:ring-[#D4AF37]' : 'bg-white border border-blue-200 text-gray-700 focus:ring-2 focus:ring-blue-400'}`}>
                        <option value="">-- Ninguém / Diretoria --</option>
                        {todosJogadores.map(j => <option key={j.id} value={j.id}>{j.nome}</option>)}
                      </select>
                    </div>
                    <div><label className={`text-xs font-bold mb-1 block ${isTorneioActive ? 'text-zinc-500' : 'text-blue-800'}`}>Nota Estimada (1 a 10)</label><input type="number" min="1" max="10" value={notaConv} onChange={(e) => setNotaConv(Number(e.target.value))} required className={`w-full rounded-lg px-4 py-2 outline-none text-sm ${isTorneioActive ? 'bg-[#0a0a0a] border border-zinc-700 text-gray-200 focus:ring-2 focus:ring-[#D4AF37]' : 'bg-white border border-blue-200 focus:ring-2 focus:ring-blue-400'}`} onWheel={(e) => e.currentTarget.blur()} /></div>
                    <button type="submit" className={`w-full font-bold py-2.5 rounded-lg shadow-sm transition-colors mt-2 text-sm ${isTorneioActive ? 'bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-600' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>Inserir Direto na Lista</button>
                  </form>
                </div>
              )}
              
              {partidaAtual.status === 'ABERTA' && partidaAtual.tipo_partida !== 'TORNEIO' && convidadosPendentes.length > 0 && (
                <div className={`p-6 rounded-2xl border shadow-sm ${isTorneioActive ? 'bg-black border-zinc-800' : 'bg-yellow-50 border-yellow-200'}`}>
                  <h3 className={`font-bold mb-4 flex items-center gap-2 ${isTorneioActive ? 'text-[#D4AF37]' : 'text-yellow-900'}`}>🔔 Indicações Pendentes</h3>
                  <div className="space-y-4">
                    {convidadosPendentes.map(conv => (
                      <div key={conv.id} className={`p-4 rounded-xl shadow-sm border relative ${isTorneioActive ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-yellow-100'}`}>
                        <div className={`mb-3 border-b pb-2 ${isTorneioActive ? 'border-zinc-800' : 'border-gray-100'}`}>
                          <p className={`font-bold text-sm ${isTorneioActive ? 'text-gray-200' : 'text-gray-800'}`}>{conv.nome}</p>
                          <p className={`text-xs font-medium ${isTorneioActive ? 'text-zinc-500' : 'text-gray-600'}`}>{conv.posicao} {conv.posicao_secundaria !== 'Nenhuma' ? `(Sec: ${conv.posicao_secundaria})` : ''}</p>
                          <p className={`text-[10px] mt-1 uppercase ${isTorneioActive ? 'text-zinc-600' : 'text-gray-400'}`}>👤 Indicado por: <span className="font-bold">{todosJogadores.find(j => j.id === conv.indicado_por)?.nome || 'Desconhecido'}</span></p>
                        </div>
                        <div className="flex flex-col gap-2">
                          <div>
                            <label className="text-[10px] font-bold text-gray-500 block mb-1">Ajustar Nota do Convidado:</label>
                            <input 
                              type="number" min="1" max="10" 
                              id={`nota-conv-${conv.id}`}
                              defaultValue={conv.nota}
                              className={`w-full rounded-lg px-3 py-2 outline-none text-sm font-bold text-center ${isTorneioActive ? 'bg-[#0a0a0a] border border-zinc-800 text-gray-200 focus:ring-2 focus:ring-[#D4AF37]' : 'bg-gray-50 border border-gray-200 text-gray-800 focus:ring-2 focus:ring-yellow-400'}`} 
                              onWheel={(e) => e.currentTarget.blur()}
                            />
                          </div>
                          <div className="flex gap-2 mt-2">
                            <button 
                              disabled={isSubmitting}
                              onClick={() => {
                                const val = (document.getElementById(`nota-conv-${conv.id}`) as HTMLInputElement).value;
                                aprovarConvidado(conv, Number(val));
                              }} 
                              className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-2 rounded-lg text-xs transition-colors"
                            >
                              ✅ Aprovar
                            </button>
                            <button 
                              disabled={isSubmitting}
                              onClick={() => recusarConvidado(conv.id)} 
                              className={`flex-1 font-bold py-2 rounded-lg text-xs transition-colors border ${isTorneioActive ? 'bg-zinc-800 text-red-400 border-zinc-700 hover:bg-zinc-700' : 'bg-red-50 hover:bg-red-100 text-red-600 border-red-200'}`}
                            >
                              ❌ Recusar
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className={`lg:col-span-2 rounded-2xl shadow-sm border overflow-hidden flex flex-col h-full ${isTorneioActive ? 'bg-[#0a0a0a] border-zinc-800' : 'bg-white border-gray-100'}`}>
              <div className={`p-5 border-b flex justify-between items-center ${isTorneioActive ? 'border-zinc-800 bg-zinc-900/50' : 'border-gray-100 bg-gray-50/50'}`}>
                <h3 className={`text-lg font-bold ${isTorneioActive ? 'text-gray-200' : 'text-gray-800'}`}>
                  {partidaAtual.tipo_partida === 'TORNEIO' ? '🏆 Jogadores Convocados' : '📋 Jogadores Confirmados'}
                </h3>
                <div className="flex gap-2 items-center">
                  {(partidaAtual.status === 'ABERTA' || partidaAtual.tipo_partida === 'TORNEIO') && (
                    <button onClick={copiarListaParaWhatsApp} className={`font-bold px-3 py-1.5 rounded-md text-sm transition-colors shadow-sm flex items-center gap-1 ${isTorneioActive ? 'bg-zinc-800 hover:bg-zinc-700 text-gray-300 border border-zinc-700' : 'bg-green-500 hover:bg-green-600 text-white'}`}>
                      📋 Copiar Lista
                    </button>
                  )}
                  <span className={`text-sm font-bold px-3 py-1 rounded-full ${isTorneioActive ? 'bg-[#D4AF37]/20 text-[#D4AF37]' : 'bg-orange-100 text-orange-800'}`}>
                    {partidaAtual.tipo_partida === 'TORNEIO' ? `${(confirmados || []).length} convocados` : `${(confirmados || []).length} / 21`}
                  </span>
                </div>
              </div>
              <div className="overflow-y-auto max-h-[500px] custom-scrollbar">
                {confirmados && confirmados.length > 0 ? (
                  <table className="w-full text-left border-collapse">
                    <thead className={`text-xs uppercase tracking-wider sticky top-0 z-10 shadow-sm ${isTorneioActive ? 'bg-zinc-900 text-zinc-500' : 'bg-gray-50 text-gray-500'}`}>
                      <tr>
                        <th className="px-4 py-3 font-semibold">Nome</th>
                        <th className="px-4 py-3 font-semibold">Posição</th>
                        <th className="px-4 py-3 font-semibold text-center">Mensalidade</th>
                        <th className="px-4 py-3 font-semibold text-center">Nota</th>
                        {partidaAtual.status === 'EM AVALIAÇÃO' && partidaAtual.tipo_partida !== 'TORNEIO' && (
                          <th className="px-4 py-3 font-semibold text-center">Já avaliou/votou</th>
                        )}
                        {(partidaAtual.status === 'ABERTA' || (partidaAtual.tipo_partida === 'TORNEIO' && partidaAtual.status !== 'ENCERRADA')) && (
                          <th className="px-4 py-3 font-semibold text-right">Ação</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isTorneioActive ? 'divide-zinc-800' : 'divide-gray-100'}`}>
                      {confirmados.map(c => {
                        const padrinho = c.indicado_por ? todosJogadores.find(j => j.id === c.indicado_por) : null;
                        return (
                          <tr key={c.id_presenca || Math.random()} className={`transition-colors ${isTorneioActive ? 'hover:bg-zinc-900/50' : 'hover:bg-gray-50/50'}`}>
                            <td className="px-4 py-3">
                              <div className={`font-bold ${isTorneioActive ? 'text-gray-300' : 'text-gray-800'}`}>{String(c.nome || 'Desconhecido')}</div>
                              {c.tipo === 'Convidado' && (
                                <div className="mt-1 flex items-center flex-wrap gap-2">
                                  <span className={`text-[9px] px-2 py-0.5 rounded uppercase font-bold inline-block ${isTorneioActive ? 'bg-[#D4AF37]/10 text-[#D4AF37]' : 'bg-blue-100 text-blue-700'}`}>Convidado</span>
                                  {padrinho && <span className={`text-[10px] font-medium ${isTorneioActive ? 'text-zinc-600' : 'text-gray-500'}`}>👤 de: {padrinho.nome}</span>}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div className={`text-sm font-medium ${isTorneioActive ? 'text-zinc-400' : 'text-gray-600'}`}>{String(c.posicao || '-')}</div>
                              {c.posicao_secundaria && c.posicao_secundaria !== 'Nenhuma' && (
                                <div className={`text-[10px] font-bold uppercase mt-0.5 ${isTorneioActive ? 'text-zinc-600' : 'text-gray-400'}`}>Sec: {c.posicao_secundaria}</div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center">
                              {c.status_pagamento === 'INAPTO' ? (
                                <span className="text-[10px] bg-red-900/30 text-red-400 border border-red-900/50 font-bold px-2 py-1 rounded">Devendo</span>
                              ) : (
                                <span className="text-[10px] bg-green-900/30 text-green-400 border border-green-900/50 font-bold px-2 py-1 rounded">OK</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center"><span className={`font-bold px-2 py-1 rounded-md text-xs ${isTorneioActive ? 'bg-zinc-800 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>{Number(c.nota || 5)} ⭐</span></td>
                            {partidaAtual.status === 'EM AVALIAÇÃO' && partidaAtual.tipo_partida !== 'TORNEIO' && (
                              <td className="px-4 py-3 text-center">
                                {c.tipo === 'Convidado' ? (
                                  <span className="text-xs text-gray-400 font-medium">—</span>
                                ) : quemJaVotou.includes(c.jogador_id) ? (
                                  <span className="text-xl" title="Já avaliou/votou">✅</span>
                                ) : (
                                  <span className="text-xl" title="Ainda não avaliou/votou">❌</span>
                                )}
                              </td>
                            )}
                            {(partidaAtual.status === 'ABERTA' || (partidaAtual.tipo_partida === 'TORNEIO' && partidaAtual.status !== 'ENCERRADA')) && (
                              <td className="px-4 py-3 text-right">
                                <button onClick={() => removerQualquerPresenca(c.id_presenca)} className={`p-1.5 rounded-md transition-colors text-sm font-medium ${isTorneioActive ? 'text-red-400 hover:text-red-300 hover:bg-zinc-800' : 'text-red-500 hover:text-red-700 hover:bg-red-50'}`}>
                                  {partidaAtual.tipo_partida === 'TORNEIO' ? 'Desconvocar' : 'Remover'}
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-10 text-center text-gray-400">
                    {partidaAtual.tipo_partida === 'TORNEIO' ? 'Nenhum jogador convocado ainda.' : 'Ninguém confirmou presença ainda.'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}