import { useState, useEffect, useMemo, useCallback } from 'react';

// Carrega automaticamente todas as imagens colocadas em src/assets/slides-champions/
const imagensGlob = import.meta.glob('../../assets/slides-champions/*.{png,jpg,jpeg,webp,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  import: 'default'
}) as Record<string, string>;

function sortearIndiceDiferente(total: number, excluir: number | number[]): number {
  if (total <= 1) return 0;
  const proibidos = new Set(Array.isArray(excluir) ? excluir : [excluir]);
  const candidatos: number[] = [];
  for (let i = 0; i < total; i++) {
    if (!proibidos.has(i)) candidatos.push(i);
  }
  const pool = candidatos.length > 0 ? candidatos : Array.from({ length: total }, (_, i) => i);
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function SlidesLateraisChampions() {
  const fotos = useMemo(() => Object.values(imagensGlob), []);

  const [indices, setIndices] = useState<{ esq: number; dir: number; mob: number }>(() => {
    const total = Object.values(imagensGlob).length;
    if (total === 0) return { esq: 0, dir: 0, mob: 0 };
    const esq = Math.floor(Math.random() * total);
    const dir = sortearIndiceDiferente(total, esq);
    const mob = Math.floor(Math.random() * total);
    return { esq, dir, mob };
  });

  const avancarSlidesAleatorios = useCallback(() => {
    setIndices((prev) => {
      const total = fotos.length;
      if (total <= 1) return prev;

      const proxMob = sortearIndiceDiferente(total, prev.mob);
      const proxEsq = sortearIndiceDiferente(total, [prev.esq, prev.dir]);
      const proxDir = sortearIndiceDiferente(total, [prev.esq, prev.dir, proxEsq]);

      return {
        esq: proxEsq,
        dir: proxDir,
        mob: proxMob
      };
    });
  }, [fotos.length]);

  useEffect(() => {
    if (fotos.length <= 1) return;
    const timer = setInterval(avancarSlidesAleatorios, 5000);
    return () => clearInterval(timer);
  }, [fotos.length, avancarSlidesAleatorios]);

  if (fotos.length === 0) return null;

  // Máscara suave que começa a esfumaçar cedo para não marcar borda lateral nem superior/inferior
  const estiloMascaraSuave = {
    WebkitMaskImage:
      'radial-gradient(circle at 50% 50%, #000 18%, rgba(0,0,0,0.55) 42%, rgba(0,0,0,0.15) 62%, transparent 78%)',
    maskImage:
      'radial-gradient(circle at 50% 50%, #000 18%, rgba(0,0,0,0.55) 42%, rgba(0,0,0,0.15) 62%, transparent 78%)'
  };

  const renderCamadaFoto = (src: string, keyPrefix: string, ativo: boolean, mobile = false) => (
    <img
      key={`${keyPrefix}-${src}`}
      src={src}
      alt=""
      className={`absolute inset-0 w-full h-full ${
        mobile ? 'object-contain' : 'object-cover'
      } transition-all duration-1000 ease-in-out ${
        ativo ? (mobile ? 'opacity-35 scale-100' : 'opacity-45 scale-100') : 'opacity-0 scale-105'
      }`}
      style={{
        filter: 'saturate(0.7) contrast(1.04) brightness(0.85)'
      }}
    />
  );

  // Vinheta azul-escura nas bordas para eliminar qualquer corte seco no fundo
  const renderOverlaysAzulados = () => (
    <>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(14, 116, 144, 0.14) 15%, rgba(6, 19, 41, 0.55) 52%, #030712 82%)'
        }}
      />
      <div className="absolute inset-0 bg-sky-500/10 mix-blend-color pointer-events-none" />
    </>
  );

  return (
    <>
      {/* SLIDE CENTRALIZADO NO SMARTPHONE / TABLET (< xl) - 1 FOTO ALEATÓRIA */}
      <div className="flex xl:hidden fixed inset-x-2 top-24 bottom-4 pointer-events-none z-0 items-center justify-center select-none">
        <div className="relative w-full max-w-lg h-[480px] max-h-[72vh]" style={estiloMascaraSuave}>
          {fotos.map((src, idx) => renderCamadaFoto(src, 'mob', idx === indices.mob, true))}
          {renderOverlaysAzulados()}
        </div>
      </div>

      {/* SLIDE LATERAL ESQUERDO NO DESKTOP (xl+) */}
      <div className="hidden xl:flex fixed left-2 2xl:left-6 top-1/2 -translate-y-1/2 w-[300px] 2xl:w-[380px] h-[600px] pointer-events-none z-0 items-center justify-center select-none">
        <div className="relative w-full h-full" style={estiloMascaraSuave}>
          {fotos.map((src, idx) => renderCamadaFoto(src, 'esq', idx === indices.esq, false))}
          {renderOverlaysAzulados()}
        </div>
      </div>

      {/* SLIDE LATERAL DIREITO NO DESKTOP (xl+) */}
      {fotos.length > 1 && (
        <div className="hidden xl:flex fixed right-2 2xl:right-6 top-1/2 -translate-y-1/2 w-[300px] 2xl:w-[380px] h-[600px] pointer-events-none z-0 items-center justify-center select-none">
          <div className="relative w-full h-full" style={estiloMascaraSuave}>
            {fotos.map((src, idx) => renderCamadaFoto(src, 'dir', idx === indices.dir, false))}
            {renderOverlaysAzulados()}
          </div>
        </div>
      )}
    </>
  );
}