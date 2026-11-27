// Plan de Estudios Oficial Ingeniería Civil 2019 — UPB Seccional Montería
// Transcripción exacta 1:1 de las 59 materias (142 créditos, 9 semestres, 16 filas) — 100% público, CERO datos personales.

export type PensumCycleId = 'humanista' | 'disciplinar' | 'profesional' | 'integracion';

export interface PensumCycleMeta {
  id: PensumCycleId;
  label: string;
  shortLabel: string;
  officialCredits: number;
  rowStart: number;
  rowEnd: number;
  pdfBgHex: string;
}

export interface PensumSemesterMeta {
  semester: number;
  roman: string;
  hp: number;
  hi: number;
  cr: number;
}

export interface PublicPensumCourse {
  s: number;
  semester: number;
  row: number;
  cycle: PensumCycleId;
  hp: number;
  hi: number;
  credits: number;
  name: string;
  pdfCode: string;
  sigaaCodes: string[];
  prereqs: number[];
  coreqs: number[];
  isBagSlot?: boolean;
}

export const PENSUM_SEMESTERS: PensumSemesterMeta[] = [
  { semester: 1, roman: 'I', hp: 28, hi: 20, cr: 16 },
  { semester: 2, roman: 'II', hp: 34, hi: 20, cr: 18 },
  { semester: 3, roman: 'III', hp: 34, hi: 20, cr: 18 },
  { semester: 4, roman: 'IV', hp: 32, hi: 22, cr: 18 },
  { semester: 5, roman: 'V', hp: 34, hi: 17, cr: 17 },
  { semester: 6, roman: 'VI', hp: 30, hi: 15, cr: 15 },
  { semester: 7, roman: 'VII', hp: 30, hi: 15, cr: 15 },
  { semester: 8, roman: 'VIII', hp: 28, hi: 14, cr: 13 },
  { semester: 9, roman: 'IX', hp: 8, hi: 28, cr: 12 },
];

export const PENSUM_CYCLES: PensumCycleMeta[] = [
  {
    id: 'humanista',
    label: 'CICLO BÁSICO DE FORMACIÓN HUMANISTA',
    shortLabel: 'Básico de Formación Humanista',
    officialCredits: 14,
    rowStart: 1,
    rowEnd: 1,
    pdfBgHex: '#8EC5E8',
  },
  {
    id: 'disciplinar',
    label: 'CICLO BÁSICO DISCIPLINAR',
    shortLabel: 'Básico disciplinar',
    officialCredits: 66,
    rowStart: 2,
    rowEnd: 8,
    pdfBgHex: '#CFA0F5',
  },
  {
    id: 'profesional',
    label: 'CICLO PROFESIONAL',
    shortLabel: 'Profesional',
    officialCredits: 52,
    rowStart: 9,
    rowEnd: 14,
    pdfBgHex: '#FFF699',
  },
  {
    id: 'integracion',
    label: 'CICLO DE INTEGRACIÓN',
    shortLabel: 'De integración',
    officialCredits: 10,
    rowStart: 15,
    rowEnd: 16,
    pdfBgHex: '#92D050',
  },
];

