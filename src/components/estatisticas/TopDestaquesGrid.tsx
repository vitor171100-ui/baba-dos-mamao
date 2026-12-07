interface StatsGrupo {
  topGols: any[];
  topAssistencias: any[];
  topBalizaZero: any[];
}

interface TopDestaquesGridProps {
  dados: StatsGrupo;
  compactoParaFoto?: boolean;
}

export default function TopDestaquesGrid({ dados, compactoParaFoto = false }: TopDestaquesGridProps) {
  if (compactoParaFoto) {
    return (
      <div className="w-full flex flex-col justify-center">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200">
            <h4 className="text-sm font-extrabold text-gray-800 mb-3 pb-2 border-b border-gray-100 flex items-center gap-2">
              ⚽ Artilheiros
            </h4>
            <div className="space-y-2">
              {dados.topGols.length > 0 ? (
                dados.topGols.map((j: any, i: number) => (
                  <div key={i} className="flex justify-between items-center text-xs">
                    <span className="text-gray-700 font-semibold truncate pr-2">
                      <span className={`inline-block w-5 font-black ${i === 0 ? 'text-yellow-500' : i === 1 ? 'text-gray-400' : i === 2 ? 'text-amber-700' : 'text-gray-300'}`}>
                        {i + 1}º
                      </span>
                      {j.nome}
                    </span>
                    <span className="bg-gray-50 text-gray-800 font-black px-2.5 py-0.5 rounded-md border border-gray-100">
                      {j.gols}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-gray-400 text-xs italic">Nenhum gol registrado.</p>
              )}
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200">
            <h4 className="text-sm font-extrabold text-gray-800 mb-3 pb-2 border-b border-gray-100 flex items-center gap-2">
              👟 Assistências
            </h4>
            <div className="space-y-2">
              {dados.topAssistencias.length > 0 ? (
                dados.topAssistencias.map((j: any, i: number) => (
                  <div key={i} className="flex justify-between items-center text-xs">
                    <span className="text-gray-700 font-semibold truncate pr-2">
                      <span className={`inline-block w-5 font-black ${i === 0 ? 'text-yellow-500' : i === 1 ? 'text-gray-400' : i === 2 ? 'text-amber-700' : 'text-gray-300'}`}>
                        {i + 1}º
                      </span>
                      {j.nome}
                    </span>
                    <span className="bg-gray-50 text-gray-800 font-black px-2.5 py-0.5 rounded-md border border-gray-100">
                      {j.assistencias}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-gray-400 text-xs italic">Nenhuma assistência.</p>
              )}
            </div>
          </div>
        </div>

        <div className="w-full sm:w-[65%] mx-auto">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200">
            <h4 className="text-sm font-extrabold text-gray-800 mb-3 pb-2 border-b border-gray-100 flex items-center gap-2">
              🧱 Baliza Zero
            </h4>
            <div className="space-y-2">
              {dados.topBalizaZero.length > 0 ? (
                dados.topBalizaZero.map((j: any, i: number) => (
                  <div key={i} className="flex justify-between items-center text-xs">
                    <span className="text-gray-700 font-semibold truncate pr-2">
                      <span className={`inline-block w-5 font-black ${i === 0 ? 'text-yellow-500' : i === 1 ? 'text-gray-400' : i === 2 ? 'text-amber-700' : 'text-gray-300'}`}>
                        {i + 1}º
                      </span>
                      {j.nome}
                    </span>
                    <span className="bg-gray-50 text-gray-800 font-black px-2.5 py-0.5 rounded-md border border-gray-100">
                      {j.baliza_zero}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-gray-400 text-xs italic">Nenhuma baliza zero.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h4 className="text-lg font-bold text-gray-800 mb-4 pb-3 border-b border-gray-100 flex items-center gap-2">⚽ Artilheiros</h4>
        <div className="space-y-3">
          {dados.topGols.length > 0 ? (
            dados.topGols.map((j: any, i: number) => (
              <div key={i} className="flex justify-between items-center group">
                <span className="text-gray-600 font-medium group-hover:text-orange-600 transition-colors">
                  <span className={`inline-block w-6 font-bold ${i === 0 ? 'text-yellow-500' : i === 1 ? 'text-gray-400' : i === 2 ? 'text-amber-700' : 'text-gray-300'}`}>{i + 1}º</span> {j.nome}
                </span>
                <span className="bg-gray-50 text-gray-800 font-bold px-3 py-1 rounded-lg text-sm border border-gray-100">{j.gols}</span>
              </div>
            ))
          ) : (
            <p className="text-gray-400 text-sm italic">Nenhum gol registrado.</p>
          )}
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h4 className="text-lg font-bold text-gray-800 mb-4 pb-3 border-b border-gray-100 flex items-center gap-2">👟 Assistências</h4>
        <div className="space-y-3">
          {dados.topAssistencias.length > 0 ? (
            dados.topAssistencias.map((j: any, i: number) => (
              <div key={i} className="flex justify-between items-center group">
                <span className="text-gray-600 font-medium group-hover:text-orange-600 transition-colors">
                  <span className={`inline-block w-6 font-bold ${i === 0 ? 'text-yellow-500' : i === 1 ? 'text-gray-400' : i === 2 ? 'text-amber-700' : 'text-gray-300'}`}>{i + 1}º</span> {j.nome}
                </span>
                <span className="bg-gray-50 text-gray-800 font-bold px-3 py-1 rounded-lg text-sm border border-gray-100">{j.assistencias}</span>
              </div>
            ))
          ) : (
            <p className="text-gray-400 text-sm italic">Nenhuma assistência registrada.</p>
          )}
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h4 className="text-lg font-bold text-gray-800 mb-4 pb-3 border-b border-gray-100 flex items-center gap-2">🧱 Baliza Zero</h4>
        <div className="space-y-3">
          {dados.topBalizaZero.length > 0 ? (
            dados.topBalizaZero.map((j: any, i: number) => (
              <div key={i} className="flex justify-between items-center group">
                <span className="text-gray-600 font-medium group-hover:text-orange-600 transition-colors">
                  <span className={`inline-block w-6 font-bold ${i === 0 ? 'text-yellow-500' : i === 1 ? 'text-gray-400' : i === 2 ? 'text-amber-700' : 'text-gray-300'}`}>{i + 1}º</span> {j.nome}
                </span>
                <span className="bg-gray-50 text-gray-800 font-bold px-3 py-1 rounded-lg text-sm border border-gray-100">{j.baliza_zero}</span>
              </div>
            ))
          ) : (
            <p className="text-gray-400 text-sm italic">Nenhuma baliza zero registrada.</p>
          )}
        </div>
      </div>
    </div>
  );
}