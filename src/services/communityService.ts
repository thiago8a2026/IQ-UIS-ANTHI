import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from '../config/firebaseConfig';
import { SEED_EXAMS, SEED_TIPS } from '../data/seedData';
import type {
  CommunityTip,
  ExamResource,
  ExamType,
  ModerationStatus,
  SolutionStatus,
  StudentProfile,
  TipCategory,
} from '../types';

const DEMO_TIPS_KEY = 'iq-uis-demo-tips-v1';
const DEMO_EXAMS_KEY = 'iq-uis-demo-exams-v1';
const DEMO_VOTES_KEY = 'iq-uis-demo-votes-v1';
const DEMO_REPORTS_KEY = 'iq-uis-demo-reports-v1';
const DEMO_PROFILES_KEY = 'iq-uis-demo-profiles-v1';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function tsToMillis(val: unknown): number {
  if (typeof val === 'number') return val;
  if (val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

function sanitizeTags(tags: string[]): string[] {
  return Array.from(
    new Set(
      tags
        .map((t) => t.trim())
        .filter((t) => t.length >= 1 && t.length <= 4)
    )
  ).slice(0, 5);
}

// Local demo helpers (only used if Firebase config is missing)
function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function getVotedTipIdsLocal(uid: string): string[] {
  const map = readLocal<Record<string, string[]>>(DEMO_VOTES_KEY, {});
  return map[uid] ?? [];
}

export function setVotedTipIdsLocal(uid: string, ids: string[]): void {
  const map = readLocal<Record<string, string[]>>(DEMO_VOTES_KEY, {});
  map[uid] = Array.from(new Set(ids));
  writeLocal(DEMO_VOTES_KEY, map);
}

export function getReportedTipIdsLocal(uid: string): string[] {
  const map = readLocal<Record<string, string[]>>(DEMO_REPORTS_KEY, {});
  return map[uid] ?? [];
}

export function setReportedTipIdsLocal(uid: string, ids: string[]): void {
  const map = readLocal<Record<string, string[]>>(DEMO_REPORTS_KEY, {});
  map[uid] = Array.from(new Set(ids));
  writeLocal(DEMO_REPORTS_KEY, map);
}

// ------------------------------------------------------------------
// Profiles (Split Collection: users = PII, publicProfiles = mentor cards)
// ------------------------------------------------------------------
export async function fetchUserProfile(uid: string): Promise<StudentProfile | null> {
  if (!isFirebaseConfigured || !db) {
    const map = readLocal<Record<string, StudentProfile>>(DEMO_PROFILES_KEY, {});
    return map[uid] ?? null;
  }
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid),
      email: typeof d.email === 'string' ? d.email : undefined,
      displayName: String(d.displayName ?? 'Estudiante UIS'),
      semester: Number(d.semester ?? 1),
      strongSubjects: Array.isArray(d.strongSubjects) ? (d.strongSubjects as string[]) : [],
      bio: typeof d.bio === 'string' ? d.bio : '',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveStudentProfile(
  uid: string,
  email: string,
  input: { displayName: string; semester: number; strongSubjects: string[]; bio: string }
): Promise<StudentProfile> {
  const displayName = (input.displayName.trim() || email.split('@')[0] || 'Estudiante UIS').slice(0, 80);
  const safeDisplayName = displayName.length >= 2 ? displayName : 'Estudiante UIS';
  const semester = Math.min(10, Math.max(1, Math.round(input.semester || 1)));
  const strongSubjects = input.strongSubjects.map((s) => s.trim().slice(0, 100)).filter(Boolean).slice(0, 12);
  const bio = input.bio.trim().slice(0, 280);

  if (!isFirebaseConfigured || !db) {
    const profile: StudentProfile = { uid, email, displayName: safeDisplayName, semester, strongSubjects, bio };
    const map = readLocal<Record<string, StudentProfile>>(DEMO_PROFILES_KEY, {});
    map[uid] = profile;
    writeLocal(DEMO_PROFILES_KEY, map);
    return profile;
  }

  const userRef = doc(db, 'users', uid);
  const publicRef = doc(db, 'publicProfiles', uid);
  try {
    const existingSnap = await getDoc(userRef);
    const batch = writeBatch(db);
    if (!existingSnap.exists()) {
      batch.set(userRef, {
        uid,
        email: email.slice(0, 160),
        displayName: safeDisplayName,
        semester,
        strongSubjects,
        bio,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(publicRef, {
        uid,
        displayName: safeDisplayName,
        semester,
        strongSubjects,
        bio,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(userRef, {
        displayName: safeDisplayName,
        semester,
        strongSubjects,
        bio,
        updatedAt: serverTimestamp(),
      });
      const pubSnap = await getDoc(publicRef);
      if (!pubSnap.exists()) {
        batch.set(publicRef, {
          uid,
          displayName: safeDisplayName,
          semester,
          strongSubjects,
          bio,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(publicRef, {
          displayName: safeDisplayName,
          semester,
          strongSubjects,
          bio,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
    return { uid, email, displayName: safeDisplayName, semester, strongSubjects, bio };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export async function fetchPublicMentors(): Promise<StudentProfile[]> {
  if (!isFirebaseConfigured || !db) {
    const map = readLocal<Record<string, StudentProfile>>(DEMO_PROFILES_KEY, {});
    const list = Object.values(map);
    if (list.length > 0) return list;
    return [
      {
        uid: 'demo-mentor-1',
        displayName: 'Valeria Gómez',
        semester: 8,
        strongSubjects: ['Balance de Materia y Energía', 'Ingeniería de las Reacciones I'],
        bio: 'Monitora académica enfocada en balances y reactores químicos.',
      },
      {
        uid: 'demo-mentor-2',
        displayName: 'Andrés Herrera',
        semester: 7,
        strongSubjects: ['Termodinámica I', 'Transferencia de Masa I'],
        bio: 'Apoyo en equilibrio líquido-vapor, Antoine y McCabe-Thiele.',
      },
    ];
  }
  const path = 'publicProfiles';
  try {
    const q = query(
      collection(db, path),
      where('semester', '>=', 1),
      where('semester', '<=', 10),
      orderBy('semester', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        uid: String(d.uid),
        displayName: String(d.displayName ?? 'Estudiante UIS'),
        semester: Number(d.semester ?? 1),
        strongSubjects: Array.isArray(d.strongSubjects) ? (d.strongSubjects as string[]) : [],
        bio: typeof d.bio === 'string' ? d.bio : '',
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// ------------------------------------------------------------------
// Community Tips
// ------------------------------------------------------------------
export async function fetchTips(): Promise<CommunityTip[]> {
  if (!isFirebaseConfigured || !db) {
    const tips = readLocal<CommunityTip[]>(DEMO_TIPS_KEY, SEED_TIPS);
    if (!localStorage.getItem(DEMO_TIPS_KEY)) {
      writeLocal(DEMO_TIPS_KEY, SEED_TIPS);
    }
    return [...tips].sort((a, b) => b.createdAt - a.createdAt);
  }
  const path = 'tips';
  try {
    const q = query(
      collection(db, path),
      where('semester', '>=', 1),
      where('semester', '<=', 10),
      orderBy('semester', 'asc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          authorId: String(d.authorId),
          authorName: String(d.authorName ?? 'Estudiante UIS'),
          authorSemester: Number(d.authorSemester ?? 1),
          semester: Number(d.semester ?? 1),
          subject: String(d.subject ?? ''),
          category: (d.category as TipCategory) ?? 'Estrategia',
          title: String(d.title ?? ''),
          content: String(d.content ?? ''),
          elementTags: Array.isArray(d.elementTags) ? (d.elementTags as string[]) : [],
          helpfulCount: Number(d.helpfulCount ?? 0),
          outdatedCount: Number(d.outdatedCount ?? 0),
          createdAt: tsToMillis(d.createdAt),
          updatedAt: tsToMillis(d.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createTip(
  user: StudentProfile,
  input: {
    semester: number;
    subject: string;
    category: TipCategory;
    title: string;
    content: string;
    elementTags: string[];
  }
): Promise<CommunityTip> {
  const id = makeSafeId('tip');
  const title = input.title.trim().slice(0, 120);
  const content = input.content.trim().slice(0, 1500);
  const subject = input.subject.trim().slice(0, 100);
  const authorName = (user.displayName.trim() || 'Estudiante UIS').slice(0, 80);
  const elementTags = sanitizeTags(input.elementTags);
  const semester = Math.min(10, Math.max(1, Math.round(input.semester)));
  const authorSemester = Math.min(10, Math.max(1, Math.round(user.semester || 1)));

  if (!isFirebaseConfigured || !db) {
    const newTip: CommunityTip = {
      id,
      authorId: user.uid,
      authorName,
      authorSemester,
      semester,
      subject,
      category: input.category,
      title,
      content,
      elementTags,
      helpfulCount: 0,
      outdatedCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const current = readLocal<CommunityTip[]>(DEMO_TIPS_KEY, SEED_TIPS);
    writeLocal(DEMO_TIPS_KEY, [newTip, ...current]);
    return newTip;
  }

  const path = `tips/${id}`;
  try {
    await setDoc(doc(db, 'tips', id), {
      authorId: user.uid,
      authorName,
      authorSemester,
      semester,
      subject,
      category: input.category,
      title,
      content,
      elementTags,
      helpfulCount: 0,
      outdatedCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      authorId: user.uid,
      authorName,
      authorSemester,
      semester,
      subject,
      category: input.category,
      title,
      content,
      elementTags,
      helpfulCount: 0,
      outdatedCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleTipHelpful(
  tip: CommunityTip,
  uid: string,
  currentlyVoted: boolean
): Promise<number> {
  if (!isFirebaseConfigured || !db) {
    const tips = readLocal<CommunityTip[]>(DEMO_TIPS_KEY, SEED_TIPS);
    const delta = currentlyVoted ? -1 : 1;
    let nextCount = tip.helpfulCount;
    const updated = tips.map((t) => {
      if (t.id === tip.id) {
        nextCount = Math.max(0, t.helpfulCount + delta);
        return { ...t, helpfulCount: nextCount };
      }
      return t;
    });
    writeLocal(DEMO_TIPS_KEY, updated);
    const votes = getVotedTipIdsLocal(uid);
    setVotedTipIdsLocal(
      uid,
      currentlyVoted ? votes.filter((id) => id !== tip.id) : [...votes, tip.id]
    );
    return nextCount;
  }

  const tipRef = doc(db, 'tips', tip.id);
  const voteRef = doc(db, 'tips', tip.id, 'votes', uid);
  try {
    const tipSnap = await getDoc(tipRef);
    const voteSnap = await getDoc(voteRef);
    if (!tipSnap.exists()) throw new Error('Tip no encontrado.');
    const serverCount = Number(tipSnap.data().helpfulCount ?? 0);
    const hasVote = voteSnap.exists();
    const batch = writeBatch(db);

    if (hasVote) {
      const nextCount = Math.max(0, serverCount - 1);
      batch.delete(voteRef);
      batch.update(tipRef, { helpfulCount: nextCount, updatedAt: serverTimestamp() });
      await batch.commit();
      const votes = getVotedTipIdsLocal(uid);
      setVotedTipIdsLocal(uid, votes.filter((id) => id !== tip.id));
      return nextCount;
    } else {
      const nextCount = serverCount + 1;
      batch.set(voteRef, { userId: uid, createdAt: serverTimestamp() });
      batch.update(tipRef, { helpfulCount: nextCount, updatedAt: serverTimestamp() });
      await batch.commit();
      const votes = getVotedTipIdsLocal(uid);
      setVotedTipIdsLocal(uid, [...votes, tip.id]);
      return nextCount;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `tips/${tip.id}`);
  }
}

export async function reportTipOutdated(
  tip: CommunityTip,
  uid: string,
  reason: string
): Promise<number> {
  const safeReason = (reason.trim() || 'Marcado como desactualizado por estudiante').slice(0, 200);
  if (!isFirebaseConfigured || !db) {
    const tips = readLocal<CommunityTip[]>(DEMO_TIPS_KEY, SEED_TIPS);
    let nextCount = tip.outdatedCount;
    const updated = tips.map((t) => {
      if (t.id === tip.id) {
        nextCount = t.outdatedCount + 1;
        return { ...t, outdatedCount: nextCount };
      }
      return t;
    });
    writeLocal(DEMO_TIPS_KEY, updated);
    const reports = getReportedTipIdsLocal(uid);
    setReportedTipIdsLocal(uid, [...reports, tip.id]);
    return nextCount;
  }

  const tipRef = doc(db, 'tips', tip.id);
  const reportRef = doc(db, 'tips', tip.id, 'reports', uid);
  try {
    const reportSnap = await getDoc(reportRef);
    const tipSnap = await getDoc(tipRef);
    if (!tipSnap.exists()) throw new Error('Tip no encontrado.');
    const serverCount = Number(tipSnap.data().outdatedCount ?? 0);
    if (reportSnap.exists()) return serverCount;
    const nextCount = serverCount + 1;
    const batch = writeBatch(db);
    batch.set(reportRef, { userId: uid, reason: safeReason, createdAt: serverTimestamp() });
    batch.update(tipRef, { outdatedCount: nextCount, updatedAt: serverTimestamp() });
    await batch.commit();
    const reports = getReportedTipIdsLocal(uid);
    setReportedTipIdsLocal(uid, [...reports, tip.id]);
    return nextCount;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `tips/${tip.id}`);
  }
}

export async function deleteTip(tipId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const tips = readLocal<CommunityTip[]>(DEMO_TIPS_KEY, SEED_TIPS);
    writeLocal(DEMO_TIPS_KEY, tips.filter((t) => t.id !== tipId));
    return;
  }
  const path = `tips/${tipId}`;
  try {
    await deleteDoc(doc(db, 'tips', tipId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ------------------------------------------------------------------
// Exams & Study Guides (pendiente -> publicado / rechazado)
// ------------------------------------------------------------------
function mapExamDoc(id: string, d: Record<string, unknown>): ExamResource {
  return {
    id,
    authorId: String(d.authorId),
    authorName: String(d.authorName ?? 'Estudiante UIS'),
    semester: Number(d.semester ?? 1),
    subject: String(d.subject ?? ''),
    period: String(d.period ?? '2026-1'),
    type: (d.type as ExamType) ?? 'Parcial',
    solutionStatus: (d.solutionStatus as SolutionStatus) ?? 'Solo enunciado',
    title: String(d.title ?? ''),
    description: String(d.description ?? ''),
    externalUrl: String(d.externalUrl ?? ''),
    elementTags: Array.isArray(d.elementTags) ? (d.elementTags as string[]) : [],
    status: (d.status as ModerationStatus) ?? 'pendiente',
    moderationNote: String(d.moderationNote ?? ''),
    createdAt: tsToMillis(d.createdAt),
    updatedAt: tsToMillis(d.updatedAt),
  };
}

export async function fetchPublishedExams(): Promise<ExamResource[]> {
  if (!isFirebaseConfigured || !db) {
    const exams = readLocal<ExamResource[]>(DEMO_EXAMS_KEY, SEED_EXAMS);
    if (!localStorage.getItem(DEMO_EXAMS_KEY)) {
      writeLocal(DEMO_EXAMS_KEY, SEED_EXAMS);
    }
    return exams
      .filter((e) => e.status === 'publicado')
      .sort((a, b) => b.createdAt - a.createdAt);
  }
  const path = 'exams';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'publicado'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapExamDoc(docSnap.id, docSnap.data()))
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMyExams(uid: string): Promise<ExamResource[]> {
  if (!isFirebaseConfigured || !db) {
    const exams = readLocal<ExamResource[]>(DEMO_EXAMS_KEY, SEED_EXAMS);
    return exams
      .filter((e) => e.authorId === uid)
      .sort((a, b) => b.createdAt - a.createdAt);
  }
  const path = 'exams';
  try {
    const q = query(collection(db, path), where('authorId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapExamDoc(docSnap.id, docSnap.data()))
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllExamsForAdmin(): Promise<ExamResource[]> {
  if (!isFirebaseConfigured || !db) {
    const exams = readLocal<ExamResource[]>(DEMO_EXAMS_KEY, SEED_EXAMS);
    return [...exams].sort((a, b) => b.createdAt - a.createdAt);
  }
  const path = 'exams';
  try {
    const q = query(collection(db, path), limit(80));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapExamDoc(docSnap.id, docSnap.data()))
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function submitExam(
  user: StudentProfile,
  input: {
    semester: number;
    subject: string;
    period: string;
    type: ExamType;
    solutionStatus: SolutionStatus;
    title: string;
    description: string;
    externalUrl: string;
    elementTags: string[];
  }
): Promise<ExamResource> {
  const id = makeSafeId('exam');
  const cleanUrl = input.externalUrl.trim();
  if (!/^https:\/\/[^\s]+$/.test(cleanUrl)) {
    throw new Error('El enlace externo debe comenzar con https:// y no contener espacios.');
  }
  const period = input.period.trim().toUpperCase();
  if (!/^[0-9]{4}-[12V]$/.test(period)) {
    throw new Error('El periodo debe tener formato AAAA-1, AAAA-2 o AAAA-V (ej. 2026-1).');
  }

  const authorName = (user.displayName.trim() || 'Estudiante UIS').slice(0, 80);
  const subject = input.subject.trim().slice(0, 100);
  const title = input.title.trim().slice(0, 120);
  const description = input.description.trim().slice(0, 600);
  const elementTags = sanitizeTags(input.elementTags);
  const semester = Math.min(10, Math.max(1, Math.round(input.semester)));

  if (!isFirebaseConfigured || !db) {
    const exam: ExamResource = {
      id,
      authorId: user.uid,
      authorName,
      semester,
      subject,
      period,
      type: input.type,
      solutionStatus: input.solutionStatus,
      title,
      description,
      externalUrl: cleanUrl,
      elementTags,
      status: 'pendiente',
      moderationNote: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const current = readLocal<ExamResource[]>(DEMO_EXAMS_KEY, SEED_EXAMS);
    writeLocal(DEMO_EXAMS_KEY, [exam, ...current]);
    return exam;
  }

  const path = `exams/${id}`;
  try {
    await setDoc(doc(db, 'exams', id), {
      authorId: user.uid,
      authorName,
      semester,
      subject,
      period,
      type: input.type,
      solutionStatus: input.solutionStatus,
      title,
      description,
      externalUrl: cleanUrl,
      elementTags,
      status: 'pendiente',
      moderationNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      authorId: user.uid,
      authorName,
      semester,
      subject,
      period,
      type: input.type,
      solutionStatus: input.solutionStatus,
      title,
      description,
      externalUrl: cleanUrl,
      elementTags,
      status: 'pendiente',
      moderationNote: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function moderateExam(
  examId: string,
  status: ModerationStatus,
  moderationNote: string
): Promise<void> {
  const safeNote = moderationNote.trim().slice(0, 300);
  if (!isFirebaseConfigured || !db) {
    const exams = readLocal<ExamResource[]>(DEMO_EXAMS_KEY, SEED_EXAMS);
    const updated = exams.map((e) =>
      e.id === examId ? { ...e, status, moderationNote: safeNote, updatedAt: Date.now() } : e
    );
    writeLocal(DEMO_EXAMS_KEY, updated);
    return;
  }
  const path = `exams/${examId}`;
  try {
    await updateDoc(doc(db, 'exams', examId), {
      status,
      moderationNote: safeNote,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteExam(examId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const exams = readLocal<ExamResource[]>(DEMO_EXAMS_KEY, SEED_EXAMS);
    writeLocal(DEMO_EXAMS_KEY, exams.filter((e) => e.id !== examId));
    return;
  }
  const path = `exams/${examId}`;
  try {
    await deleteDoc(doc(db, 'exams', examId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/**
 * One-time admin helper to populate initial Firestore tips so the community isn't empty.
 * Never called automatically on mount.
 */
export async function seedInitialTipsInFirestore(adminProfile: StudentProfile): Promise<number> {
  if (!isFirebaseConfigured || !db) return 0;
  const subset = SEED_TIPS.slice(0, 4);
  const batch = writeBatch(db);
  for (const t of subset) {
    const id = makeSafeId('seedtip');
    batch.set(doc(db, 'tips', id), {
      authorId: adminProfile.uid,
      authorName: adminProfile.displayName.slice(0, 80),
      authorSemester: Math.min(10, Math.max(1, adminProfile.semester || 8)),
      semester: t.semester,
      subject: t.subject,
      category: t.category,
      title: t.title,
      content: t.content,
      elementTags: sanitizeTags(t.elementTags),
      helpfulCount: 0,
      outdatedCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
    return subset.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'tips');
  }
}
