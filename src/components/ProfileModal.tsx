import React, { useState } from 'react';
import { LogOut, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ALL_SUBJECTS } from '../data/curriculum';

interface ProfileModalProps {
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ onClose }) => {
  const { user, updateStudentProfile, logout } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [semester, setSemester] = useState(user?.semester ?? 4);
  const [strongSubjects, setStrongSubjects] = useState<string[]>(user?.strongSubjects ?? []);
  const [bio, setBio] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!user) return null;

  const toggleSubject = (subject: string) => {
    setStrongSubjects((prev) => {
      if (prev.includes(subject)) return prev.filter((s) => s !== subject);
      if (prev.length >= 12) return prev;
      return [...prev, subject];
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await updateStudentProfile({ displayName, semester, strongSubjects, bio });
      setFeedback('Perfil actualizado correctamente.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No se pudo guardar el perfil.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-5 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h2
              id="profile-modal-title"
              className="text-xl font-display font-bold text-slate-900 dark:text-slate-100"
            >
              Perfil de estudiante
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {user.email}
              {user.isAdmin ? ' · Rol moderador' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar perfil"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="prof-name" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Nombre público
              </label>
              <input
                id="prof-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prof-sem" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Semestre actual
              </label>
              <select
                id="prof-sem"
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
              >
                {Array.from({ length: 10 }, (_, i) => i + 1).map((s) => (
                  <option key={s} value={s}>
                    {s}.° semestre
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="prof-bio" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Presentación breve (opcional, visible en comunidad)
            </label>
            <textarea
              id="prof-bio"
              rows={2}
              maxLength={280}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="En qué áreas puedes orientar a otros estudiantes..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Materias fuertes (donde puedes aconsejar)
              </span>
              <span className="font-mono text-slate-400">{strongSubjects.length}/12</span>
            </div>
            <div className="max-h-44 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 flex flex-wrap gap-1.5">
              {ALL_SUBJECTS.map((subj) => {
                const selected = strongSubjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => toggleSubject(subj)}
                    className={`px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#00A859] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-medium'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>
          </div>

          {feedback && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{feedback}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={async () => {
                await logout();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cerrar sesión</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#00A859] px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Guardando…' : 'Guardar perfil'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
