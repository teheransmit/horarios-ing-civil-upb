// Plan de Estudios Oficial Ingeniería Civil 2019 — UPB Seccional Montería
// 100% datos curriculares públicos (59 materias, 142 créditos, 9 semestres) — CERO datos personales.

export type PensumCycleId = 'humanista' | 'disciplinar' | 'profesional' | 'integracion';

export interface PensumCycleMeta {
  id: PensumCycleId;
  label: string;
  shortLabel: string;
  officialCredits: number;
  rowStart: number;
  rowEnd: number;
  accentBg: string;
  accentBorder: string;
  accentText: string;
}

export interface PensumSemesterMeta {
  semester: number;
  roman: string;
  credits: number;
}

export interface PublicPensumCourse {
  s: number;
  semester: number;
  row: number;
  cycle: PensumCycleId;
  credits: number;
  name: string;
  pdfCode: string;
  sigaaCodes: string[];
  prereqs: number[];
  coreqs: number[];
  isBagSlot?: boolean; // Electiva u Optativa abierta
}

export const PENSUM_SEMESTERS: PensumSemesterMeta[] = [
  { semester: 1, roman: 'I', credits: 16 },
  { semester: 2, roman: 'II', credits: 18 },
  { semester: 3, roman: 'III', credits: 18 },
  { semester: 4, roman: 'IV', credits: 18 },
  { semester: 5, roman: 'V', credits: 17 },
  { semester: 6, roman: 'VI', credits: 15 },
  { semester: 7, roman: 'VII', credits: 15 },
  { semester: 8, roman: 'VIII', credits: 13 },
  { semester: 9, roman: 'IX', credits: 12 },
];

export const PENSUM_CYCLES: PensumCycleMeta[] = [
  {
    id: 'humanista',
    label: 'Ciclo Básico de Formación Humanista',
    shortLabel: 'Humanista (CBFH)',
    officialCredits: 14,
    rowStart: 1,
    rowEnd: 1,
    accentBg: 'bg-sky-500/12 dark:bg-sky-500/15',
    accentBorder: 'border-sky-400/60 dark:border-sky-500/40',
    accentText: 'text-sky-800 dark:text-sky-300',
  },
  {
    id: 'disciplinar',
    label: 'Ciclo Básico Disciplinar',
    shortLabel: 'Básico Disciplinar',
    officialCredits: 66,
    rowStart: 2,
    rowEnd: 8,
    accentBg: 'bg-purple-500/12 dark:bg-purple-500/15',
    accentBorder: 'border-purple-400/60 dark:border-purple-500/40',
    accentText: 'text-purple-800 dark:text-purple-300',
  },
  {
    id: 'profesional',
    label: 'Ciclo Profesional',
    shortLabel: 'Profesional Civil',
    officialCredits: 52,
    rowStart: 9,
    rowEnd: 14,
    accentBg: 'bg-amber-500/12 dark:bg-amber-500/15',
    accentBorder: 'border-amber-400/60 dark:border-amber-500/40',
    accentText: 'text-amber-900 dark:text-amber-300',
  },
  {
    id: 'integracion',
    label: 'Ciclo de Integración',
    shortLabel: 'Integración',
    officialCredits: 10,
    rowStart: 15,
    rowEnd: 16,
    accentBg: 'bg-emerald-500/12 dark:bg-emerald-500/15',
    accentBorder: 'border-emerald-400/60 dark:border-emerald-500/40',
    accentText: 'text-emerald-800 dark:text-emerald-300',
  },
];

