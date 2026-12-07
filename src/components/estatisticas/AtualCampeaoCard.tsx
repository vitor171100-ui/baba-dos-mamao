import CraqueCard from '../CraqueCard';

interface AtualCampeaoCardProps {
  ultimoCampeao: any;
  craqueData: { nome: string; cardUrl: string } | null;
}

export default function AtualCampeaoCard({ ultimoCampeao, craqueData }: AtualCampeaoCardProps) {
  return (
    <div className="bg-gradient-to-br from-orange-500 to-orange-700 rounded-2xl p-6 md:p-8 shadow-lg text-white mb-8 relative overflow-hidden flex flex-col md:flex-row justify-between gap-6">
      <div className="relative z-10 flex-1">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-3xl">👑</span>
          <h3 className="text-xl font-bold text-orange-100 uppercase tracking-wider">Atual Campeão</h3>
        </div>
        {ultimoCampeao ? (
          <>
            <p className="text-orange-200 text-sm mb-4 font-medium">
              Data da Glória: <span className="text-white">{ultimoCampeao.data_partida}</span>
            </p>
            <h4 className="text-3xl md:text-4xl font-black mb-3">🛡️ {ultimoCampeao.time_campeao}</h4>
            <div className="bg-black/20 rounded-xl p-4 inline-block mt-2">
              <p className="text-sm font-medium leading-relaxed">
                {(() => {
                  try {
                    const dados = JSON.parse(ultimoCampeao.times_sorteados);
                    const elenco = dados.times[ultimoCampeao.time_campeao];
                    const nomes = [...elenco.Goleiros, ...elenco.Titulares, ...elenco.Reservas].map((j: any) => j.nome);
                    if (dados.goleiros_fixos) nomes.push(...dados.lista_goleiros.map((g: any) => g.nome));
                    return nomes.join(' • ');
                  } catch {
                    return 'Elenco indisponível';
                  }
                })()}
              </p>
            </div>
          </>
        ) : (
          <p className="text-orange-100">Nenhum campeão registrado ainda.</p>
        )}
      </div>

      {craqueData && <CraqueCard nome={craqueData.nome} cardUrl={craqueData.cardUrl} />}

      <div className="absolute -right-10 -bottom-10 opacity-10 text-[150px] pointer-events-none transform -rotate-12">🏆</div>
    </div>
  );
}