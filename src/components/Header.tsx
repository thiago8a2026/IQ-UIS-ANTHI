import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  BookOpen,
  Calculator,
  FileText,
  Gamepad2,
  GraduationCap,
  Grid3X3,
  LayoutList,
  MessageSquare,
  Moon,
  Search,
  Sun,
  User,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { ELEMENTS } from '../data/elements';
import { ALL_SUBJECTS } from '../data/curriculum';
import type { AppTab, ChemicalElement, StudentProfile } from '../types';

export const NAV_ITEMS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'tabla', label: 'Tabla Periódica', icon: Grid3X3 },
  { id: 'calculadoras', label: 'Herramientas de Materia', icon: Calculator },
  { id: 'pensum', label: 'Pensum y Notas', icon: GraduationCap },
  { id: 'mural', label: 'Mural por Semestre', icon: LayoutList },
  { id: 'comunidad', label: 'Comunidad & Aportes', icon: MessageSquare },
  { id: 'simulador', label: 'Simulador de Nota', icon: BookOpen },
  { id: 'examenes', label: 'Banco de Exámenes', icon: FileText },
  { id: 'juego', label: 'Reino de la Ciencia', icon: Gamepad2 },
];

interface HeaderProps {
  activeTab: AppTab;
  onNavigate: (tab: AppTab) => void;
  user: StudentProfile | null;
  dark: boolean;
  onToggleTheme: () => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onSelectElementFromSearch: (el: ChemicalElement) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onNavigate,
  user,
  dark,
  onToggleTheme,
  onOpenAuth,
  onOpenProfile,
  onSelectElementFromSearch,
}) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { elements: [], subjects: [], formulas: [] };

    const elements = ELEMENTS.filter(
      (el) =>
        el.name.toLowerCase().includes(q) ||
        el.symbol.toLowerCase() === q ||
        el.symbol.toLowerCase().startsWith(q) ||
        String(el.z) === q
    ).slice(0, 5);

    const subjects = ALL_SUBJECTS.filter((s) => s.toLowerCase().includes(q)).slice(0, 4);

    const formulaCatalog: { label: string; tab: AppTab }[] = [
      { label: 'Gas Ideal (PV = nRT)', tab: 'calculadoras' },
      { label: 'Ecuación de Antoine (Presión de Vapor)', tab: 'calculadoras' },
      { label: 'Reactivo limitante y exceso', tab: 'calculadoras' },
      { label: 'Conversor de unidades (atm, kPa, BTU, kW)', tab: 'calculadoras' },
      { label: 'Molaridad y Diluciones (C₁V₁ = C₂V₂)', tab: 'calculadoras' },
      { label: 'Simulador de Nota y Promedio UIS', tab: 'simulador' },
    ];
    const formulas = formulaCatalog.filter((f) => f.label.toLowerCase().includes(q)).slice(0, 4);

    return { elements, subjects, formulas };
  }, [query]);

  const hasResults =
    searchResults.elements.length > 0 ||
    searchResults.subjects.length > 0 ||
    searchResults.formulas.length > 0;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#0D1524]/95 backdrop-blur-md">
      {/* Row 1: Logo + Global Search + Profile & Theme */}
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('tabla')}
          aria-label="Volver al inicio de IQ UIS"
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A859] rounded-xl"
        >
          <span className="hidden sm:inline-flex">
            <BrandLogo variant="header" />
          </span>
          <span className="inline-flex sm:hidden items-center gap-2">
            <BrandLogo variant="compact" />
            <span className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-slate-100">
              IQ UIS
            </span>
          </span>
        </button>

        {/* Live Global Search */}
        <div ref={searchBoxRef} className="relative flex-1 max-w-xl hidden md:block">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder="Buscar materias, elementos, fórmulas, parciales..."
            aria-label="Buscador global"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-100/80 dark:bg-[#172133] pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/35 focus:border-[#00A859] transition-colors"
          />

          {open && query.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131D2E] shadow-2xl overflow-hidden z-50">
              {!hasResults ? (
                <p className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                  Sin coincidencias para &ldquo;{query.trim()}&rdquo;.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
                  {searchResults.elements.length > 0 && (
                    <div className="p-2">
                      <div className="px-2 py-1 text-[11px] font-medium text-slate-400">
                        Elementos químicos
                      </div>
                      {searchResults.elements.map((el) => (
                        <button
                          key={el.z}
                          type="button"
                          onClick={() => {
                            onSelectElementFromSearch(el);
                            setOpen(false);
                            setQuery('');
                          }}
                          className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            <span className="font-mono text-[#00A859] dark:text-emerald-400 mr-2">
                              {el.symbol}
                            </span>
                            {el.name}
                          </span>
                          <span className="font-mono text-slate-400">
                            Z={el.z} · {el.mass}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.formulas.length > 0 && (
                    <div className="p-2">
                      <div className="px-2 py-1 text-[11px] font-medium text-slate-400">
                        Calculadoras y fórmulas
                      </div>
                      {searchResults.formulas.map((f) => (
                        <button
                          key={f.label}
                          type="button"
                          onClick={() => {
                            onNavigate(f.tab);
                            setOpen(false);
                            setQuery('');
                          }}
                          className="w-full text-left rounded-lg px-2.5 py-2 text-xs text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.subjects.length > 0 && (
                    <div className="p-2">
                      <div className="px-2 py-1 text-[11px] font-medium text-slate-400">
                        Materias IQ-UIS
                      </div>
                      {searchResults.subjects.map((subj) => (
                        <button
                          key={subj}
                          type="button"
                          onClick={() => {
                            onNavigate('comunidad');
                            setOpen(false);
                            setQuery('');
                          }}
                          className="w-full text-left rounded-lg px-2.5 py-2 text-xs text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {subj}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden lg:inline-flex">
            <PWAInstallButton compact />
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={dark ? 'Modo claro' : 'Modo oscuro'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#172133] text-slate-700 dark:text-slate-200 hover:border-[#00A859] transition-colors cursor-pointer"
          >
            {dark ? (
              <Sun className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" aria-hidden="true" />
            )}
          </button>

          {user ? (
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#172133] px-3 py-1.5 text-left hover:border-[#00A859] transition-colors cursor-pointer max-w-[180px]"
            >
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/15 text-[#00A859] dark:text-emerald-400 shrink-0">
                <User className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="hidden sm:flex flex-col leading-tight min-w-0">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {user.displayName}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  {user.semester}.° Semestre
                </span>
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-lg bg-[#00A859] px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ingresar
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Clean Academic Tab Bar matching mockup */}
      <div className="border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#0B1220]/90 overflow-x-auto">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 min-w-max">
          <nav aria-label="Secciones principales" className="flex items-center gap-1 sm:gap-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#00A859] text-emerald-700 dark:text-emerald-400'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
            <span>Ingeniería Química · UIS</span>
          </div>
        </div>
      </div>
    </header>
  );
};
