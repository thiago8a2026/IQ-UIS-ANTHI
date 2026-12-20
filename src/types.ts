export type AppTab = 'tabla' | 'calculadoras' | 'comunidad' | 'examenes' | 'simulador' | 'pensum' | 'mural' | 'juego';

export type ElementCategory =
  | 'metal-alcalino'
  | 'metal-alcalinoterreo'
  | 'metal-transicion'
  | 'metal-postransicion'
  | 'metaloide'
  | 'no-metal'
  | 'halogeno'
  | 'gas-noble'
  | 'lantanido'
  | 'actinido';

export type MatterState = 'solido' | 'liquido' | 'gas' | 'desconocido';

export interface ChemicalElement {
  z: number;
  symbol: string;
  name: string;
  mass: number;
  gridRow: number;
  gridCol: number;
  category: ElementCategory;
  isChemEngKey?: boolean;
  electronConfig: string;
  electronegativity: number | null;
  oxidationStates: string;
  meltingK: number | null;
  boilingK: number | null;
  density: string;
  subjects: string[];
  usesSummary: string;
}

export interface StudentProfile {
  uid: string;
  email?: string;
  displayName: string;
  semester: number;
  strongSubjects: string[];
  bio: string;
  isAdmin?: boolean;
  createdAt?: string | number;
  updatedAt?: string | number;
}

export type TipCategory = 'Libro' | 'Parcial' | 'Laboratorio' | 'Estrategia';

export interface CommunityTip {
  id: string;
  authorId: string;
  authorName: string;
  authorSemester: number;
  semester: number;
  subject: string;
  category: TipCategory;
  title: string;
  content: string;
  elementTags: string[];
  helpfulCount: number;
  outdatedCount: number;
  createdAt: number;
  updatedAt: number;
}

export type ExamType = 'Parcial' | 'Quiz' | 'Guía de lab' | 'Resumen';
export type SolutionStatus = 'Solo enunciado' | 'Resuelto';
export type ModerationStatus = 'pendiente' | 'publicado' | 'rechazado';

export interface ExamResource {
  id: string;
  authorId: string;
  authorName: string;
  semester: number;
  subject: string;
  period: string;
  type: ExamType;
  solutionStatus: SolutionStatus;
  title: string;
  description: string;
  externalUrl: string;
  elementTags: string[];
  status: ModerationStatus;
  moderationNote: string;
  createdAt: number;
  updatedAt: number;
}
