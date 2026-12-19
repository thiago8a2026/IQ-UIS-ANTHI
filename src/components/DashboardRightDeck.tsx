import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Box,
  Calculator,
  FileText,
  Lightbulb,
  Users,
  Wrench,
} from 'lucide-react';
import { ANTOINE_PRESETS, REACTION_PRESETS } from '../data/antoineAndReactions';
import { fetchPublishedExams, fetchTips } from '../services/communityService';
import type { AppTab, CommunityTip, ExamResource } from '../types';

const R_SI = 8.314462618;
const P_TO_PA: Record<string, number> = {
  atm: 101325,
  bar: 100000,
  kPa: 1000,
  psi: 6894.757,
  mmHg: 133.3224,
};
const V_TO_M3: Record<string, number> = {
  L: 1e-3,
  m3: 1,
  mL: 1e-6,
};
const MOLFLOW_TO_MOLS: Record<string, number> = {
  'lb-mol/h': 453.59237 / 3600,
  'kmol/h': 1000 / 3600,
  'mol/h': 1 / 3600,
  'mol/s': 1,
};
const POWER_TO_W: Record<string, number> = {
  'BTU/h': 0.29307107,
  kW: 1000,
  W: 1,
  'kcal/h': 1.163,
  'kJ/h': 1000 / 3600,
  hp: 745.69987,
};

function fmt(num: number, digits = 2): string {
  if (!Number.isFinite(num)) return '—';
  if (Math.abs(num) >= 1e5 || (Math.abs(num) > 0 && Math.abs(num) < 1e-3)) {
    return num.toExponential(2);
  }
  return num.toLocaleString('es-CO', { maximumFractionDigits: digits });
}

interface FeedItem {
  id: string;
  title: string;
  meta: string;
  kind: 'exam' | 'tip';
  targetTab: AppTab;
}

interface DashboardRightDeckProps {
  onNavigate: (tab: AppTab) => void;
}

