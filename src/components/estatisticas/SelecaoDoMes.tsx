import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import TopDestaquesGrid from './TopDestaquesGrid';
import CarrosselInstagram, { type CarrosselExportHandle } from './CarrosselInstagram';

interface SelecaoDoMesProps {
  isDiretor: boolean;
  statsGeral: { topGols: any[]; topAssistencias: any[]; topBalizaZero: any[] };
  statsPorMes: Record<string, { topGols: any[]; topAssistencias: any[]; topBalizaZero: any[] }>;
  mesesDisponiveis: string[];
  mesInicial: string;
}

type FormatoFut = 'FUT_5' | 'FUT_6' | 'FUT_7' | 'FUT_8';

interface PosicaoStyle {
  top: string;
  left: string;
  transform: string;
}

const FORMACOES_POR_FORMATO: Record<FormatoFut, { label: string; formacoes: string[] }> = {
  FUT_5: {
    label: 'Fut-5 (1 GK + 4 Linha)',
    formacoes: ['2-1-1', '1-2-1', '1-1-2']
  },
  FUT_6: {
    label: 'Fut-6 (1 GK + 5 Linha)',
    formacoes: ['2-2-1', '2-1-2', '1-3-1']
  },
  FUT_7: {
    label: 'Fut-7 (1 GK + 6 Linha)',
    formacoes: ['2-3-1', '3-1-2', '2-2-2']
  },
  FUT_8: {
    label: 'Fut-8 (1 GK + 7 Linha)',
    formacoes: ['3-2-2', '3-3-1', '2-3-2']
  }
};

function detectarFormatoPorFormacao(formacao: string): FormatoFut {
  for (const [formato, info] of Object.entries(FORMACOES_POR_FORMATO) as [FormatoFut, { formacoes: string[] }][]) {
    if (info.formacoes.includes(formacao)) return formato;
  }
  return 'FUT_6';
}

function distribuirLinha(qtd: number, topPercent: string): PosicaoStyle[] {
  if (qtd <= 0) return [];
  if (qtd === 1) {
    return [{ top: topPercent, left: '50%', transform: 'translate(-50%, -50%)' }];
  }
  if (qtd === 2) {
    return [
      { top: topPercent, left: '30%', transform: 'translate(-50%, -50%)' },
      { top: topPercent, left: '70%', transform: 'translate(-50%, -50%)' }
    ];
  }
  return [
    { top: topPercent, left: '22%', transform: 'translate(-50%, -50%)' },
    { top: topPercent, left: '50%', transform: 'translate(-50%, -50%)' },
    { top: topPercent, left: '78%', transform: 'translate(-50%, -50%)' }
  ];
}

function getLayoutStyles(formacao: string): PosicaoStyle[] {
  const partes = formacao.split('-').map(n => parseInt(n, 10));
  if (partes.length !== 3 || partes.some(Number.isNaN)) {
    return getLayoutStyles('2-1-2');
  }

  const [def, mid, fwd] = partes;
  const totalLinha = def + mid + fwd;
  const goleiro: PosicaoStyle = {
    top: totalLinha >= 7 ? '88%' : '86%',
    left: '50%',
    transform: 'translate(-50%, -50%)'
  };

  const topDef = totalLinha <= 5 ? '67%' : totalLinha === 6 ? '69%' : '71%';
  const topMid = totalLinha <= 5 ? '45%' : totalLinha === 6 ? '47%' : '48%';
  const topFwd = totalLinha <= 5 ? '21%' : '21%';

  return [
    goleiro,
    ...distribuirLinha(def, topDef),
    ...distribuirLinha(mid, topMid),
    ...distribuirLinha(fwd, topFwd)
  ];
}

function ajustarElencoParaTamanho(elenco: any[], tamanho: number): any[] {
  const base = Array.isArray(elenco) ? elenco.slice(0, tamanho) : [];
  while (base.length < tamanho) {
    base.push(null);
  }
  return base;
}

const MESES_NOMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MESES_COMPLETOS = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];

function formatarCurto(mesAno: string) {
  if (!mesAno || !mesAno.includes('-')) return '';
  const [ano, mes] = mesAno.split('-');
  return `${MESES_NOMES[parseInt(mes, 10) - 1] || mes} / ${ano}`;
}

