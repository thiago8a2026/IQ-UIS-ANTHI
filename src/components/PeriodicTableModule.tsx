import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, Grid3X3, RotateCcw, Search, Thermometer } from 'lucide-react';
import { CATEGORY_LABELS, ELEMENTS, getMatterState, kelvinToCelsius } from '../data/elements';
import type { ChemicalElement, MatterState } from '../types';
import { ElementDetailModal } from './ElementDetailModal';

type FilterId =
  | 'todos'
  | 'metales'
  | 'no-metales'
  | 'gases-nobles'
  | 'halogenos'
  | 'semiconductores'
  | 'clave-iq';

const FILTER_OPTIONS: { id: FilterId; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'metales', label: 'Metales' },
  { id: 'no-metales', label: 'No Metales' },
  { id: 'gases-nobles', label: 'Gases Nobles' },
  { id: 'halogenos', label: 'Halógenos' },
  { id: 'semiconductores', label: 'Semiconductores' },
  { id: 'clave-iq', label: 'Claves en IQ (C, H, O, N, S, Si)' },
];

function matchesFilter(el: ChemicalElement, filter: FilterId): boolean {
  switch (filter) {
    case 'todos':
      return true;
    case 'clave-iq':
      return Boolean(el.isChemEngKey);
    case 'metales':
      return [
        'metal-alcalino',
        'metal-alcalinoterreo',
        'metal-transicion',
        'metal-postransicion',
        'lantanido',
        'actinido',
      ].includes(el.category);
    case 'no-metales':
      return el.category === 'no-metal';
    case 'halogenos':
      return el.category === 'halogeno';
    case 'gases-nobles':
      return el.category === 'gas-noble';
    case 'semiconductores':
      return el.category === 'metaloide';
    default:
      return true;
  }
}

/**
 * Styling mirrors the approved dark slate + emerald + sky + amber palette:
 * - Solid: refined steel-slate (teal accent for semiconductors/lanthanides/actinides)
 * - Liquid: vibrant sky blue
 * - Gas: rich amber (#F59E0B)
 */
