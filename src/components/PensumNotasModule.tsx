import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Info, RotateCcw, Search } from 'lucide-react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  UIS_CHEMICAL_PENSUM,
  type PensumSubject,
} from '../data/uisChemicalPensum';
import { auth, db, isFirebaseConfigured } from '../config/firebaseConfig';

export type GradeOrigin = 'propia' | 'referencia';

export interface SubjectGradeRecord {
  grade: string;
  origin: GradeOrigin;
  note: string;
  customCredits?: number;
}

type PensumStateMap = Record<string, SubjectGradeRecord>;

const STORAGE_KEY = 'iq-uis-pensum-notas-v1';

// Adaptador preparado para Firestore (se activa únicamente si isFirebaseConfigured es true)
async function loadPensumFromStorage(): Promise<PensumStateMap> {
  if (isFirebaseConfigured && db && auth?.currentUser) {
    try {
      const snap = await getDoc(doc(db, 'userPensum', auth.currentUser.uid));
      if (snap.exists() && snap.data().records) {
        return snap.data().records as PensumStateMap;
      }
    } catch {
      // Fallback transparente a localStorage
    }
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PensumStateMap) : {};
  } catch {
    return {};
  }
}

async function savePensumToStorage(records: PensumStateMap): Promise<void> {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore quota errors
  }
  if (isFirebaseConfigured && db && auth?.currentUser) {
    try {
      await setDoc(
        doc(db, 'userPensum', auth.currentUser.uid),
        {
          uid: auth.currentUser.uid,
          records,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch {
      // Permanece guardado en localStorage
    }
  }
}

function getEffectiveCredits(sub: PensumSubject, rec?: SubjectGradeRecord): number {
  const c = rec?.customCredits;
  return typeof c === 'number' && c >= 1 && c <= 12 ? c : sub.credits;
}

function parseValidGrade(raw?: string): number | null {
  if (!raw || raw.trim() === '') return null;
  const n = Number(raw);
  if (Number.isNaN(n) || n < 0 || n > 5) return null;
  return n;
}

export const PensumNotasModule: React.FC = () => {
  const [records, setRecords] = useState<PensumStateMap>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as PensumStateMap) : {};
    } catch {
      return {};
    }
  });
  const [semesterFilter, setSemesterFilter] = useState<number | 'todos'>('todos');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    void loadPensumFromStorage().then((loaded) => {
      if (active && Object.keys(loaded).length > 0) setRecords(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  const updateRecord = (subjectId: string, patch: Partial<SubjectGradeRecord>) => {
    setRecords((prev) => {
      const existing: SubjectGradeRecord = prev[subjectId] ?? {
        grade: '',
        origin: 'propia',
        note: '',
      };
      const next: PensumStateMap = {
        ...prev,
        [subjectId]: { ...existing, ...patch },
      };
      void savePensumToStorage(next);
      return next;
    });
  };

  const resetAll = () => {
    setRecords({});
    void savePensumToStorage({});
  };

  const summary = useMemo(() => {
    let totalCreditsPlan = 0;
    let ownCredits = 0;
    let ownWeightedSum = 0;
    let approvedCredits = 0;
    let referenceCount = 0;

    for (const sem of UIS_CHEMICAL_PENSUM) {
      for (const sub of sem.subjects) {
        const rec = records[sub.id];
        const credits = getEffectiveCredits(sub, rec);
        totalCreditsPlan += credits;

        const grade = parseValidGrade(rec?.grade);
        const origin = rec?.origin ?? 'propia';

        if (origin === 'referencia') {
          if (grade !== null || (rec?.note && rec.note.trim().length > 0)) {
            referenceCount += 1;
          }
          continue; // Nunca altera el promedio oficial del estudiante
        }

        if (grade !== null) {
          ownCredits += credits;
          ownWeightedSum += grade * credits;
          if (grade >= 3.0) approvedCredits += credits;
        }
      }
    }

    return {
      totalCreditsPlan,
      ownCredits,
      approvedCredits,
      referenceCount,
      gpa: ownCredits > 0 ? ownWeightedSum / ownCredits : null,
    };
  }, [records]);

  const query = search.trim().toLowerCase();

  const visibleSemesters = useMemo(() => {
    return UIS_CHEMICAL_PENSUM.filter(
      (s) => semesterFilter === 'todos' || s.semester === semesterFilter
    )
      .map((sem) => ({
        ...sem,
        subjects: sem.subjects.filter(
          (sub) =>
            !query ||
            sub.name.toLowerCase().includes(query) ||
            sub.code.toLowerCase().includes(query)
        ),
      }))
      .filter((sem) => sem.subjects.length > 0);
  }, [semesterFilter, query]);

  return (
    <div className="space-y-4">
      {/* Aviso de verificación oficial */}
      <div className="rounded-xl border border-amber-300/60 dark:border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/25 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#F59E0B]" aria-hidden="true" />
        <p className="leading-relaxed">
          Estructura base editable. Verifica los nombres, códigos y créditos de cada asignatura
          contra el plan de estudios oficial vigente de Ingeniería Química UIS. Las notas marcadas
          como <strong>Referencia semestre superior</strong> no afectan tu promedio ponderado.
        </p>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] p-4">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Promedio ponderado (Propias)
          </span>
          <span className="font-mono tabular-nums text-2xl font-bold text-[#00A859] dark:text-emerald-400">
            {summary.gpa !== null ? summary.gpa.toFixed(2) : '—'}
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] p-4">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Créditos con nota propia
          </span>
          <span className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-100">
            {summary.ownCredits}{' '}
            <span className="text-xs font-normal text-slate-400">
              / {summary.totalCreditsPlan}
            </span>
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] p-4">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Créditos aprobados (≥ 3.0)
          </span>
          <span className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-100">
            {summary.approvedCredits}
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] p-4">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Referencias aportadas
          </span>
          <span className="font-mono tabular-nums text-2xl font-bold text-amber-600 dark:text-[#F59E0B]">
            {summary.referenceCount}
          </span>
          <span className="block text-[10px] text-slate-400">Excluidas del promedio</span>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSemesterFilter('todos')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
              semesterFilter === 'todos'
                ? 'border-[#00A859] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
            }`}
          >
            Todos
          </button>
          {UIS_CHEMICAL_PENSUM.map((s) => (
            <button
              key={s.semester}
              type="button"
              onClick={() => setSemesterFilter(s.semester)}
              className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium border cursor-pointer transition-colors ${
                semesterFilter === s.semester
                  ? 'border-[#00A859] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
              }`}
            >
              S{s.semester}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex-1 sm:w-52">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar materia o código..."
              aria-label="Buscar materia en pensum"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#172235] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
            />
          </div>

          <button
            type="button"
            onClick={resetAll}
            title="Limpiar registros guardados"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:border-rose-400 hover:text-rose-500 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Limpiar</span>
          </button>
        </div>
      </div>

      {/* Semesters List */}
      <div className="space-y-4">
        {visibleSemesters.map((sem) => {
          let semCred = 0;
          let semWeighted = 0;
          for (const sub of sem.subjects) {
            const rec = records[sub.id];
            const g = parseValidGrade(rec?.grade);
            if ((rec?.origin ?? 'propia') === 'propia' && g !== null) {
              const c = getEffectiveCredits(sub, rec);
              semCred += c;
              semWeighted += g * c;
            }
          }
          const semAvg = semCred > 0 ? semWeighted / semCred : null;

          return (
            <section
              key={sem.semester}
              className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1524]/70 flex items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-2 text-sm font-display font-bold text-slate-900 dark:text-slate-100">
                  <BookOpen className="w-4 h-4 text-[#00A859]" aria-hidden="true" />
                  {sem.label}
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Promedio semestre:{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {semAvg !== null ? semAvg.toFixed(2) : '—'}
                  </strong>
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {sem.subjects.map((sub) => {
                  const rec: SubjectGradeRecord = records[sub.id] ?? {
                    grade: '',
                    origin: 'propia',
                    note: '',
                  };
                  const credits = getEffectiveCredits(sub, rec);
                  const isRef = rec.origin === 'referencia';

                  return (
                    <div
                      key={sub.id}
                      className={`p-3.5 sm:px-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_72px_92px_210px_minmax(0,1.1fr)] gap-2.5 items-center ${
                        isRef ? 'bg-amber-50/40 dark:bg-amber-950/15' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-[10px] text-slate-400">
                            {sub.code}
                          </span>
                          <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {sub.name}
                          </span>
                          {isRef && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">
                              No suma al promedio
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {sub.area}
                        </span>
                      </div>

                      <label className="flex lg:flex-col items-center lg:items-start justify-between gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                        <span>Créditos</span>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={credits}
                          onChange={(e) => {
                            const val = Math.max(1, Math.min(12, Number(e.target.value) || 1));
                            updateRecord(sub.id, { customCredits: val });
                          }}
                          className="w-16 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#172235] px-2 py-1 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
                        />
                      </label>

                      <label className="flex lg:flex-col items-center lg:items-start justify-between gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                        <span>Nota (0–5)</span>
                        <input
                          type="number"
                          min={0}
                          max={5}
                          step={0.05}
                          placeholder="—"
                          value={rec.grade}
                          onChange={(e) => updateRecord(sub.id, { grade: e.target.value })}
                          className="w-20 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172235] px-2 py-1 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
                        />
                      </label>

                      <label className="flex lg:flex-col items-center lg:items-start justify-between gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                        <span>Origen de la nota</span>
                        <select
                          value={rec.origin}
                          onChange={(e) =>
                            updateRecord(sub.id, {
                              origin: e.target.value as GradeOrigin,
                            })
                          }
                          className="w-full max-w-[220px] rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#172235] px-2 py-1 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
                        >
                          <option value="propia">Propia</option>
                          <option value="referencia">Referencia semestre superior</option>
                        </select>
                      </label>

                      <label className="space-y-1 text-[10px] text-slate-500 dark:text-slate-400">
                        <span>Tip o nota (opcional)</span>
                        <input
                          type="text"
                          value={rec.note}
                          onChange={(e) => updateRecord(sub.id, { note: e.target.value })}
                          placeholder={
                            isRef
                              ? 'Tip para semestres inferiores...'
                              : 'Ej. Priorizar parcial 2'
                          }
                          className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#172235] px-2.5 py-1 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#00A859]"
                        />
                      </label>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 text-right">
        Guardado en {isFirebaseConfigured ? 'Firestore (con respaldo local)' : 'localStorage del navegador'}.
      </p>
    </div>
  );
};