function formatarTituloFoto(mesAno: string) {
  if (!mesAno || !mesAno.includes('-')) return 'Destaques';
  const [ano, mes] = mesAno.split('-');
  const nomeMes = MESES_COMPLETOS[parseInt(mes, 10) - 1] || mes;
  return `Destaques de ${nomeMes}/${ano}`;
}

export default function SelecaoDoMes({
  isDiretor,
  statsGeral,
  statsPorMes,
  mesesDisponiveis,
  mesInicial
}: SelecaoDoMesProps) {
  const [formatoAtivo, setFormatoAtivo] = useState<FormatoFut>('FUT_6');
  const [formacaoAtiva, setFormacaoAtiva] = useState('2-1-2');
  const [jogadoresSelecao, setJogadoresSelecao] = useState<any[]>([]);
  const [elencoEscolhido, setElencoEscolhido] = useState<any[]>(() =>
    ajustarElencoParaTamanho([], getLayoutStyles('2-1-2').length)
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [posicaoSendoEditada, setPosicaoSendoEditada] = useState<number | null>(null);
  const [escolhaFoto, setEscolhaFoto] = useState<string>('GERAL');
  const [gerandoImagem, setGerandoImagem] = useState(false);
  const [menuCarrosselAberto, setMenuCarrosselAberto] = useState(false);

  const carrosselRef = useRef<CarrosselExportHandle>(null);

  useEffect(() => {
    buscarDadosSelecao();
  }, []);

  useEffect(() => {
    if (mesInicial) {
      setEscolhaFoto(mesInicial);
    }
  }, [mesInicial]);

  const buscarDadosSelecao = async () => {
    const { data: jogData } = await supabase
      .from('jogadores_publico')
      .select('id, nome, posicao, card_url, nota_media')
      .order('nome');
    if (jogData) setJogadoresSelecao(jogData);

    const { data: selData } = await supabase
      .from('selecao_mes')
      .select('*')
      .order('id', { ascending: false })
      .limit(1);

    if (selData && selData.length > 0) {
      const formacaoSalva = selData[0].formacao || '2-1-2';
      const formatoDetectado = detectarFormatoPorFormacao(formacaoSalva);
      const layoutSalvo = getLayoutStyles(formacaoSalva);

      setFormatoAtivo(formatoDetectado);
      setFormacaoAtiva(formacaoSalva);
      try {
        const parsed = JSON.parse(selData[0].jogadores_json);
        if (Array.isArray(parsed)) {
          setElencoEscolhido(ajustarElencoParaTamanho(parsed, layoutSalvo.length));
        }
      } catch {
        setElencoEscolhido(ajustarElencoParaTamanho([], layoutSalvo.length));
      }
    }
  };

  const handleTrocarFormato = (novoFormato: FormatoFut) => {
    const primeiraFormacao = FORMACOES_POR_FORMATO[novoFormato].formacoes[0];
    const qtdSlots = getLayoutStyles(primeiraFormacao).length;
    setFormatoAtivo(novoFormato);
    setFormacaoAtiva(primeiraFormacao);
    setElencoEscolhido(ajustarElencoParaTamanho([], qtdSlots));
  };

  const handleTrocarFormacao = (novaFormacao: string) => {
    const qtdSlots = getLayoutStyles(novaFormacao).length;
    setFormacaoAtiva(novaFormacao);
    setElencoEscolhido(ajustarElencoParaTamanho([], qtdSlots));
  };

  const abrirModalSelecao = (indicePosicao: number) => {
    if (!isDiretor) return;
    setPosicaoSendoEditada(indicePosicao);
    setIsModalOpen(true);
  };

  const selecionarJogadorParaPosicao = (jogador: any) => {
    if (posicaoSendoEditada !== null) {
      const novoElenco = [...elencoEscolhido];
      novoElenco[posicaoSendoEditada] = jogador;
      setElencoEscolhido(novoElenco);
    }
    setIsModalOpen(false);
    setPosicaoSendoEditada(null);
  };

  const removerJogadorDaPosicao = (indice: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isDiretor) return;
    const novoElenco = [...elencoEscolhido];
    novoElenco[indice] = null;
    setElencoEscolhido(novoElenco);
  };

  const salvarSelecaoOficial = async () => {
    const totalPosicoes = layout.length;
    if (elencoEscolhido.length !== totalPosicoes || elencoEscolhido.some(j => j === null)) {
      alert(`Preencha todas as ${totalPosicoes} posições (Goleiro + ${totalPosicoes - 1} Linha) antes de salvar a seleção do mês!`);
      return;
    }
    try {
      const payload = {
        mes_referencia: new Date().toISOString().substring(0, 7),
        formacao: formacaoAtiva,
        jogadores_json: JSON.stringify(elencoEscolhido)
      };
      const { error } = await supabase.from('selecao_mes').insert([payload]);
      if (error) throw error;
      alert("Seleção do Mês salva com sucesso!");
      buscarDadosSelecao();
    } catch (e) {
      console.error(e);
      alert("Erro ao salvar a seleção.");
    }
  };

  const dispararDownloadTodos = async () => {
    setMenuCarrosselAberto(false);
    try {
      await carrosselRef.current?.baixarTodos();
    } catch (error) {
      console.error("Erro ao gerar carrossel:", error);
      alert("Ocorreu um erro ao gerar as imagens do carrossel.");
    }
  };

  const dispararDownloadSlide = async (indice: number) => {
    setMenuCarrosselAberto(false);
    try {
      await carrosselRef.current?.baixarSlide(indice);
    } catch (error) {
      console.error("Erro ao gerar slide:", error);
      alert("Ocorreu um erro ao gerar este slide.");
    }
  };

  const layout = getLayoutStyles(formacaoAtiva);
  const elencoRenderizado = ajustarElencoParaTamanho(elencoEscolhido, layout.length);
  const formatoCompacto = layout.length >= 7;

  const dadosFoto = escolhaFoto === 'GERAL'
    ? statsGeral
    : (statsPorMes[escolhaFoto] || { topGols: [], topAssistencias: [], topBalizaZero: [] });
  const tituloFoto = escolhaFoto === 'GERAL'
    ? 'Destaques Gerais (Histórico)'
    : formatarTituloFoto(escolhaFoto);
  const badgeTexto = escolhaFoto === 'GERAL'
    ? 'HISTÓRICO GERAL'
    : formatarCurto(escolhaFoto).toUpperCase();

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100 mt-8 pt-8">
      <div className="flex flex-col lg:flex-row justify-between items-center mb-8 gap-4 border-b border-gray-100 pb-6">
        <div className="text-center lg:text-left">
          <h2 className="text-3xl font-black text-[#ea580c] uppercase tracking-widest flex items-center justify-center lg:justify-start gap-3">
            🏆 Seleção do Mês
          </h2>
          <p className="text-gray-500 text-sm mt-1">Os destaques absolutos do Baba dos Mamão em uma escalação ideal.</p>
        </div>

        <div className="flex flex-wrap items-center justify-center lg:justify-end gap-2.5 w-full lg:w-auto">
          {/* LIBERADO PARA TODOS: SELETOR DE STATS DO CARROSSEL */}
          <div className="bg-gray-50 p-2 rounded-lg border border-gray-200 flex items-center gap-2 shadow-inner">
            <label className="text-[11px] text-gray-500 font-bold uppercase ml-1">Período:</label>
            <select
              value={escolhaFoto}
              onChange={(e) => setEscolhaFoto(e.target.value)}
              className="bg-white border border-gray-300 text-[#ea580c] font-black text-xs px-2.5 py-1.5 rounded outline-none shadow-sm cursor-pointer"
            >
              <option value="GERAL">🏆 Histórico Geral</option>
              {mesesDisponiveis.map(m => (
                <option key={m} value={m}>📅 {formatarCurto(m)}</option>
              ))}
            </select>
          </div>

          {/* EXCLUSIVO DIRETORIA: FORMATO, FORMAÇÃO E SALVAR */}
          {isDiretor && (
            <>
              <div className="bg-gray-50 p-2 rounded-lg border border-gray-200 flex items-center gap-2 shadow-inner">
                <label className="text-[11px] text-gray-500 font-bold uppercase ml-1">Qtd:</label>
                <select
                  value={formatoAtivo}
                  onChange={(e) => handleTrocarFormato(e.target.value as FormatoFut)}
                  className="bg-white border border-gray-300 text-[#001f3f] font-black text-xs px-2.5 py-1.5 rounded outline-none shadow-sm cursor-pointer"
                >
                  {(Object.keys(FORMACOES_POR_FORMATO) as FormatoFut[]).map(fmt => (
                    <option key={fmt} value={fmt}>
                      {FORMACOES_POR_FORMATO[fmt].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-gray-50 p-2 rounded-lg border border-gray-200 flex items-center gap-2 shadow-inner">
                <label className="text-[11px] text-gray-500 font-bold uppercase ml-1">Formação:</label>
                <select
                  value={formacaoAtiva}
                  onChange={(e) => handleTrocarFormacao(e.target.value)}
                  className="bg-white border border-gray-300 text-[#001f3f] font-black text-xs px-2.5 py-1.5 rounded outline-none shadow-sm cursor-pointer"
                >
                  {FORMACOES_POR_FORMATO[formatoAtivo].formacoes.map(form => (
                    <option key={form} value={form}>
                      {form.split('').join(' - ')}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={salvarSelecaoOficial}
                className="bg-[#001f3f] hover:bg-slate-800 text-white font-black text-xs px-4 py-3 rounded-lg transition-all shadow-md transform hover:-translate-y-0.5"
              >
                SALVAR
              </button>
            </>
          )}

          {/* LIBERADO PARA TODOS: MENU DE DOWNLOAD DO CARROSSEL (4:5) */}
          <div className="relative">
            <button
              onClick={() => setMenuCarrosselAberto((prev) => !prev)}
              disabled={gerandoImagem}
              className={`font-black text-xs px-4 py-3 rounded-lg transition-all shadow-md flex items-center justify-center gap-1.5 ${
                gerandoImagem
                  ? 'bg-gray-400 text-white cursor-wait'
                  : 'bg-green-600 hover:bg-green-700 text-white transform hover:-translate-y-0.5'
              }`}
            >
              📸 {gerandoImagem ? 'Gerando slides...' : 'BAIXAR CARROSSEL'}
            </button>

            {menuCarrosselAberto && !gerandoImagem && (
              <div className="absolute right-0 mt-2 w-60 bg-white border border-gray-200 rounded-xl shadow-2xl p-2 z-50 space-y-1">
                <button
                  onClick={dispararDownloadTodos}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-xs font-black text-white bg-[#001f3f] hover:bg-slate-800 transition-colors"
                >
                  📦 Baixar Todos (4 slides)
                </button>
                <div className="border-t border-gray-100 my-1" />
                <button
                  onClick={() => dispararDownloadSlide(0)}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-100"
                >
                  1. 🏆 Seleção do Mês
                </button>
                <button
                  onClick={() => dispararDownloadSlide(1)}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-100"
                >
                  2. ⚽ Artilheiros
                </button>
                <button
                  onClick={() => dispararDownloadSlide(2)}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-100"
                >
                  3. 👟 Assistências
                </button>
                <button
                  onClick={() => dispararDownloadSlide(3)}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-100"
                >
                  4. 🧱 Baliza Zero
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* VISUALIZAÇÃO RESPONSIVA NA TELA (CAMPO À ESQUERDA + DESTAQUES À DIREITA) */}
      <div className="p-4 sm:p-6 bg-white rounded-xl flex flex-col lg:flex-row items-center justify-between gap-8">
        <div className="w-full lg:w-[430px] shrink-0">
          <div className="relative w-full aspect-[3/4] sm:aspect-[4/5] max-w-[430px] mx-auto bg-[#1b6b33] rounded-xl overflow-hidden shadow-2xl border-4 border-[#001f3f]">
            <div className="absolute inset-0 opacity-40 pointer-events-none">
              <div className="absolute top-1/2 left-0 w-full h-[2px] bg-white transform -translate-y-1/2"></div>
              <div className="absolute top-1/2 left-1/2 w-28 h-28 sm:w-36 sm:h-36 rounded-full border-2 border-white transform -translate-x-1/2 -translate-y-1/2"></div>
              <div className="absolute bottom-0 left-1/2 w-40 sm:w-56 h-20 sm:h-28 border-2 border-b-0 border-white transform -translate-x-1/2"></div>
              <div className="absolute top-0 left-1/2 w-40 sm:w-56 h-20 sm:h-28 border-2 border-t-0 border-white transform -translate-x-1/2"></div>
            </div>

            {layout.map((styleObj, indice) => {
              const jogador = elencoRenderizado[indice];

              return (
                <div
                  key={`${formacaoAtiva}-${indice}`}
                  className={`absolute flex flex-col items-center justify-center transition-all duration-500 group ${isDiretor ? 'cursor-pointer' : ''}`}
                  style={{ ...styleObj, zIndex: jogador ? 20 : 10 }}
                  onClick={() => abrirModalSelecao(indice)}
                >
                  {jogador ? (
                    <div className="relative flex flex-col items-center hover:scale-110 transition-transform duration-300">
                      <div
                        className={`${
                          formatoCompacto
                            ? 'w-[125px] sm:w-[165px] md:w-[165px]'
                            : 'w-[125px] sm:w-[165px] md:w-[165px]'
                        } pointer-events-none drop-shadow-2xl`}
                      >
                        <img
                          src={jogador.card_url || '/image_251a60.jpg'}
                          alt={jogador.nome}
                          className="w-full h-auto object-contain"
                        />
                      </div>
                      {isDiretor && (
                        <button
                          onClick={(e) => removerJogadorDaPosicao(indice, e)}
                          className="absolute -top-1 -right-1 bg-red-600 border-2 border-white text-white rounded-full w-6 h-6 flex items-center justify-center font-black text-[10px] shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700 z-30"
                        >
                          X
                        </button>
                      )}
                    </div>
                  ) : (
                    isDiretor && (
                      <div
                        className={`${
                          formatoCompacto
                            ? 'w-[52px] h-[72px] sm:w-[60px] sm:h-[84px]'
                            : 'w-[60px] h-[85px] sm:w-[70px] sm:h-[100px]'
                        } bg-black/40 border-2 border-dashed border-white/60 rounded-xl flex flex-col items-center justify-center backdrop-blur-sm hover:bg-white/20 hover:border-white transition-all shadow-lg`}
                      >
                        <span className="text-white/90 text-xl sm:text-2xl font-black mb-0.5 drop-shadow-md">+</span>
                        <span className="text-[8px] text-white/90 uppercase font-black tracking-widest text-center drop-shadow-md px-1">
                          {indice === 0 ? 'Goleiro' : 'Adicionar'}
                        </span>
                      </div>
                    )
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex-1 w-full flex flex-col justify-center">
          <div className="text-center mb-6">
            <h3 className="text-2xl sm:text-3xl font-black text-[#001f3f] tracking-tight">
              {tituloFoto}
            </h3>
          </div>
          <TopDestaquesGrid dados={dadosFoto} compactoParaFoto={true} />
        </div>
      </div>

      {/* MODAL DE ESCALAÇÃO */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[100] animate-fade-in">
          <div className="bg-white border border-gray-200 p-6 rounded-2xl w-full max-w-2xl shadow-2xl relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-full w-8 h-8 flex items-center justify-center font-bold transition-colors"
            >
              ✕
            </button>
            <h3 className="text-xl font-extrabold text-[#001f3f] mb-1">Escalar Jogador</h3>
            <p className="text-sm text-gray-500 mb-6">Escolha quem vai ocupar esta posição na seleção do mês.</p>

            <div className="max-h-[60vh] overflow-y-auto custom-scrollbar pr-2 grid grid-cols-2 sm:grid-cols-3 gap-4">
              {jogadoresSelecao.map(jog => {
                const jaEscalado = elencoRenderizado.some(e => e?.id === jog.id);
                return (
                  <button
                    key={jog.id}
                    disabled={jaEscalado}
                    onClick={() => selecionarJogadorParaPosicao(jog)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-xl border text-center transition-all ${
                      jaEscalado
                        ? 'opacity-40 border-gray-200 bg-gray-50 cursor-not-allowed grayscale'
                        : 'border-gray-200 bg-white hover:border-[#ea580c] hover:shadow-md hover:-translate-y-1'
                    }`}
                  >
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-gray-100 shadow-inner bg-gray-50 flex items-center justify-center">
                      <img
                        src={jog.card_url || '/image_251a60.jpg'}
                        alt={jog.nome}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex flex-col w-full">
                      <span className="font-extrabold text-gray-800 text-xs sm:text-sm leading-tight truncate w-full px-1">{jog.nome}</span>
                      <span className="text-[9px] sm:text-[10px] text-[#ea580c] uppercase tracking-widest font-bold mt-1">{jog.posicao}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* RENDERIZAÇÃO INVISÍVEL DOS 4 SLIDES 1080x1350 PARA INSTAGRAM */}
      <CarrosselInstagram
        ref={carrosselRef}
        elencoEscolhido={elencoRenderizado}
        layout={layout}
        dadosFoto={dadosFoto}
        tituloBadge={badgeTexto}
        nomeArquivoBase={`Baba_Mamao_${escolhaFoto}`}
        onStatusChange={setGerandoImagem}
      />
    </div>
  );
}