export const PUBLIC_PENSUM_COURSES: PublicPensumCourse[] = [
  // FILA 1 — HUMANISTA (CBFH)
  { s: 1, semester: 1, row: 1, cycle: 'humanista', credits: 2, name: 'Lengua y Cultura', pdfCode: 'EDUC0001', sigaaCodes: ['EDUC0001', '55640070'], prereqs: [], coreqs: [] },
  { s: 8, semester: 2, row: 1, cycle: 'humanista', credits: 2, name: 'Humanismo y Cultura Ciudadana', pdfCode: 'HUMA0002', sigaaCodes: ['HUMA0002', '55550008'], prereqs: [], coreqs: [] },
  { s: 16, semester: 3, row: 1, cycle: 'humanista', credits: 1, name: 'Ética General', pdfCode: 'ETIC7606', sigaaCodes: ['ETIC7606', '55550009'], prereqs: [], coreqs: [] },
  { s: 24, semester: 4, row: 1, cycle: 'humanista', credits: 2, name: 'Cristología', pdfCode: 'HUMA0003', sigaaCodes: ['HUMA0003', '55680006'], prereqs: [], coreqs: [] },
  { s: 31, semester: 5, row: 1, cycle: 'humanista', credits: 2, name: 'Emprendimiento y Responsabilidad Social', pdfCode: '60690001', sigaaCodes: ['60690001'], prereqs: [], coreqs: [] },
  { s: 38, semester: 6, row: 1, cycle: 'humanista', credits: 1, name: 'Ética Profesional', pdfCode: 'ETIC7607', sigaaCodes: ['ETIC7607', '55550010'], prereqs: [16], coreqs: [] },
  { s: 45, semester: 7, row: 1, cycle: 'humanista', credits: 2, name: 'Electiva CBFH I', pdfCode: 'CBFH-1', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },
  { s: 52, semester: 8, row: 1, cycle: 'humanista', credits: 2, name: 'Electiva CBFH II', pdfCode: 'CBFH-2', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },

  // FILAS 2-8 — BÁSICO DISCIPLINAR
  { s: 2, semester: 1, row: 2, cycle: 'disciplinar', credits: 1, name: 'Introducción a la Ingeniería Civil', pdfCode: '88250012', sigaaCodes: ['88250012'], prereqs: [], coreqs: [] },
  { s: 17, semester: 3, row: 2, cycle: 'disciplinar', credits: 2, name: 'Programación y Algoritmia', pdfCode: '88290075', sigaaCodes: ['88290075'], prereqs: [4], coreqs: [] },
  { s: 25, semester: 4, row: 2, cycle: 'disciplinar', credits: 3, name: 'Ecuaciones Diferenciales', pdfCode: '99370096', sigaaCodes: ['99370096'], prereqs: [9], coreqs: [18] },

  { s: 3, semester: 1, row: 3, cycle: 'disciplinar', credits: 3, name: 'Cálculo Diferencial', pdfCode: '99370087', sigaaCodes: ['99370087'], prereqs: [], coreqs: [4] },
  { s: 9, semester: 2, row: 3, cycle: 'disciplinar', credits: 3, name: 'Cálculo Integral', pdfCode: '99370092', sigaaCodes: ['99370092'], prereqs: [3], coreqs: [] },
  { s: 18, semester: 3, row: 3, cycle: 'disciplinar', credits: 3, name: 'Cálculo Multivariable', pdfCode: '99370094', sigaaCodes: ['99370094'], prereqs: [9, 10], coreqs: [] },
  { s: 26, semester: 4, row: 3, cycle: 'disciplinar', credits: 2, name: 'Métodos Numéricos', pdfCode: '99370097', sigaaCodes: ['99370097'], prereqs: [17, 19], coreqs: [25] },

  { s: 4, semester: 1, row: 4, cycle: 'disciplinar', credits: 3, name: 'Matemática Básica', pdfCode: '99370088', sigaaCodes: ['99370088'], prereqs: [], coreqs: [] },
  { s: 10, semester: 2, row: 4, cycle: 'disciplinar', credits: 2, name: 'Geometría Analítica y Vectorial', pdfCode: '99370093', sigaaCodes: ['99370093'], prereqs: [4], coreqs: [] },
  { s: 19, semester: 3, row: 4, cycle: 'disciplinar', credits: 2, name: 'Álgebra Lineal', pdfCode: '99370095', sigaaCodes: ['99370095'], prereqs: [10], coreqs: [] },
  { s: 27, semester: 4, row: 4, cycle: 'disciplinar', credits: 3, name: 'Mecánica de Fluidos', pdfCode: '88250048', sigaaCodes: ['88250048'], prereqs: [18, 20], coreqs: [] },

  { s: 5, semester: 1, row: 5, cycle: 'disciplinar', credits: 3, name: 'Fundamentos de Mecánica', pdfCode: '99350035', sigaaCodes: ['99350035'], prereqs: [], coreqs: [3] },
  { s: 11, semester: 2, row: 5, cycle: 'disciplinar', credits: 2, name: 'Estática', pdfCode: '88250041', sigaaCodes: ['88250041'], prereqs: [5], coreqs: [9, 10] },
  { s: 20, semester: 3, row: 5, cycle: 'disciplinar', credits: 2, name: 'Dinámica', pdfCode: '88250044', sigaaCodes: ['88250044'], prereqs: [11], coreqs: [] },
  { s: 28, semester: 4, row: 5, cycle: 'disciplinar', credits: 3, name: 'Resistencia de Materiales', pdfCode: '88250047', sigaaCodes: ['88250047'], prereqs: [11, 23], coreqs: [] },
  { s: 32, semester: 5, row: 5, cycle: 'disciplinar', credits: 2, name: 'Análisis de Estructuras', pdfCode: '88250049', sigaaCodes: ['88250049'], prereqs: [28], coreqs: [] },

  { s: 12, semester: 2, row: 6, cycle: 'disciplinar', credits: 3, name: 'Física Eléctrica', pdfCode: '99350038', sigaaCodes: ['99350038'], prereqs: [5], coreqs: [9] },
  { s: 21, semester: 3, row: 6, cycle: 'disciplinar', credits: 3, name: 'Ondas y Física Moderna', pdfCode: '99350036', sigaaCodes: ['99350036'], prereqs: [12], coreqs: [] },

  { s: 6, semester: 1, row: 7, cycle: 'disciplinar', credits: 2, name: 'Dibujo de Ingeniería', pdfCode: '20270017', sigaaCodes: ['20270017'], prereqs: [], coreqs: [] },
  { s: 13, semester: 2, row: 7, cycle: 'disciplinar', credits: 2, name: 'Topografía I', pdfCode: '88250042', sigaaCodes: ['88250042'], prereqs: [6], coreqs: [] },
  { s: 22, semester: 3, row: 7, cycle: 'disciplinar', credits: 2, name: 'Topografía II', pdfCode: '88250045', sigaaCodes: ['88250045'], prereqs: [13], coreqs: [] },
  { s: 29, semester: 4, row: 7, cycle: 'disciplinar', credits: 3, name: 'Vías I', pdfCode: '88250023', sigaaCodes: ['88250023'], prereqs: [22], coreqs: [] },

  { s: 7, semester: 1, row: 8, cycle: 'disciplinar', credits: 2, name: 'Fundamentos de Química y Laboratorio', pdfCode: '99390019', sigaaCodes: ['99390019'], prereqs: [], coreqs: [] },
  { s: 14, semester: 2, row: 8, cycle: 'disciplinar', credits: 2, name: 'Fundamentos de Geología', pdfCode: '88250043', sigaaCodes: ['88250043'], prereqs: [7], coreqs: [] },
  { s: 23, semester: 3, row: 8, cycle: 'disciplinar', credits: 3, name: 'Materiales de Ingeniería', pdfCode: '88250046', sigaaCodes: ['88250046'], prereqs: [14], coreqs: [] },
  { s: 30, semester: 4, row: 8, cycle: 'disciplinar', credits: 2, name: 'Estadística para Ingeniería', pdfCode: '99370100', sigaaCodes: ['99370100'], prereqs: [9], coreqs: [] },
  { s: 39, semester: 6, row: 8, cycle: 'disciplinar', credits: 3, name: 'Mecánica de Suelos', pdfCode: '88250050', sigaaCodes: ['88250050'], prereqs: [14, 28], coreqs: [] },

  // FILAS 9-14 — PROFESIONAL CIVIL
  { s: 15, semester: 2, row: 9, cycle: 'profesional', credits: 2, name: 'Proyecto Integrador I', pdfCode: '88250022', sigaaCodes: ['88250022'], prereqs: [2], coreqs: [] },
  { s: 33, semester: 5, row: 9, cycle: 'profesional', credits: 2, name: 'Proyecto Integrador II', pdfCode: '88250024', sigaaCodes: ['88250024'], prereqs: [15], coreqs: [] },
  { s: 53, semester: 8, row: 9, cycle: 'profesional', credits: 2, name: 'Estancia Integradora', pdfCode: '88250039', sigaaCodes: ['88250039'], prereqs: [33], coreqs: [] },
  { s: 58, semester: 9, row: 9, cycle: 'profesional', credits: 9, name: 'Trabajo de Grado', pdfCode: '88250040', sigaaCodes: ['88250040'], prereqs: [53], coreqs: [] },

  { s: 46, semester: 7, row: 10, cycle: 'profesional', credits: 3, name: 'Cimentaciones', pdfCode: '88250035', sigaaCodes: ['88250035'], prereqs: [39], coreqs: [] },
  { s: 54, semester: 8, row: 10, cycle: 'profesional', credits: 2, name: 'Diseño de Estructuras en Acero', pdfCode: '88250037', sigaaCodes: ['88250037'], prereqs: [40], coreqs: [] },

  { s: 40, semester: 6, row: 11, cycle: 'profesional', credits: 2, name: 'Concreto I', pdfCode: '88250029', sigaaCodes: ['88250029'], prereqs: [32], coreqs: [] },
  { s: 47, semester: 7, row: 11, cycle: 'profesional', credits: 3, name: 'Concreto II', pdfCode: '88250032', sigaaCodes: ['88250032'], prereqs: [40], coreqs: [] },
  { s: 55, semester: 8, row: 11, cycle: 'profesional', credits: 2, name: 'Ingeniería de Procesos Ambientales', pdfCode: '88200030', sigaaCodes: ['88200030'], prereqs: [34], coreqs: [] },

  { s: 34, semester: 5, row: 12, cycle: 'profesional', credits: 3, name: 'Hidráulica', pdfCode: '88250026', sigaaCodes: ['88250026'], prereqs: [27], coreqs: [] },
  { s: 41, semester: 6, row: 12, cycle: 'profesional', credits: 3, name: 'Fundamentos de Hidrología', pdfCode: '88250030', sigaaCodes: ['88250030'], prereqs: [34, 30], coreqs: [] },
  { s: 48, semester: 7, row: 12, cycle: 'profesional', credits: 2, name: 'Acueducto', pdfCode: '88250033', sigaaCodes: ['88250033'], prereqs: [41], coreqs: [] },
  { s: 56, semester: 8, row: 12, cycle: 'profesional', credits: 3, name: 'Pavimentos', pdfCode: '88250038', sigaaCodes: ['88250038'], prereqs: [35, 39], coreqs: [] },

  { s: 35, semester: 5, row: 13, cycle: 'profesional', credits: 3, name: 'Vías II', pdfCode: '88250027', sigaaCodes: ['88250027'], prereqs: [29], coreqs: [] },
  { s: 42, semester: 6, row: 13, cycle: 'profesional', credits: 2, name: 'Transporte', pdfCode: '88250031', sigaaCodes: ['88250031'], prereqs: [35], coreqs: [] },
  { s: 49, semester: 7, row: 13, cycle: 'profesional', credits: 2, name: 'Alcantarillado', pdfCode: '88250034', sigaaCodes: ['88250034'], prereqs: [41], coreqs: [] },

  { s: 36, semester: 5, row: 14, cycle: 'profesional', credits: 3, name: 'Construcción y Equipos', pdfCode: '88250025', sigaaCodes: ['88250025'], prereqs: [23], coreqs: [] },
  { s: 43, semester: 6, row: 14, cycle: 'profesional', credits: 2, name: 'Programación y Presupuesto de Obras Civiles', pdfCode: '88250028', sigaaCodes: ['88250028'], prereqs: [36], coreqs: [] },
  { s: 50, semester: 7, row: 14, cycle: 'profesional', credits: 2, name: 'Contratación y Legislación', pdfCode: '88250036', sigaaCodes: ['88250036'], prereqs: [43], coreqs: [] },

  // FILAS 15-16 — INTEGRACIÓN (ELECTIVAS Y OPTATIVAS)
  { s: 37, semester: 5, row: 15, cycle: 'integracion', credits: 2, name: 'Electiva CP o CBD I', pdfCode: 'ELE-1', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },
  { s: 44, semester: 6, row: 15, cycle: 'integracion', credits: 2, name: 'Electiva CP o CBD II', pdfCode: 'ELE-2', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },
  { s: 51, semester: 7, row: 16, cycle: 'integracion', credits: 2, name: 'Optativa Civil I', pdfCode: 'OPT-1', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },
  { s: 57, semester: 8, row: 16, cycle: 'integracion', credits: 2, name: 'Optativa Civil II', pdfCode: 'OPT-2', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },
  { s: 59, semester: 9, row: 16, cycle: 'integracion', credits: 3, name: 'Optativa Civil III', pdfCode: 'OPT-3', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },
];

