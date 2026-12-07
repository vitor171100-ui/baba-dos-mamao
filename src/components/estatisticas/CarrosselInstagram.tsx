import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { toPng } from 'html-to-image';

export interface CarrosselExportHandle {
  baixarTodos: () => Promise<void>;
  baixarSlide: (indice: number) => Promise<void>;
}

interface StatsGrupo {
  topGols: any[];
  topAssistencias: any[];
  topBalizaZero: any[];
}

interface CarrosselInstagramProps {
  elencoEscolhido: any[];
  layout: { top: string; left: string; transform: string }[];
  dadosFoto: StatsGrupo;
  tituloBadge: string;
  nomeArquivoBase: string;
  onStatusChange?: (gerando: boolean) => void;
}

const SLIDE_NOMES = [
  '01_Selecao_do_Mes',
  '02_Artilheiros',
  '03_Assistencias',
  '04_Baliza_Zero'
];

// Converte para Base64 quando possível; se falhar (ex.: CORS), retorna a URL original para tentar carregar direto na <img>
async function resolverImagemParaCanvas(url?: string | null): Promise<string> {
  const alvo = (url || '').trim();
  if (!alvo) return '';

  try {
    const resp = await fetch(alvo, { mode: 'cors', cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const blob = await resp.blob();
    if (!blob.type.startsWith('image/')) return alvo;

    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = typeof reader.result === 'string' ? reader.result : '';
        resolve(res.startsWith('data:image/') ? res : alvo);
      };
      reader.onerror = () => resolve(alvo);
      reader.readAsDataURL(blob);
    });
  } catch {
    return alvo;
  }
}

