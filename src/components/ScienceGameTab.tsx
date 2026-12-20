import React, { useEffect, useRef, useState } from 'react';
import { Gamepad2, RotateCcw } from 'lucide-react';

interface ScienceGameTabProps {
  dark: boolean;
}

const GAME_URL = `${import.meta.env.BASE_URL}reino-de-la-ciencia.html`;

export const ScienceGameTab: React.FC<ScienceGameTabProps> = ({ dark }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const syncTheme = () => {
    try {
      const doc = iframeRef.current?.contentDocument;
      if (doc?.documentElement) {
        doc.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
      }
    } catch {
      // ignore if cross-origin
    }
  };

  useEffect(() => {
    syncTheme();
  }, [dark, reloadKey]);

  return (
    <section
      aria-label="Juego Reino de la Ciencia"
      className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] overflow-hidden shadow-sm"
    >
      <div className="h-1 bg-gradient-to-r from-[#00A859] via-emerald-400 to-[#F59E0B]" />
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/15 text-[#00A859] dark:text-emerald-400 shrink-0">
            <Gamepad2 className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
              Reino de la Ciencia
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Combina elementos, aprende enlaces iónicos y covalentes y haz crecer tu aldea científica.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#172133] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#00A859] hover:text-[#00A859] dark:hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reiniciar partida
        </button>
      </div>

      <div className="bg-[#f4f1ea] dark:bg-[#14181c] flex justify-center">
        <iframe
          key={reloadKey}
          ref={iframeRef}
          src={GAME_URL}
          title="Reino de la Ciencia"
          onLoad={syncTheme}
          className="w-full max-w-[640px] h-[78vh] min-h-[640px] max-h-[960px] border-0 bg-transparent"
          sandbox="allow-scripts allow-same-origin allow-modals"
        />
      </div>
    </section>
  );
};
