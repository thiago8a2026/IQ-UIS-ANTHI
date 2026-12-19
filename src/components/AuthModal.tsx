import React, { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { APP_CONFIG } from '../config/appConfig';

interface AuthModalProps {
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onClose }) => {
  const { isDemoMode, signInWithGoogle, signInEmail, registerEmail, signInDemo } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [demoSemester, setDemoSemester] = useState(4);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mapAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('operation-not-allowed')) {
      return 'El acceso por correo/contraseña aún no está habilitado en la consola de Firebase. Ingresa con Google por ahora.';
    }
    if (msg.includes('popup-closed-by-user')) {
      return 'Cerraste la ventana de autenticación antes de completar el ingreso.';
    }
    if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
      return 'Correo o contraseña incorrectos.';
    }
    if (msg.includes('email-already-in-use')) {
      return 'Este correo ya está registrado. Intenta iniciar sesión.';
    }
    return msg;
  };

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (isDemoMode) {
        await signInDemo(name || email.split('@')[0] || 'Estudiante UIS', demoSemester, false);
      } else if (mode === 'login') {
        await signInEmail(email, password);
      } else {
        await registerEmail(name, email, password);
      }
      onClose();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="auth-modal-title"
              className="text-xl font-display font-bold text-slate-900 dark:text-slate-100"
            >
              Ingresar a {APP_CONFIG.APP_NAME}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              La tabla y las calculadoras son libres. Inicia sesión para publicar consejos, votar o subir parciales.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isDemoMode ? (
          <div className="space-y-4">
            <p className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
              Modo demo local activo (sin llaves de Firebase). Los cambios se guardan en tu navegador.
            </p>
            <form onSubmit={handleSubmitEmail} className="space-y-3">
              <div className="space-y-1">
                <label htmlFor="demo-name" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Nombre para tu perfil
                </label>
                <input
                  id="demo-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Laura Martínez"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="demo-sem" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Semestre actual
                </label>
                <select
                  id="demo-sem"
                  value={demoSemester}
                  onChange={(e) => setDemoSemester(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((s) => (
                    <option key={s} value={s}>
                      {s}.° semestre
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-[#00A859] py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  Entrar como estudiante
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await signInDemo(name || 'Moderador IQ', 10, true);
                    onClose();
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Entrar admin
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogle()}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:border-[#00A859] transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46c-.28 1.5-1.12 2.77-2.39 3.62v3.01h3.87c2.26-2.08 3.58-5.15 3.58-8.84z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.3v3.11A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.29 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.3a12 12 0 0 0 0 10.8l3.99-3.11z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.76c1.76 0 3.34.61 4.58 1.79l3.43-3.43C17.95 1.18 15.24 0 12 0 7.31 0 3.25 2.69 1.3 6.6l3.99 3.11c.94-2.84 3.59-4.95 6.71-4.95z"
                />
              </svg>
              <span>Continuar con Google</span>
            </button>

            <div className="relative text-center">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
              </div>
              <span className="relative bg-white dark:bg-slate-900 px-3 text-[11px] text-slate-400">
                o con correo y contraseña
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Crear cuenta
              </button>
            </div>

            <form onSubmit={handleSubmitEmail} className="space-y-3">
              {mode === 'register' && (
                <div className="space-y-1">
                  <label htmlFor="auth-name" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Nombre completo
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Tu nombre"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
                  />
                </div>
              )}
              <div className="space-y-1">
                <label htmlFor="auth-email" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Correo electrónico
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nombre@uis.edu.co"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="auth-pass" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Contraseña
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#00A859]"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#00A859] py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                {busy
                  ? 'Procesando…'
                  : mode === 'login'
                    ? 'Entrar con correo'
                    : 'Registrar cuenta'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
