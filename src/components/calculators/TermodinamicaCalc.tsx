import React, { useMemo, useState } from 'react';
import { AlertCircle, Flame, Wind } from 'lucide-react';
import { ANTOINE_PRESETS } from '../../data/antoineAndReactions';
import { CALC_THEMES, CalcDisplay, CalculatorCard } from './CalculatorCard';

const R_SI = 8.314462618; // Pa·m³/(mol·K)

type GasUnknown = 'P' | 'V' | 'n' | 'T';
type PressureUnit = 'atm' | 'bar' | 'kPa' | 'psi' | 'mmHg';
type VolumeUnit = 'L' | 'm3' | 'mL' | 'ft3';
type MolUnit = 'mol' | 'kmol' | 'lbmol';
type TempUnit = 'K' | 'C' | 'F';
type TermoToolFilter = 'todas' | 'gas' | 'antoine';

const P_TO_PA: Record<PressureUnit, number> = {
  atm: 101325,
  bar: 100000,
  kPa: 1000,
  psi: 6894.757293,
  mmHg: 133.322387,
};

const V_TO_M3: Record<VolumeUnit, number> = {
  L: 1e-3,
  m3: 1,
  mL: 1e-6,
  ft3: 0.0283168466,
};

const N_TO_MOL: Record<MolUnit, number> = {
  mol: 1,
  kmol: 1000,
  lbmol: 453.59237,
};

function toKelvin(val: number, unit: TempUnit): number {
  if (unit === 'K') return val;
  if (unit === 'C') return val + 273.15;
  return (val - 32) * (5 / 9) + 273.15;
}

function fromKelvin(k: number, unit: TempUnit): number {
  if (unit === 'K') return k;
  if (unit === 'C') return k - 273.15;
  return (k - 273.15) * (9 / 5) + 32;
}

function fmt(num: number): string {
  if (!Number.isFinite(num)) return '—';
  if (Math.abs(num) >= 1e5 || (Math.abs(num) > 0 && Math.abs(num) < 1e-3)) {
    return num.toExponential(4);
  }
  return num.toLocaleString('es-CO', { maximumFractionDigits: 4 });
}

