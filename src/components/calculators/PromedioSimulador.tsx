import React, { useEffect, useMemo, useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';

interface GradeCut {
  id: string;
  label: string;
  weight: number;
  grade: string; // empty string if pending
}

interface CourseEntry {
  id: string;
  name: string;
  credits: number;
  cuts: GradeCut[];
}

const STORAGE_KEY = 'iq-uis-grade-sim-v1';

const DEFAULT_COURSES: CourseEntry[] = [
  {
    id: 'c-termo',
    name: 'Termodinámica I',
    credits: 4,
    cuts: [
      { id: 't1', label: 'Parcial 1', weight: 25, grade: '3.4' },
      { id: 't2', label: 'Parcial 2', weight: 25, grade: '2.9' },
      { id: 't3', label: 'Talleres / Quiz', weight: 20, grade: '4.0' },
      { id: 't4', label: 'Parcial Final', weight: 30, grade: '' },
    ],
  },
  {
    id: 'c-balance',
    name: 'Balance de Materia y Energía',
    credits: 4,
    cuts: [
      { id: 'b1', label: 'Corte 1', weight: 30, grade: '3.6' },
      { id: 'b2', label: 'Corte 2', weight: 35, grade: '3.2' },
      { id: 'b3', label: 'Examen Final', weight: 35, grade: '' },
    ],
  },
];

function computeCourseStats(course: CourseEntry, targetGrade: number) {
  let totalWeight = 0;
  let gradedWeight = 0;
  let weightedSum = 0;

  for (const cut of course.cuts) {
    const w = Number(cut.weight) || 0;
    totalWeight += w;
    if (cut.grade.trim() !== '') {
      const g = Number(cut.grade);
      if (!Number.isNaN(g)) {
        gradedWeight += w;
        weightedSum += (g * w) / 100;
      }
    }
  }

  const remainingWeight = Math.max(0, totalWeight - gradedWeight);
  const currentAvg = gradedWeight > 0 ? (weightedSum * 100) / gradedWeight : null;
  const neededInRemaining =
    remainingWeight > 0 ? ((targetGrade - weightedSum) * 100) / remainingWeight : null;

  return {
    totalWeight,
    gradedWeight,
    weightedSum,
    remainingWeight,
    currentAvg,
    neededInRemaining,
  };
}

export const PromedioSimulador: React.FC = () => {
  const [targetGrade, setTargetGrade] = useState<number>(APP_CONFIG.PASSING_GRADE);
  const [courses, setCourses] = useState<CourseEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CourseEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_COURSES;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
    } catch {
      // ignore quota errors
    }
  }, [courses]);

  const summary = useMemo(() => {
    let totalCredits = 0;
    let weightedCredits = 0;
    for (const c of courses) {
      const stats = computeCourseStats(c, targetGrade);
      const projected =
        stats.remainingWeight === 0 ? stats.weightedSum : stats.currentAvg ?? 0;
      if (c.credits > 0 && stats.gradedWeight > 0) {
        totalCredits += c.credits;
        weightedCredits += projected * c.credits;
      }
    }
    return {
      totalCredits,
      gpa: totalCredits > 0 ? weightedCredits / totalCredits : null,
    };
  }, [courses, targetGrade]);

  const addCourse = () => {
    const id = `c-${Date.now()}`;
    setCourses((prev) => [
      ...prev,
      {
        id,
        name: `Nueva materia ${prev.length + 1}`,
        credits: 3,
        cuts: [
          { id: `${id}-1`, label: 'Corte 1', weight: 30, grade: '' },
          { id: `${id}-2`, label: 'Corte 2', weight: 35, grade: '' },
          { id: `${id}-3`, label: 'Final', weight: 35, grade: '' },
        ],
      },
    ]);
  };

  const removeCourse = (courseId: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== courseId));
  };

  const updateCourse = (courseId: string, patch: Partial<CourseEntry>) => {
    setCourses((prev) => prev.map((c) => (c.id === courseId ? { ...c, ...patch } : c)));
  };

  const addCut = (courseId: string) => {
    setCourses((prev) =>
      prev.map((c) =>
        c.id === courseId
          ? {
              ...c,
              cuts: [
                ...c.cuts,
                { id: `cut-${Date.now()}`, label: 'Evaluación', weight: 10, grade: '' },
              ],
            }
          : c
      )
    );
  };

  const updateCut = (courseId: string, cutId: string, patch: Partial<GradeCut>) => {
    setCourses((prev) =>
      prev.map((c) =>
        c.id === courseId
          ? {
              ...c,
              cuts: c.cuts.map((cut) => (cut.id === cutId ? { ...cut, ...patch } : cut)),
            }
          : c
      )
    );
  };

  const removeCut = (courseId: string, cutId: string) => {
    setCourses((prev) =>
      prev.map((c) =>
        c.id === courseId ? { ...c, cuts: c.cuts.filter((cut) => cut.id !== cutId) } : c
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-6">
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 block">
              Promedio ponderado parcial (escala 0.0 – 5.0)
            </span>
            <div className="flex items-baseline gap-2 font-mono tabular-nums mt-0.5">
              <span className="text-3xl font-semibold text-slate-900 dark:text-slate-100">
                {summary.gpa !== null ? summary.gpa.toFixed(2) : '—'}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                sobre {summary.totalCredits} créd. con notas
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="target-grade" className="text-xs text-slate-500 dark:text-slate-400 block">
              Nota objetivo
            </label>
            <input
              id="target-grade"
              type="number"
              min={0}
              max={5}
              step={0.1}
              value={targetGrade}
              onChange={(e) => setTargetGrade(Math.min(5, Math.max(0, Number(e.target.value) || 0)))}
              className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCourses(DEFAULT_COURSES)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restablecer</span>
          </button>
          <button
            type="button"
            onClick={addCourse}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00A859] px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Agregar materia</span>
          </button>
        </div>
      </div>

      {/* Course Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {courses.map((course) => {
          const stats = computeCourseStats(course, targetGrade);
          const need = stats.neededInRemaining;
          const weightWarning = Math.abs(stats.totalWeight - 100) > 0.01;

          return (
            <div
              key={course.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={course.name}
                    aria-label="Nombre de la materia"
                    onChange={(e) => updateCourse(course.id, { name: e.target.value })}
                    className="flex-1 min-w-0 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-[#00A859] bg-transparent px-2 py-1 text-base font-display font-semibold text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 shrink-0 px-2">
                    <span>Créd.</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={course.credits}
                      onChange={(e) =>
                        updateCourse(course.id, {
                          credits: Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                        })
                      }
                      className="w-14 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => removeCourse(course.id)}
                  aria-label={`Eliminar ${course.name}`}
                  className="rounded-md p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-[1fr_76px_76px_32px] gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 px-1">
                  <span>Evaluación</span>
                  <span className="text-right">Peso (%)</span>
                  <span className="text-right">Nota</span>
                  <span />
                </div>
                {course.cuts.map((cut) => (
                  <div key={cut.id} className="grid grid-cols-[1fr_76px_76px_32px] gap-2 items-center">
                    <input
                      type="text"
                      value={cut.label}
                      aria-label="Nombre del corte"
                      onChange={(e) => updateCut(course.id, cut.id, { label: e.target.value })}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={cut.weight}
                      aria-label="Porcentaje"
                      onChange={(e) =>
                        updateCut(course.id, cut.id, { weight: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2 py-1.5 text-xs font-mono tabular-nums text-right text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
                    />
                    <input
                      type="number"
                      min={0}
                      max={5}
                      step={0.05}
                      placeholder="—"
                      value={cut.grade}
                      aria-label="Nota obtenida"
                      onChange={(e) => updateCut(course.id, cut.id, { grade: e.target.value })}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-xs font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
                    />
                    <button
                      type="button"
                      onClick={() => removeCut(course.id, cut.id)}
                      aria-label="Quitar evaluación"
                      className="rounded-md p-1 text-slate-400 hover:text-rose-600 cursor-pointer flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => addCut(course.id)}
                  className="text-xs font-medium text-[#00A859] dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Agregar corte</span>
                </button>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    weightWarning
                      ? 'text-amber-700 dark:text-amber-400 font-medium'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Total pesos: {stats.totalWeight}%
                </span>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  Acumulado: <strong className="text-slate-900 dark:text-slate-100">{stats.weightedSum.toFixed(2)}</strong>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  Promedio actual:{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {stats.currentAvg !== null ? stats.currentAvg.toFixed(2) : '—'}
                  </strong>
                </div>

                <div className="font-medium">
                  {need === null ? (
                    <span
                      className={
                        stats.weightedSum >= targetGrade
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      Definitiva: {stats.weightedSum.toFixed(2)}{' '}
                      {stats.weightedSum >= targetGrade ? '· Aprobada' : '· Por debajo de meta'}
                    </span>
                  ) : need <= 0 ? (
                    <span className="text-emerald-700 dark:text-emerald-400">
                      Meta asegurada (necesitas 0.00)
                    </span>
                  ) : need > 5 ? (
                    <span className="text-rose-600 dark:text-rose-400 font-mono tabular-nums">
                      Necesitas {need.toFixed(2)} (supera 5.00)
                    </span>
                  ) : (
                    <span className="text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                      Necesitas <strong>{need.toFixed(2)}</strong> en el {stats.remainingWeight}% restante
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