function getTileClass(el: ChemicalElement, state: MatterState): string {
  if (state === 'gas') {
    return 'bg-amber-100 hover:bg-amber-200 border-amber-400/90 text-amber-950 dark:bg-[#6B4A16]/85 dark:hover:bg-[#825918] dark:border-[#F59E0B]/75 dark:text-amber-50';
  }
  if (state === 'liquido') {
    return 'bg-sky-100 hover:bg-sky-200 border-sky-400/90 text-sky-950 dark:bg-[#15517C]/90 dark:hover:bg-[#1B6599] dark:border-sky-400/80 dark:text-sky-50';
  }
  if (state === 'desconocido') {
    return 'bg-slate-100 hover:bg-slate-200 border-dashed border-slate-300 text-slate-600 dark:bg-[#182233]/75 dark:hover:bg-[#223047] dark:border-slate-600/80 dark:text-slate-300';
  }
  // Solid: subtle emerald-teal differentiation for metalloids, lanthanides & actinides
  if (el.category === 'metaloide' || el.category === 'lantanido' || el.category === 'actinido') {
    return 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300/80 text-emerald-950 dark:bg-[#163D36]/90 dark:hover:bg-[#1D5148] dark:border-[#00A859]/60 dark:text-emerald-50';
  }
  return 'bg-slate-100 hover:bg-slate-200 border-slate-300/80 text-slate-900 dark:bg-[#1F2C3F]/95 dark:hover:bg-[#2A3B54] dark:border-slate-600/60 dark:text-slate-100';
}

const STATE_LETTER: Record<MatterState, string> = {
  solido: 'S',
  liquido: 'L',
  gas: 'G',
  desconocido: '?',
};

interface PeriodicTableModuleProps {
  onFilterCommunityByElement: (symbol: string) => void;
  externalSelectedElement?: ChemicalElement | null;
  onClearExternalSelected?: () => void;
}

export const PeriodicTableModule: React.FC<PeriodicTableModuleProps> = ({
  onFilterCommunityByElement,
  externalSelectedElement = null,
  onClearExternalSelected,
}) => {
  const [tempK, setTempK] = useState<number>(298.15);
  const [tempDisplayUnit, setTempDisplayUnit] = useState<'K' | 'C'>('K');
  const [filter, setFilter] = useState<FilterId>('todos');
  const [search, setSearch] = useState('');
  const [studyMode, setStudyMode] = useState(false);
  const [hoveredEl, setHoveredEl] = useState<ChemicalElement | null>(null);
  const [selectedElement, setSelectedElement] = useState<ChemicalElement | null>(null);

  const activeModalEl = externalSelectedElement ?? selectedElement;
  const normalizedQuery = search.trim().toLowerCase();

  const stateCounts = useMemo(() => {
    const counts = { solido: 0, liquido: 0, gas: 0, desconocido: 0 };
    for (const el of ELEMENTS) {
      counts[getMatterState(el, tempK)] += 1;
    }
    return counts;
  }, [tempK]);

  const celsius = kelvinToCelsius(tempK);

  const handleCloseModal = () => {
    setSelectedElement(null);
    onClearExternalSelected?.();
  };

  return (
    <section
      aria-label="Tabla periódica dinámica"
      className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] p-4 sm:p-5 space-y-4 shadow-xs dark:shadow-none"
    >
      {/* Top Row: Heading + Process Temperature Slider + K/°C Toggle */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0">
          <Grid3X3 className="w-4 h-4 text-[#00A859] shrink-0" aria-hidden="true" />
          <h1 className="text-sm sm:text-base font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
            Tabla Periódica Dinámica — Ingeniería Química
          </h1>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
          <div className="flex flex-col gap-1 min-w-[230px] flex-1 sm:flex-none">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                <Thermometer className="w-3.5 h-3.5 text-[#00A859]" aria-hidden="true" />
                <span>Temp. del Proceso:</span>
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {tempDisplayUnit === 'K'
                  ? `${tempK.toFixed(tempK === 298.15 ? 2 : 0)} K (${celsius.toFixed(0)} °C)`
                  : `${celsius.toFixed(1)} °C (${tempK.toFixed(0)} K)`}
              </span>
            </div>
            <input
              id="thermal-slider"
              type="range"
              min={0}
              max={6000}
              step={1}
              value={tempK}
              onChange={(e) => setTempK(Number(e.target.value))}
              aria-label="Temperatura del proceso en Kelvin"
              className="thermal-slider w-full bg-gradient-to-r from-[#00A859] via-sky-500 to-[#F59E0B] cursor-pointer"
            />
          </div>

          <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#172235] p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setTempDisplayUnit('K')}
              className={`px-2 py-1 text-xs font-mono font-semibold rounded-md cursor-pointer ${
                tempDisplayUnit === 'K'
                  ? 'bg-white dark:bg-[#0D1524] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              K
            </button>
            <button
              type="button"
              onClick={() => setTempDisplayUnit('C')}
              className={`px-2 py-1 text-xs font-mono font-semibold rounded-md cursor-pointer ${
                tempDisplayUnit === 'C'
                  ? 'bg-white dark:bg-[#0D1524] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              °C
            </button>
          </div>
        </div>
      </div>

      {/* Filter Pills + Phase Legend */}
      <div className="flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === opt.id
                  ? 'border-[#00A859] bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#162032] text-slate-600 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-500'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 dark:bg-slate-500" />
            <span>Sólido</span>
            <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-100">
              {stateCounts.solido}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-sky-500" />
            <span>Líquido</span>
            <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-100">
              {stateCounts.liquido}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#F59E0B]" />
            <span>Gas</span>
            <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-100">
              {stateCounts.gas}
            </strong>
          </span>

          <button
            type="button"
            onClick={() => setStudyMode((v) => !v)}
            aria-pressed={studyMode}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
              studyMode
                ? 'border-[#00A859] bg-[#00A859] text-white'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#00A859]'
            }`}
          >
            {studyMode ? (
              <EyeOff className="w-3 h-3" aria-hidden="true" />
            ) : (
              <Eye className="w-3 h-3" aria-hidden="true" />
            )}
            <span>{studyMode ? 'Repaso' : 'Repasar'}</span>
          </button>

          <div className="relative w-32 sm:w-36">
            <Search
              className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar ej. Fe"
              aria-label="Filtrar elemento"
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#162032] pl-6 pr-2 py-0.5 text-[11px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#00A859]"
            />
          </div>

          {(tempK !== 298.15 || filter !== 'todos' || search.trim() !== '') && (
            <button
              type="button"
              onClick={() => {
                setTempK(298.15);
                setFilter('todos');
                setSearch('');
              }}
              aria-label="Restablecer tabla"
              className="text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Live Preview Strip (in the empty periodic space on desktop, clean and zero overlap) */}
      <div className="relative overflow-x-auto pb-1">
        <div className="periodic-grid min-w-[780px] xl:min-w-0">
          {/* Dynamic Hover Info Card nestled right in the wide Period 1–3 gap (Cols 4–11) */}
          <div
            style={{ gridRow: '1 / span 3', gridColumn: '4 / span 9' }}
            className="hidden sm:flex items-center justify-center p-1.5 pointer-events-none"
          >
            {hoveredEl ? (
              <div className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/95 dark:bg-[#182334]/95 px-4 py-3 shadow-lg space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span className="font-display font-bold text-lg text-[#00A859] dark:text-emerald-400">
                      {hoveredEl.symbol}
                    </span>
                    <span className="font-display font-semibold text-base text-slate-900 dark:text-slate-100 truncate">
                      {hoveredEl.name}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 shrink-0">
                    Z={hoveredEl.z} · {hoveredEl.mass}
                  </span>
                </div>
                <p className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  Fusión: {hoveredEl.meltingK !== null ? `${hoveredEl.meltingK} K` : 'S/D'} · Ebullición:{' '}
                  {hoveredEl.boilingK !== null ? `${hoveredEl.boilingK} K` : 'S/D'} ·{' '}
                  {CATEGORY_LABELS[hoveredEl.category]}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                  IQ: {hoveredEl.subjects.slice(0, 3).join(', ')}
                </p>
              </div>
            ) : (
              <div className="text-center text-xs text-slate-400 dark:text-slate-500 px-3">
                Pasa el cursor sobre un elemento para ver sus puntos de cambio de fase y haz clic para abrir la ficha técnica.
              </div>
            )}
          </div>

          {/* Lanthanides & Actinides row bridge markers */}
          <div
            style={{ gridRow: 6, gridColumn: 3 }}
            className="rounded-md border border-dashed border-emerald-500/40 dark:border-emerald-500/35 bg-emerald-50/40 dark:bg-[#132C28]/60 flex flex-col items-center justify-center p-0.5 text-[9px] font-mono text-emerald-700 dark:text-emerald-300 select-none"
          >
            <span>57-71</span>
          </div>
          <div
            style={{ gridRow: 7, gridColumn: 3 }}
            className="rounded-md border border-dashed border-emerald-500/40 dark:border-emerald-500/35 bg-emerald-50/40 dark:bg-[#132C28]/60 flex flex-col items-center justify-center p-0.5 text-[9px] font-mono text-emerald-700 dark:text-emerald-300 select-none"
          >
            <span>89-103</span>
          </div>

          {/* Gap row before f-block */}
          <div style={{ gridRow: 8, gridColumn: '1 / -1' }} className="h-2.5" aria-hidden="true" />

          <div
            style={{ gridRow: 9, gridColumn: '1 / span 3' }}
            className="flex items-center justify-end pr-2 text-[10px] font-medium text-slate-500 dark:text-slate-400"
          >
            Lantánidos
          </div>
          <div
            style={{ gridRow: 10, gridColumn: '1 / span 3' }}
            className="flex items-center justify-end pr-2 text-[10px] font-medium text-slate-500 dark:text-slate-400"
          >
            Actínidos
          </div>

          {ELEMENTS.map((el) => {
            const state = getMatterState(el, tempK);
            const tileCls = getTileClass(el, state);
            const passFilter = matchesFilter(el, filter);
            const passSearch =
              !normalizedQuery ||
              el.name.toLowerCase().includes(normalizedQuery) ||
              el.symbol.toLowerCase().includes(normalizedQuery) ||
              String(el.z) === normalizedQuery;
            const highlighted = passFilter && passSearch;

            return (
              <button
                key={el.z}
                type="button"
                onMouseEnter={() => setHoveredEl(el)}
                onFocus={() => setHoveredEl(el)}
                onClick={() => setSelectedElement(el)}
                style={{ gridRow: el.gridRow, gridColumn: el.gridCol }}
                aria-label={`${el.z} ${el.name} (${el.symbol}), ${state}`}
                className={`relative rounded-[5px] border px-1 py-1 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A859] cursor-pointer flex flex-col justify-between min-h-[48px] xl:min-h-[52px] ${tileCls} ${
                  highlighted ? 'opacity-100' : 'opacity-20 hover:opacity-80'
                } ${
                  filter === 'clave-iq' && el.isChemEngKey
                    ? 'ring-1 ring-[#00A859] dark:ring-emerald-400'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between leading-none">
                  <span className="text-[8px] font-mono tabular-nums opacity-75">{el.z}</span>
                  <span className="text-[7px] font-mono font-bold opacity-70">
                    {STATE_LETTER[state]}
                  </span>
                </div>

                <div className="font-display font-bold text-xs xl:text-[14px] leading-none text-center tracking-tight">
                  {el.symbol}
                </div>

                <div className="leading-none text-center min-w-0">
                  {studyMode ? (
                    <span className="block text-[7px] opacity-40 select-none">···</span>
                  ) : (
                    <>
                      <span className="block text-[7px] truncate opacity-85">
                        {el.name}
                      </span>
                      <span className="hidden 2xl:block text-[6.5px] font-mono tabular-nums opacity-65 mt-[1px]">
                        {el.mass.toFixed(el.mass < 10 ? 2 : 0)}
                      </span>
                    </>
                  )}
                </div>

                {el.isChemEngKey && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-[2px] right-[2px] w-1 h-1 rounded-full bg-[#00A859] dark:bg-emerald-400"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer legend line */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
        <span>
          Punto esmeralda = elemento clave en Ingeniería Química · En móvil desliza horizontalmente para ver los 18 grupos.
        </span>
        <div className="flex items-center gap-1.5 font-mono tabular-nums">
          {[77, 298.15, 373.15, 1811, 3500].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTempK(t)}
              className={`px-1.5 py-0.5 rounded border text-[10px] cursor-pointer ${
                Math.abs(tempK - t) < 0.5
                  ? 'border-[#00A859] text-emerald-700 dark:text-emerald-400'
                  : 'border-slate-200 dark:border-slate-700 hover:border-amber-400'
              }`}
            >
              {t === 298.15 ? '298K' : `${Math.round(t)}K`}
            </button>
          ))}
        </div>
      </div>

      {activeModalEl && (
        <ElementDetailModal
          element={activeModalEl}
          currentTempK={tempK}
          onClose={handleCloseModal}
          onFilterCommunityByElement={onFilterCommunityByElement}
        />
      )}
    </section>
  );
};