function SlideMoldura({
  badgeTexto,
  escudoSrc,
  children
}: {
  badgeTexto: string;
  escudoSrc: string;
  children: React.ReactNode;
}) {
  const [escudoFalhou, setEscudoFalhou] = useState(false);

  return (
    <div
      style={{
        width: '1080px',
        height: '1350px',
        backgroundColor: '#111111',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}
      className="relative flex flex-col justify-between overflow-hidden select-none text-white"
    >
      {/* CABEÇALHO SUPERIOR */}
      <div
        style={{ borderBottom: '4px solid #d4af37' }}
        className="px-9 pt-8 pb-6 bg-[#18181b] flex items-center justify-between gap-6"
      >
        <div className="flex items-center gap-5">
          {escudoSrc && !escudoFalhou && (
            <img
              src={escudoSrc}
              alt="Baba dos Mamão"
              crossOrigin="anonymous"
              onError={() => setEscudoFalhou(true)}
              style={{ width: '92px', height: '92px' }}
              className="object-contain shrink-0"
            />
          )}
          <div>
            <p className="text-[#eab308] text-sm font-black uppercase tracking-[0.22em]">
              Baba dos Mamão
            </p>
            <h2 className="text-4xl font-black italic uppercase tracking-wider text-white leading-none mt-1">
              Seleção do Mês
            </h2>
          </div>
        </div>

        <div
          style={{ backgroundColor: '#eab308', color: '#111111' }}
          className="px-5 py-2.5 rounded-full font-black text-base uppercase tracking-wider shrink-0 shadow-md"
        >
          {badgeTexto}
        </div>
      </div>

      {/* CONTEÚDO CENTRAL DO SLIDE */}
      <div className="flex-1 flex flex-col justify-center items-center px-9 py-6">
        {children}
      </div>

      {/* RODAPÉ COM INDICADOR DE DESLIZE */}
      <div className="px-9 pb-7 pt-2 flex items-center justify-between text-xs font-extrabold uppercase tracking-[0.2em] text-zinc-400">
        <span>Baba dos Mamão • Oficial</span>
        <span className="text-[#eab308] font-black">Deslize →</span>
      </div>
    </div>
  );
}

function SlideRankingDestaque({
  tituloRanking,
  icone,
  lista,
  campoValor,
  badgeTexto,
  textoVazio,
  escudoSrc,
  cardLiderSrc
}: {
  tituloRanking: string;
  icone: string;
  lista: any[];
  campoValor: 'gols' | 'assistencias' | 'baliza_zero';
  badgeTexto: string;
  textoVazio: string;
  escudoSrc: string;
  cardLiderSrc: string;
}) {
  const [cardFalhou, setCardFalhou] = useState(false);
  const lider = lista && lista.length > 0 ? lista[0] : null;
  const mostrarCard = Boolean(lider && cardLiderSrc && !cardFalhou);

  return (
    <SlideMoldura badgeTexto={badgeTexto} escudoSrc={escudoSrc}>
      <div className="w-full max-w-[860px] flex flex-col items-center">
        {/* CARTINHA DO 1º COLOCADO EM DESTAQUE ACIMA DO RANKING (SEM REPETIR TEXTO SE FALHAR) */}
        {mostrarCard && (
          <div
            style={{ width: '505px', marginBottom: '-38px', zIndex: 20 }}
            className="relative drop-shadow-2xl"
          >
            <img
              src={cardLiderSrc}
              alt={lider.nome || tituloRanking}
              crossOrigin="anonymous"
              onError={() => setCardFalhou(true)}
              className="w-full h-auto object-contain"
            />
          </div>
        )}

        {/* CAIXA DO RANKING */}
        <div
          style={{ border: '2px solid #eab308', backgroundColor: '#18181b' }}
          className={`w-full rounded-3xl overflow-hidden shadow-2xl ${
            mostrarCard ? 'pt-11' : 'pt-6'
          }`}
        >
          <div
            style={{ backgroundColor: '#eab308', color: '#111111' }}
            className="mx-6 mb-5 py-3 px-6 rounded-xl flex items-center justify-center gap-3 font-black text-2xl uppercase tracking-wider"
          >
            <span>{icone}</span>
            <span>{tituloRanking}</span>
          </div>

          <div className="px-7 pb-7 space-y-3">
            {lista && lista.length > 0 ? (
              lista.slice(0, 5).map((jogador: any, idx: number) => (
                <div
                  key={idx}
                  style={{ backgroundColor: '#27272a', borderColor: '#3f3f46' }}
                  className="flex items-center justify-between px-5 py-3.5 rounded-xl border"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span
                      className={`text-xl font-black w-9 shrink-0 ${
                        idx === 0
                          ? 'text-[#eab308]'
                          : idx === 1
                          ? 'text-zinc-300'
                          : idx === 2
                          ? 'text-amber-600'
                          : 'text-zinc-500'
                      }`}
                    >
                      {idx + 1}º
                    </span>
                    <span className="text-xl font-extrabold uppercase tracking-wide text-white truncate">
                      {jogador?.nome || 'Jogador'}
                    </span>
                  </div>

                  <span
                    style={{ backgroundColor: '#eab308', color: '#111111' }}
                    className="text-xl font-black px-4 py-1 rounded-lg shrink-0 ml-3"
                  >
                    {jogador?.[campoValor] ?? 0}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-center text-zinc-400 italic py-6 text-base">{textoVazio}</p>
            )}
          </div>
        </div>
      </div>
    </SlideMoldura>
  );
}

const CarrosselInstagram = forwardRef<CarrosselExportHandle, CarrosselInstagramProps>(
  ({ elencoEscolhido, layout, dadosFoto, tituloBadge, nomeArquivoBase, onStatusChange }, ref) => {
    const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
    const [imagensProntas, setImagensProntas] = useState<{
      escudo: string;
      elenco: string[];
      liderGols: string;
      liderAssistencias: string;
      liderBaliza: string;
    }>({
      escudo: '/logo.png',
      elenco: [],
      liderGols: '',
      liderAssistencias: '',
      liderBaliza: ''
    });

    const prepararImagens = async () => {
      const [escudo, liderGols, liderAssistencias, liderBaliza, ...elenco] = await Promise.all([
        resolverImagemParaCanvas('/logo.png'),
        resolverImagemParaCanvas(dadosFoto?.topGols?.[0]?.card_url),
        resolverImagemParaCanvas(dadosFoto?.topAssistencias?.[0]?.card_url),
        resolverImagemParaCanvas(dadosFoto?.topBalizaZero?.[0]?.card_url),
        ...elencoEscolhido.map((j) => (j ? resolverImagemParaCanvas(j.card_url) : Promise.resolve('')))
      ]);

      setImagensProntas({
        escudo,
        elenco,
        liderGols,
        liderAssistencias,
        liderBaliza
      });

      await new Promise((resolve) => setTimeout(resolve, 180));
    };

    const capturarSlide = async (indice: number) => {
      const alvo = slideRefs.current[indice];
      if (!alvo) {
        throw new Error(`Slide ${indice + 1} não encontrado.`);
      }

      const dataUrl = await toPng(alvo, {
        cacheBust: false,
        pixelRatio: 1,
        width: 1080,
        height: 1350,
        backgroundColor: '#111111',
        skipAutoScale: true
      });

      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `${nomeArquivoBase}_${SLIDE_NOMES[indice] || `Slide_${indice + 1}`}.png`;
      link.click();
    };

    useImperativeHandle(ref, () => ({
      baixarSlide: async (indice: number) => {
        try {
          onStatusChange?.(true);
          await prepararImagens();
          await capturarSlide(indice);
        } catch (err) {
          console.error(`Falha ao gerar slide ${indice + 1}:`, err);
          throw err;
        } finally {
          onStatusChange?.(false);
        }
      },
      baixarTodos: async () => {
        try {
          onStatusChange?.(true);
          await prepararImagens();
          for (let i = 0; i < 4; i++) {
            await capturarSlide(i);
            await new Promise((resolve) => setTimeout(resolve, 250));
          }
        } catch (err) {
          console.error('Falha ao gerar carrossel completo:', err);
          throw err;
        } finally {
          onStatusChange?.(false);
        }
      }
    }));

    return (
      <div
        style={{
          position: 'fixed',
          left: '-12000px',
          top: 0,
          pointerEvents: 'none',
          zIndex: -1
        }}
      >
        {/* SLIDE 1: SELEÇÃO DO MÊS (CAMPINHO) */}
        <div
          ref={(el) => {
            slideRefs.current[0] = el;
          }}
        >
          <SlideMoldura badgeTexto={tituloBadge} escudoSrc={imagensProntas.escudo}>
            <div
              style={{ width: '640px', height: '810px', border: '4px solid #eab308' }}
              className="relative bg-[#1b6b33] rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="absolute inset-0 opacity-40 pointer-events-none">
                <div className="absolute top-1/2 left-0 w-full h-[3px] bg-white -translate-y-1/2"></div>
                <div className="absolute top-1/2 left-1/2 w-48 h-48 rounded-full border-[3px] border-white -translate-x-1/2 -translate-y-1/2"></div>
                <div className="absolute bottom-0 left-1/2 w-80 h-36 border-[3px] border-b-0 border-white -translate-x-1/2"></div>
                <div className="absolute top-0 left-1/2 w-80 h-36 border-[3px] border-t-0 border-white -translate-x-1/2"></div>
              </div>

              {layout.map((styleObj, indice) => {
                const jogador = elencoEscolhido[indice];
                const cardSrc = imagensProntas.elenco[indice] || jogador?.card_url || '';
                if (!jogador || !cardSrc) return null;

                return (
                  <div
                    key={indice}
                    className="absolute flex flex-col items-center justify-center"
                    style={{ ...styleObj, zIndex: 20 }}
                  >
                    <div style={{ width: '245px' }} className="drop-shadow-2xl">
                      <img
                        src={cardSrc}
                        alt={jogador.nome}
                        crossOrigin="anonymous"
                        className="w-full h-auto object-contain"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </SlideMoldura>
        </div>

        {/* SLIDE 2: ARTILHEIROS */}
        <div
          ref={(el) => {
            slideRefs.current[1] = el;
          }}
        >
          <SlideRankingDestaque
            key={`gols-${imagensProntas.liderGols}`}
            tituloRanking="Artilheiros"
            icone="⚽"
            lista={dadosFoto?.topGols || []}
            campoValor="gols"
            badgeTexto={tituloBadge}
            textoVazio="Nenhum gol registrado no período."
            escudoSrc={imagensProntas.escudo}
            cardLiderSrc={imagensProntas.liderGols}
          />
        </div>

        {/* SLIDE 3: ASSISTÊNCIAS */}
        <div
          ref={(el) => {
            slideRefs.current[2] = el;
          }}
        >
          <SlideRankingDestaque
            key={`assist-${imagensProntas.liderAssistencias}`}
            tituloRanking="Assistências"
            icone="👟"
            lista={dadosFoto?.topAssistencias || []}
            campoValor="assistencias"
            badgeTexto={tituloBadge}
            textoVazio="Nenhuma assistência registrada no período."
            escudoSrc={imagensProntas.escudo}
            cardLiderSrc={imagensProntas.liderAssistencias}
          />
        </div>

        {/* SLIDE 4: BALIZA ZERO */}
        <div
          ref={(el) => {
            slideRefs.current[3] = el;
          }}
        >
          <SlideRankingDestaque
            key={`baliza-${imagensProntas.liderBaliza}`}
            tituloRanking="Baliza Zero"
            icone="🧱"
            lista={dadosFoto?.topBalizaZero || []}
            campoValor="baliza_zero"
            badgeTexto={tituloBadge}
            textoVazio="Nenhuma baliza zero registrada no período."
            escudoSrc={imagensProntas.escudo}
            cardLiderSrc={imagensProntas.liderBaliza}
          />
        </div>
      </div>
    );
  }
);

CarrosselInstagram.displayName = 'CarrosselInstagram';

export default CarrosselInstagram;