export const PUBLIC_PENSUM_COURSES: PublicPensumCourse[] = [
  // FILA 1 — CICLO BÁSICO DE FORMACIÓN HUMANISTA (14 cr · 8 materias)
  { s: 1, semester: 1, row: 1, cycle: 'humanista', hp: 4, hi: 2, credits: 2, name: 'Lengua y cultura', pdfCode: 'EDUC0001', sigaaCodes: ['EDUC0001', '55640070'], prereqs: [], coreqs: [] },
  { s: 8, semester: 2, row: 1, cycle: 'humanista', hp: 4, hi: 2, credits: 2, name: 'Humanismo y cultura ciudadana', pdfCode: 'HUMA0002', sigaaCodes: ['HUMA0002', '55550008'], prereqs: [], coreqs: [] },
  { s: 16, semester: 3, row: 1, cycle: 'humanista', hp: 2, hi: 1, credits: 1, name: 'Ética general', pdfCode: 'ETIC7606', sigaaCodes: ['ETIC7606', '55550009'], prereqs: [], coreqs: [] },
  { s: 24, semester: 4, row: 1, cycle: 'humanista', hp: 4, hi: 2, credits: 2, name: 'Cristología', pdfCode: 'HUMA0003', sigaaCodes: ['HUMA0003', '55680006'], prereqs: [], coreqs: [] },
  { s: 31, semester: 5, row: 1, cycle: 'humanista', hp: 4, hi: 2, credits: 2, name: 'Emprendimiento y responsabilidad social', pdfCode: '60690001', sigaaCodes: ['60690001'], prereqs: [], coreqs: [] },
  { s: 38, semester: 6, row: 1, cycle: 'humanista', hp: 2, hi: 1, credits: 1, name: 'Ética profesional', pdfCode: 'ETIC7607', sigaaCodes: ['ETIC7607', '55550010'], prereqs: [16], coreqs: [] },
  { s: 45, semester: 7, row: 1, cycle: 'humanista', hp: 4, hi: 2, credits: 2, name: 'Electiva CBFH (1)', pdfCode: 'CBFH-1', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },
  { s: 52, semester: 8, row: 1, cycle: 'humanista', hp: 4, hi: 2, credits: 2, name: 'Electiva CBFH (2)', pdfCode: 'CBFH-2', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },

  // FILAS 2-8 — CICLO BÁSICO DISCIPLINAR (66 cr · 27 materias)
  { s: 2, semester: 1, row: 2, cycle: 'disciplinar', hp: 2, hi: 1, credits: 1, name: 'Introducción a la Ingeniería Civil', pdfCode: '8825 0012', sigaaCodes: ['88250012'], prereqs: [], coreqs: [] },
  { s: 17, semester: 3, row: 2, cycle: 'disciplinar', hp: 4, hi: 2, credits: 2, name: 'Programación y algoritmia', pdfCode: '88290075', sigaaCodes: ['88290075'], prereqs: [4], coreqs: [] },
  { s: 25, semester: 4, row: 2, cycle: 'disciplinar', hp: 4, hi: 5, credits: 3, name: 'Ecuaciones diferenciales', pdfCode: '9937 0096', sigaaCodes: ['99370096'], prereqs: [9], coreqs: [18] },

  { s: 3, semester: 1, row: 3, cycle: 'disciplinar', hp: 4, hi: 5, credits: 3, name: 'Cálculo diferencial', pdfCode: '9937 0087', sigaaCodes: ['99370087'], prereqs: [], coreqs: [4] },
  { s: 9, semester: 2, row: 3, cycle: 'disciplinar', hp: 4, hi: 5, credits: 3, name: 'Cálculo integral', pdfCode: '9937 0092', sigaaCodes: ['99370092'], prereqs: [3], coreqs: [] },
  { s: 18, semester: 3, row: 3, cycle: 'disciplinar', hp: 4, hi: 2, credits: 2, name: 'Cálculo multivariable', pdfCode: '9937 0094', sigaaCodes: ['99370094'], prereqs: [9, 10], coreqs: [] },
  { s: 26, semester: 4, row: 3, cycle: 'disciplinar', hp: 4, hi: 5, credits: 3, name: 'Métodos numéricos', pdfCode: '9937 0097', sigaaCodes: ['99370097'], prereqs: [17, 19], coreqs: [25] },

  { s: 4, semester: 1, row: 4, cycle: 'disciplinar', hp: 4, hi: 5, credits: 3, name: 'Matemática básica', pdfCode: '9937 0088', sigaaCodes: ['99370088'], prereqs: [], coreqs: [] },
  { s: 10, semester: 2, row: 4, cycle: 'disciplinar', hp: 4, hi: 2, credits: 2, name: 'Geometría analítica y vectorial', pdfCode: '9937 0093', sigaaCodes: ['99370093'], prereqs: [4], coreqs: [] },
  { s: 19, semester: 3, row: 4, cycle: 'disciplinar', hp: 4, hi: 5, credits: 3, name: 'Álgebra lineal', pdfCode: '9937 0095', sigaaCodes: ['99370095'], prereqs: [10], coreqs: [] },
  { s: 27, semester: 4, row: 4, cycle: 'disciplinar', hp: 6, hi: 3, credits: 3, name: 'Mecánica de fluidos', pdfCode: '8825 0048', sigaaCodes: ['88250048'], prereqs: [18, 20], coreqs: [] },

  { s: 5, semester: 1, row: 5, cycle: 'disciplinar', hp: 6, hi: 3, credits: 3, name: 'Fundamentos de mecánica', pdfCode: '9935 0035', sigaaCodes: ['99350035'], prereqs: [], coreqs: [3] },
  { s: 11, semester: 2, row: 5, cycle: 'disciplinar', hp: 4, hi: 2, credits: 2, name: 'Estática', pdfCode: '8825 0041', sigaaCodes: ['88250041'], prereqs: [5], coreqs: [9, 10] },
  { s: 20, semester: 3, row: 5, cycle: 'disciplinar', hp: 4, hi: 2, credits: 2, name: 'Dinámica', pdfCode: '8825 0044', sigaaCodes: ['88250044'], prereqs: [11], coreqs: [] },
  { s: 28, semester: 4, row: 5, cycle: 'disciplinar', hp: 4, hi: 2, credits: 2, name: 'Resistencia de materiales', pdfCode: '8825 0047', sigaaCodes: ['88250047'], prereqs: [11, 23], coreqs: [] },
  { s: 32, semester: 5, row: 5, cycle: 'disciplinar', hp: 4, hi: 2, credits: 2, name: 'Análisis de estructuras', pdfCode: '8825 0049', sigaaCodes: ['88250049'], prereqs: [28], coreqs: [] },

  { s: 12, semester: 2, row: 6, cycle: 'disciplinar', hp: 4, hi: 2, credits: 2, name: 'Física eléctrica', pdfCode: '9935 0038', sigaaCodes: ['99350038'], prereqs: [5], coreqs: [9] },
  { s: 21, semester: 3, row: 6, cycle: 'disciplinar', hp: 4, hi: 2, credits: 2, name: 'Ondas y física moderna', pdfCode: '9935 0036', sigaaCodes: ['99350036'], prereqs: [12], coreqs: [] },

  { s: 6, semester: 1, row: 7, cycle: 'disciplinar', hp: 4, hi: 2, credits: 2, name: 'Dibujo de ingeniería', pdfCode: '2027 0017', sigaaCodes: ['20270017'], prereqs: [], coreqs: [] },
  { s: 13, semester: 2, row: 7, cycle: 'disciplinar', hp: 6, hi: 3, credits: 3, name: 'Topografía I', pdfCode: '8825 0042', sigaaCodes: ['88250042'], prereqs: [6], coreqs: [] },
  { s: 22, semester: 3, row: 7, cycle: 'disciplinar', hp: 6, hi: 3, credits: 3, name: 'Topografía II', pdfCode: '8825 0045', sigaaCodes: ['88250045'], prereqs: [13], coreqs: [] },
  { s: 29, semester: 4, row: 7, cycle: 'disciplinar', hp: 6, hi: 3, credits: 3, name: 'Vías I', pdfCode: '8825 0023', sigaaCodes: ['88250023'], prereqs: [22], coreqs: [] },

  { s: 7, semester: 1, row: 8, cycle: 'disciplinar', hp: 4, hi: 2, credits: 2, name: 'Fundamentos de química y laboratorio', pdfCode: '9939 0019', sigaaCodes: ['99390019'], prereqs: [], coreqs: [] },
  { s: 14, semester: 2, row: 8, cycle: 'disciplinar', hp: 4, hi: 2, credits: 2, name: 'Fundamentos de geología', pdfCode: '8825 0043', sigaaCodes: ['88250043'], prereqs: [7], coreqs: [] },
  { s: 23, semester: 3, row: 8, cycle: 'disciplinar', hp: 6, hi: 3, credits: 3, name: 'Materiales de ingeniería', pdfCode: '8825 0046', sigaaCodes: ['88250046'], prereqs: [14], coreqs: [] },
  { s: 30, semester: 4, row: 8, cycle: 'disciplinar', hp: 4, hi: 2, credits: 2, name: 'Estadística para ingeniería', pdfCode: '9937 0100', sigaaCodes: ['99370100'], prereqs: [9], coreqs: [] },
  { s: 39, semester: 6, row: 8, cycle: 'disciplinar', hp: 6, hi: 3, credits: 3, name: 'Mecánica de suelos', pdfCode: '8825 0050', sigaaCodes: ['88250050'], prereqs: [14, 28], coreqs: [] },

  // FILAS 9-14 — CICLO PROFESIONAL (52 cr · 19 materias)
  { s: 15, semester: 2, row: 9, cycle: 'profesional', hp: 4, hi: 2, credits: 2, name: 'Proyecto integrador I', pdfCode: '8825 0022', sigaaCodes: ['88250022'], prereqs: [2], coreqs: [] },
  { s: 33, semester: 5, row: 9, cycle: 'profesional', hp: 4, hi: 2, credits: 2, name: 'Proyecto integrador II', pdfCode: '8825 0024', sigaaCodes: ['88250024'], prereqs: [15], coreqs: [] },
  { s: 53, semester: 8, row: 9, cycle: 'profesional', hp: 4, hi: 2, credits: 2, name: 'Estancia integradora', pdfCode: '8825 0039', sigaaCodes: ['88250039'], prereqs: [33], coreqs: [] },
  { s: 58, semester: 9, row: 9, cycle: 'profesional', hp: 4, hi: 26, credits: 10, name: 'Trabajo de grado', pdfCode: '8825 0040', sigaaCodes: ['88250040'], prereqs: [53], coreqs: [] },

  { s: 46, semester: 7, row: 10, cycle: 'profesional', hp: 6, hi: 3, credits: 3, name: 'Cimentaciones', pdfCode: '8825 0035', sigaaCodes: ['88250035'], prereqs: [39], coreqs: [] },
  { s: 54, semester: 8, row: 10, cycle: 'profesional', hp: 4, hi: 2, credits: 2, name: 'Diseño de estructuras en acero', pdfCode: '8825 0037', sigaaCodes: ['88250037'], prereqs: [40], coreqs: [] },

  { s: 40, semester: 6, row: 11, cycle: 'profesional', hp: 4, hi: 2, credits: 2, name: 'Concreto I', pdfCode: '8825 0029', sigaaCodes: ['88250029'], prereqs: [32], coreqs: [] },
  { s: 47, semester: 7, row: 11, cycle: 'profesional', hp: 4, hi: 2, credits: 2, name: 'Concreto II', pdfCode: '8825 0032', sigaaCodes: ['88250032'], prereqs: [40], coreqs: [] },
  { s: 55, semester: 8, row: 11, cycle: 'profesional', hp: 6, hi: 3, credits: 3, name: 'Ingeniería de Procesos Ambientales', pdfCode: '8820 0030', sigaaCodes: ['88200030'], prereqs: [34], coreqs: [] },

  { s: 34, semester: 5, row: 12, cycle: 'profesional', hp: 6, hi: 3, credits: 3, name: 'Hidráulica', pdfCode: '8825 0026', sigaaCodes: ['88250026'], prereqs: [27], coreqs: [] },
  { s: 41, semester: 6, row: 12, cycle: 'profesional', hp: 4, hi: 2, credits: 2, name: 'Fundamentos de hidrología', pdfCode: '8825 0030', sigaaCodes: ['88250030'], prereqs: [34, 30], coreqs: [] },
  { s: 48, semester: 7, row: 12, cycle: 'profesional', hp: 4, hi: 2, credits: 2, name: 'Acueducto', pdfCode: '8825 0033', sigaaCodes: ['88250033'], prereqs: [41], coreqs: [] },
  { s: 56, semester: 8, row: 12, cycle: 'profesional', hp: 6, hi: 3, credits: 2, name: 'Pavimentos', pdfCode: '8825 0038', sigaaCodes: ['88250038'], prereqs: [35, 39], coreqs: [] },

  { s: 35, semester: 5, row: 13, cycle: 'profesional', hp: 6, hi: 3, credits: 3, name: 'Vías II', pdfCode: '8825 0027', sigaaCodes: ['88250027'], prereqs: [29], coreqs: [] },
  { s: 42, semester: 6, row: 13, cycle: 'profesional', hp: 4, hi: 2, credits: 2, name: 'Transporte', pdfCode: '8825 0031', sigaaCodes: ['88250031'], prereqs: [35], coreqs: [] },
  { s: 49, semester: 7, row: 13, cycle: 'profesional', hp: 4, hi: 2, credits: 2, name: 'Alcantarillado', pdfCode: '8825 0034', sigaaCodes: ['88250034'], prereqs: [41], coreqs: [] },

  { s: 36, semester: 5, row: 14, cycle: 'profesional', hp: 6, hi: 3, credits: 3, name: 'Construcción y equipos', pdfCode: '8825 0025', sigaaCodes: ['88250025'], prereqs: [23], coreqs: [] },
  { s: 43, semester: 6, row: 14, cycle: 'profesional', hp: 6, hi: 3, credits: 3, name: 'Programación y presupuestos de obras civiles', pdfCode: '8825 0028', sigaaCodes: ['88250028'], prereqs: [36], coreqs: [] },
  { s: 50, semester: 7, row: 14, cycle: 'profesional', hp: 4, hi: 2, credits: 2, name: 'Contratación y legislación', pdfCode: '8825 0036', sigaaCodes: ['88250036'], prereqs: [43], coreqs: [] },

  // FILAS 15-16 — CICLO DE INTEGRACIÓN (10 cr · 5 materias)
  { s: 37, semester: 5, row: 15, cycle: 'integracion', hp: 4, hi: 2, credits: 2, name: 'Electiva CP o CBD (1)', pdfCode: 'CTCN', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },
  { s: 44, semester: 6, row: 15, cycle: 'integracion', hp: 4, hi: 2, credits: 2, name: 'Electiva CP o CBD (2)', pdfCode: 'CTCN', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },
  { s: 51, semester: 7, row: 16, cycle: 'integracion', hp: 4, hi: 2, credits: 2, name: 'Optativa I', pdfCode: 'CTCN', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },
  { s: 57, semester: 8, row: 16, cycle: 'integracion', hp: 4, hi: 2, credits: 2, name: 'Optativa II', pdfCode: 'CTCN', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },
  { s: 59, semester: 9, row: 16, cycle: 'integracion', hp: 4, hi: 2, credits: 2, name: 'Optativa III', pdfCode: 'CTCN', sigaaCodes: [], prereqs: [], coreqs: [], isBagSlot: true },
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

export interface CycleProgress {
  meta: PensumCycleMeta;
  approvedCredits: number;
  totalCredits: number;
  approvedCourses: number;
  totalCourses: number;
}

export interface SemesterProgress {
  meta: PensumSemesterMeta;
  approvedCredits: number;
  approvedCourses: number;
  totalCourses: number;
}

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
  cycleSummaries: CycleProgress[];
  semesterSummaries: SemesterProgress[];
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

  const cycleSummaries: CycleProgress[] = PENSUM_CYCLES.map((meta) => {
    const courses = PUBLIC_PENSUM_COURSES.filter((c) => c.cycle === meta.id);
    const app = courses.filter((c) => approvedSet.has(c.s));
    return {
      meta,
      approvedCredits: app.reduce((sum, c) => sum + c.credits, 0),
      totalCredits: courses.reduce((sum, c) => sum + c.credits, 0),
      approvedCourses: app.length,
      totalCourses: courses.length,
    };
  });

  const semesterSummaries: SemesterProgress[] = PENSUM_SEMESTERS.map((meta) => {
    const courses = PUBLIC_PENSUM_COURSES.filter((c) => c.semester === meta.semester);
    const app = courses.filter((c) => approvedSet.has(c.s));
    return {
      meta,
      approvedCredits: app.reduce((sum, c) => sum + c.credits, 0),
      approvedCourses: app.length,
      totalCourses: courses.length,
    };
  });

  return {
    approvedSet,
    statusByS,
    unmetPrereqsByS,
    approvedCredits,
    totalCredits,
    progressPct: totalCredits > 0 ? Math.round((approvedCredits / totalCredits) * 1000) / 10 : 0,
    approvedCount,
    availableCount,
    lockedCount,
    saberProThreshold: 107,
    cycleSummaries,
    semesterSummaries,
  };
}
