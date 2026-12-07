import Tilt from 'react-parallax-tilt';

interface CraqueCardProps {
  nome: string;
  cardUrl: string; // URL que virá do Supabase
}

export default function CraqueCard({ nome, cardUrl }: CraqueCardProps) {
  // Cria um array com 15 espaços para gerar as partículas
  const particulas = Array.from({ length: 15 });

  return (
    <div className="relative flex flex-col items-center justify-center p-6 bg-[#0B192C] rounded-xl shadow-lg w-full max-w-[380px] shrink-0 overflow-hidden">
      {/* MÁGICA DAS PARTÍCULAS NO FUNDO */}
      {particulas.map((_, i) => {
        // Gerando posições, tamanhos e durações aleatórias
        const left = `${Math.random() * 100}%`;
        const size = `${Math.random() * 5 + 2}px`;
        const duration = `${Math.random() * 3 + 2}s`;
        const delay = `${Math.random() * 2}s`;

        return (
          <div
            key={i}
            className="particle"
            style={{
              left: left,
              bottom: '-10px',
              width: size,
              height: size,
              animationDuration: duration,
              animationDelay: delay,
            }}
          />
        );
      })}

      {/* Título Superior */}
      <span className="text-orange-500 font-bold text-xs tracking-widest mb-4 uppercase z-10">
        Craque da Rodada
      </span>

      {/* Efeito Tilt 3D com a Carta */}
      <Tilt
        tiltMaxAngleX={15}
        tiltMaxAngleY={15}
        perspective={1000}
        scale={1.05}
        transitionSpeed={1500}
        className="relative group cursor-pointer z-10"
      >
        {/* Glow dinâmico atrás da carta */}
        <div className="absolute inset-0 bg-orange-500/30 blur-2xl z-0 rounded-full animate-pulse transition-all duration-700 group-hover:bg-orange-400/50" />

        {/* Imagem da carta */}
        <img
          src={cardUrl}
          alt={`Carta do craque ${nome}`}
          className="w-125 h-auto rounded-lg shadow-2xl z-10 relative"
        />

        {/* Efeito de brilho (Shine) interativo */}
        <div className="absolute inset-0 z-20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none overflow-hidden">
          <div className="absolute top-0 left-[-100%] w-[50%] h-[200%] bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-[-25deg] group-hover:animate-[shine_1.5s_ease-in-out_infinite]" />
        </div>
      </Tilt>

      {/* Nome do Jogador */}
      <h2 className="text-white font-extrabold text-xl mt-6 text-center uppercase tracking-wide z-10">
        {nome}
      </h2>
    </div>
  );
}