export const PENSUM_BY_S: Record<number, PublicPensumCourse> = Object.fromEntries(
  PUBLIC_PENSUM_COURSES.map((c) => [c.s, c])
);

export const PENSUM_BY_SIGAA_CODE: Record<string, PublicPensumCourse> = (() => {
  const map: Record<string, PublicPensumCourse> = {};
  for (const c of PUBLIC_PENSUM_COURSES) {
    for (const code of c.sigaaCodes) {
      map[code.toUpperCase().replace(/[^A-Z0-9]/g, '')] = c;
    }
  }
  return map;
})();

/** Todos los ancestros (prerrequisitos directos e indirectos) de una materia S */
export function getAllAncestors(s: number): number[] {
  const visited = new Set<number>();
  const stack = [...(PENSUM_BY_S[s]?.prereqs || [])];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (visited.has(curr)) continue;
    visited.add(curr);
    for (const p of PENSUM_BY_S[curr]?.prereqs || []) {
      if (!visited.has(p)) stack.push(p);
    }
  }
  return Array.from(visited);
}

/** Todos los descendientes (materias que dependen directa o indirectamente de S) */
export function getAllDescendants(s: number): number[] {
  const visited = new Set<number>();
  const queue = [s];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const c of PUBLIC_PENSUM_COURSES) {
      if (c.prereqs.includes(curr) && !visited.has(c.s)) {
        visited.add(c.s);
        queue.push(c.s);
      }
    }
  }
  return Array.from(visited);
}

