interface AbaTimesJogadorProps {
  partidaAtual: any;
}

export default function AbaTimesJogador({ partidaAtual }: AbaTimesJogadorProps) {
  return (
    <div className="animate-fade-in">
      {!partidaAtual ? (
        <div className="bg-white p-10 rounded-2xl shadow-sm border border-gray-100 text-center">
          <div className="text-5xl mb-4 opacity-50">🛡️</div>
          <h2 className="text-xl font-bold text-gray-700 mb-2">Nenhum Jogo Marcado</h2>
          <p className="text-gray-500">Aguarde a abertura de um novo baba para ver as equipes.</p>
        </div>
      ) : partidaAtual.times_sorteados ? (
        <div>
          <h2 className="text-2xl font-extrabold text-gray-800 mb-6">🛡️ Equipes para o Jogo</h2>
          {JSON.parse(partidaAtual.times_sorteados).goleiros_fixos && (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded-xl mb-6 shadow-sm flex items-center gap-3">
              <span className="text-2xl">🧤</span>
              <div>
                <p className="font-bold text-sm uppercase tracking-wider">Goleiros Fixos da Rodada</p>
                <p className="font-medium">{JSON.parse(partidaAtual.times_sorteados).lista_goleiros.map((g: any) => g.nome).join(', ')}</p>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.entries(JSON.parse(partidaAtual.times_sorteados).times).map(([nomeTime, elenco]: any) => (
              <div key={nomeTime} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="bg-[#001f3f] text-white p-4 text-center"><h3 className="text-xl font-black uppercase tracking-widest">{nomeTime}</h3></div>
                <div className="p-5">
                  {elenco.Goleiros.length > 0 && (
                    <div className="mb-4 pb-3 border-b border-gray-100"><p className="text-xs text-gray-400 font-bold uppercase mb-1">Goleiro</p><p className="font-bold text-gray-800 flex items-center gap-2">🧤 {elenco.Goleiros[0].nome}</p></div>
                  )}
                  <div className="mb-4">
                    <p className="text-xs text-gray-400 font-bold uppercase mb-2">Titulares</p>
                    <ul className="space-y-2">
                      {elenco.Titulares.map((t: any) => (
                        <li key={t.id_presenca} className="flex justify-between items-center bg-gray-50 px-3 py-2 rounded-lg">
                          <span className="font-bold text-gray-700">{t.nome}</span>
                          <span className="text-xs font-medium text-gray-500 flex items-center gap-1">
                            {t.posicao_escalada || t.posicao} {(t.posicao_escalada && t.posicao_escalada !== t.posicao) && (<span className="text-[9px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded uppercase font-bold" title="Improvisado na Secundária">🔄 Improv.</span>)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {elenco.Reservas.length > 0 && (
                    <div>
                      <p className="text-xs text-orange-500 font-bold uppercase mb-2">Reservas</p>
                      <ul className="space-y-2">{elenco.Reservas.map((r: any) => <li key={r.id_presenca} className="flex items-center gap-2 text-sm text-gray-600 px-2"><span>🔄</span> <span className="font-medium">{r.nome}</span></li>)}</ul>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white p-10 rounded-2xl shadow-sm border border-gray-100 text-center">
          <div className="text-5xl mb-4 opacity-50">⏳</div>
          <h2 className="text-xl font-bold text-gray-700 mb-2">Sorteio Pendente</h2>
          <p className="text-gray-500">A diretoria ainda não oficializou as equipes. Volte mais tarde!</p>
        </div>
      )}
    </div>
  );
}