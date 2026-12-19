import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { UIS_IQ_CURRICULUM, getSubjectsBySemester } from '../data/curriculum';
import {
  deleteExam,
  fetchAllExamsForAdmin,
  fetchMyExams,
  fetchPublishedExams,
  moderateExam,
  submitExam,
} from '../services/communityService';
import type { ExamResource, ExamType, ModerationStatus, SolutionStatus } from '../types';

interface ExamsModuleProps {
  elementFilter: string | null;
  onClearElementFilter: () => void;
  onRequireAuth: () => void;
}

const EXAM_TYPES: ExamType[] = ['Parcial', 'Quiz', 'Guía de lab', 'Resumen'];
const SOLUTION_STATUSES: SolutionStatus[] = ['Solo enunciado', 'Resuelto'];

export const ExamsModule: React.FC<ExamsModuleProps> = ({
  elementFilter,
  onClearElementFilter,
  onRequireAuth,
}) => {
  const { user } = useAuth();
  const [subTab, setSubTab] = useState<'publicados' | 'mios' | 'moderacion'>('publicados');
  const [published, setPublished] = useState<ExamResource[]>([]);
  const [myExams, setMyExams] = useState<ExamResource[]>([]);
  const [allExams, setAllExams] = useState<ExamResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [semFilter, setSemFilter] = useState<number | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<ExamType | 'all'>('all');

  // Upload form
  const [showForm, setShowForm] = useState(false);
  const [formSem, setFormSem] = useState(4);
  const [formSubj, setFormSubj] = useState(getSubjectsBySemester(4)[0] ?? '');
  const [formPeriod, setFormPeriod] = useState('2026-1');
  const [formType, setFormType] = useState<ExamType>('Parcial');
  const [formSol, setFormSol] = useState<SolutionStatus>('Solo enunciado');
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formEls, setFormEls] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadExams = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const pub = await fetchPublishedExams();
      setPublished(pub);
      if (user) {
        const mine = await fetchMyExams(user.uid);
        setMyExams(mine);
        if (user.isAdmin) {
          const all = await fetchAllExamsForAdmin();
          setAllExams(all);
        }
      } else {
        setMyExams([]);
        setAllExams([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el banco de exámenes.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadExams();
  }, [loadExams]);

  const activeList = useMemo(() => {
    const source =
      subTab === 'publicados' ? published : subTab === 'mios' ? myExams : allExams;
    const q = search.trim().toLowerCase();
    return source.filter((item) => {
      if (subTab === 'publicados') {
        if (semFilter !== 'all' && item.semester !== semFilter) return false;
        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        if (
          elementFilter &&
          !item.elementTags.some((t) => t.toLowerCase() === elementFilter.toLowerCase())
        ) {
          return false;
        }
      }
      if (q) {
        return (
          item.title.toLowerCase().includes(q) ||
          item.subject.toLowerCase().includes(q) ||
          item.period.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [subTab, published, myExams, allExams, search, semFilter, typeFilter, elementFilter]);

  const pendingCount = useMemo(
    () => allExams.filter((e) => e.status === 'pendiente').length,
    [allExams]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const created = await submitExam(user, {
        semester: formSem,
        subject: formSubj,
        period: formPeriod,
        type: formType,
        solutionStatus: formSol,
        title: formTitle,
        description: formDesc,
        externalUrl: formUrl,
        elementTags: formEls
          .split(/[,\s]+/)
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setMyExams((prev) => [created, ...prev]);
      if (user.isAdmin) setAllExams((prev) => [created, ...prev]);
      setFormTitle('');
      setFormDesc('');
      setFormUrl('');
      setFormEls('');
      setShowForm(false);
      setSubTab('mios');
      setNotice('Aporte enviado con estado pendiente. Un moderador lo revisará antes de publicarlo.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el aporte.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleModerate = async (examId: string, status: ModerationStatus) => {
    try {
      const note =
        status === 'publicado'
          ? 'Aprobado y publicado por moderación.'
          : 'Rechazado por enlace o datos incompletos.';
      await moderateExam(examId, status, note);
      await loadExams();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el estado.');
    }
  };

  const handleDelete = async (examId: string) => {
    try {
      await deleteExam(examId);
      await loadExams();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el registro.');
    }
  };

  const statusLabel = (status: ModerationStatus) => {
    if (status === 'publicado') {
      return <span className="text-emerald-700 dark:text-emerald-400 font-medium">Publicado</span>;
    }
    if (status === 'rechazado') {
      return <span className="text-rose-600 dark:text-rose-400 font-medium">Rechazado</span>;
    }
    return <span className="text-amber-700 dark:text-amber-400 font-medium">Pendiente de revisión</span>;
  };

  return (
    <section className="space-y-5" aria-label="Banco de exámenes y guías">
      {/* Header & Tabs */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-display font-bold text-slate-900 dark:text-slate-100">
              Banco de parciales, quizzes y guías
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Enlaces externos (Google Drive / PDF) para mantener la plataforma liviana. Todo envío inicia como <strong>pendiente</strong> hasta aprobación de moderación.
            </p>
          </div>
          <button
            type="button"
            onClick={() => (user ? setShowForm((v) => !v) : onRequireAuth())}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#00A859] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{showForm ? 'Cerrar formulario' : 'Compartir material'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 w-fit">
            <button
              type="button"
              onClick={() => setSubTab('publicados')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                subTab === 'publicados'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Publicados ({published.length})
            </button>
            {user && (
              <button
                type="button"
                onClick={() => setSubTab('mios')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  subTab === 'mios'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Mis envíos ({myExams.length})
              </button>
            )}
            {user?.isAdmin && (
              <button
                type="button"
                onClick={() => setSubTab('moderacion')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  subTab === 'moderacion'
                    ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Moderación ({pendingCount} pend.)</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar materia o periodo"
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
              />
            </div>

            {subTab === 'publicados' && (
              <>
                <select
                  aria-label="Filtrar semestre"
                  value={semFilter}
                  onChange={(e) =>
                    setSemFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                  }
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100"
                >
                  <option value="all">Semestres</option>
                  {UIS_IQ_CURRICULUM.map((s) => (
                    <option key={s.semester} value={s.semester}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filtrar tipo"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as ExamType | 'all')}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100"
                >
                  <option value="all">Tipos</option>
                  {EXAM_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        </div>

        {elementFilter && subTab === 'publicados' && (
          <div className="flex items-center justify-between gap-3 text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-lg px-3 py-2">
            <span>
              Filtrando exámenes relacionados con <strong className="font-mono">{elementFilter}</strong>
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

      {/* Submit Form */}
      {showForm && user && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
            Enviar examen o guía (queda en estado pendiente)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label htmlFor="ex-sem" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Semestre *
              </label>
              <select
                id="ex-sem"
                value={formSem}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setFormSem(next);
                  setFormSubj(getSubjectsBySemester(next)[0] ?? '');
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
              <label htmlFor="ex-subj" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Materia *
              </label>
              <select
                id="ex-subj"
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
              <label htmlFor="ex-period" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Año / Periodo *
              </label>
              <input
                id="ex-period"
                type="text"
                required
                pattern="^[0-9]{4}-[12V]$"
                value={formPeriod}
                onChange={(e) => setFormPeriod(e.target.value.toUpperCase())}
                placeholder="2026-1"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ex-type" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Tipo *
              </label>
              <select
                id="ex-type"
                value={formType}
                onChange={(e) => setFormType(e.target.value as ExamType)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                {EXAM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label htmlFor="ex-sol" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Estado del material *
              </label>
              <select
                id="ex-sol"
                value={formSol}
                onChange={(e) => setFormSol(e.target.value as SolutionStatus)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                {SOLUTION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="ex-title" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Título descriptivo *
              </label>
              <input
                id="ex-title"
                type="text"
                required
                minLength={4}
                maxLength={120}
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Ej. Parcial 2 — Entropía y ciclos de potencia"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="ex-url" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Enlace externo seguro (https:// Google Drive / PDF) *
              </label>
              <input
                id="ex-url"
                type="url"
                required
                pattern="https://.*"
                maxLength={500}
                value={formUrl}
                onChange={(e) => setFormUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="ex-els" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Elementos (opcional)
              </label>
              <input
                id="ex-els"
                type="text"
                value={formEls}
                onChange={(e) => setFormEls(e.target.value)}
                placeholder="H, O, C"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="ex-desc" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Notas o temas incluidos (opcional)
            </label>
            <textarea
              id="ex-desc"
              rows={2}
              maxLength={600}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Profesor, temas evaluados o recomendaciones para resolverlo..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#00A859] px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Enviando…' : 'Enviar a revisión'}
            </button>
          </div>
        </form>
      )}

      {notice && (
        <p className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
          {notice}
        </p>
      )}
      {error && (
        <p className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
          Cargando repositorio…
        </div>
      ) : activeList.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {subTab === 'publicados'
            ? 'No hay material publicado que coincida con estos filtros todavía.'
            : subTab === 'mios'
              ? 'Aún no has enviado exámenes o guías.'
              : 'No hay envíos en la cola de moderación.'}
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {activeList.map((exam) => (
            <article key={exam.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-medium text-slate-700 dark:text-slate-200">
                    {exam.period}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{exam.semester}.° Sem.</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {exam.subject}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{exam.type}</span>
                  <span aria-hidden="true">·</span>
                  <span>{exam.solutionStatus}</span>
                  {subTab !== 'publicados' && (
                    <>
                      <span aria-hidden="true">·</span>
                      {statusLabel(exam.status)}
                    </>
                  )}
                </div>

                <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
                  {exam.title}
                </h3>

                {exam.description && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {exam.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                  <span>Aporte de {exam.authorName}</span>
                  {exam.elementTags.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{exam.elementTags.join(', ')}</span>
                    </>
                  )}
                  {exam.moderationNote && subTab !== 'publicados' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="italic">{exam.moderationNote}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
                <a
                  href={exam.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-[#00A859] hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors whitespace-nowrap"
                >
                  <span>Abrir enlace</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>

                {subTab === 'moderacion' && user?.isAdmin && (
                  <div className="flex items-center gap-1.5">
                    {exam.status !== 'publicado' && (
                      <button
                        type="button"
                        onClick={() => void handleModerate(exam.id, 'publicado')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#00A859] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Publicar</span>
                      </button>
                    )}
                    {exam.status !== 'rechazado' && (
                      <button
                        type="button"
                        onClick={() => void handleModerate(exam.id, 'rechazado')}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-300 dark:border-rose-800 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Rechazar</span>
                      </button>
                    )}
                  </div>
                )}

                {user &&
                  (user.isAdmin ||
                    (user.uid === exam.authorId && exam.status === 'pendiente')) && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(exam.id)}
                      className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Eliminar</span>
                    </button>
                  )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