export const TermodinamicaCalc: React.FC = () => {
  const [toolFilter, setToolFilter] = useState<TermoToolFilter>('todas');

  // Ideal Gas State
  const [unknown, setUnknown] = useState<GasUnknown>('P');
  const [pVal, setPVal] = useState('1');
  const [pUnit, setPUnit] = useState<PressureUnit>('atm');
  const [vVal, setVVal] = useState('22.414');
  const [vUnit, setVUnit] = useState<VolumeUnit>('L');
  const [nVal, setNVal] = useState('1');
  const [nUnit, setNUnit] = useState<MolUnit>('mol');
  const [tVal, setTVal] = useState('273.15');
  const [tUnit, setTUnit] = useState<TempUnit>('K');

  const clearGas = () => {
    setUnknown('P');
    setPVal('1');
    setPUnit('atm');
    setVVal('22.414');
    setVUnit('L');
    setNVal('1');
    setNUnit('mol');
    setTVal('273.15');
    setTUnit('K');
  };

  const gasResult = useMemo(() => {
    const P = Number(pVal) * P_TO_PA[pUnit];
    const V = Number(vVal) * V_TO_M3[vUnit];
    const n = Number(nVal) * N_TO_MOL[nUnit];
    const T = toKelvin(Number(tVal), tUnit);

    if (unknown === 'P') {
      if (Number.isNaN(V) || Number.isNaN(n) || Number.isNaN(T) || V <= 0 || n <= 0 || T <= 0) {
        return { error: 'V, n y T deben ser mayores que cero (en Kelvin).' };
      }
      const pPa = (n * R_SI * T) / V;
      return { value: pPa / P_TO_PA[pUnit], unit: pUnit, pa: pPa, formula: 'P = (n · R · T) / V' };
    }
    if (unknown === 'V') {
      if (Number.isNaN(P) || Number.isNaN(n) || Number.isNaN(T) || P <= 0 || n <= 0 || T <= 0) {
        return { error: 'P, n y T deben ser mayores que cero (en Kelvin).' };
      }
      const vM3 = (n * R_SI * T) / P;
      return { value: vM3 / V_TO_M3[vUnit], unit: vUnit, m3: vM3, formula: 'V = (n · R · T) / P' };
    }
    if (unknown === 'n') {
      if (Number.isNaN(P) || Number.isNaN(V) || Number.isNaN(T) || P <= 0 || V <= 0 || T <= 0) {
        return { error: 'P, V y T deben ser mayores que cero (en Kelvin).' };
      }
      const nMol = (P * V) / (R_SI * T);
      return { value: nMol / N_TO_MOL[nUnit], unit: nUnit, mol: nMol, formula: 'n = (P · V) / (R · T)' };
    }
    if (Number.isNaN(P) || Number.isNaN(V) || Number.isNaN(n) || P <= 0 || V <= 0 || n <= 0) {
      return { error: 'P, V y n deben ser mayores que cero.' };
    }
    const tK = (P * V) / (n * R_SI);
    return { value: fromKelvin(tK, tUnit), unit: tUnit, k: tK, formula: 'T = (P · V) / (n · R)' };
  }, [unknown, pVal, pUnit, vVal, vUnit, nVal, nUnit, tVal, tUnit]);

  // Antoine State
  const [presetId, setPresetId] = useState<string>('agua');
  const [antA, setAntA] = useState(String(ANTOINE_PRESETS[0].A));
  const [antB, setAntB] = useState(String(ANTOINE_PRESETS[0].B));
  const [antC, setAntC] = useState(String(ANTOINE_PRESETS[0].C));
  const [antTC, setAntTC] = useState('60');
  const [antOutUnit, setAntOutUnit] = useState<PressureUnit>('kPa');

  const activePreset = ANTOINE_PRESETS.find((p) => p.id === presetId) ?? null;

  const selectPreset = (id: string) => {
    setPresetId(id);
    const p = ANTOINE_PRESETS.find((item) => item.id === id);
    if (p) {
      setAntA(String(p.A));
      setAntB(String(p.B));
      setAntC(String(p.C));
      const mid = Math.round((p.tMinC + p.tMaxC) / 2);
      setAntTC(String(mid));
    }
  };

  const clearAntoine = () => {
    selectPreset('agua');
    setAntTC('60');
    setAntOutUnit('kPa');
  };

  const antoineResult = useMemo(() => {
    const A = Number(antA);
    const B = Number(antB);
    const C = Number(antC);
    const T = Number(antTC);
    if ([A, B, C, T].some((x) => Number.isNaN(x))) {
      return { error: 'Ingresa valores numéricos válidos para A, B, C y T.' };
    }
    if (T + C <= 0) {
      return { error: 'El denominador (T + C) debe ser positivo.' };
    }
    const log10P = A - B / (T + C);
    const pMmHg = Math.pow(10, log10P);
    const pPa = pMmHg * P_TO_PA.mmHg;
    const outOfRange = activePreset ? T < activePreset.tMinC || T > activePreset.tMaxC : false;

    const tStart = activePreset ? activePreset.tMinC : Math.max(0, T - 40);
    const tEnd = activePreset ? activePreset.tMaxC : T + 40;
    const steps = 32;
    const points: { t: number; p: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const ti = tStart + ((tEnd - tStart) * i) / steps;
      if (ti + C <= 0) continue;
      const pm = Math.pow(10, A - B / (ti + C));
      const pu = (pm * P_TO_PA.mmHg) / P_TO_PA[antOutUnit];
      if (Number.isFinite(pu)) points.push({ t: ti, p: pu });
    }

    return {
      pMmHg,
      pKpa: pPa / 1000,
      pBar: pPa / 1e5,
      pAtm: pPa / 101325,
      pOut: pPa / P_TO_PA[antOutUnit],
      outOfRange,
      points,
      tStart,
      tEnd,
    };
  }, [antA, antB, antC, antTC, antOutUnit, activePreset]);

  const cyanFocus = CALC_THEMES.cyan.focusRing;
  const amberFocus = CALC_THEMES.amber.focusRing;
  const baseInput =
    'w-full min-w-0 bg-transparent px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none disabled:text-slate-400';

  const renderAntoineChart = () => {
    if ('error' in antoineResult || antoineResult.points.length < 2) return null;
    const w = 440;
    const h = 155;
    const padL = 48;
    const padR = 16;
    const padT = 16;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const pts = antoineResult.points;
    const minT = antoineResult.tStart;
    const maxT = antoineResult.tEnd;
    const maxP = Math.max(...pts.map((d) => d.p), antoineResult.pOut, 1e-6);

    const sx = (t: number) => padL + ((t - minT) / Math.max(1e-6, maxT - minT)) * plotW;
    const sy = (p: number) => padT + plotH - (p / maxP) * plotH;

    const pathD = pts
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${sx(d.t).toFixed(1)} ${sy(d.p).toFixed(1)}`)
      .join(' ');

    const curT = Number(antTC);
    const inPlotX = curT >= minT && curT <= maxT;

    return (
      <div className="pt-1">
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
          <span>Curva de saturación P_sat(T) en {antOutUnit}</span>
          <span className="font-mono tabular-nums">
            {minT} – {maxT} °C
          </span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const y = padT + plotH * frac;
            const val = maxP * (1 - frac);
            return (
              <g key={frac}>
                <line
                  x1={padL}
                  y1={y}
                  x2={w - padR}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeWidth="1"
                />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono"
                >
                  {val >= 100 ? val.toFixed(0) : val.toFixed(1)}
                </text>
              </g>
            );
          })}
          <path d={pathD} fill="none" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
          {inPlotX && (
            <>
              <line
                x1={sx(curT)}
                y1={padT}
                x2={sx(curT)}
                y2={padT + plotH}
                className="stroke-slate-400 dark:stroke-slate-600"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <circle
                cx={sx(curT)}
                cy={sy(antoineResult.pOut)}
                r="4.5"
                fill="#F59E0B"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </>
          )}
          <text x={padL} y={h - 8} className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono">
            {minT} °C
          </text>
          <text x={w - padR} y={h - 8} textAnchor="end" className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono">
            {maxT} °C
          </text>
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Quick tool filter bar */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400">Herramientas:</span>
        {(
          [
            ['todas', 'Ver todas (2)'],
            ['gas', 'T-01 · Gases Ideales'],
            ['antoine', 'T-02 · Presión de Vapor'],
          ] as [TermoToolFilter, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setToolFilter(id)}
            className={`px-3 py-1 rounded-full border font-medium transition-colors cursor-pointer ${
              toolFilter === id
                ? id === 'antoine'
                  ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  : 'border-cyan-500 bg-cyan-500/15 text-cyan-800 dark:text-cyan-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={`grid grid-cols-1 ${toolFilter === 'todas' ? 'lg:grid-cols-2' : 'max-w-2xl'} gap-6 items-start`}>
        {/* T-01: Ley de Gases Ideales (Cyan / Fluidos & Gases) */}
        {(toolFilter === 'todas' || toolFilter === 'gas') && (
          <CalculatorCard
            badge="T-01"
            title="Ley de Gases Ideales"
            subtitle="Calcula presión, volumen específico/total, moles o temperatura con R = 8.31446 J/(mol·K)."
            icon={<Wind className="w-5 h-5" aria-hidden="true" />}
            theme="cyan"
            onClear={clearGas}
          >
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit">
              {(['P', 'V', 'n', 'T'] as GasUnknown[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnknown(u)}
                  className={`px-3.5 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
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
              <div className="space-y-1.5">
                <label htmlFor="gas-p" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Presión (P) {unknown === 'P' && <span className={CALC_THEMES.cyan.accentText}>· incógnita</span>}
                </label>
                <div className={`flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] overflow-hidden focus-within:ring-2 ${cyanFocus}`}>
                  <input
                    id="gas-p"
                    type="number"
                    step="any"
                    value={unknown === 'P' && 'value' in gasResult && gasResult.value !== undefined ? String(Number(gasResult.value.toPrecision(6))) : pVal}
                    disabled={unknown === 'P'}
                    onChange={(e) => setPVal(e.target.value)}
                    className={baseInput}
                  />
                  <select
                    aria-label="Unidad de presión"
                    value={pUnit}
                    onChange={(e) => setPUnit(e.target.value as PressureUnit)}
                    className="border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="atm">atm</option>
                    <option value="bar">bar</option>
                    <option value="kPa">kPa</option>
                    <option value="psi">psi</option>
                    <option value="mmHg">mmHg</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="gas-v" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Volumen (V) {unknown === 'V' && <span className={CALC_THEMES.cyan.accentText}>· incógnita</span>}
                </label>
                <div className={`flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] overflow-hidden focus-within:ring-2 ${cyanFocus}`}>
                  <input
                    id="gas-v"
                    type="number"
                    step="any"
                    value={unknown === 'V' && 'value' in gasResult && gasResult.value !== undefined ? String(Number(gasResult.value.toPrecision(6))) : vVal}
                    disabled={unknown === 'V'}
                    onChange={(e) => setVVal(e.target.value)}
                    className={baseInput}
                  />
                  <select
                    aria-label="Unidad de volumen"
                    value={vUnit}
                    onChange={(e) => setVUnit(e.target.value as VolumeUnit)}
                    className="border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="L">L</option>
                    <option value="m3">m³</option>
                    <option value="mL">mL</option>
                    <option value="ft3">ft³</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="gas-n" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Cantidad de sustancia (n) {unknown === 'n' && <span className={CALC_THEMES.cyan.accentText}>· incógnita</span>}
                </label>
                <div className={`flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] overflow-hidden focus-within:ring-2 ${cyanFocus}`}>
                  <input
                    id="gas-n"
                    type="number"
                    step="any"
                    value={unknown === 'n' && 'value' in gasResult && gasResult.value !== undefined ? String(Number(gasResult.value.toPrecision(6))) : nVal}
                    disabled={unknown === 'n'}
                    onChange={(e) => setNVal(e.target.value)}
                    className={baseInput}
                  />
                  <select
                    aria-label="Unidad de cantidad de sustancia"
                    value={nUnit}
                    onChange={(e) => setNUnit(e.target.value as MolUnit)}
                    className="border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="mol">mol</option>
                    <option value="kmol">kmol</option>
                    <option value="lbmol">lbmol</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="gas-t" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Temperatura (T) {unknown === 'T' && <span className={CALC_THEMES.cyan.accentText}>· incógnita</span>}
                </label>
                <div className={`flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] overflow-hidden focus-within:ring-2 ${cyanFocus}`}>
                  <input
                    id="gas-t"
                    type="number"
                    step="any"
                    value={unknown === 'T' && 'value' in gasResult && gasResult.value !== undefined ? String(Number(gasResult.value.toPrecision(6))) : tVal}
                    disabled={unknown === 'T'}
                    onChange={(e) => setTVal(e.target.value)}
                    className={baseInput}
                  />
                  <select
                    aria-label="Unidad de temperatura"
                    value={tUnit}
                    onChange={(e) => setTUnit(e.target.value as TempUnit)}
                    className="border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="K">K</option>
                    <option value="C">°C</option>
                    <option value="F">°F</option>
                  </select>
                </div>
              </div>
            </div>

            <CalcDisplay
              theme="cyan"
              equation={'error' in gasResult ? 'PV = nRT' : gasResult.formula}
              value={'error' in gasResult ? undefined : fmt(gasResult.value)}
              unit={'error' in gasResult ? undefined : gasResult.unit === 'm3' ? 'm³' : gasResult.unit === 'ft3' ? 'ft³' : gasResult.unit}
              error={'error' in gasResult ? gasResult.error : undefined}
              extra={
                !('error' in gasResult) ? (
                  <span className="font-mono text-slate-400">R = 8.31446 J/(mol·K)</span>
                ) : undefined
              }
            />
          </CalculatorCard>
        )}

        {/* T-02: Presión de Vapor — Ecuación de Antoine (Amber / Calor y Cambio de Fase) */}
        {(toolFilter === 'todas' || toolFilter === 'antoine') && (
          <CalculatorCard
            badge="T-02"
            title="Presión de Vapor (Antoine)"
            subtitle="Estima presión de saturación y grafica la curva P_sat(T) usando constantes de referencia NIST."
            icon={<Flame className="w-5 h-5" aria-hidden="true" />}
            theme="amber"
            onClear={clearAntoine}
          >
            <div className="space-y-1.5">
              <label htmlFor="ant-preset" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Sustancia pura (preset)
              </label>
              <select
                id="ant-preset"
                value={presetId}
                onChange={(e) => selectPreset(e.target.value)}
                className={`w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#172235] px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 ${amberFocus}`}
              >
                {ANTOINE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.formula}) · {p.unitNote}
                  </option>
                ))}
                <option value="custom">Personalizado (editar A, B, C)</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  ['ant-a', 'Constante A', antA, setAntA],
                  ['ant-b', 'Constante B', antB, setAntB],
                  ['ant-c', 'Constante C', antC, setAntC],
                ] as const
              ).map(([id, label, val, setter]) => (
                <div key={id} className="space-y-1">
                  <label htmlFor={id} className="text-xs text-slate-600 dark:text-slate-400">
                    {label}
                  </label>
                  <input
                    id={id}
                    type="number"
                    step="any"
                    value={val}
                    onChange={(e) => {
                      setPresetId('custom');
                      setter(e.target.value);
                    }}
                    className={`w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${amberFocus}`}
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="ant-t" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Temperatura de operación
                </label>
                <div className={`flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172235] overflow-hidden focus-within:ring-2 ${amberFocus}`}>
                  <input
                    id="ant-t"
                    type="number"
                    step="any"
                    value={antTC}
                    onChange={(e) => setAntTC(e.target.value)}
                    className={baseInput}
                  />
                  <span className="border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-mono text-slate-600 dark:text-slate-300">
                    °C
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ant-unit" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Unidad de salida
                </label>
                <select
                  id="ant-unit"
                  value={antOutUnit}
                  onChange={(e) => setAntOutUnit(e.target.value as PressureUnit)}
                  className={`w-full h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#172235] px-3 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 ${amberFocus}`}
                >
                  <option value="kPa">kPa</option>
                  <option value="mmHg">mmHg</option>
                  <option value="bar">bar</option>
                  <option value="atm">atm</option>
                  <option value="psi">psi</option>
                </select>
              </div>
            </div>

            <CalcDisplay
              theme="amber"
              equation="log₁₀(P_mmHg) = A − B / (T_°C + C)"
              value={'error' in antoineResult ? undefined : fmt(antoineResult.pOut)}
              unit={'error' in antoineResult ? undefined : antOutUnit}
              error={'error' in antoineResult ? antoineResult.error : undefined}
              extra={
                !('error' in antoineResult) ? (
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                      <span>{fmt(antoineResult.pMmHg)} mmHg</span>
                      <span>·</span>
                      <span>{fmt(antoineResult.pKpa)} kPa</span>
                      <span>·</span>
                      <span>{fmt(antoineResult.pBar)} bar</span>
                      <span>·</span>
                      <span>{fmt(antoineResult.pAtm)} atm</span>
                    </div>
                    {antoineResult.outOfRange && activePreset && (
                      <p className="text-amber-300 font-sans inline-flex items-center gap-1 pt-0.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          Fuera del rango recomendado para {activePreset.name}: {activePreset.unitNote}.
                        </span>
                      </p>
                    )}
                  </div>
                ) : undefined
              }
            />

            {renderAntoineChart()}
          </CalculatorCard>
        )}
      </div>
    </div>
  );
};

