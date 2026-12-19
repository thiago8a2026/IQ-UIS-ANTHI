import React, { useMemo, useState } from 'react';
import { REACTION_PRESETS } from '../../data/antoineAndReactions';

type ConvCategory = 'presion' | 'temperatura' | 'energia' | 'masa-moles' | 'caudal';

interface UnitDef {
  id: string;
  label: string;
  toBase: number;
}

const UNITS_BY_CAT: Record<Exclude<ConvCategory, 'temperatura' | 'masa-moles'>, UnitDef[]> = {
  presion: [
    { id: 'Pa', label: 'Pa', toBase: 1 },
    { id: 'kPa', label: 'kPa', toBase: 1000 },
    { id: 'bar', label: 'bar', toBase: 100000 },
    { id: 'atm', label: 'atm', toBase: 101325 },
    { id: 'psi', label: 'psi', toBase: 6894.757293 },
    { id: 'mmHg', label: 'mmHg (Torr)', toBase: 133.322387 },
  ],
  energia: [
    { id: 'J', label: 'J', toBase: 1 },
    { id: 'kJ', label: 'kJ', toBase: 1000 },
    { id: 'MJ', label: 'MJ', toBase: 1e6 },
    { id: 'cal', label: 'cal (term.)', toBase: 4.184 },
    { id: 'kcal', label: 'kcal', toBase: 4184 },
    { id: 'BTU', label: 'BTU (IT)', toBase: 1055.05585 },
    { id: 'kWh', label: 'kWh', toBase: 3.6e6 },
  ],
  caudal: [
    { id: 'm3/s', label: 'm³/s', toBase: 1 },
    { id: 'm3/h', label: 'm³/h', toBase: 1 / 3600 },
    { id: 'L/s', label: 'L/s', toBase: 1e-3 },
    { id: 'L/min', label: 'L/min', toBase: 1e-3 / 60 },
    { id: 'gpm', label: 'gal/min (US)', toBase: 3.785411784e-3 / 60 },
  ],
};

function fmt(num: number): string {
  if (!Number.isFinite(num)) return '—';
  if (Math.abs(num) >= 1e6 || (Math.abs(num) > 0 && Math.abs(num) < 1e-4)) {
    return num.toExponential(5);
  }
  return num.toLocaleString('es-CO', { maximumFractionDigits: 5 });
}

