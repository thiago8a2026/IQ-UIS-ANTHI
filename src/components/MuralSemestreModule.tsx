import React, { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { collection, getDocs, limit, orderBy, query, serverTimestamp, setDoc, doc } from 'firebase/firestore';
import { ALL_PENSUM_SUBJECTS, UIS_CHEMICAL_PENSUM } from '../data/uisChemicalPensum';
import { db, isFirebaseConfigured } from '../config/firebaseConfig';

export type MuralTag = 'Material' | 'Consejo docente' | 'Colaboración' | 'Pregunta';

export interface MuralReply {
  id: string;
  author: string;
  text: string;
  createdAt: number;
}

export interface MuralPost {
  id: string;
  semester: number;
  tag: MuralTag;
  title: string;
  subject?: string;
  link?: string;
  text: string;
  author: string;
  createdAt: number;
  replies: MuralReply[];
}

const STORAGE_KEY = 'iq-uis-mural-semestre-v1';
const TAG_OPTIONS: MuralTag[] = ['Material', 'Consejo docente', 'Colaboración', 'Pregunta'];

const TAG_STYLES: Record<MuralTag, string> = {
  Material: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/45 dark:text-emerald-300',
  'Consejo docente': 'bg-amber-100 text-amber-800 dark:bg-amber-900/45 dark:text-amber-300',
  Colaboración: 'bg-sky-100 text-sky-800 dark:bg-sky-900/45 dark:text-sky-300',
  Pregunta: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
};

const SEED_POSTS: MuralPost[] = [
  {
    id: 'mural-seed-1',
    semester: 3,
    tag: 'Consejo docente',
    title: 'Metodología habitual en parciales de Balance de Materia',
    subject: 'Balance de Materia y Energía',
    text: 'Conviene practicar diagramas de flujo con corrientes recicladas y siempre justificar los grados de libertad antes de despejar. Suelen ponderar más el planteamiento que el cálculo aritmético final.',
    author: 'Estudiante 7.° sem.',
    createdAt: Date.now() - 86_400_000 * 3,
    replies: [
      {
        id: 'rep-seed-1',
        author: 'Estudiante 5.° sem.',
        text: 'También ayuda fijar base de cálculo de 100 mol/h cuando hay reacciones químicas con exceso.',
        createdAt: Date.now() - 86_400_000 * 2,
      },
    ],
  },
  {
    id: 'mural-seed-2',
    semester: 4,
    tag: 'Material',
    title: 'Tablas de vapor e interpolación para Termodinámica I',
    subject: 'Termodinámica I',
    link: 'https://webbook.nist.gov/chemistry/fluid/',
    text: 'El libro de propiedades termofísicas del NIST permite verificar rápidamente entalpías y presiones de saturación al preparar talleres.',
    author: 'Estudiante 6.° sem.',
    createdAt: Date.now() - 86_400_000 * 1,
    replies: [],
  },
];

function isValidHttpsUrl(raw?: string): boolean {
  if (!raw || !raw.trim()) return true;
  return /^https:\/\/[^\s]+$/i.test(raw.trim());
}

function readLocalPosts(): MuralPost[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_POSTS));
      return SEED_POSTS;
    }
    const parsed = JSON.parse(raw) as MuralPost[];
    return Array.isArray(parsed) ? parsed : SEED_POSTS;
  } catch {
    return SEED_POSTS;
  }
}

function writeLocalPosts(posts: MuralPost[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  } catch {
    // ignore quota errors
  }
}

// Adaptador preparado para Firestore (solo se ejecuta si isFirebaseConfigured es true)
async function syncPostToFirestore(post: MuralPost): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    await setDoc(
      doc(db, 'muralPosts', post.id),
      { ...post, updatedAt: serverTimestamp() },
      { merge: true }
    );
  } catch {
    // Fallback silencioso a localStorage
  }
}