export type StudentCourseStatus = 'approved' | 'available' | 'locked';

export interface EvaluatedPensumState {
  approvedSet: Set<number>;
  statusByS: Record<number, StudentCourseStatus>;
  unmetPrereqsByS: Record<number, PublicPensumCourse[]>;
  approvedCredits: number;
  totalCredits: number;
  progressPct: number;
  approvedCount: number;
  availableCount: number;
  lockedCount: number;
  saberProThreshold: number;
}

export function evaluateStudentPensum(approvedList: number[]): EvaluatedPensumState {
  const approvedSet = new Set(approvedList);
  const statusByS: Record<number, StudentCourseStatus> = {};
  const unmetPrereqsByS: Record<number, PublicPensumCourse[]> = {};

  let approvedCredits = 0;
  let totalCredits = 0;
  let approvedCount = 0;
  let availableCount = 0;
  let lockedCount = 0;

  for (const c of PUBLIC_PENSUM_COURSES) {
    totalCredits += c.credits;
    if (approvedSet.has(c.s)) {
      statusByS[c.s] = 'approved';
      unmetPrereqsByS[c.s] = [];
      approvedCredits += c.credits;
      approvedCount++;
    } else {
      const missing = c.prereqs
        .filter((p) => !approvedSet.has(p))
        .map((p) => PENSUM_BY_S[p])
        .filter((x): x is PublicPensumCourse => Boolean(x));
      unmetPrereqsByS[c.s] = missing;
      if (missing.length === 0) {
        statusByS[c.s] = 'available';
        availableCount++;
      } else {
        statusByS[c.s] = 'locked';
        lockedCount++;
      }
    }
  }

  return {
    approvedSet,
    statusByS,
    unmetPrereqsByS,
    approvedCredits,
    totalCredits,
    progressPct: totalCredits > 0 ? Math.round((approvedCredits / totalCredits) * 100) : 0,
    approvedCount,
    availableCount,
    lockedCount,
    saberProThreshold: 107,
  };
}
