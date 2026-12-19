import React, { useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { ANTOINE_PRESETS } from '../../data/antoineAndReactions';

const R_SI = 8.314462618; // Pa·m³/(mol·K)

type GasUnknown = 'P' | 'V' | 'n' | 'T';
type PressureUnit = 'atm' | 'bar' | 'kPa' | 'psi' | 'mmHg';
type VolumeUnit = 'L' | 'm3' | 'mL' | 'ft3';
type MolUnit = 'mol' | 'kmol' | 'lbmol';
type TempUnit = 'K' | 'C' | 'F';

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
    // T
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

    // Curve points for SVG plot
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

  const inputCls =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-[#00A859] disabled:bg-slate-100 dark:disabled:bg-slate-900 disabled:text-slate-400';
  const selectCls =
    'rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00A859]';

  // Build SVG path for Antoine curve
  const renderAntoineChart = () => {
    if ('error' in antoineResult || antoineResult.points.length < 2) return null;
    const w = 440;
    const h = 160;
    const padL = 48;
    const padR = 16;
    const padT = 16;
    const padB = 28;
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
      <div className="pt-2">
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
          <span>Curva P_sat(T) en {antOutUnit}</span>
          <span className="font-mono tabular-nums">
            {minT} – {maxT} °C
          </span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
          {/* Grid lines */}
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
          <path d={pathD} fill="none" stroke="#00A859" strokeWidth="2.5" strokeLinecap="round" />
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
                fill="#00A859"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </>
          )}
          <text
            x={padL}
            y={h - 8}
            className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono"
          >
            {minT} °C
          </text>
          <text
            x={w - padR}
            y={h - 8}
            textAnchor="end"
            className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono"
          >
            {maxT} °C
          </text>
        </svg>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Ideal Gas Law */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div>
          <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
            Ley de Gas Ideal (PV = nRT)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Selecciona la incógnita y ajusta unidades. Usa R = 8.31446 J/(mol·K).
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
          {(['P', 'V', 'n', 'T'] as GasUnknown[]).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => setUnknown(u)}
              className={`px-3.5 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                unknown === u
                  ? 'bg-white dark:bg-slate-900 text-[#00A859] shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Calcular {u}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="gas-p" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Presión (P) {unknown === 'P' && '· incógnita'}
            </label>
            <div className="flex gap-2">
              <input
                id="gas-p"
                type="number"
                step="any"
                value={unknown === 'P' && 'value' in gasResult && gasResult.value !== undefined ? String(Number(gasResult.value.toPrecision(6))) : pVal}
                disabled={unknown === 'P'}
                onChange={(e) => setPVal(e.target.value)}
                className={inputCls}
              />
              <select
                aria-label="Unidad de presión"
                value={pUnit}
                onChange={(e) => setPUnit(e.target.value as PressureUnit)}
                className={selectCls}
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
              Volumen (V) {unknown === 'V' && '· incógnita'}
            </label>
            <div className="flex gap-2">
              <input
                id="gas-v"
                type="number"
                step="any"
                value={unknown === 'V' && 'value' in gasResult && gasResult.value !== undefined ? String(Number(gasResult.value.toPrecision(6))) : vVal}
                disabled={unknown === 'V'}
                onChange={(e) => setVVal(e.target.value)}
                className={inputCls}
              />
              <select
                aria-label="Unidad de volumen"
                value={vUnit}
                onChange={(e) => setVUnit(e.target.value as VolumeUnit)}
                className={selectCls}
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
              Moles (n) {unknown === 'n' && '· incógnita'}
            </label>
            <div className="flex gap-2">
              <input
                id="gas-n"
                type="number"
                step="any"
                value={unknown === 'n' && 'value' in gasResult && gasResult.value !== undefined ? String(Number(gasResult.value.toPrecision(6))) : nVal}
                disabled={unknown === 'n'}
                onChange={(e) => setNVal(e.target.value)}
                className={inputCls}
              />
              <select
                aria-label="Unidad de cantidad de sustancia"
                value={nUnit}
                onChange={(e) => setNUnit(e.target.value as MolUnit)}
                className={selectCls}
              >
                <option value="mol">mol</option>
                <option value="kmol">kmol</option>
                <option value="lbmol">lbmol</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gas-t" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Temperatura (T) {unknown === 'T' && '· incógnita'}
            </label>
            <div className="flex gap-2">
              <input
                id="gas-t"
                type="number"
                step="any"
                value={unknown === 'T' && 'value' in gasResult && gasResult.value !== undefined ? String(Number(gasResult.value.toPrecision(6))) : tVal}
                disabled={unknown === 'T'}
                onChange={(e) => setTVal(e.target.value)}
                className={inputCls}
              />
              <select
                aria-label="Unidad de temperatura"
                value={tUnit}
                onChange={(e) => setTUnit(e.target.value as TempUnit)}
                className={selectCls}
              >
                <option value="K">K</option>
                <option value="C">°C</option>
                <option value="F">°F</option>
              </select>
            </div>
          </div>
        </div>

        {/* Result Box */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4">
          {'error' in gasResult ? (
            <p className="text-xs text-rose-600 dark:text-rose-400 inline-flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{gasResult.error}</span>
            </p>
          ) : (
            <div className="space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {gasResult.formula}
              </div>
              <div className="flex items-baseline gap-2 font-mono tabular-nums">
                <span className="text-3xl font-semibold text-slate-900 dark:text-slate-100">
                  {fmt(gasResult.value)}
                </span>
                <span className="text-sm text-emerald-700 dark:text-emerald-400 font-medium">
                  {gasResult.unit}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Antoine Vapor Pressure */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
              Ecuación de Antoine (Presión de Vapor)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
              log₁₀(P_mmHg) = A − B / (T_°C + C)
            </p>
          </div>
          <select
            aria-label="Sustancia preset"
            value={presetId}
            onChange={(e) => selectPreset(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
          >
            {ANTOINE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.formula})
              </option>
            ))}
            <option value="custom">Personalizado</option>
          </select>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1">
            <label htmlFor="ant-a" className="text-xs text-slate-600 dark:text-slate-400">
              A
            </label>
            <input
              id="ant-a"
              type="number"
              step="any"
              value={antA}
              onChange={(e) => {
                setPresetId('custom');
                setAntA(e.target.value);
              }}
              className={inputCls}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ant-b" className="text-xs text-slate-600 dark:text-slate-400">
              B
            </label>
            <input
              id="ant-b"
              type="number"
              step="any"
              value={antB}
              onChange={(e) => {
                setPresetId('custom');
                setAntB(e.target.value);
              }}
              className={inputCls}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ant-c" className="text-xs text-slate-600 dark:text-slate-400">
              C
            </label>
            <input
              id="ant-c"
              type="number"
              step="any"
              value={antC}
              onChange={(e) => {
                setPresetId('custom');
                setAntC(e.target.value);
              }}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="ant-t" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Temperatura (°C)
            </label>
            <input
              id="ant-t"
              type="number"
              step="any"
              value={antTC}
              onChange={(e) => setAntTC(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ant-unit" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Unidad de salida
            </label>
            <select
              id="ant-unit"
              value={antOutUnit}
              onChange={(e) => setAntOutUnit(e.target.value as PressureUnit)}
              className={`${selectCls} w-full h-[38px]`}
            >
              <option value="kPa">kPa</option>
              <option value="mmHg">mmHg</option>
              <option value="bar">bar</option>
              <option value="atm">atm</option>
              <option value="psi">psi</option>
            </select>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-2">
          {'error' in antoineResult ? (
            <p className="text-xs text-rose-600 dark:text-rose-400">{antoineResult.error}</p>
          ) : (
            <>
              <div className="flex items-baseline gap-2 font-mono tabular-nums">
                <span className="text-3xl font-semibold text-slate-900 dark:text-slate-100">
                  {fmt(antoineResult.pOut)}
                </span>
                <span className="text-sm text-emerald-700 dark:text-emerald-400 font-medium">
                  {antOutUnit}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                <span>{fmt(antoineResult.pMmHg)} mmHg</span>
                <span aria-hidden="true">·</span>
                <span>{fmt(antoineResult.pKpa)} kPa</span>
                <span aria-hidden="true">·</span>
                <span>{fmt(antoineResult.pBar)} bar</span>
                <span aria-hidden="true">·</span>
                <span>{fmt(antoineResult.pAtm)} atm</span>
              </div>
              {antoineResult.outOfRange && activePreset && (
                <p className="text-xs text-amber-700 dark:text-amber-400 pt-1 inline-flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Fuera del rango recomendado para {activePreset.name}: {activePreset.unitNote}.
                  </span>
                </p>
              )}
            </>
          )}
        </div>

        {renderAntoineChart()}
      </div>
    </div>
  );
};
