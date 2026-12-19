import React, { useMemo, useState } from 'react';
import { ArrowUpRight, AlertCircle } from 'lucide-react';
import { ANTOINE_PRESETS, REACTION_PRESETS } from '../../data/antoineAndReactions';
import { APP_CONFIG } from '../../config/appConfig';

type QuickTab = 'termo' | 'balance' | 'quimica' | 'notas';

const R_SI = 8.314462618;
const P_TO_PA: Record<string, number> = { atm: 101325, bar: 100000, kPa: 1000, psi: 6894.757, mmHg: 133.3224 };
const V_TO_M3: Record<string, number> = { L: 1e-3, m3: 1, mL: 1e-6 };
const E_TO_J: Record<string, number> = { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, BTU: 1055.056 };

function fmt(num: number): string {
  if (!Number.isFinite(num)) return '—';
  if (Math.abs(num) >= 1e5 || (Math.abs(num) > 0 && Math.abs(num) < 1e-3)) return num.toExponential(3);
  return num.toLocaleString('es-CO', { maximumFractionDigits: 3 });
}

interface SidebarToolsPanelProps {
  onOpenFullCalculators: () => void;
}

export const SidebarToolsPanel: React.FC<SidebarToolsPanelProps> = ({ onOpenFullCalculators }) => {
  const [tab, setTab] = useState<QuickTab>('termo');

  // --- Termodinámica: Gas Ideal + Antoine ---
  const [gasUnknown, setGasUnknown] = useState<'P' | 'V' | 'n' | 'T'>('P');
  const [gP, setGP] = useState('1');
  const [gPUnit, setGPUnit] = useState('atm');
  const [gV, setGV] = useState('22.4');
  const [gVUnit, setGVUnit] = useState('L');
  const [gN, setGN] = useState('1');
  const [gT, setGT] = useState('298.15');

  const gasOut = useMemo(() => {
    const P = Number(gP) * (P_TO_PA[gPUnit] ?? 101325);
    const V = Number(gV) * (V_TO_M3[gVUnit] ?? 1e-3);
    const n = Number(gN);
    const T = Number(gT);
    if (gasUnknown === 'P') {
      if (V <= 0 || n <= 0 || T <= 0) return null;
      return { label: 'P', value: (n * R_SI * T) / V / (P_TO_PA[gPUnit] ?? 101325), unit: gPUnit };
    }
    if (gasUnknown === 'V') {
      if (P <= 0 || n <= 0 || T <= 0) return null;
      return { label: 'V', value: (n * R_SI * T) / P / (V_TO_M3[gVUnit] ?? 1e-3), unit: gVUnit };
    }
    if (gasUnknown === 'n') {
      if (P <= 0 || V <= 0 || T <= 0) return null;
      return { label: 'n', value: (P * V) / (R_SI * T), unit: 'mol' };
    }
    if (P <= 0 || V <= 0 || n <= 0) return null;
    return { label: 'T', value: (P * V) / (n * R_SI), unit: 'K' };
  }, [gasUnknown, gP, gPUnit, gV, gVUnit, gN, gT]);

  const [antId, setAntId] = useState('agua');
  const [antT, setAntT] = useState('60');
  const antPreset = ANTOINE_PRESETS.find((p) => p.id === antId) ?? ANTOINE_PRESETS[0];
  const antOut = useMemo(() => {
    const T = Number(antT);
    if (Number.isNaN(T) || T + antPreset.C <= 0) return null;
    const mmHg = Math.pow(10, antPreset.A - antPreset.B / (T + antPreset.C));
    const kPa = (mmHg * 133.3224) / 1000;
    const outOfRange = T < antPreset.tMinC || T > antPreset.tMaxC;
    return { mmHg, kPa, outOfRange };
  }, [antPreset, antT]);

  // --- Balance: Conversor rápido + Reactivo límite ---
  const [convType, setConvType] = useState<'presion' | 'energia'>('presion');
  const [convVal, setConvVal] = useState('1');
  const [convFrom, setConvFrom] = useState('atm');
  const [convTo, setConvTo] = useState('kPa');

  const convOut = useMemo(() => {
    const v = Number(convVal);
    if (Number.isNaN(v)) return null;
    const map = convType === 'presion' ? P_TO_PA : E_TO_J;
    const base = v * (map[convFrom] ?? 1);
    return base / (map[convTo] ?? 1);
  }, [convType, convVal, convFrom, convTo]);

  const [rxnId, setRxnId] = useState(REACTION_PRESETS[0].id);
  const [amtA, setAmtA] = useState('100');
  const [amtB, setAmtB] = useState('30');
  const rxn = REACTION_PRESETS.find((r) => r.id === rxnId) ?? REACTION_PRESETS[0];
  const rxnOut = useMemo(() => {
    const nA = Number(amtA) / rxn.reactantA.molarMass;
    const nB = Number(amtB) / rxn.reactantB.molarMass;
    if (Number.isNaN(nA + nB) || (nA <= 0 && nB <= 0)) return null;
    const eA = nA / rxn.reactantA.coeff;
    const eB = nB / rxn.reactantB.coeff;
    const lim = eA <= eB ? rxn.reactantA.name : rxn.reactantB.name;
    const prodG = Math.min(eA, eB) * rxn.productC.coeff * rxn.productC.molarMass;
    return { lim, prodName: rxn.productC.name, prodG };
  }, [rxn, amtA, amtB]);

  // --- Química General: Diluciones C1V1 = C2V2 ---
  const [c1, setC1] = useState('1');
  const [c2, setC2] = useState('0.1');
  const [v2, setV2] = useState('250');
  const dilV1 = useMemo(() => {
    const C1 = Number(c1), C2 = Number(c2), V2 = Number(v2);
    if (C1 <= 0 || C2 <= 0 || V2 <= 0 || Number.isNaN(C1 + C2 + V2)) return null;
    return { v1: (C2 * V2) / C1, solvent: V2 - (C2 * V2) / C1 };
  }, [c1, c2, v2]);

  // --- Simulador rápido de nota final ---
  const [accum, setAccum] = useState('2.1');
  const [remPct, setRemPct] = useState('30');
  const [goal, setGoal] = useState(String(APP_CONFIG.PASSING_GRADE));
  const needed = useMemo(() => {
    const a = Number(accum), r = Number(remPct), g = Number(goal);
    if (r <= 0 || r > 100 || Number.isNaN(a + r + g)) return null;
    return ((g - a) * 100) / r;
  }, [accum, remPct, goal]);

  const inputCls =
    'w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#00A859]';
  const selectCls =
    'rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#00A859]';

  return (
    <aside
      aria-label="Herramientas rápidas por materia"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100 truncate">
            Herramientas por Materia
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Cálculo rápido · Apoyo académico
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenFullCalculators}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:border-[#00A859] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Ampliar</span>
          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
        </button>
      </div>

      {/* 4 Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1.5 bg-slate-100 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800">
        {(
          [
            ['termo', 'Termo'],
            ['balance', 'Balance'],
            ['quimica', 'Química'],
            ['notas', 'Notas'],
          ] as [QuickTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === id
                ? 'bg-white dark:bg-slate-800 text-[#00A859] dark:text-emerald-400 shadow-xs font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Active Quick Tool Body */}
      <div className="p-4 space-y-5 flex-1">
        {tab === 'termo' && (
          <>
            {/* Gas Ideal */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Gas Ideal (PV = nRT)
                </h3>
                <div className="flex gap-1">
                  {(['P', 'V', 'n', 'T'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setGasUnknown(u)}
                      className={`w-6 h-6 rounded text-[11px] font-mono font-semibold cursor-pointer ${
                        gasUnknown === u
                          ? 'bg-[#00A859] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>P {gasUnknown === 'P' && '(inc.)'}</span>
                  <div className="flex gap-1">
                    <input type="number" step="any" disabled={gasUnknown === 'P'} value={gP} onChange={(e) => setGP(e.target.value)} className={inputCls} />
                    <select value={gPUnit} onChange={(e) => setGPUnit(e.target.value)} className={selectCls}>
                      <option>atm</option><option>bar</option><option>kPa</option><option>psi</option>
                    </select>
                  </div>
                </label>
                <label className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>V {gasUnknown === 'V' && '(inc.)'}</span>
                  <div className="flex gap-1">
                    <input type="number" step="any" disabled={gasUnknown === 'V'} value={gV} onChange={(e) => setGV(e.target.value)} className={inputCls} />
                    <select value={gVUnit} onChange={(e) => setGVUnit(e.target.value)} className={selectCls}>
                      <option value="L">L</option><option value="m3">m³</option>
                    </select>
                  </div>
                </label>
                <label className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>n (mol) {gasUnknown === 'n' && '(inc.)'}</span>
                  <input type="number" step="any" disabled={gasUnknown === 'n'} value={gN} onChange={(e) => setGN(e.target.value)} className={inputCls} />
                </label>
                <label className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>T (K) {gasUnknown === 'T' && '(inc.)'}</span>
                  <input type="number" step="any" disabled={gasUnknown === 'T'} value={gT} onChange={(e) => setGT(e.target.value)} className={inputCls} />
                </label>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-2 flex items-baseline justify-between">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  {gasUnknown} =
                </span>
                <span className="font-mono tabular-nums text-base font-semibold text-emerald-700 dark:text-emerald-400">
                  {gasOut ? `${fmt(gasOut.value)} ${gasOut.unit}` : '—'}
                </span>
              </div>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Presión de Vapor (Antoine)
                </h3>
                <select value={antId} onChange={(e) => setAntId(e.target.value)} className={`${selectCls} font-sans`}>
                  {ANTOINE_PRESETS.slice(0, 6).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <label className="block space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Temperatura (°C) · Rango {antPreset.tMinC} a {antPreset.tMaxC} °C</span>
                <input type="number" step="any" value={antT} onChange={(e) => setAntT(e.target.value)} className={inputCls} />
              </label>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-2 space-y-1">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">P_sat</span>
                  <span className="font-mono tabular-nums text-base font-semibold text-amber-600 dark:text-amber-400">
                    {antOut ? `${fmt(antOut.kPa)} kPa` : '—'}
                  </span>
                </div>
                {antOut && (
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <span>{fmt(antOut.mmHg)} mmHg</span>
                    {antOut.outOfRange && (
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-sans">
                        <AlertCircle className="w-3 h-3" aria-hidden="true" />
                        Fuera de rango
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {tab === 'balance' && (
          <>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Conversor Rápido
                </h3>
                <div className="flex gap-1">
                  {(['presion', 'energia'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setConvType(t);
                        setConvFrom(t === 'presion' ? 'atm' : 'kJ');
                        setConvTo(t === 'presion' ? 'kPa' : 'BTU');
                      }}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                        convType === t
                          ? 'bg-[#00A859] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {t === 'presion' ? 'Presión' : 'Energía'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-[1fr_72px_72px] gap-1.5">
                <input type="number" step="any" value={convVal} onChange={(e) => setConvVal(e.target.value)} className={inputCls} />
                <select value={convFrom} onChange={(e) => setConvFrom(e.target.value)} className={selectCls}>
                  {Object.keys(convType === 'presion' ? P_TO_PA : E_TO_J).map((u) => <option key={u}>{u}</option>)}
                </select>
                <select value={convTo} onChange={(e) => setConvTo(e.target.value)} className={selectCls}>
                  {Object.keys(convType === 'presion' ? P_TO_PA : E_TO_J).map((u) => <option key={u}>{u}</option>)}
                </select>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-2 flex items-baseline justify-between">
                <span className="text-[11px] text-slate-500">Resultado</span>
                <span className="font-mono tabular-nums text-base font-semibold text-emerald-700 dark:text-emerald-400">
                  {convOut !== null ? `${fmt(convOut)} ${convTo}` : '—'}
                </span>
              </div>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Reactivo Limitante (en gramos)
              </h3>
              <select value={rxnId} onChange={(e) => setRxnId(e.target.value)} className={`${selectCls} w-full font-sans`}>
                {REACTION_PRESETS.map((r) => (
                  <option key={r.id} value={r.id}>{r.equation}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{rxn.reactantA.name} (g)</span>
                  <input type="number" step="any" value={amtA} onChange={(e) => setAmtA(e.target.value)} className={inputCls} />
                </label>
                <label className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{rxn.reactantB.name} (g)</span>
                  <input type="number" step="any" value={amtB} onChange={(e) => setAmtB(e.target.value)} className={inputCls} />
                </label>
              </div>
              {rxnOut && (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-2 text-xs flex items-center justify-between gap-2">
                  <span>Limitante: <strong className="font-mono text-[#00A859] dark:text-emerald-400">{rxnOut.lim}</strong></span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {fmt(rxnOut.prodG)} g {rxnOut.prodName}
                  </span>
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'quimica' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Diluciones (C₁V₁ = C₂V₂)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Calcula el volumen de alícuota V₁ a tomar de la solución madre.
            </p>
            <div className="space-y-2">
              <label className="block space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Concentración inicial C₁ (M)</span>
                <input type="number" step="any" value={c1} onChange={(e) => setC1(e.target.value)} className={inputCls} />
              </label>
              <label className="block space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Concentración final C₂ (M)</span>
                <input type="number" step="any" value={c2} onChange={(e) => setC2(e.target.value)} className={inputCls} />
              </label>
              <label className="block space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Volumen final V₂ (mL)</span>
                <input type="number" step="any" value={v2} onChange={(e) => setV2(e.target.value)} className={inputCls} />
              </label>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1">
              {dilV1 ? (
                <>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] text-slate-500">Alícuota V₁</span>
                    <span className="font-mono tabular-nums text-base font-semibold text-emerald-700 dark:text-emerald-400">
                      {fmt(dilV1.v1)} mL
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {dilV1.solvent >= 0
                      ? `Añadir ${fmt(dilV1.solvent)} mL de solvente`
                      : 'C₂ supera C₁ (no aplicable)'}
                  </p>
                </>
              ) : (
                <span className="text-xs text-slate-400">—</span>
              )}
            </div>
          </div>
        )}

        {tab === 'notas' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Nota necesaria en el final (UIS 0–5)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Estima cuánto necesitas sacar en el porcentaje restante. Para varias materias con créditos, pulsa Ampliar.
            </p>
            <div className="space-y-2">
              <label className="block space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Nota acumulada actual (ej. 2.1 sobre 3.5)</span>
                <input type="number" step="0.05" min="0" max="5" value={accum} onChange={(e) => setAccum(e.target.value)} className={inputCls} />
              </label>
              <label className="block space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Porcentaje restante (%)</span>
                <input type="number" step="1" min="1" max="100" value={remPct} onChange={(e) => setRemPct(e.target.value)} className={inputCls} />
              </label>
              <label className="block space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Nota meta</span>
                <input type="number" step="0.1" min="0" max="5" value={goal} onChange={(e) => setGoal(e.target.value)} className={inputCls} />
              </label>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
              {needed === null ? (
                <span className="text-xs text-slate-400">—</span>
              ) : needed <= 0 ? (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Meta asegurada (0.00 necesario)
                </p>
              ) : needed > 5 ? (
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 font-mono tabular-nums">
                  Necesitas {needed.toFixed(2)} (supera 5.00)
                </p>
              ) : (
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] text-slate-500">Mínimo requerido</span>
                  <span className="font-mono tabular-nums text-lg font-semibold text-amber-600 dark:text-amber-400">
                    {needed.toFixed(2)} / 5.0
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Subtle footer CTA */}
      <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
        <button
          type="button"
          onClick={onOpenFullCalculators}
          className="w-full text-center text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-[#00A859] dark:hover:text-emerald-400 transition-colors cursor-pointer"
        >
          Ver gráficas de Antoine, tablas de balance y materias completas →
        </button>
      </div>
    </aside>
  );
};
