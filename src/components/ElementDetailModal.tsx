import React, { useEffect } from 'react';
import { BookOpen, ArrowRight, X, Thermometer } from 'lucide-react';
import type { ChemicalElement, MatterState } from '../types';
import {
  CATEGORY_LABELS,
  formatTempPair,
  getMatterState,
  kelvinToCelsius,
} from '../data/elements';

interface ElementDetailModalProps {
  element: ChemicalElement;
  currentTempK: number;
  onClose: () => void;
  onFilterCommunityByElement: (symbol: string) => void;
}

const STATE_META: Record<MatterState, { label: string; short: string; className: string }> = {
  solido: {
    label: 'Sólido',
    short: 'S',
    className:
      'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-600',
  },
  liquido: {
    label: 'Líquido',
    short: 'L',
    className:
      'bg-sky-100 dark:bg-sky-900/60 text-sky-900 dark:text-sky-100 border-sky-400 dark:border-sky-600',
  },
  gas: {
    label: 'Gas',
    short: 'G',
    className:
      'bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-100 border-amber-400 dark:border-amber-600',
  },
  desconocido: {
    label: 'Sin dato',
    short: '?',
    className:
      'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-dashed border-slate-300 dark:border-slate-700',
  },
};

export const ElementDetailModal: React.FC<ElementDetailModalProps> = ({
  element,
  currentTempK,
  onClose,
  onFilterCommunityByElement,
}) => {
  const state = getMatterState(element, currentTempK);
  const stateMeta = STATE_META[state];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const meltPct = element.meltingK !== null ? Math.min(100, (element.meltingK / 6000) * 100) : null;
  const boilPct = element.boilingK !== null ? Math.min(100, (element.boilingK / 6000) * 100) : null;
  const curPct = Math.min(100, Math.max(0, (currentTempK / 6000) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="element-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className={`w-16 h-16 shrink-0 rounded-xl border flex flex-col items-center justify-center ${stateMeta.className}`}
            >
              <span className="text-[10px] font-mono tabular-nums opacity-75 leading-none">
                {element.z}
              </span>
              <span className="text-2xl font-display font-bold leading-tight">
                {element.symbol}
              </span>
              <span className="text-[10px] font-mono leading-none opacity-80">
                {stateMeta.short}
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{CATEGORY_LABELS[element.category]}</span>
                {element.isChemEngKey && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      Clave en Ingeniería Química
                    </span>
                  </>
                )}
              </div>
              <h2
                id="element-modal-title"
                className="text-2xl font-display font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5"
              >
                {element.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300 mt-1 font-mono tabular-nums">
                <span>{element.mass.toFixed(element.mass % 1 === 0 ? 0 : 3)} g/mol</span>
                <span aria-hidden="true">·</span>
                <span>
                  Estado a {currentTempK} K ({kelvinToCelsius(currentTempK).toFixed(0)} °C):{' '}
                  <strong className="font-sans font-semibold">{stateMeta.label}</strong>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha técnica"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Technical Properties Grid */}
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Configuración electrónica</dt>
              <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100 text-xs sm:text-sm break-words">
                {element.electronConfig}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Electronegatividad (Pauling)</dt>
              <dd className="mt-1 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {element.electronegativity !== null ? element.electronegativity.toFixed(2) : 'No definida'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Estados de oxidación</dt>
              <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100">
                {element.oxidationStates}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Punto de fusión</dt>
              <dd className="mt-1 font-mono tabular-nums text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                {formatTempPair(element.meltingK)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Punto de ebullición</dt>
              <dd className="mt-1 font-mono tabular-nums text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                {formatTempPair(element.boilingK)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Densidad (ref.)</dt>
              <dd className="mt-1 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {element.density}
              </dd>
            </div>
          </dl>

          {/* Thermal phase scale bar */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <Thermometer className="w-3.5 h-3.5" aria-hidden="true" />
                Mapa de fase (0 – 6000 K)
              </span>
              <span className="font-mono tabular-nums">Cursor: {currentTempK} K</span>
            </div>
            <div className="relative h-3 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800">
              {meltPct !== null && (
                <div
                  className="absolute inset-y-0 left-0 bg-slate-400 dark:bg-slate-600"
                  style={{ width: `${meltPct}%` }}
                  title="Sólido"
                />
              )}
              {meltPct !== null && boilPct !== null && boilPct > meltPct && (
                <div
                  className="absolute inset-y-0 bg-sky-500 dark:bg-sky-400"
                  style={{ left: `${meltPct}%`, width: `${boilPct - meltPct}%` }}
                  title="Líquido"
                />
              )}
              {boilPct !== null && (
                <div
                  className="absolute inset-y-0 right-0 bg-amber-500 dark:bg-amber-400"
                  style={{ left: `${boilPct}%` }}
                  title="Gas"
                />
              )}
              <div
                className="absolute top-0 bottom-0 w-1 bg-slate-950 dark:bg-white ring-1 ring-white dark:ring-slate-900"
                style={{ left: `calc(${curPct}% - 2px)` }}
                aria-hidden="true"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              <span>0 K</span>
              <span>Sólido · Líquido · Gas</span>
              <span>6000 K</span>
            </div>
          </div>

          {/* Where it appears in UIS ChemEng */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#00A859]" aria-hidden="true" />
              Dónde sale en la carrera (IQ-UIS)
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {element.usesSummary}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400 pt-1">
              {element.subjects.map((subject, idx) => (
                <React.Fragment key={subject}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {subject}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              onFilterCommunityByElement(element.symbol);
              onClose();
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#00A859] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Ver aportes y parciales de {element.symbol}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