export const MuralSemestreModule: React.FC = () => {
  const [posts, setPosts] = useState<MuralPost[]>(() => readLocalPosts());
  const [semesterFilter, setSemesterFilter] = useState<number | 'todos'>('todos');
  const [tagFilter, setTagFilter] = useState<MuralTag | 'todas'>('todas');
  const [showForm, setShowForm] = useState(false);

  // New post form state
  const [title, setTitle] = useState('');
  const [semester, setSemester] = useState<number>(1);
  const [tag, setTag] = useState<MuralTag>('Material');
  const [subject, setSubject] = useState('');
  const [link, setLink] = useState('');
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Replies state
  const [openThreadId, setOpenThreadId] = useState<string | null>('mural-seed-1');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;
    let active = true;
    (async () => {
      try {
        const q = query(
          collection(db, 'muralPosts'),
          orderBy('createdAt', 'desc'),
          limit(50)
        );
        const snap = await getDocs(q);
        if (!active || snap.empty) return;
        const remote = snap.docs.map((d) => d.data() as MuralPost);
        setPosts(remote);
        writeLocalPosts(remote);
      } catch {
        // Mantiene datos locales
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredPosts = useMemo(() => {
    return posts
      .filter((p) => semesterFilter === 'todos' || p.semester === semesterFilter)
      .filter((p) => tagFilter === 'todas' || p.tag === tagFilter)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [posts, semesterFilter, tagFilter]);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanText = text.trim();
    const cleanLink = link.trim();

    if (cleanTitle.length < 4) {
      setFormError('Escribe un título de al menos 4 caracteres.');
      return;
    }
    if (cleanText.length < 10) {
      setFormError('Describe brevemente el aporte o pregunta (mín. 10 caracteres).');
      return;
    }
    if (!isValidHttpsUrl(cleanLink)) {
      setFormError('El enlace de apoyo debe iniciar con https:// y no tener espacios.');
      return;
    }

    const newPost: MuralPost = {
      id: `mural-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      semester,
      tag,
      title: cleanTitle.slice(0, 120),
      subject: subject.trim() || undefined,
      link: cleanLink || undefined,
      text: cleanText.slice(0, 1200),
      author: (author.trim() || 'Anónimo IQ').slice(0, 40),
      createdAt: Date.now(),
      replies: [],
    };

    const next = [newPost, ...posts];
    setPosts(next);
    writeLocalPosts(next);
    void syncPostToFirestore(newPost);

    setTitle('');
    setSubject('');
    setLink('');
    setText('');
    setFormError(null);
    setShowForm(false);
    setOpenThreadId(newPost.id);
  };

  const handleAddReply = (postId: string) => {
    const draft = (replyDrafts[postId] ?? '').trim();
    if (!draft) return;

    const reply: MuralReply = {
      id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      author: (author.trim() || 'Anónimo IQ').slice(0, 40),
      text: draft.slice(0, 600),
      createdAt: Date.now(),
    };

    const next = posts.map((p) => {
      if (p.id !== postId) return p;
      const updated = { ...p, replies: [...p.replies, reply] };
      void syncPostToFirestore(updated);
      return updated;
    });
    setPosts(next);
    writeLocalPosts(next);
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
  };

  const handleDeletePost = (postId: string) => {
    const next = posts.filter((p) => p.id !== postId);
    setPosts(next);
    writeLocalPosts(next);
  };

  const inputCls =
    'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#172235] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#00A859]';

  return (
    <div className="space-y-4">
      {/* Aviso breve de convivencia académica */}
      <div className="rounded-xl border border-emerald-300/60 dark:border-emerald-500/35 bg-emerald-50/70 dark:bg-emerald-950/25 px-4 py-3 flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#00A859]" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong>Convivencia académica:</strong> enfoca tus aportes en metodología de evaluación,
          hábitos de estudio y recursos útiles. No publiques datos personales, teléfonos ni
          comentarios ofensivos.
        </p>
      </div>

      {/* Controls: Semester Filter + Tag Filter + Publish Button */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSemesterFilter('todos')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                semesterFilter === 'todos'
                  ? 'border-[#00A859] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Todos
            </button>
            {UIS_CHEMICAL_PENSUM.map((s) => (
              <button
                key={s.semester}
                type="button"
                onClick={() => setSemesterFilter(s.semester)}
                className={`px-2 py-1 rounded-md text-xs font-mono border cursor-pointer ${
                  semesterFilter === s.semester
                    ? 'border-[#00A859] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                S{s.semester}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#00A859] hover:bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showForm ? 'Cerrar formulario' : 'Publicar tarjeta'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTagFilter('todas')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
              tagFilter === 'todas'
                ? 'border-[#F59E0B] bg-amber-500/15 text-amber-800 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            Todas las etiquetas
          </button>
          {TAG_OPTIONS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTagFilter(t)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                tagFilter === t
                  ? 'border-[#F59E0B] bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* New Post Form */}
      {showForm && (
        <form
          onSubmit={handlePublish}
          className="rounded-xl border border-emerald-500/40 bg-white dark:bg-[#111A28] p-4 space-y-3"
        >
          <h2 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
            Nueva publicación en el mural
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Semestre *</span>
              <select
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className={inputCls}
              >
                {UIS_CHEMICAL_PENSUM.map((s) => (
                  <option key={s.semester} value={s.semester}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Etiqueta *</span>
              <select
                value={tag}
                onChange={(e) => setTag(e.target.value as MuralTag)}
                className={inputCls}
              >
                {TAG_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Alias (opcional, sin datos personales)</span>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Ej. Estudiante 6.° sem."
                className={inputCls}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Título *</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Guía de ejercicios resueltos de Fluidos"
                className={inputCls}
                required
              />
            </label>

            <label className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Materia (opcional)</span>
              <input
                type="text"
                list="uis-mural-subjects"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ej. Termodinámica I"
                className={inputCls}
              />
              <datalist id="uis-mural-subjects">
                {ALL_PENSUM_SUBJECTS.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
              </datalist>
            </label>
          </div>

          <label className="block space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Enlace de apoyo (opcional, solo https://)</span>
            <input
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://drive.google.com/..."
              className={inputCls}
            />
          </label>

          <label className="block space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Mensaje *</span>
            <textarea
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Comparte recursos, metodología de evaluación o tu duda académica..."
              className={inputCls}
              required
            />
          </label>

          {formError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#00A859] hover:bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Publicar
            </button>
          </div>
        </form>
      )}

      {/* Posts Feed */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          No hay publicaciones para este filtro. ¡Sé el primero en aportar!
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {filteredPosts.map((post) => {
            const isOpen = openThreadId === post.id;
            return (
              <article
                key={post.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111A28] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded font-mono text-[10px] font-semibold bg-slate-100 dark:bg-[#172235] text-slate-700 dark:text-slate-300">
                      S{post.semester}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${TAG_STYLES[post.tag]}`}>
                      {post.tag}
                    </span>
                    {post.subject && (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        · {post.subject}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePost(post.id)}
                    aria-label="Eliminar tarjeta local"
                    className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
                    {post.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {post.text}
                  </p>
                  {post.link && isValidHttpsUrl(post.link) && (
                    <a
                      href={post.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#00A859] dark:text-emerald-400 hover:underline pt-0.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Abrir enlace de apoyo</span>
                    </a>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{post.author}</span>
                  <button
                    type="button"
                    onClick={() => setOpenThreadId(isOpen ? null : post.id)}
                    className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {post.replies.length}{' '}
                      {post.replies.length === 1 ? 'respuesta' : 'respuestas'}
                    </span>
                  </button>
                </div>

                {isOpen && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
                    {post.replies.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-lg bg-slate-50 dark:bg-[#0D1524] border border-slate-200/70 dark:border-slate-800 px-3 py-2 text-xs space-y-0.5"
                      >
                        <span className="font-semibold text-[10px] text-slate-500 dark:text-slate-400 block">
                          {r.author}
                        </span>
                        <p className="text-slate-700 dark:text-slate-300">{r.text}</p>
                      </div>
                    ))}

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={replyDrafts[post.id] ?? ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddReply(post.id);
                          }
                        }}
                        placeholder="Responder en este hilo..."
                        className={`${inputCls} py-1.5`}
                      />
                      <button
                        type="button"
                        onClick={() => handleAddReply(post.id)}
                        aria-label="Enviar respuesta"
                        className="rounded-lg bg-[#00A859] hover:bg-emerald-600 px-3 text-white shrink-0 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
