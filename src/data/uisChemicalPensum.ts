/**
 * Plan de estudios base (editable) para Ingeniería Química — UIS.
 *
 * IMPORTANTE: Las asignaturas, códigos de referencia y créditos aquí listados
 * son una estructura base orientativa y DEBEN verificarse contra el plan de
 * estudios oficial vigente de la Escuela de Ingeniería Química de la UIS.
 */

export interface PensumSubject {
  id: string;
  code: string;
  name: string;
  credits: number;
  area: 'Ciencias Básicas' | 'Básica Ingeniería' | 'Aplicada IQ' | 'Complementaria';
}

export interface PensumSemester {
  semester: number;
  label: string;
  subjects: PensumSubject[];
}

export const UIS_CHEMICAL_PENSUM: PensumSemester[] = [
  {
    semester: 1,
    label: '1.° Semestre',
    subjects: [
      { id: 's1-cal1', code: 'CB-101', name: 'Cálculo I', credits: 4, area: 'Ciencias Básicas' },
      { id: 's1-alg1', code: 'CB-102', name: 'Álgebra Lineal I', credits: 3, area: 'Ciencias Básicas' },
      { id: 's1-qbas', code: 'CB-103', name: 'Química Básica', credits: 4, area: 'Ciencias Básicas' },
      { id: 's1-intiq', code: 'IQ-101', name: 'Introducción a la Ingeniería Química', credits: 2, area: 'Básica Ingeniería' },
      { id: 's1-leng', code: 'HU-101', name: 'Taller de Lenguaje', credits: 2, area: 'Complementaria' },
    ],
  },
  {
    semester: 2,
    label: '2.° Semestre',
    subjects: [
      { id: 's2-cal2', code: 'CB-201', name: 'Cálculo II', credits: 4, area: 'Ciencias Básicas' },
      { id: 's2-fis1', code: 'CB-202', name: 'Física I', credits: 4, area: 'Ciencias Básicas' },
      { id: 's2-qino', code: 'CB-203', name: 'Química Inorgánica', credits: 4, area: 'Ciencias Básicas' },
      { id: 's2-bio', code: 'CB-204', name: 'Biología para Ingenieros', credits: 3, area: 'Ciencias Básicas' },
      { id: 's2-prog', code: 'BI-201', name: 'Programación de Computadores', credits: 3, area: 'Básica Ingeniería' },
    ],
  },
  {
    semester: 3,
    label: '3.° Semestre',
    subjects: [
      { id: 's3-cal3', code: 'CB-301', name: 'Cálculo III', credits: 4, area: 'Ciencias Básicas' },
      { id: 's3-fis2', code: 'CB-302', name: 'Física II', credits: 4, area: 'Ciencias Básicas' },
      { id: 's3-qorg1', code: 'CB-303', name: 'Química Orgánica I', credits: 4, area: 'Ciencias Básicas' },
      { id: 's3-qana', code: 'CB-304', name: 'Química Analítica', credits: 3, area: 'Ciencias Básicas' },
      { id: 's3-bal', code: 'IQ-301', name: 'Balance de Materia y Energía', credits: 4, area: 'Aplicada IQ' },
    ],
  },
  {
    semester: 4,
    label: '4.° Semestre',
    subjects: [
      { id: 's4-edo', code: 'CB-401', name: 'Ecuaciones Diferenciales', credits: 4, area: 'Ciencias Básicas' },
      { id: 's4-fis3', code: 'CB-402', name: 'Física III', credits: 3, area: 'Ciencias Básicas' },
      { id: 's4-qorg2', code: 'CB-403', name: 'Química Orgánica II', credits: 4, area: 'Ciencias Básicas' },
      { id: 's4-termo1', code: 'IQ-401', name: 'Termodinámica I', credits: 4, area: 'Aplicada IQ' },
      { id: 's4-est', code: 'BI-401', name: 'Estadística y Diseño de Experimentos', credits: 3, area: 'Básica Ingeniería' },
    ],
  },
  {
    semester: 5,
    label: '5.° Semestre',
    subjects: [
      { id: 's5-mnum', code: 'BI-501', name: 'Métodos Numéricos', credits: 3, area: 'Básica Ingeniería' },
      { id: 's5-fisq', code: 'CB-501', name: 'Fisicoquímica', credits: 4, area: 'Ciencias Básicas' },
      { id: 's5-termo2', code: 'IQ-501', name: 'Termodinámica II', credits: 4, area: 'Aplicada IQ' },
      { id: 's5-flui', code: 'IQ-502', name: 'Mecánica de Fluidos', credits: 4, area: 'Aplicada IQ' },
      { id: 's5-inst', code: 'CB-502', name: 'Análisis Instrumental', credits: 3, area: 'Ciencias Básicas' },
    ],
  },
  {
    semester: 6,
    label: '6.° Semestre',
    subjects: [
      { id: 's6-tcal', code: 'IQ-601', name: 'Transferencia de Calor', credits: 4, area: 'Aplicada IQ' },
      { id: 's6-tmas1', code: 'IQ-602', name: 'Transferencia de Masa I', credits: 4, area: 'Aplicada IQ' },
      { id: 's6-reac1', code: 'IQ-603', name: 'Ingeniería de las Reacciones I', credits: 4, area: 'Aplicada IQ' },
      { id: 's6-mat', code: 'BI-601', name: 'Ciencia de los Materiales', credits: 3, area: 'Básica Ingeniería' },
      { id: 's6-labfc', code: 'IQ-604', name: 'Laboratorio de Fluidos y Calor', credits: 2, area: 'Aplicada IQ' },
    ],
  },
  {
    semester: 7,
    label: '7.° Semestre',
    subjects: [
      { id: 's7-tmas2', code: 'IQ-701', name: 'Transferencia de Masa II', credits: 4, area: 'Aplicada IQ' },
      { id: 's7-reac2', code: 'IQ-702', name: 'Ingeniería de las Reacciones II', credits: 3, area: 'Aplicada IQ' },
      { id: 's7-sep', code: 'IQ-703', name: 'Operaciones de Separación', credits: 3, area: 'Aplicada IQ' },
      { id: 's7-bioq', code: 'IQ-704', name: 'Ingeniería Bioquímica', credits: 3, area: 'Aplicada IQ' },
      { id: 's7-labtm', code: 'IQ-705', name: 'Laboratorio de Transferencia de Masa', credits: 2, area: 'Aplicada IQ' },
    ],
  },
  {
    semester: 8,
    label: '8.° Semestre',
    subjects: [
      { id: 's8-ctrl', code: 'IQ-801', name: 'Dinámica y Control de Procesos', credits: 4, area: 'Aplicada IQ' },
      { id: 's8-dis', code: 'IQ-802', name: 'Diseño de Procesos Químicos', credits: 4, area: 'Aplicada IQ' },
      { id: 's8-pet', code: 'IQ-803', name: 'Ingeniería de Petróleos y Gas', credits: 3, area: 'Aplicada IQ' },
      { id: 's8-labrc', code: 'IQ-804', name: 'Laboratorio de Reacciones y Control', credits: 2, area: 'Aplicada IQ' },
      { id: 's8-amb', code: 'HU-801', name: 'Gestión Ambiental Industrial', credits: 3, area: 'Complementaria' },
    ],
  },
  {
    semester: 9,
    label: '9.° Semestre',
    subjects: [
      { id: 's9-sim', code: 'IQ-901', name: 'Simulación de Procesos', credits: 3, area: 'Aplicada IQ' },
      { id: 's9-seg', code: 'IQ-902', name: 'Seguridad Industrial y Riesgos', credits: 3, area: 'Aplicada IQ' },
      { id: 's9-eco', code: 'BI-901', name: 'Evaluación Económica de Proyectos', credits: 3, area: 'Básica Ingeniería' },
      { id: 's9-tg1', code: 'IQ-903', name: 'Trabajo de Grado I', credits: 4, area: 'Aplicada IQ' },
      { id: 's9-el1', code: 'EL-901', name: 'Electiva de Profundización I', credits: 3, area: 'Complementaria' },
    ],
  },
  {
    semester: 10,
    label: '10.° Semestre',
    subjects: [
      { id: 's10-tg2', code: 'IQ-1001', name: 'Trabajo de Grado II', credits: 6, area: 'Aplicada IQ' },
      { id: 's10-prac', code: 'IQ-1002', name: 'Práctica Empresarial', credits: 6, area: 'Aplicada IQ' },
      { id: 's10-etica', code: 'HU-1001', name: 'Ética Profesional', credits: 2, area: 'Complementaria' },
      { id: 's10-el2', code: 'EL-1001', name: 'Electiva de Profundización II', credits: 3, area: 'Complementaria' },
    ],
  },
];

export const ALL_PENSUM_SUBJECTS: (PensumSubject & { semester: number })[] =
  UIS_CHEMICAL_PENSUM.flatMap((sem) =>
    sem.subjects.map((sub) => ({ ...sub, semester: sem.semester }))
  );

export const TOTAL_PENSUM_CREDITS = ALL_PENSUM_SUBJECTS.reduce(
  (sum, s) => sum + s.credits,
  0
);
