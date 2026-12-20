import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, FileText, Users } from 'lucide-react';
import { APP_CONFIG } from './config/appConfig';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, NAV_ITEMS } from './components/Header';
import { BrandLogo } from './components/BrandLogo';
import { PeriodicTableModule } from './components/PeriodicTableModule';
import { DashboardRightDeck } from './components/DashboardRightDeck';
import { CalculatorToolbox } from './components/calculators/CalculatorToolbox';
import { PromedioSimulador } from './components/calculators/PromedioSimulador';
import { PensumNotasModule } from './components/PensumNotasModule';
import { MuralSemestreModule } from './components/MuralSemestreModule';
import { CommunityModule } from './components/CommunityModule';
import { ExamsModule } from './components/ExamsModule';
import { ScienceGameTab } from './components/ScienceGameTab';
import { AuthModal } from './components/AuthModal';
import { ProfileModal } from './components/ProfileModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import type { AppTab, ChemicalElement } from './types';

function parseHashTab(): AppTab {
  const hash = window.location.hash.replace('#', '').trim().toLowerCase();
  if (
    hash === 'calculadoras' ||
    hash === 'comunidad' ||
    hash === 'examenes' ||
    hash === 'simulador' ||
    hash === 'pensum' ||
    hash === 'mural' ||
    hash === 'juego'
  ) {
    return hash;
  }
  return 'tabla';
}

