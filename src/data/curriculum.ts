export interface SemesterPlan {
  semester: number;
  label: string;
  subjects: string[];
}

export const UIS_IQ_CURRICULUM: SemesterPlan[] = [
  {
    semester: 1,
    label: '1.° Semestre',
    subjects: [
      'Cálculo I',
      'Álgebra Lineal I',
      'Química Básica',
      'Introducción a la Ingeniería Química',
      'Taller de Lenguaje',
    ],
  },
  {
    semester: 2,
    label: '2.° Semestre',
    subjects: [
      'Cálculo II',
      'Física I',
      'Química Inorgánica',
      'Biología para Ingenieros',
      'Programación de Computadores',
    ],
  },
  {
    semester: 3,
    label: '3.° Semestre',
    subjects: [
      'Cálculo III',
      'Física II',
      'Química Orgánica I',
      'Química Analítica',
      'Balance de Materia y Energía',
    ],
  },
  {
    semester: 4,
    label: '4.° Semestre',
    subjects: [
      'Ecuaciones Diferenciales',
      'Física III',
      'Química Orgánica II',
      'Termodinámica I',
      'Estadística y Diseño de Experimentos',
    ],
  },
  {
    semester: 5,
    label: '5.° Semestre',
    subjects: [
      'Métodos Numéricos',
      'Fisicoquímica',
      'Termodinámica II',
      'Mecánica de Fluidos',
      'Análisis Instrumental',
    ],
  },
  {
    semester: 6,
    label: '6.° Semestre',
    subjects: [
      'Transferencia de Calor',
      'Transferencia de Masa I',
      'Ingeniería de las Reacciones I',
      'Ciencia de los Materiales',
      'Laboratorio de Fluidos y Calor',
    ],
  },
  {
    semester: 7,
    label: '7.° Semestre',
    subjects: [
      'Transferencia de Masa II',
      'Ingeniería de las Reacciones II',
      'Operaciones de Separación',
      'Ingeniería Bioquímica',
      'Laboratorio de Transferencia de Masa',
    ],
  },
  {
    semester: 8,
    label: '8.° Semestre',
    subjects: [
      'Dinámica y Control de Procesos',
      'Diseño de Procesos Químicos',
      'Ingeniería de Petróleos y Gas',
      'Laboratorio de Reacciones y Control',
      'Gestión Ambiental Industrial',
    ],
  },
  {
    semester: 9,
    label: '9.° Semestre',
    subjects: [
      'Simulación de Procesos',
      'Seguridad Industrial y Riesgos',
      'Evaluación Económica de Proyectos',
      'Trabajo de Grado I',
      'Electiva de Profundización I',
    ],
  },
  {
    semester: 10,
    label: '10.° Semestre',
    subjects: [
      'Trabajo de Grado II',
      'Práctica Empresarial',
      'Ética Profesional',
      'Electiva de Profundización II',
    ],
  },
];

export const ALL_SUBJECTS: string[] = Array.from(
  new Set(UIS_IQ_CURRICULUM.flatMap((s) => s.subjects))
);

export function getSubjectsBySemester(semester: number): string[] {
  return UIS_IQ_CURRICULUM.find((s) => s.semester === semester)?.subjects ?? [];
}
