import React, { useState } from 'react';
import { AlertCircle, Check, ChevronDown, ChevronUp, Copy, RotateCcw } from 'lucide-react';

export type CalcTheme = 'amber' | 'cyan' | 'emerald' | 'violet' | 'rose';

export interface CalcThemeTokens {
  topBorder: string;
  badge: string;
  iconBg: string;
  activeBtn: string;
  accentText: string;
  displayUnit: string;
  displayBorder: string;
  focusRing: string;
}

export const CALC_THEMES: Record<CalcTheme, CalcThemeTokens> = {
  amber: {
    topBorder: 'border-t-4 border-t-amber-500',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    iconBg: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-400',
    activeBtn: 'bg-amber-500 text-white shadow-xs',
    accentText: 'text-amber-700 dark:text-amber-400',
    displayUnit: 'text-amber-400',
    displayBorder: 'border-amber-500/40',
    focusRing: 'focus:ring-amber-500/35 focus:border-amber-500',
  },
  cyan: {
    topBorder: 'border-t-4 border-t-cyan-500',
    badge: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300',
    iconBg: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-400',
    activeBtn: 'bg-cyan-600 text-white shadow-xs',
    accentText: 'text-cyan-700 dark:text-cyan-400',
    displayUnit: 'text-cyan-400',
    displayBorder: 'border-cyan-500/40',
    focusRing: 'focus:ring-cyan-500/35 focus:border-cyan-500',
  },
  emerald: {
    topBorder: 'border-t-4 border-t-emerald-500',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    iconBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400',
    activeBtn: 'bg-[#00A859] text-white shadow-xs',
    accentText: 'text-emerald-700 dark:text-emerald-400',
    displayUnit: 'text-emerald-400',
    displayBorder: 'border-emerald-500/40',
    focusRing: 'focus:ring-emerald-500/35 focus:border-emerald-500',
  },
  violet: {
    topBorder: 'border-t-4 border-t-violet-500',
    badge: 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
    iconBg: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-400',
    activeBtn: 'bg-violet-600 text-white shadow-xs',
    accentText: 'text-violet-700 dark:text-violet-400',
    displayUnit: 'text-violet-400',
    displayBorder: 'border-violet-500/40',
    focusRing: 'focus:ring-violet-500/35 focus:border-violet-500',
  },
  rose: {
    topBorder: 'border-t-4 border-t-rose-500',
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    iconBg: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-400',
    activeBtn: 'bg-rose-600 text-white shadow-xs',
    accentText: 'text-rose-700 dark:text-rose-400',
    displayUnit: 'text-rose-400',
    displayBorder: 'border-rose-500/40',
    focusRing: 'focus:ring-rose-500/35 focus:border-rose-500',
  },
};

interface CalculatorCardProps {
  badge: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  theme: CalcTheme;
  onClear: () => void;
  defaultExpanded?: boolean;
  children: React.ReactNode;
}

export const CalculatorCard: React.FC<CalculatorCardProps> = ({
  badge,
  title,
  subtitle,
  icon,
  theme,
  onClear,
  defaultExpanded = true,
  children,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const t = CALC_THEMES[theme];

  return (
    <article
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A28] shadow-sm overflow-hidden ${t.topBorder}`}
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${t.iconBg}`}>
            {icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold tracking-wide ${t.badge}`}>
                {badge}
              </span>
              <h3 className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-slate-100 leading-tight">
                {title}
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onClear}
            title="Limpiar campos"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#172235] px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-slate-400 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">Limpiar</span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label={expanded ? `Colapsar ${title}` : `Expandir ${title}`}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#172235] text-slate-600 dark:text-slate-300 hover:border-slate-400 transition-colors cursor-pointer"
          >
            {expanded ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Body */}
      {expanded && <div className="p-5 sm:p-6 space-y-5">{children}</div>}
    </article>
  );
};

interface CalcDisplayProps {
  theme: CalcTheme;
  equation: string;
  label?: string;
  value?: string;
  unit?: string;
  copyText?: string;
  error?: string;
  extra?: React.ReactNode;
}

export const CalcDisplay: React.FC<CalcDisplayProps> = ({
  theme,
  equation,
  label,
  value,
  unit,
  copyText,
  error,
  extra,
}) => {
  const [copied, setCopied] = useState(false);
  const t = CALC_THEMES[theme];

  const handleCopy = () => {
    const text = copyText ?? (value ? `${value} ${unit ?? ''}`.trim() : '');
    if (!text) return;
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      },
      () => {}
    );
  };

  return (
    <div
      className={`rounded-xl bg-slate-900 border ${t.displayBorder} p-4 text-white font-mono space-y-2 shadow-inner`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="truncate">{equation}</span>
        {!error && value && (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 px-2 py-1 text-[10px] font-sans font-medium text-slate-200 shrink-0 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" aria-hidden="true" />
                <span>Copiar</span>
              </>
            )}
          </button>
        )}
      </div>

      {error ? (
        <p className="text-xs font-sans text-rose-300 inline-flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : (
        <>
          {label && (
            <div className="text-[11px] font-sans text-slate-400">{label}</div>
          )}
          <div className="flex items-baseline gap-2.5 tabular-nums flex-wrap">
            <span className="text-3xl font-bold tracking-tight text-white">
              {value}
            </span>
            {unit && (
              <span className={`text-sm font-semibold ${t.displayUnit}`}>
                {unit}
              </span>
            )}
          </div>
          {extra && (
            <div className="pt-1.5 border-t border-slate-800 text-[11px] text-slate-300">
              {extra}
            </div>
          )}
        </>
      )}
    </div>
  );
};