const Shell: React.FC = () => {
  const { user, isDemoMode } = useAuth();
  const [activeTab, setActiveTab] = useState<AppTab>(() => parseHashTab());
  const [dark, setDark] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark')
  );
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [elementFilter, setElementFilter] = useState<string | null>(null);
  const [externalSelectedElement, setExternalSelectedElement] =
    useState<ChemicalElement | null>(null);

  useEffect(() => {
    const onHashChange = () => setActiveTab(parseHashTab());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (tab: AppTab) => {
    setActiveTab(tab);
    window.location.hash = tab;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('iq-uis-theme', next ? 'dark' : 'light');
    } catch {
      // ignore
    }
  };

  const handleFilterCommunityByElement = (symbol: string) => {
    setElementFilter(symbol);
    navigate('comunidad');
  };

  const handleSelectElementFromSearch = (el: ChemicalElement) => {
    setExternalSelectedElement(el);
    navigate('tabla');
  };

  const subHeading: Record<
    Exclude<AppTab, 'tabla'>,
    { title: string; subtitle: string }
  > = {
    calculadoras: {
      title: 'Herramientas por materia (vista ampliada)',
      subtitle:
        'Gráficas de Antoine, balances estequiométricos detallados, preparación de soluciones y simulador multi-materia de notas UIS.',
    },
    simulador: {
      title: 'Simulador de Nota y Promedio UIS',
      subtitle:
        'Calcula el acumulado por cortes, nota necesaria para aprobar o mejorar tu promedio ponderado en escala 0.0 – 5.0.',
    },
    pensum: {
      title: 'Pensum y Notas (UIS)',
      subtitle:
        'Seguimiento por semestres (1 a 10), promedio ponderado por créditos y notas de referencia de semestres superiores.',
    },
    mural: {
      title: 'Mural por Semestre',
      subtitle:
        'Comparte material de estudio, metodología de evaluación, preguntas y colaboración académica en hilos.',
    },
    comunidad: {
      title: 'Comunidad de mentoría IQ UIS',
      subtitle:
        'Consejos reales por semestre y materia, libros clave, tips de parciales y red de estudiantes dispuestos a orientar.',
    },
    examenes: {
      title: 'Banco de exámenes y guías',
      subtitle:
        'Parciales, quizzes, resúmenes y guías de laboratorio revisados por moderación antes de publicarse.',
    },
    juego: {
      title: 'Reino de la Ciencia',
      subtitle:
        'Juego educativo interactivo: combina elementos, domina enlaces iónicos y covalentes y haz evolucionar tu aldea.',
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100/70 text-slate-900 dark:bg-[#0B1220] dark:text-slate-100">
      <Header
        activeTab={activeTab}
        onNavigate={navigate}
        user={user}
        dark={dark}
        onToggleTheme={toggleTheme}
        onOpenAuth={() => setShowAuthModal(true)}
        onOpenProfile={() => setShowProfileModal(true)}
        onSelectElementFromSearch={handleSelectElementFromSearch}
      />

      <main className="flex-1 max-w-[1520px] w-full mx-auto px-3 sm:px-5 py-4 sm:py-5 space-y-5">
        {/* Heading only shown on secondary views so Home stays crisp above the fold */}
        {activeTab !== 'tabla' && (
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-1">
            <div>
              <h1 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {subHeading[activeTab].title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                {subHeading[activeTab].subtitle}
                {isDemoMode ? ' · Modo demo local' : ''}
              </p>
            </div>
          </div>
        )}

        {/* Primary Home View: ~68% Periodic Table + ~32% Stacked Dashboard Deck */}
        {activeTab === 'tabla' && (
          <>
            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_405px] 2xl:grid-cols-[minmax(0,1fr)_435px] gap-4 items-start">
              <div className="min-w-0">
                <PeriodicTableModule
                  onFilterCommunityByElement={handleFilterCommunityByElement}
                  externalSelectedElement={externalSelectedElement}
                  onClearExternalSelected={() => setExternalSelectedElement(null)}
                />
              </div>

              <div className="min-w-0">
                <DashboardRightDeck onNavigate={navigate} />
              </div>
            </div>

            {/* Compact Secondary Access Strip */}
            <section
              aria-label="Accesos a comunidad y parciales"
              className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1"
            >
              <button
                type="button"
                onClick={() => navigate('comunidad')}
                className="group text-left rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] p-4 hover:border-[#00A859] dark:hover:border-emerald-500/70 transition-colors flex items-start justify-between gap-3 cursor-pointer"
              >
                <div className="space-y-1 min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                    <BookOpen className="w-4 h-4 text-[#00A859]" aria-hidden="true" />
                    Comunidad por Materia
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Tips de libros, laboratorios y parciales organizados de 1.° a 10.° semestre.
                  </p>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-slate-400 group-hover:text-[#00A859] shrink-0 mt-0.5 transition-colors"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => navigate('comunidad')}
                className="group text-left rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] p-4 hover:border-[#F59E0B] dark:hover:border-amber-500/70 transition-colors flex items-start justify-between gap-3 cursor-pointer"
              >
                <div className="space-y-1 min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                    <Users className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                    Red de Mentores
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Conecta con estudiantes de semestres avanzados y marca tus materias fuertes.
                  </p>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-slate-400 group-hover:text-[#F59E0B] shrink-0 mt-0.5 transition-colors"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => navigate('examenes')}
                className="group text-left rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] p-4 hover:border-[#00A859] dark:hover:border-emerald-500/70 transition-colors flex items-start justify-between gap-3 cursor-pointer"
              >
                <div className="space-y-1 min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                    <FileText className="w-4 h-4 text-[#00A859]" aria-hidden="true" />
                    Banco de Exámenes
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Consulta material aprobado o sube enlaces de Google Drive para moderación.
                  </p>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-slate-400 group-hover:text-[#00A859] shrink-0 mt-0.5 transition-colors"
                  aria-hidden="true"
                />
              </button>
            </section>
          </>
        )}

        {activeTab === 'calculadoras' && <CalculatorToolbox />}

        {activeTab === 'simulador' && <PromedioSimulador />}

        {activeTab === 'pensum' && <PensumNotasModule />}

        {activeTab === 'mural' && <MuralSemestreModule />}

        {activeTab === 'comunidad' && (
          <CommunityModule
            elementFilter={elementFilter}
            onClearElementFilter={() => setElementFilter(null)}
            onRequireAuth={() => setShowAuthModal(true)}
          />
        )}

        {activeTab === 'examenes' && (
          <ExamsModule
            elementFilter={elementFilter}
            onClearElementFilter={() => setElementFilter(null)}
            onRequireAuth={() => setShowAuthModal(true)}
          />
        )}

        {activeTab === 'juego' && <ScienceGameTab dark={dark} />}
      </main>

      {/* Clean Footer featuring the 3D Logo */}
      <footer className="border-t border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D1524] mt-6">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3 flex-wrap">
            <BrandLogo variant="compact" />
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {APP_CONFIG.APP_NAME}
              </span>
              <span aria-hidden="true">·</span>
              <span>{APP_CONFIG.UNIVERSITY_NAME}</span>
              <span aria-hidden="true">·</span>
              <span>Apoyo académico gratuito</span>
            </div>
            <div className="lg:hidden">
              <PWAInstallButton compact />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </footer>

      <OfflineIndicator />

      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
      {showProfileModal && <ProfileModal onClose={() => setShowProfileModal(false)} />}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
