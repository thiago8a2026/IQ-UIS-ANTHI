import React, { useMemo, useState } from 'react';
import { AlertCircle, Beaker, FlaskConical } from 'lucide-react';
import { CALC_THEMES, CalcDisplay, CalculatorCard } from './CalculatorCard';

type ConcUnit = 'M' | 'mM' | 'uM';
type VolUnit = 'mL' | 'L' | 'uL';
type DilUnknown = 'C1' | 'V1' | 'C2' | 'V2';
type LabToolFilter = 'todas' | 'prep' | 'dilucion';

const C_TO_M: Record<ConcUnit, number> = { M: 1, mM: 1e-3, uM: 1e-6 };
const V_TO_L: Record<VolUnit, number> = { L: 1, mL: 1e-3, uL: 1e-6 };

function fmt(num: number): string {
  if (!Number.isFinite(num)) return '—';
  if (Math.abs(num) >= 1e5 || (Math.abs(num) > 0 && Math.abs(num) < 1e-4)) {
    return num.toExponential(4);
  }
  return num.toLocaleString('es-CO', { maximumFractionDigits: 4 });
}

export const QuimicaLabCalc: React.FC = () => {
  const [toolFilter, setToolFilter] = useState<LabToolFilter>('todas');

  // Molarity preparation
  const [targetM, setTargetM] = useState('0.1');
  const [targetVol, setTargetVol] = useState('250');
  const [targetVolUnit, setTargetVolUnit] = useState<VolUnit>('mL');
  const [molarMass, setMolarMass] = useState('39.997');
  const [purityPct, setPurityPct] = useState('98');

  const clearPrep = () => {
    setTargetM('0.1');
    setTargetVol('250');
    setTargetVolUnit('mL');
    setMolarMass('39.997');
    setPurityPct('98');
  };

  const prepResult = useMemo(() => {
    const M = Number(targetM);
    const V = Number(targetVol) * V_TO_L[targetVolUnit];
    const mm = Number(molarMass);
    const purity = Number(purityPct);
    if ([M, V, mm, purity].some((x) => Number.isNaN(x) || x <= 0) || purity > 100) {
      return { error: 'Verifica que M, V y masa molar sean > 0, y pureza esté entre 1 y 100 %.' };
    }
    const moles = M * V;
    const pureMass = moles * mm;
    const realMass = pureMass / (purity / 100);
    return { moles, pureMass, realMass };
  }, [targetM, targetVol, targetVolUnit, molarMass, purityPct]);

  // Dilution C1V1 = C2V2
  const [unknown, setUnknown] = useState<DilUnknown>('V1');
  const [c1, setC1] = useState('1');
  const [c1Unit, setC1Unit] = useState<ConcUnit>('M');
  const [v1, setV1] = useState('25');
  const [v1Unit, setV1Unit] = useState<VolUnit>('mL');
  const [c2, setC2] = useState('0.1');
  const [c2Unit, setC2Unit] = useState<ConcUnit>('M');
  const [v2, setV2] = useState('250');
  const [v2Unit, setV2Unit] = useState<VolUnit>('mL');

  const clearDil = () => {
    setUnknown('V1');
    setC1('1');
    setC1Unit('M');
    setV1('25');
    setV1Unit('mL');
    setC2('0.1');
    setC2Unit('M');
    setV2('250');
    setV2Unit('mL');
  };

  const dilResult = useMemo(() => {
    const C1 = Number(c1) * C_TO_M[c1Unit];
    const V1 = Number(v1) * V_TO_L[v1Unit];
    const C2 = Number(c2) * C_TO_M[c2Unit];
    const V2 = Number(v2) * V_TO_L[v2Unit];

    if (unknown === 'V1') {
      if (C1 <= 0 || C2 <= 0 || V2 <= 0 || Number.isNaN(C1 + C2 + V2)) {
        return { error: 'C₁, C₂ y V₂ deben ser mayores que cero.' };
      }
      const resL = (C2 * V2) / C1;
      const solventL = V2 - resL;
      return {
        value: resL / V_TO_L[v1Unit],
        unit: v1Unit,
        formula: 'V₁ = (C₂ · V₂) / C₁',
        warning: solventL < 0 ? 'V₁ supera V₂ (la solución madre está más diluida que la meta).' : null,
        solventText: solventL >= 0 ? `Agregar ${fmt(solventL / V_TO_L[v2Unit])} ${v2Unit} de solvente.` : null,
      };
    }
    if (unknown === 'V2') {
      if (C1 <= 0 || V1 <= 0 || C2 <= 0 || Number.isNaN(C1 + V1 + C2)) {
        return { error: 'C₁, V₁ y C₂ deben ser mayores que cero.' };
      }
      const resL = (C1 * V1) / C2;
      const solventL = resL - V1;
      return {
        value: resL / V_TO_L[v2Unit],
        unit: v2Unit,
        formula: 'V₂ = (C₁ · V₁) / C₂',
        warning: solventL < 0 ? 'C₂ es mayor que C₁; no se puede concentrar diluyendo.' : null,
        solventText: solventL >= 0 ? `Aforar añadiendo ${fmt(solventL / V_TO_L[v2Unit])} ${v2Unit} de solvente.` : null,
      };
    }
    if (unknown === 'C1') {
      if (V1 <= 0 || C2 <= 0 || V2 <= 0 || Number.isNaN(V1 + C2 + V2)) {
        return { error: 'V₁, C₂ y V₂ deben ser mayores que cero.' };
      }
      const resM = (C2 * V2) / V1;
      return {
        value: resM / C_TO_M[c1Unit],
        unit: c1Unit,
        formula: 'C₁ = (C₂ · V₂) / V₁',
        warning: null,
        solventText: null,
      };
    }
    if (C1 <= 0 || V1 <= 0 || V2 <= 0 || Number.isNaN(C1 + V1 + V2)) {
      return { error: 'C₁, V₁ y V₂ deben ser mayores que cero.' };
    }
    const resM = (C1 * V1) / V2;
    return {
      value: resM / C_TO_M[c2Unit],
      unit: c2Unit,
      formula: 'C₂ = (C₁ · V₁) / V₂',
      warning: null,
      solventText: null,
    };
  }, [unknown, c1, c1Unit, v1, v1Unit, c2, c2Unit, v2, v2Unit]);

  const violetFocus = CALC_THEMES.violet.focusRing;
  const cyanFocus = CALC_THEMES.cyan.focusRing;
  const baseInput =
    'w-full min-w-0 bg-transparent px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none disabled:text-slate-400';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400">Herramientas:</span>
        {(
          [
            ['todas', 'Ver todas (2)'],
            ['prep', 'Q-01 · Preparación de Soluciones'],
            ['dilucion', 'Q-02 · Diluciones (C₁V₁=C₂V₂)'],
          ] as [LabToolFilter, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setToolFilter(id)}
            className={`px-3 py-1 rounded-full border font-medium transition-colors cursor-pointer ${
              toolFilter === id
                ? id === 'dilucion'
                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-800 dark:text-cyan-300'
                  : 'border-violet-500 bg-violet-500/15 text-violet-800 dark:text-violet-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={`grid grid-cols-1 ${toolFilter === 'todas' ? 'lg:grid-cols-2' : 'max-w-2xl'} gap-6 items-start`}>
        {/* Q-01: Preparación de Soluciones (Violet / Índigo) */}
        {(toolFilter === 'todas' || toolFilter === 'prep') && (
          <CalculatorCard
            badge="Q-01"
            title="Preparación de Soluciones (Molaridad)"
            subtitle="Calcula la masa real a pesar en balanza analítica corrigiendo por la pureza del reactivo."
            icon={<FlaskConical className="w-5 h-5" aria-hidden="true" />}
            theme="violet"
            onClear={clearPrep}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="prep-m" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Concentración deseada
                </label>
                <div className={`flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] overflow-hidden focus-within:ring-2 ${violetFocus}`}>
                  <input
                    id="prep-m"
                    type="number"
                    step="any"
                    value={targetM}
                    onChange={(e) => setTargetM(e.target.value)}
                    className={baseInput}
                  />
                  <span className="border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-mono text-slate-600 dark:text-slate-300 shrink-0">
                    mol/L
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="prep-v" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Volumen final aforado
                </label>
                <div className={`flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] overflow-hidden focus-within:ring-2 ${violetFocus}`}>
                  <input
                    id="prep-v"
                    type="number"
                    step="any"
                    value={targetVol}
                    onChange={(e) => setTargetVol(e.target.value)}
                    className={baseInput}
                  />
                  <select
                    aria-label="Unidad de volumen"
                    value={targetVolUnit}
                    onChange={(e) => setTargetVolUnit(e.target.value as VolUnit)}
                    className="border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="mL">mL</option>
                    <option value="L">L</option>
                    <option value="uL">µL</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="prep-mm" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Masa molar del soluto
                </label>
                <div className={`flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] overflow-hidden focus-within:ring-2 ${violetFocus}`}>
                  <input
                    id="prep-mm"
                    type="number"
                    step="any"
                    value={molarMass}
                    onChange={(e) => setMolarMass(e.target.value)}
                    className={baseInput}
                  />
                  <span className="border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-mono text-slate-600 dark:text-slate-300 shrink-0">
                    g/mol
                  </span>
                </div>
                <span className="block text-[11px] text-slate-400">
                  NaOH: 39.997 · NaCl: 58.44 · KHP: 204.22
                </span>
              </div>

              <div className="space-y-1">
                <label htmlFor="prep-p" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Pureza del reactivo
                </label>
                <div className={`flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] overflow-hidden focus-within:ring-2 ${violetFocus}`}>
                  <input
                    id="prep-p"
                    type="number"
                    step="any"
                    value={purityPct}
                    onChange={(e) => setPurityPct(e.target.value)}
                    className={baseInput}
                  />
                  <span className="border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-mono text-slate-600 dark:text-slate-300 shrink-0">
                    %
                  </span>
                </div>
              </div>
            </div>

            <CalcDisplay
              theme="violet"
              equation="m_real = (M · V · PM) / (Pureza / 100)"
              label={'error' in prepResult ? undefined : 'Masa real a pesar en balanza analítica'}
              value={'error' in prepResult ? undefined : fmt(prepResult.realMass)}
              unit={'error' in prepResult ? undefined : 'g'}
              error={'error' in prepResult ? prepResult.error : undefined}
              extra={
                !('error' in prepResult) ? (
                  <span>
                    Soluto puro: {fmt(prepResult.pureMass)} g · Moles: {fmt(prepResult.moles)} mol
                  </span>
                ) : undefined
              }
            />
          </CalculatorCard>
        )}

        {/* Q-02: Diluciones C1V1 = C2V2 (Cyan / Volúmenes) */}
        {(toolFilter === 'todas' || toolFilter === 'dilucion') && (
          <CalculatorCard
            badge="Q-02"
            title="Calculadora de Diluciones"
            subtitle="Resuelve alícuota V₁, volumen final V₂ o concentración inicial/final (C₁V₁ = C₂V₂)."
            icon={<Beaker className="w-5 h-5" aria-hidden="true" />}
            theme="cyan"
            onClear={clearDil}
          >
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit">
              {(['C1', 'V1', 'C2', 'V2'] as DilUnknown[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnknown(u)}
                  className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                    unknown === u
                      ? CALC_THEMES.cyan.activeBtn
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Hallar {u}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="dil-c1" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  C₁ (madre / inicial)
                </label>
                <div className={`flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] overflow-hidden focus-within:ring-2 ${cyanFocus}`}>
                  <input
                    id="dil-c1"
                    type="number"
                    step="any"
                    value={unknown === 'C1' && 'value' in dilResult && dilResult.value !== undefined ? String(Number(dilResult.value.toPrecision(6))) : c1}
                    disabled={unknown === 'C1'}
                    onChange={(e) => setC1(e.target.value)}
                    className={baseInput}
                  />
                  <select
                    value={c1Unit}
                    onChange={(e) => setC1Unit(e.target.value as ConcUnit)}
                    className="border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="M">M</option>
                    <option value="mM">mM</option>
                    <option value="uM">µM</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="dil-v1" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  V₁ (alícuota)
                </label>
                <div className={`flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] overflow-hidden focus-within:ring-2 ${cyanFocus}`}>
                  <input
                    id="dil-v1"
                    type="number"
                    step="any"
                    value={unknown === 'V1' && 'value' in dilResult && dilResult.value !== undefined ? String(Number(dilResult.value.toPrecision(6))) : v1}
                    disabled={unknown === 'V1'}
                    onChange={(e) => setV1(e.target.value)}
                    className={baseInput}
                  />
                  <select
                    value={v1Unit}
                    onChange={(e) => setV1Unit(e.target.value as VolUnit)}
                    className="border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="mL">mL</option>
                    <option value="L">L</option>
                    <option value="uL">µL</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="dil-c2" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  C₂ (concentración final)
                </label>
                <div className={`flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] overflow-hidden focus-within:ring-2 ${cyanFocus}`}>
                  <input
                    id="dil-c2"
                    type="number"
                    step="any"
                    value={unknown === 'C2' && 'value' in dilResult && dilResult.value !== undefined ? String(Number(dilResult.value.toPrecision(6))) : c2}
                    disabled={unknown === 'C2'}
                    onChange={(e) => setC2(e.target.value)}
                    className={baseInput}
                  />
                  <select
                    value={c2Unit}
                    onChange={(e) => setC2Unit(e.target.value as ConcUnit)}
                    className="border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="M">M</option>
                    <option value="mM">mM</option>
                    <option value="uM">µM</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="dil-v2" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  V₂ (volumen final)
                </label>
                <div className={`flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] overflow-hidden focus-within:ring-2 ${cyanFocus}`}>
                  <input
                    id="dil-v2"
                    type="number"
                    step="any"
                    value={unknown === 'V2' && 'value' in dilResult && dilResult.value !== undefined ? String(Number(dilResult.value.toPrecision(6))) : v2}
                    disabled={unknown === 'V2'}
                    onChange={(e) => setV2(e.target.value)}
                    className={baseInput}
                  />
                  <select
                    value={v2Unit}
                    onChange={(e) => setV2Unit(e.target.value as VolUnit)}
                    className="border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="mL">mL</option>
                    <option value="L">L</option>
                    <option value="uL">µL</option>
                  </select>
                </div>
              </div>
            </div>

            <CalcDisplay
              theme="cyan"
              equation={'error' in dilResult ? 'C₁ · V₁ = C₂ · V₂' : dilResult.formula}
              value={'error' in dilResult ? undefined : fmt(dilResult.value)}
              unit={'error' in dilResult ? undefined : dilResult.unit === 'uL' ? 'µL' : dilResult.unit}
              error={'error' in dilResult ? dilResult.error : undefined}
              extra={
                !('error' in dilResult) && (dilResult.solventText || dilResult.warning) ? (
                  <div className="space-y-1 font-sans">
                    {dilResult.solventText && <p className="text-slate-200">{dilResult.solventText}</p>}
                    {dilResult.warning && (
                      <p className="text-amber-300 inline-flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{dilResult.warning}</span>
                      </p>
                    )}
                  </div>
                ) : undefined
              }
            />
          </CalculatorCard>
        )}
      </div>
    </div>
  );
};

