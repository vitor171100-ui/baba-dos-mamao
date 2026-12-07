import { forwardRef } from 'react';

interface StatsGrupo {
  topGols: any[];
  topAssistencias: any[];
  topBalizaZero: any[];
}

interface CardExportacaoInstagramProps {
  elencoEscolhido: any[];
  layout: { top: string; left: string; transform: string }[];
  dadosFoto: StatsGrupo;
  tituloFoto: string;
}

const CardExportacaoInstagram = forwardRef<HTMLDivElement, CardExportacaoInstagramProps>(
  ({ elencoEscolhido, layout, dadosFoto, tituloFoto }, ref) => {
    const renderRanking = (
      titulo: string,
      lista: any[],
      campo: 'gols' | 'assistencias' | 'baliza_zero',
      vazioTexto: string
    ) => (
      <div className="bg-white p-5 rounded-2xl border-2 border-gray-200 shadow-sm flex flex-col justify-between h-full">
        <div>
          <h4 className="text-lg font-black text-[#001f3f] mb-3 pb-2 border-b-2 border-gray-100 uppercase tracking-wide">
            {titulo}
          </h4>
          <div className="space-y-2.5">
            {lista.length > 0 ? (
              lista.map((j: any, i: number) => (
                <div key={i} className="flex justify-between items-center text-sm">
                  <span className="text-gray-800 font-bold truncate pr-2">
                    <span
                      className={`inline-block w-6 font-black ${
                        i === 0
                          ? 'text-yellow-500'
                          : i === 1
                          ? 'text-gray-400'
                          : i === 2
                          ? 'text-amber-700'
                          : 'text-gray-300'
                      }`}
                    >
                      {i + 1}º
                    </span>
                    {j.nome}
                  </span>
                  <span className="bg-gray-100 text-[#001f3f] font-black px-2.5 py-0.5 rounded-lg border border-gray-200 shrink-0">
                    {j[campo]}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-gray-400 text-xs italic">{vazioTexto}</p>
            )}
          </div>
        </div>
      </div>
    );

    return (
      <div
        ref={ref}
        style={{ width: '1080px', height: '1350px' }}
        className="bg-[#f8fafc] flex flex-col justify-between overflow-hidden select-none"
      >
        {/* TOPO: CABEÇALHO */}
        <div className="bg-[#001f3f] px-10 py-6 flex items-center justify-between border-b-8 border-[#ea580c]">
          <div>
            <p className="text-orange-400 text-sm font-black uppercase tracking-[0.25em]">
              Baba dos Mamão
            </p>
            <h1 className="text-4xl font-black text-white uppercase tracking-wider mt-1">
              🏆 Seleção do Mês
            </h1>
          </div>
          <div className="text-right">
            <span className="inline-block bg-[#ea580c] text-white text-lg font-black uppercase tracking-wide px-5 py-2.5 rounded-xl shadow-md">
              {tituloFoto}
            </span>
          </div>
        </div>

        {/* CENTRO: CAMPINHO VERTICAL */}
        <div className="flex-1 flex items-center justify-center py-5">
          <div
            style={{ width: '610px', height: '770px' }}
            className="relative bg-[#1b6b33] rounded-2xl overflow-hidden shadow-2xl border-[6px] border-[#001f3f]"
          >
            {/* LINHAS DO CAMPO */}
            <div className="absolute inset-0 opacity-40 pointer-events-none">
              <div className="absolute top-1/2 left-0 w-full h-[3px] bg-white -translate-y-1/2"></div>
              <div className="absolute top-1/2 left-1/2 w-44 h-44 rounded-full border-[3px] border-white -translate-x-1/2 -translate-y-1/2"></div>
              <div className="absolute bottom-0 left-1/2 w-72 h-32 border-[3px] border-b-0 border-white -translate-x-1/2"></div>
              <div className="absolute top-0 left-1/2 w-72 h-32 border-[3px] border-t-0 border-white -translate-x-1/2"></div>
            </div>

            {/* CARTAS DOS JOGADORES */}
            {layout.map((styleObj, indice) => {
              const jogador = elencoEscolhido[indice];
              if (!jogador) return null;

              return (
                <div
                  key={indice}
                  className="absolute flex flex-col items-center justify-center"
                  style={{ ...styleObj, zIndex: 20 }}
                >
                  <div style={{ width: '155px' }} className="drop-shadow-2xl">
                    <img
                      src={jogador.card_url || '/image_251a60.jpg'}
                      alt={jogador.nome}
                      className="w-full h-auto object-contain"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* BASE: 3 RANKINGS LADO A LADO */}
        <div className="px-8 pb-8 pt-2">
          <div className="grid grid-cols-3 gap-5">
            {renderRanking('⚽ Artilheiros', dadosFoto.topGols, 'gols', 'Nenhum gol registrado.')}
            {renderRanking('👟 Assistências', dadosFoto.topAssistencias, 'assistencias', 'Nenhuma assistência.')}
            {renderRanking('🧱 Baliza Zero', dadosFoto.topBalizaZero, 'baliza_zero', 'Nenhuma baliza zero.')}
          </div>
        </div>
      </div>
    );
  }
);

CardExportacaoInstagram.displayName = 'CardExportacaoInstagram';

export default CardExportacaoInstagram;