export const BalanceCalc: React.FC = () => {
  // Unit converter state
  const [cat, setCat] = useState<ConvCategory>('presion');
  const [convValue, setConvValue] = useState('1');
  const [fromUnit, setFromUnit] = useState('atm');
  const [toUnit, setToUnit] = useState('kPa');
  const [molarMass, setMolarMass] = useState('18.015');

  const changeCategory = (next: ConvCategory) => {
    setCat(next);
    if (next === 'presion') {
      setFromUnit('atm');
      setToUnit('kPa');
    } else if (next === 'temperatura') {
      setFromUnit('C');
      setToUnit('K');
    } else if (next === 'energia') {
      setFromUnit('kJ');
      setToUnit('BTU');
    } else if (next === 'masa-moles') {
      setFromUnit('g');
      setToUnit('mol');
    } else {
      setFromUnit('L/min');
      setToUnit('m3/h');
    }
  };

  const convResult = useMemo(() => {
    const val = Number(convValue);
    if (Number.isNaN(val)) return { error: 'Ingresa un número válido.' };

    if (cat === 'temperatura') {
      const toK = (v: number, u: string) =>
        u === 'K' ? v : u === 'C' ? v + 273.15 : u === 'F' ? (v - 32) * (5 / 9) + 273.15 : v * (5 / 9);
      const fromK = (k: number, u: string) =>
        u === 'K' ? k : u === 'C' ? k - 273.15 : u === 'F' ? (k - 273.15) * (9 / 5) + 32 : k * (9 / 5);
      const k = toK(val, fromUnit);
      return { value: fromK(k, toUnit), extra: `${fmt(k)} K · ${fmt(k - 273.15)} °C` };
    }

    if (cat === 'masa-moles') {
      const mm = Number(molarMass);
      if (Number.isNaN(mm) || mm <= 0) return { error: 'La masa molar debe ser mayor que cero.' };
      const toMol = (v: number, u: string) => {
        if (u === 'mol') return v;
        if (u === 'kmol') return v * 1000;
        if (u === 'g') return v / mm;
        if (u === 'kg') return (v * 1000) / mm;
        return (v * 453.59237) / mm; // lb
      };
      const fromMol = (m: number, u: string) => {
        if (u === 'mol') return m;
        if (u === 'kmol') return m / 1000;
        if (u === 'g') return m * mm;
        if (u === 'kg') return (m * mm) / 1000;
        return (m * mm) / 453.59237;
      };
      const mols = toMol(val, fromUnit);
      return { value: fromMol(mols, toUnit), extra: `${fmt(mols)} mol · ${fmt(mols * mm)} g` };
    }

    const list = UNITS_BY_CAT[cat];
    const uFrom = list.find((u) => u.id === fromUnit) ?? list[0];
    const uTo = list.find((u) => u.id === toUnit) ?? list[1] ?? list[0];
    const base = val * uFrom.toBase;
    return { value: base / uTo.toBase, extra: `${fmt(base)} ${list[0].label}` };
  }, [cat, convValue, fromUnit, toUnit, molarMass]);

  // Limiting reagent state
  const [rxnId, setRxnId] = useState(REACTION_PRESETS[0].id);
  const [inputMode, setInputMode] = useState<'mol' | 'g'>('g');
  const [amtA, setAmtA] = useState('100');
  const [amtB, setAmtB] = useState('30');

  const rxn = REACTION_PRESETS.find((r) => r.id === rxnId) ?? REACTION_PRESETS[0];

  const stoich = useMemo(() => {
    const aRaw = Number(amtA);
    const bRaw = Number(amtB);
    if ([aRaw, bRaw].some((x) => Number.isNaN(x) || x < 0)) {
      return { error: 'Las cantidades alimentadas deben ser mayores o iguales a cero.' };
    }
    const nA = inputMode === 'mol' ? aRaw : aRaw / rxn.reactantA.molarMass;
    const nB = inputMode === 'mol' ? bRaw : bRaw / rxn.reactantB.molarMass;

    if (nA === 0 && nB === 0) return { error: 'Ingresa alimentación para al menos un reactivo.' };

    const extentA = nA / rxn.reactantA.coeff;
    const extentB = nB / rxn.reactantB.coeff;
    const limiting = extentA <= extentB ? 'A' : 'B';
    const maxExtent = Math.min(extentA, extentB);

    const nARem = Math.max(0, nA - maxExtent * rxn.reactantA.coeff);
    const nBRem = Math.max(0, nB - maxExtent * rxn.reactantB.coeff);
    const nCProd = maxExtent * rxn.productC.coeff;
    const nDProd = rxn.productD ? maxExtent * rxn.productD.coeff : 0;

    const stoichNeed =
      limiting === 'A'
        ? (nA / rxn.reactantA.coeff) * rxn.reactantB.coeff
        : (nB / rxn.reactantB.coeff) * rxn.reactantA.coeff;
    const excessPct =
      limiting === 'A'
        ? stoichNeed > 0
          ? ((nB - stoichNeed) / stoichNeed) * 100
          : 0
        : stoichNeed > 0
          ? ((nA - stoichNeed) / stoichNeed) * 100
          : 0;

    return {
      nA,
      nB,
      limitingName: limiting === 'A' ? rxn.reactantA.name : rxn.reactantB.name,
      excessName: limiting === 'A' ? rxn.reactantB.name : rxn.reactantA.name,
      excessPct,
      nARem,
      nBRem,
      nCProd,
      nDProd,
    };
  }, [rxn, inputMode, amtA, amtB]);

  const inputCls =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-[#00A859]';
  const selectCls =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00A859]';

  const currentUnitOptions = () => {
    if (cat === 'temperatura') {
      return [
        { id: 'C', label: '°C' },
        { id: 'K', label: 'K' },
        { id: 'F', label: '°F' },
        { id: 'R', label: '°R (Rankine)' },
      ];
    }
    if (cat === 'masa-moles') {
      return [
        { id: 'g', label: 'g' },
        { id: 'kg', label: 'kg' },
        { id: 'lb', label: 'lb' },
        { id: 'mol', label: 'mol' },
        { id: 'kmol', label: 'kmol' },
      ];
    }
    return UNITS_BY_CAT[cat];
  };

  const options = currentUnitOptions();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Unit Converter */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div>
          <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
            Conversor de Unidades de Ingeniería
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Conversiones exactas para balances de materia, energía y transporte.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 w-fit">
          {(
            [
              ['presion', 'Presión'],
              ['temperatura', 'Temperatura'],
              ['energia', 'Energía'],
              ['masa-moles', 'Masa / Moles'],
              ['caudal', 'Caudal'],
            ] as [ConvCategory, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => changeCategory(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cat === id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label htmlFor="conv-val" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Valor
            </label>
            <input
              id="conv-val"
              type="number"
              step="any"
              value={convValue}
              onChange={(e) => setConvValue(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="conv-from" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              De
            </label>
            <select
              id="conv-from"
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value)}
              className={`${selectCls} h-[38px]`}
            >
              {options.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="conv-to" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              A
            </label>
            <select
              id="conv-to"
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value)}
              className={`${selectCls} h-[38px]`}
            >
              {options.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {cat === 'masa-moles' && (
          <div className="space-y-1 max-w-xs">
            <label htmlFor="conv-mm" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Masa molar (g/mol) · ej. H₂O = 18.015
            </label>
            <input
              id="conv-mm"
              type="number"
              step="any"
              value={molarMass}
              onChange={(e) => setMolarMass(e.target.value)}
              className={inputCls}
            />
          </div>
        )}

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4">
          {'error' in convResult ? (
            <p className="text-xs text-rose-600 dark:text-rose-400">{convResult.error}</p>
          ) : (
            <div className="space-y-1">
              <div className="flex items-baseline gap-2 font-mono tabular-nums">
                <span className="text-3xl font-semibold text-slate-900 dark:text-slate-100">
                  {fmt(convResult.value)}
                </span>
                <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                  {toUnit}
                </span>
              </div>
              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Referencia SI/base: {convResult.extra}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Limiting Reagent Calculator */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
              Reactivo Limitante y en Exceso
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
              {rxn.equation}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {(['g', 'mol'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setInputMode(m)}
                className={`px-3 py-1 text-xs font-mono font-medium rounded-md cursor-pointer ${
                  inputMode === m
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {m === 'g' ? 'Gramos' : 'Moles'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="rxn-select" className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Reacción estequiométrica
          </label>
          <select
            id="rxn-select"
            value={rxnId}
            onChange={(e) => setRxnId(e.target.value)}
            className={`${selectCls} font-sans h-[38px]`}
          >
            {REACTION_PRESETS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} — {r.equation}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="rxn-a" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Alimentación {rxn.reactantA.name} ({inputMode})
            </label>
            <input
              id="rxn-a"
              type="number"
              step="any"
              value={amtA}
              onChange={(e) => setAmtA(e.target.value)}
              className={inputCls}
            />
            <span className="block text-[11px] font-mono text-slate-400">
              PM = {rxn.reactantA.molarMass} g/mol
            </span>
          </div>
          <div className="space-y-1">
            <label htmlFor="rxn-b" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Alimentación {rxn.reactantB.name} ({inputMode})
            </label>
            <input
              id="rxn-b"
              type="number"
              step="any"
              value={amtB}
              onChange={(e) => setAmtB(e.target.value)}
              className={inputCls}
            />
            <span className="block text-[11px] font-mono text-slate-400">
              PM = {rxn.reactantB.molarMass} g/mol
            </span>
          </div>
        </div>

        {'error' in stoich ? (
          <p className="text-xs text-rose-600 dark:text-rose-400">{stoich.error}</p>
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Reactivo limitante
                </span>
                <span className="text-2xl font-display font-bold text-[#00A859] dark:text-emerald-400">
                  {stoich.limitingName}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  En exceso ({stoich.excessName})
                </span>
                <span className="text-xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {stoich.excessPct.toFixed(1)} %
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono tabular-nums border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-left">
                    <th className="py-2 pr-3 font-sans font-medium">Especie</th>
                    <th className="py-2 px-2 text-right font-sans font-medium">Moles salida</th>
                    <th className="py-2 pl-2 text-right font-sans font-medium">Masa salida (g)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-slate-800 dark:text-slate-200">
                  <tr>
                    <td className="py-2 pr-3">{rxn.reactantA.name} (remanente)</td>
                    <td className="py-2 px-2 text-right">{fmt(stoich.nARem)}</td>
                    <td className="py-2 pl-2 text-right">{fmt(stoich.nARem * rxn.reactantA.molarMass)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-3">{rxn.reactantB.name} (remanente)</td>
                    <td className="py-2 px-2 text-right">{fmt(stoich.nBRem)}</td>
                    <td className="py-2 pl-2 text-right">{fmt(stoich.nBRem * rxn.reactantB.molarMass)}</td>
                  </tr>
                  <tr className="font-semibold text-emerald-800 dark:text-emerald-300">
                    <td className="py-2 pr-3">{rxn.productC.name} (producto)</td>
                    <td className="py-2 px-2 text-right">{fmt(stoich.nCProd)}</td>
                    <td className="py-2 pl-2 text-right">{fmt(stoich.nCProd * rxn.productC.molarMass)}</td>
                  </tr>
                  {rxn.productD && (
                    <tr className="font-semibold text-emerald-800 dark:text-emerald-300">
                      <td className="py-2 pr-3">{rxn.productD.name} (producto)</td>
                      <td className="py-2 px-2 text-right">{fmt(stoich.nDProd)}</td>
                      <td className="py-2 pl-2 text-right">{fmt(stoich.nDProd * rxn.productD.molarMass)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
