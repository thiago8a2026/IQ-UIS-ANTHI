import React, { useState } from 'react';
import { Info } from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';
import { TermodinamicaCalc } from './TermodinamicaCalc';
import { BalanceCalc } from './BalanceCalc';
import { QuimicaLabCalc } from './QuimicaLabCalc';
import { PromedioSimulador } from './PromedioSimulador';

type CalcTab = 'termo' | 'balance' | 'quimica' | 'semestre';

const CALC_TABS: { id: CalcTab; label: string }[] = [
  { id: 'termo', label: 'Termodinámica' },
  { id: 'balance', label: 'Balance de Materia y Energía' },
  { id: 'quimica', label: 'Química General y Lab' },
  { id: 'semestre', label: 'Simulador de Notas' },
];

export const CalculatorToolbox: React.FC = () => {
  const [activeTab, setActiveTab] = useState<CalcTab>('termo');

  return (
    <section className="space-y-6" aria-label="Caja de herramientas de ingeniería">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/90 w-fit max-w-full">
          {CALC_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <p className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/70 px-4 py-2.5 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
        <Info className="w-4 h-4 text-[#00A859] shrink-0 mt-0.5" aria-hidden="true" />
        <span>{APP_CONFIG.DISCLAIMER}</span>
      </p>

      {activeTab === 'termo' && <TermodinamicaCalc />}
      {activeTab === 'balance' && <BalanceCalc />}
      {activeTab === 'quimica' && <QuimicaLabCalc />}
      {activeTab === 'semestre' && <PromedioSimulador />}
    </section>
  );
};