export const DashboardRightDeck: React.FC<DashboardRightDeckProps> = ({ onNavigate }) => {
  // --- Card 1: Termodinámica ---
  const [gasUnknown, setGasUnknown] = useState<'P' | 'V' | 'n' | 'T'>('P');
  const [gP, setGP] = useState('1');
  const [gPUnit, setGPUnit] = useState('atm');
  const [gV, setGV] = useState('22.4');
  const [gVUnit, setGVUnit] = useState('L');
  const [gN, setGN] = useState('1');
  const [gT, setGT] = useState('298.15');
  const [gasCalculated, setGasCalculated] = useState(false);

  const gasOut = useMemo(() => {
    const P = Number(gP) * (P_TO_PA[gPUnit] ?? 101325);
    const V = Number(gV) * (V_TO_M3[gVUnit] ?? 1e-3);
    const n = Number(gN);
    const T = Number(gT);
    if (gasUnknown === 'P') {
      if (V <= 0 || n <= 0 || T <= 0 || Number.isNaN(V + n + T)) return null;
      return { label: 'P', value: (n * R_SI * T) / V / (P_TO_PA[gPUnit] ?? 101325), unit: gPUnit };
    }
    if (gasUnknown === 'V') {
      if (P <= 0 || n <= 0 || T <= 0 || Number.isNaN(P + n + T)) return null;
      return { label: 'V', value: (n * R_SI * T) / P / (V_TO_M3[gVUnit] ?? 1e-3), unit: gVUnit };
    }
    if (gasUnknown === 'n') {
      if (P <= 0 || V <= 0 || T <= 0 || Number.isNaN(P + V + T)) return null;
      return { label: 'n', value: (P * V) / (R_SI * T), unit: 'mol' };
    }
    if (P <= 0 || V <= 0 || n <= 0 || Number.isNaN(P + V + n)) return null;
    return { label: 'T', value: (P * V) / (n * R_SI), unit: 'K' };
  }, [gasUnknown, gP, gPUnit, gV, gVUnit, gN, gT]);

  const [antTab, setAntTab] = useState<'vapor' | 'detalle'>('vapor');
  const [antId, setAntId] = useState('agua');
  const [antT, setAntT] = useState('25');
  const antPreset = ANTOINE_PRESETS.find((p) => p.id === antId) ?? ANTOINE_PRESETS[0];
  const antOut = useMemo(() => {
    const T = Number(antT);
    if (Number.isNaN(T) || T + antPreset.C <= 0) return null;
    const mmHg = Math.pow(10, antPreset.A - antPreset.B / (T + antPreset.C));
    const kPa = (mmHg * 133.3224) / 1000;
    const atm = mmHg / 760;
    const outOfRange = T < antPreset.tMinC || T > antPreset.tMaxC;
    return { mmHg, kPa, atm, outOfRange };
  }, [antPreset, antT]);

  // --- Card 2: Balance de Materia y Energía + Diluciones ---
  const [balMode, setBalMode] = useState<'balance' | 'dilucion'>('balance');

  // Row 1: Flujo molar
  const [flowVal, setFlowVal] = useState('10');
  const [flowFrom, setFlowFrom] = useState('lb-mol/h');
  const [flowTo, setFlowTo] = useState('kmol/h');
  const flowOut = useMemo(() => {
    const v = Number(flowVal);
    if (Number.isNaN(v)) return null;
    return (v * (MOLFLOW_TO_MOLS[flowFrom] ?? 1)) / (MOLFLOW_TO_MOLS[flowTo] ?? 1);
  }, [flowVal, flowFrom, flowTo]);

  // Row 2: Potencia / Energía por tiempo
  const [pwrVal, setPwrVal] = useState('1000');
  const [pwrFrom, setPwrFrom] = useState('BTU/h');
  const [pwrTo, setPwrTo] = useState('kW');
  const pwrOut = useMemo(() => {
    const v = Number(pwrVal);
    if (Number.isNaN(v)) return null;
    return (v * (POWER_TO_W[pwrFrom] ?? 1)) / (POWER_TO_W[pwrTo] ?? 1);
  }, [pwrVal, pwrFrom, pwrTo]);

  // Reactivo Límite
  const [rxnId, setRxnId] = useState(REACTION_PRESETS[0].id);
  const [amtA, setAmtA] = useState('100');
  const [amtB, setAmtB] = useState('30');
  const rxn = REACTION_PRESETS.find((r) => r.id === rxnId) ?? REACTION_PRESETS[0];
  const rxnOut = useMemo(() => {
    const nA = Number(amtA) / rxn.reactantA.molarMass;
    const nB = Number(amtB) / rxn.reactantB.molarMass;
    if (Number.isNaN(nA + nB) || nA <= 0 || nB <= 0) return null;
    const eA = nA / rxn.reactantA.coeff;
    const eB = nB / rxn.reactantB.coeff;
    const lim = eA <= eB ? rxn.reactantA.name : rxn.reactantB.name;
    const prodG = Math.min(eA, eB) * rxn.productC.coeff * rxn.productC.molarMass;
    return { lim, prodName: rxn.productC.name, prodG };
  }, [rxn, amtA, amtB]);

  // Diluciones C1V1 = C2V2
  const [c1, setC1] = useState('1');
  const [c2, setC2] = useState('0.1');
  const [v2, setV2] = useState('250');
  const dilOut = useMemo(() => {
    const C1 = Number(c1);
    const C2 = Number(c2);
    const V2 = Number(v2);
    if (C1 <= 0 || C2 <= 0 || V2 <= 0 || Number.isNaN(C1 + C2 + V2)) return null;
    const v1 = (C2 * V2) / C1;
    return { v1, solvent: V2 - v1 };
  }, [c1, c2, v2]);

  // --- Card 3 Left: Simulador de Notas UIS (30% - 30% - 40%) ---
  const [corte1, setCorte1] = useState('4.2');
  const [corte2, setCorte2] = useState('3.8');
  const [corte3, setCorte3] = useState('');

  const gradeStats = useMemo(() => {
    const n1 = corte1.trim() === '' ? null : Number(corte1);
    const n2 = corte2.trim() === '' ? null : Number(corte2);
    const n3 = corte3.trim() === '' ? null : Number(corte3);

    const safe1 = n1 !== null && !Number.isNaN(n1) ? n1 : null;
    const safe2 = n2 !== null && !Number.isNaN(n2) ? n2 : null;
    const safe3 = n3 !== null && !Number.isNaN(n3) ? n3 : null;

    if (safe1 !== null && safe2 !== null && safe3 !== null) {
      const final = safe1 * 0.3 + safe2 * 0.3 + safe3 * 0.4;
      return { mode: 'final' as const, final };
    }

    const accum = (safe1 ?? 0) * 0.3 + (safe2 ?? 0) * 0.3 + (safe3 ?? 0) * 0.4;
    const remWeight =
      (safe1 === null ? 0.3 : 0) + (safe2 === null ? 0.3 : 0) + (safe3 === null ? 0.4 : 0);
    if (remWeight <= 0) return { mode: 'final' as const, final: accum };

    const req30 = (3.0 - accum) / remWeight;
    const req35 = (3.5 - accum) / remWeight;
    return { mode: 'pending' as const, accum, req30, req35 };
  }, [corte1, corte2, corte3]);

  // --- Card 3 Right: Últimos Aportes de Comunidad ---
  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [exams, tips] = await Promise.all([
          fetchPublishedExams().catch((): ExamResource[] => []),
          fetchTips().catch((): CommunityTip[] => []),
        ]);
        if (!active) return;

        const mappedExams: (FeedItem & { ts: number })[] = exams.slice(0, 2).map((e) => ({
          id: `exam-${e.id}`,
          title: `${e.type} · ${e.subject}`,
          meta: `${e.period} · ${e.solutionStatus}`,
          kind: 'exam',
          targetTab: 'examenes',
          ts: e.createdAt,
        }));

        const mappedTips: (FeedItem & { ts: number })[] = tips.slice(0, 2).map((t) => ({
          id: `tip-${t.id}`,
          title: t.title,
          meta: `${t.subject} (${t.semester}.° Sem.)`,
          kind: 'tip',
          targetTab: 'comunidad',
          ts: t.createdAt,
        }));

        const combined = [...mappedExams, ...mappedTips]
          .sort((a, b) => b.ts - a.ts)
          .slice(0, 3)
          .map(({ ts: _ts, ...item }) => item);

        setFeedItems(combined);
      } finally {
        if (active) setFeedLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const cardCls =
    'rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] p-3.5 sm:p-4 shadow-xs dark:shadow-none';
  const inputCls =
    'w-full min-w-0 rounded-md border border-slate-300 dark:border-slate-700/80 bg-slate-50 dark:bg-[#1A2536] px-2 py-1 text-[11px] font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#00A859] disabled:opacity-55';
  const selectCls =
    'min-w-0 rounded-md border border-slate-300 dark:border-slate-700/80 bg-slate-50 dark:bg-[#1A2536] px-1.5 py-1 text-[11px] text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#00A859]';

  return (
    <aside aria-label="Herramientas por materia" className="flex flex-col gap-3.5">
      {/* CARD 1: HERRAMIENTAS DE TERMODINÁMICA */}
      <section className={cardCls}>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-display font-bold uppercase tracking-wide text-slate-900 dark:text-slate-100 min-w-0 truncate">
            <Wrench className="w-3.5 h-3.5 text-[#00A859] shrink-0" aria-hidden="true" />
            <span className="truncate">Herramientas de Termodinámica</span>
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('calculadoras')}
            title="Abrir vista ampliada"
            aria-label="Abrir calculadoras completas"
            className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Ampliar</span>
            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Left: Gas Ideal */}
          <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1524]/70 p-2.5 flex flex-col justify-between gap-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                  Gas Ideal (PV = nRT)
                </span>
                <div className="flex items-center gap-0.5">
                  {(['P', 'V', 'n', 'T'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        setGasUnknown(u);
                        setGasCalculated(false);
                      }}
                      className={`w-5 h-5 rounded text-[10px] font-mono font-semibold cursor-pointer transition-colors ${
                        gasUnknown === u
                          ? 'bg-[#00A859] text-white'
                          : 'bg-slate-200/70 dark:bg-[#1E2B40] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                  <span className="block truncate">P ({gPUnit})</span>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      step="any"
                      disabled={gasUnknown === 'P'}
                      value={gasUnknown === 'P' && gasOut ? gasOut.value.toFixed(2) : gP}
                      onChange={(e) => setGP(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </label>

                <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                  <span className="block truncate">V ({gVUnit === 'm3' ? 'm³' : 'L'})</span>
                  <input
                    type="number"
                    step="any"
                    disabled={gasUnknown === 'V'}
                    value={gasUnknown === 'V' && gasOut ? gasOut.value.toFixed(2) : gV}
                    onChange={(e) => setGV(e.target.value)}
                    className={inputCls}
                  />
                </label>

                <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                  <span>n (mol)</span>
                  <input
                    type="number"
                    step="any"
                    disabled={gasUnknown === 'n'}
                    value={gasUnknown === 'n' && gasOut ? gasOut.value.toFixed(3) : gN}
                    onChange={(e) => setGN(e.target.value)}
                    className={inputCls}
                  />
                </label>

                <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                  <span>T (K)</span>
                  <input
                    type="number"
                    step="any"
                    disabled={gasUnknown === 'T'}
                    value={gasUnknown === 'T' && gasOut ? gasOut.value.toFixed(1) : gT}
                    onChange={(e) => setGT(e.target.value)}
                    className={inputCls}
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-1">
                <select
                  aria-label="Unidad de presión"
                  value={gPUnit}
                  onChange={(e) => setGPUnit(e.target.value)}
                  className={`${selectCls} flex-1 font-mono`}
                >
                  <option value="atm">atm</option>
                  <option value="bar">bar</option>
                  <option value="kPa">kPa</option>
                  <option value="psi">psi</option>
                </select>
                <select
                  aria-label="Unidad de volumen"
                  value={gVUnit}
                  onChange={(e) => setGVUnit(e.target.value)}
                  className={`${selectCls} w-14 font-mono`}
                >
                  <option value="L">L</option>
                  <option value="m3">m³</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setGasCalculated(true)}
              className="w-full rounded-md bg-[#00A859] hover:bg-emerald-600 py-1.5 px-2 text-[11px] font-semibold text-white transition-colors cursor-pointer truncate font-mono tabular-nums"
            >
              {gasCalculated && gasOut
                ? `${gasOut.label} = ${fmt(gasOut.value, 3)} ${gasOut.unit === 'm3' ? 'm³' : gasOut.unit}`
                : 'Calcular Incógnita'}
            </button>
          </div>

          {/* Right: Ecuación de Antoine */}
          <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1524]/70 p-2.5 flex flex-col justify-between gap-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                <button
                  type="button"
                  onClick={() => setAntTab('vapor')}
                  className={`text-[10px] font-semibold pb-0.5 border-b-2 transition-colors cursor-pointer ${
                    antTab === 'vapor'
                      ? 'border-[#00A859] text-emerald-700 dark:text-emerald-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Presión Vapor
                </button>
                <button
                  type="button"
                  onClick={() => setAntTab('detalle')}
                  className={`text-[10px] font-semibold pb-0.5 border-b-2 transition-colors cursor-pointer ${
                    antTab === 'detalle'
                      ? 'border-[#00A859] text-emerald-700 dark:text-emerald-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Constantes
                </button>
              </div>

              <div>
                <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                  Ecuación de Antoine
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {antTab === 'vapor' ? 'log₁₀(P) = A − B / (T + C)' : antPreset.unitNote}
                </p>
              </div>

              {antTab === 'vapor' ? (
                <div className="grid grid-cols-[1fr_62px] gap-1.5">
                  <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400 min-w-0">
                    <span>Compuesto</span>
                    <select
                      value={antId}
                      onChange={(e) => setAntId(e.target.value)}
                      className={`${selectCls} w-full`}
                    >
                      {ANTOINE_PRESETS.slice(0, 7).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.formula})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                    <span>T (°C)</span>
                    <input
                      type="number"
                      step="any"
                      value={antT}
                      onChange={(e) => setAntT(e.target.value)}
                      className={inputCls}
                    />
                  </label>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1 text-center font-mono tabular-nums text-[10px]">
                  <div className="rounded bg-white dark:bg-[#172235] border border-slate-200 dark:border-slate-700/70 py-1 px-1">
                    <span className="block text-slate-400 text-[9px]">A</span>
                    <strong className="text-slate-800 dark:text-slate-100">{antPreset.A.toFixed(3)}</strong>
                  </div>
                  <div className="rounded bg-white dark:bg-[#172235] border border-slate-200 dark:border-slate-700/70 py-1 px-1">
                    <span className="block text-slate-400 text-[9px]">B</span>
                    <strong className="text-slate-800 dark:text-slate-100">{antPreset.B.toFixed(1)}</strong>
                  </div>
                  <div className="rounded bg-white dark:bg-[#172235] border border-slate-200 dark:border-slate-700/70 py-1 px-1">
                    <span className="block text-slate-400 text-[9px]">C</span>
                    <strong className="text-slate-800 dark:text-slate-100">{antPreset.C.toFixed(2)}</strong>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-1 border-t border-slate-200/70 dark:border-slate-800 flex items-baseline justify-between gap-1">
              <div className="font-mono tabular-nums">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  P<sub>sat</sub> ={' '}
                </span>
                <span className="text-sm font-bold text-amber-600 dark:text-[#F59E0B]">
                  {antOut ? `${fmt(antOut.kPa, 2)} kPa` : '—'}
                </span>
              </div>
              {antOut?.outOfRange ? (
                <span
                  title={`Rango válido: ${antPreset.tMinC} a ${antPreset.tMaxC} °C`}
                  className="inline-flex items-center gap-0.5 text-[9px] text-amber-600 dark:text-amber-400 shrink-0"
                >
                  <AlertCircle className="w-3 h-3" aria-hidden="true" />
                  Rango
                </span>
              ) : (
                antOut && (
                  <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                    {fmt(antOut.mmHg, 1)} mmHg
                  </span>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CARD 2: BALANCE DE MATERIA Y ENERGÍA (+ Diluciones C1V1=C2V2) */}
      <section className={cardCls}>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-display font-bold uppercase tracking-wide text-slate-900 dark:text-slate-100 min-w-0 truncate">
            <Box className="w-3.5 h-3.5 text-[#00A859] shrink-0" aria-hidden="true" />
            <span className="truncate">
              {balMode === 'balance' ? 'Balance de Materia y Energía' : 'Química General · Dilución'}
            </span>
          </h2>

          <div className="flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#0D1524] p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setBalMode('balance')}
              className={`px-2 py-0.5 text-[10px] font-medium rounded cursor-pointer transition-colors ${
                balMode === 'balance'
                  ? 'bg-white dark:bg-[#1A263A] text-emerald-700 dark:text-emerald-400 font-semibold shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Balance
            </button>
            <button
              type="button"
              onClick={() => setBalMode('dilucion')}
              className={`px-2 py-0.5 text-[10px] font-medium rounded cursor-pointer transition-colors ${
                balMode === 'dilucion'
                  ? 'bg-white dark:bg-[#1A263A] text-emerald-700 dark:text-emerald-400 font-semibold shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Dilución
            </button>
          </div>
        </div>

        {balMode === 'balance' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Conversor de Unidades */}
            <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1524]/70 p-2.5 space-y-2">
              <span className="block text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                Conversor de Unidades
              </span>

              {/* Flujo Molar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                  <span>Flujo molar</span>
                  <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                    {flowOut !== null ? `= ${fmt(flowOut, 3)}` : '—'}
                  </span>
                </div>
                <div className="grid grid-cols-[44px_1fr_auto_1fr] items-center gap-1">
                  <input
                    type="number"
                    step="any"
                    aria-label="Valor flujo molar"
                    value={flowVal}
                    onChange={(e) => setFlowVal(e.target.value)}
                    className={`${inputCls} px-1.5`}
                  />
                  <select
                    aria-label="Unidad flujo origen"
                    value={flowFrom}
                    onChange={(e) => setFlowFrom(e.target.value)}
                    className={`${selectCls} font-mono text-[10px] px-1`}
                  >
                    {Object.keys(MOLFLOW_TO_MOLS).map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                  <span className="text-[10px] text-slate-400">→</span>
                  <select
                    aria-label="Unidad flujo destino"
                    value={flowTo}
                    onChange={(e) => setFlowTo(e.target.value)}
                    className={`${selectCls} font-mono text-[10px] px-1`}
                  >
                    {Object.keys(MOLFLOW_TO_MOLS).map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Potencia / Calor */}
              <div className="space-y-1 pt-0.5">
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                  <span>Energía / tiempo</span>
                  <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-[#F59E0B]">
                    {pwrOut !== null ? `= ${fmt(pwrOut, 3)}` : '—'}
                  </span>
                </div>
                <div className="grid grid-cols-[44px_1fr_auto_1fr] items-center gap-1">
                  <input
                    type="number"
                    step="any"
                    aria-label="Valor potencia"
                    value={pwrVal}
                    onChange={(e) => setPwrVal(e.target.value)}
                    className={`${inputCls} px-1.5`}
                  />
                  <select
                    aria-label="Unidad potencia origen"
                    value={pwrFrom}
                    onChange={(e) => setPwrFrom(e.target.value)}
                    className={`${selectCls} font-mono text-[10px] px-1`}
                  >
                    {Object.keys(POWER_TO_W).map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                  <span className="text-[10px] text-slate-400">→</span>
                  <select
                    aria-label="Unidad potencia destino"
                    value={pwrTo}
                    onChange={(e) => setPwrTo(e.target.value)}
                    className={`${selectCls} font-mono text-[10px] px-1`}
                  >
                    {Object.keys(POWER_TO_W).map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Reactivo Límite */}
            <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1524]/70 p-2.5 flex flex-col justify-between gap-2">
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                  Reactivo Límite
                </span>

                <div className="flex items-center justify-center gap-1 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                  <span className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1A2536] px-1.5 py-0.5 font-semibold">
                    {rxn.reactantA.name}
                  </span>
                  <span className="text-slate-400">+</span>
                  <span className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1A2536] px-1.5 py-0.5 font-semibold">
                    {rxn.reactantB.name}
                  </span>
                  <span className="text-[#00A859] font-bold">→</span>
                  <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                    {rxn.productC.name}
                  </span>
                </div>

                <select
                  aria-label="Seleccionar reacción"
                  value={rxnId}
                  onChange={(e) => setRxnId(e.target.value)}
                  className={`${selectCls} w-full text-[10px]`}
                >
                  {REACTION_PRESETS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.equation}
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-1.5">
                  <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                    <span className="truncate block">{rxn.reactantA.name} (g)</span>
                    <input
                      type="number"
                      step="any"
                      value={amtA}
                      onChange={(e) => setAmtA(e.target.value)}
                      className={inputCls}
                    />
                  </label>
                  <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                    <span className="truncate block">{rxn.reactantB.name} (g)</span>
                    <input
                      type="number"
                      step="any"
                      value={amtB}
                      onChange={(e) => setAmtB(e.target.value)}
                      className={inputCls}
                    />
                  </label>
                </div>
              </div>

              <div className="text-[10px] flex items-center justify-between gap-1 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                {rxnOut ? (
                  <>
                    <span className="text-slate-500 dark:text-slate-400">
                      Lim: <strong className="font-mono text-[#00A859] dark:text-emerald-400">{rxnOut.lim}</strong>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-100">
                      {fmt(rxnOut.prodG, 1)} g {rxnOut.prodName}
                    </span>
                  </>
                ) : (
                  <span className="text-slate-400">Ingresa masas &gt; 0 g</span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1524]/70 p-3 space-y-2.5">
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              Diluciones rápidas (<span className="font-mono font-semibold">C₁V₁ = C₂V₂</span>) para laboratorio de Química General y Analítica.
            </p>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                <span>C₁ madre (M)</span>
                <input type="number" step="any" value={c1} onChange={(e) => setC1(e.target.value)} className={inputCls} />
              </label>
              <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                <span>C₂ final (M)</span>
                <input type="number" step="any" value={c2} onChange={(e) => setC2(e.target.value)} className={inputCls} />
              </label>
              <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                <span>V₂ total (mL)</span>
                <input type="number" step="any" value={v2} onChange={(e) => setV2(e.target.value)} className={inputCls} />
              </label>
            </div>
            <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70 dark:border-slate-800 text-xs">
              {dilOut ? (
                <>
                  <span className="font-mono tabular-nums">
                    Alícuota V₁:{' '}
                    <strong className="text-[#00A859] dark:text-emerald-400">
                      {fmt(dilOut.v1, 2)} mL
                    </strong>
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {dilOut.solvent >= 0
                      ? `+ ${fmt(dilOut.solvent, 1)} mL solvente`
                      : 'C₂ > C₁'}
                  </span>
                </>
              ) : (
                <span className="text-slate-400 text-[11px]">Ingresa valores positivos</span>
              )}
            </div>
          </div>
        )}
      </section>

      {/* CARD 3: 2-Column Bottom Row (Simulador de Notas + Últimos Aportes) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Simulador de Notas & Promedio */}
        <section className={`${cardCls} flex flex-col justify-between gap-2.5`}>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onNavigate('simulador')}
              className="w-full text-left flex items-start justify-between gap-1 group cursor-pointer"
            >
              <span className="inline-flex items-start gap-1.5 text-[11px] font-display font-bold uppercase tracking-wide text-slate-900 dark:text-slate-100 group-hover:text-[#00A859] transition-colors leading-tight">
                <Calculator className="w-3.5 h-3.5 text-[#00A859] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Simulador de Notas</span>
              </span>
              <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-[#00A859] shrink-0" aria-hidden="true" />
            </button>

            <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
              Cálculo UIS (3 Cortes 30%-30%-40%)
            </p>

            <div className="grid grid-cols-3 gap-1.5">
              <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                <span>Corte 1</span>
                <input
                  type="number"
                  min={0}
                  max={5}
                  step={0.1}
                  value={corte1}
                  onChange={(e) => setCorte1(e.target.value)}
                  className={`${inputCls} text-center`}
                />
              </label>
              <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                <span>Corte 2</span>
                <input
                  type="number"
                  min={0}
                  max={5}
                  step={0.1}
                  value={corte2}
                  onChange={(e) => setCorte2(e.target.value)}
                  className={`${inputCls} text-center`}
                />
              </label>
              <label className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                <span>Corte 3</span>
                <input
                  type="number"
                  min={0}
                  max={5}
                  step={0.1}
                  placeholder="—"
                  value={corte3}
                  onChange={(e) => setCorte3(e.target.value)}
                  className={`${inputCls} text-center`}
                />
              </label>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 text-[10px] leading-snug font-mono tabular-nums">
            {gradeStats.mode === 'final' ? (
              <p className={gradeStats.final >= 3.0 ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
                Definitiva: {gradeStats.final.toFixed(2)} {gradeStats.final >= 3.0 ? '· Aprobada' : '· Reprobada'}
              </p>
            ) : (
              <p className="text-slate-600 dark:text-slate-300">
                Requerido:{' '}
                <strong className={gradeStats.req35 > 5 ? 'text-rose-500' : 'text-amber-600 dark:text-[#F59E0B]'}>
                  {Math.max(0, gradeStats.req35).toFixed(2)}
                </strong>{' '}
                para 3.5 ·{' '}
                <strong className={gradeStats.req30 > 5 ? 'text-rose-500' : 'text-emerald-700 dark:text-emerald-400'}>
                  {Math.max(0, gradeStats.req30).toFixed(2)}
                </strong>{' '}
                para 3.0
              </p>
            )}
          </div>
        </section>

        {/* Últimos Aportes de Comunidad */}
        <section className={`${cardCls} flex flex-col justify-between gap-2`}>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onNavigate('comunidad')}
              className="w-full text-left flex items-start justify-between gap-1 group cursor-pointer"
            >
              <span className="inline-flex items-start gap-1.5 text-[11px] font-display font-bold uppercase tracking-wide text-slate-900 dark:text-slate-100 group-hover:text-[#00A859] transition-colors leading-tight">
                <Users className="w-3.5 h-3.5 text-[#00A859] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Últimos Aportes</span>
              </span>
              <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-[#00A859] shrink-0" aria-hidden="true" />
            </button>

            {feedLoading ? (
              <div className="space-y-2 py-1">
                <div className="h-7 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
                <div className="h-7 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
                <div className="h-7 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              </div>
            ) : feedItems.length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 py-2">
                Aún no hay aportes publicados. Comparte el primero en Comunidad.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {feedItems.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.targetTab)}
                      className="w-full text-left rounded-md px-1.5 py-1 -mx-1.5 hover:bg-slate-100 dark:hover:bg-[#172235] transition-colors flex items-start gap-1.5 cursor-pointer"
                    >
                      {item.kind === 'exam' ? (
                        <FileText className="w-3 h-3 text-[#00A859] shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <Lightbulb className="w-3 h-3 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-medium text-slate-800 dark:text-slate-200 line-clamp-1">
                          {item.title}
                        </span>
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {item.meta}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </aside>
  );
};
