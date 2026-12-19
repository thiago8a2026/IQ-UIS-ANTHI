import React, { useEffect, useMemo, useState } from 'react';
import {
  Flag,
  Plus,
  Search,
  ThumbsUp,
  Trash2,
  X,
  Database,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { UIS_IQ_CURRICULUM, getSubjectsBySemester } from '../data/curriculum';
import {
  createTip,
  deleteTip,
  fetchPublicMentors,
  fetchTips,
  getReportedTipIdsLocal,
  getVotedTipIdsLocal,
  reportTipOutdated,
  seedInitialTipsInFirestore,
  toggleTipHelpful,
} from '../services/communityService';
import type { CommunityTip, StudentProfile, TipCategory } from '../types';

interface CommunityModuleProps {
  elementFilter: string | null;
  onClearElementFilter: () => void;
  onRequireAuth: () => void;
}

const CATEGORIES: TipCategory[] = ['Parcial', 'Libro', 'Laboratorio', 'Estrategia'];

export const CommunityModule: React.FC<CommunityModuleProps> = ({
  elementFilter,
  onClearElementFilter,
  onRequireAuth,
}) => {
  const { user, isDemoMode } = useAuth();
  const [tips, setTips] = useState<CommunityTip[]>([]);
  const [mentors, setMentors] = useState<StudentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [semesterFilter, setSemesterFilter] = useState<number | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<TipCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);

  const [votedIds, setVotedIds] = useState<string[]>([]);
  const [reportedIds, setReportedIds] = useState<string[]>([]);

  // Form state
  const [formSem, setFormSem] = useState(3);
  const [formSubj, setFormSubj] = useState(getSubjectsBySemester(3)[0] ?? '');
  const [formCat, setFormCat] = useState<TipCategory>('Parcial');
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formElements, setFormElements] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [tipList, mentorList] = await Promise.all([fetchTips(), fetchPublicMentors()]);
      setTips(tipList);
      setMentors(mentorList);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el muro de mentoría en este momento.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (user) {
      setVotedIds(getVotedTipIdsLocal(user.uid));
      setReportedIds(getReportedTipIdsLocal(user.uid));
    } else {
      setVotedIds([]);
      setReportedIds([]);
    }
  }, [user]);

  const filteredTips = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tips.filter((t) => {
      if (semesterFilter !== 'all' && t.semester !== semesterFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (
        elementFilter &&
        !t.elementTags.some((tag) => tag.toLowerCase() === elementFilter.toLowerCase()) &&
        !t.content.toLowerCase().includes(elementFilter.toLowerCase())
      ) {
        return false;
      }
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.content.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q) ||
          t.authorName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tips, semesterFilter, categoryFilter, elementFilter, search]);

  const handleSubmitTip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const parsedTags = formElements
        .split(/[,\s]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const created = await createTip(user, {
        semester: formSem,
        subject: formSubj,
        category: formCat,
        title: formTitle,
        content: formContent,
        elementTags: parsedTags,
      });
      setTips((prev) => [created, ...prev]);
      setFormTitle('');
      setFormContent('');
      setFormElements('');
      setShowNewForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo publicar el consejo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (tip: CommunityTip) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    const already = votedIds.includes(tip.id);
    try {
      const nextCount = await toggleTipHelpful(tip, user.uid, already);
      setTips((prev) =>
        prev.map((t) => (t.id === tip.id ? { ...t, helpfulCount: nextCount } : t))
      );
      setVotedIds((prev) => (already ? prev.filter((id) => id !== tip.id) : [...prev, tip.id]));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar tu voto.');
    }
  };

  const handleReport = async (tip: CommunityTip) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (reportedIds.includes(tip.id)) return;
    try {
      const nextCount = await reportTipOutdated(
        tip,
        user.uid,
        'Reporte de contenido posiblemente desactualizado'
      );
      setTips((prev) =>
        prev.map((t) => (t.id === tip.id ? { ...t, outdatedCount: nextCount } : t))
      );
      setReportedIds((prev) => [...prev, tip.id]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el reporte.');
    }
  };

  const handleDelete = async (tipId: string) => {
    try {
      await deleteTip(tipId);
      setTips((prev) => prev.filter((t) => t.id !== tipId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el tip.');
    }
  };

  const handleSeed = async () => {
    if (!user || !user.isAdmin) return;
    setSeeding(true);
    try {
      await seedInitialTipsInFirestore(user);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron crear los tips iniciales.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <section className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-6 items-start">
      {/* Main Feed */}
      <div className="space-y-5 min-w-0">
        {/* Toolbar */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-slate-100">
                Muro de consejos por materia
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Experiencias reales de semestres avanzados (1.° a 10.° de Ingeniería Química UIS).
              </p>
            </div>
            <button
              type="button"
              onClick={() => (user ? setShowNewForm((v) => !v) : onRequireAuth())}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#00A859] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{showNewForm ? 'Ocultar formulario' : 'Publicar consejo'}</span>
            </button>
          </div>

          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por materia, libro o palabra clave"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#00A859]"
              />
            </div>

            <select
              aria-label="Filtrar por semestre"
              value={semesterFilter}
              onChange={(e) =>
                setSemesterFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
            >
              <option value="all">Todos los semestres</option>
              {UIS_IQ_CURRICULUM.map((s) => (
                <option key={s.semester} value={s.semester}>
                  {s.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por categoría"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as TipCategory | 'all')}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
            >
              <option value="all">Todas las categorías</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {elementFilter && (
            <div className="flex items-center justify-between gap-3 text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-lg px-3 py-2">
              <span>
                Filtrando aportes relacionados con el elemento{' '}
                <strong className="font-mono">{elementFilter}</strong>
              </span>
              <button
                type="button"
                onClick={onClearElementFilter}
                className="inline-flex items-center gap-1 font-medium hover:underline cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Quitar filtro</span>
              </button>
            </div>
          )}
        </div>

        {/* New Tip Form */}
        {showNewForm && user && (
          <form
            onSubmit={handleSubmitTip}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
              Nuevo consejo de supervivencia
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label htmlFor="tip-sem" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Semestre
                </label>
                <select
                  id="tip-sem"
                  value={formSem}
                  onChange={(e) => {
                    const nextSem = Number(e.target.value);
                    setFormSem(nextSem);
                    setFormSubj(getSubjectsBySemester(nextSem)[0] ?? '');
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  {UIS_IQ_CURRICULUM.map((s) => (
                    <option key={s.semester} value={s.semester}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="tip-subj" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Materia
                </label>
                <select
                  id="tip-subj"
                  value={formSubj}
                  onChange={(e) => setFormSubj(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  {getSubjectsBySemester(formSem).map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="tip-cat" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Tipo de consejo
                </label>
                <select
                  id="tip-cat"
                  value={formCat}
                  onChange={(e) => setFormCat(e.target.value as TipCategory)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="tip-title" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Título concreto
              </label>
              <input
                id="tip-title"
                type="text"
                required
                minLength={4}
                maxLength={120}
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Ej. Libro recomendado y temas clave del primer parcial"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="tip-content" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Consejo detallado
              </label>
              <textarea
                id="tip-content"
                required
                minLength={10}
                maxLength={1500}
                rows={4}
                value={formContent}
                onChange={(e) => setFormContent(e.target.value)}
                placeholder="Comparte qué libro te sirvió, qué errores evitar en laboratorio o cómo estudiar para el parcial..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="tip-els" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Elementos químicos relacionados (opcional, máx. 5 símbolos separados por coma)
              </label>
              <input
                id="tip-els"
                type="text"
                value={formElements}
                onChange={(e) => setFormElements(e.target.value)}
                placeholder="Ej. C, H, O, Fe"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#00A859] px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Publicando…' : 'Publicar'}
              </button>
            </div>
          </form>
        )}

        {error && (
          <p className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Cargando consejos de la comunidad…
          </div>
        ) : filteredTips.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {tips.length === 0
                ? 'Aún no hay consejos publicados en el muro.'
                : 'Ningún consejo coincide con los filtros actuales.'}
            </p>
            {tips.length === 0 && user?.isAdmin && !isDemoMode && (
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeed()}
                className="inline-flex items-center gap-2 rounded-lg border border-[#00A859] px-4 py-2 text-xs font-medium text-[#00A859] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{seeding ? 'Cargando…' : 'Publicar 4 consejos iniciales de muestra'}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {filteredTips.map((tip) => {
              const isVoted = votedIds.includes(tip.id);
              const isReported = reportedIds.includes(tip.id);
              const canDelete = user && (user.uid === tip.authorId || user.isAdmin);
              const dateStr = new Date(tip.createdAt).toLocaleDateString('es-CO', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              });

              return (
                <article key={tip.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {tip.semester}.° Sem.
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {tip.subject}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{tip.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{dateStr}</span>
                  </div>

                  <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                    {tip.title}
                  </h3>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {tip.content}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        Por <strong className="text-slate-700 dark:text-slate-200">{tip.authorName}</strong>{' '}
                        ({tip.authorSemester}.° sem.)
                      </span>
                      {tip.elementTags.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-slate-600 dark:text-slate-300">
                            {tip.elementTags.join(', ')}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleVote(tip)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          isVoted
                            ? 'border-[#00A859] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Me sirvió</span>
                        <span className="font-mono tabular-nums">{tip.helpfulCount}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isReported}
                        onClick={() => void handleReport(tip)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 hover:border-amber-400 transition-colors cursor-pointer disabled:opacity-50"
                        title="Reportar contenido desactualizado"
                      >
                        <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">
                          {isReported ? 'Reportado' : 'Desactualizado'}
                        </span>
                      </button>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(tip.id)}
                          aria-label="Eliminar consejo"
                          className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Sidebar: Mentors */}
      <aside className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#00A859]" aria-hidden="true" />
          <h3 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
            Mentores registrados
          </h3>
        </div>
        {mentors.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Completa tu perfil con tus materias fuertes para aparecer aquí y apoyar a estudiantes de semestres menores.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {mentors.slice(0, 8).map((m) => (
              <div key={m.uid} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {m.displayName}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                    {m.semester}.° sem.
                  </span>
                </div>
                {m.strongSubjects.length > 0 && (
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 leading-snug">
                    {m.strongSubjects.slice(0, 3).join(' · ')}
                  </p>
                )}
                {m.bio && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {m.bio}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </aside>
    </section>
  );
};
