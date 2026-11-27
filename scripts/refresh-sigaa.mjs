// Script público para actualizar la oferta académica 2027-I (202710) y Formación Continua (202750)
// desde el portal público Banner 9 de la UPB Seccional Montería (Campus TMO).
// Uso:
//   npm run refresh-sigaa            (consulta en vivo registro.upb.edu.co)
//   node scripts/refresh-sigaa.mjs --from-file <ruta_json>
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.resolve(__dirname, '../src/data/sigaaCatalog2027.json');
const BASE = 'https://registro.upb.edu.co/StudentRegistrationSsb/ssb';

const HTML_ENTITIES = {
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ',
  amp: '&', quot: '"', '#39': "'", uuml: 'ü', Uuml: 'Ü', nbsp: ' ',
};

const dec = (s) =>
  String(s || '')
    .replace(/&([a-zA-Z]+|#\d+);/g, (m, k) => HTML_ENTITIES[k] || m)
    .replace(/\s+/g, ' ')
    .trim();

const formatTime = (hhmm) => {
  const s = String(hhmm || '').padStart(4, '0');
  if (s.length !== 4 || !/^\d{4}$/.test(s)) return '';
  return `${s.slice(0, 2)}:${s.slice(2, 4)}`;
};

// Plan de Estudios Oficial Ingeniería Civil 2019 — UPB Seccional Montería (público)
const PENSUM_CIVIL_2019 = {
  // Semestre 1
  EDUC0001: { semester: 1, name: 'Lengua y Cultura', credits: 2, cycle: 'CBFH', prereqs: [] },
  '55640070': { semester: 1, name: 'Lengua y Cultura', credits: 2, cycle: 'CBFH', prereqs: [] },
  '88250012': { semester: 1, name: 'Introducción a la Ingeniería Civil', credits: 1, cycle: 'Civil', prereqs: [] },
  '99370088': { semester: 1, name: 'Matemática Básica', credits: 3, cycle: 'Ciencias Básicas', prereqs: [] },
  '99370087': { semester: 1, name: 'Cálculo Diferencial', credits: 3, cycle: 'Ciencias Básicas', prereqs: [] },
  '99350035': { semester: 1, name: 'Fundamentos de Mecánica', credits: 3, cycle: 'Ciencias Básicas', prereqs: [] },
  '20270017': { semester: 1, name: 'Dibujo de Ingeniería', credits: 2, cycle: 'Ciencias Básicas', prereqs: [] },
  '99390019': { semester: 1, name: 'Fundamentos de Química y Laboratorio', credits: 2, cycle: 'Ciencias Básicas', prereqs: [] },

  // Semestre 2
  HUMA0002: { semester: 2, name: 'Humanismo y Cultura Ciudadana', credits: 2, cycle: 'CBFH', prereqs: ['Lengua y Cultura'] },
  '55550008': { semester: 2, name: 'Humanismo y Cultura Ciudadana', credits: 2, cycle: 'CBFH', prereqs: ['Lengua y Cultura'] },
  '99370092': { semester: 2, name: 'Cálculo Integral', credits: 3, cycle: 'Ciencias Básicas', prereqs: ['Cálculo Diferencial'] },
  '99370093': { semester: 2, name: 'Geometría Analítica y Vectorial', credits: 2, cycle: 'Ciencias Básicas', prereqs: ['Matemática Básica'] },
  '88250041': { semester: 2, name: 'Estática', credits: 2, cycle: 'Civil', prereqs: ['Fundamentos de Mecánica'] },
  '99350038': { semester: 2, name: 'Física Eléctrica', credits: 3, cycle: 'Ciencias Básicas', prereqs: ['Fundamentos de Mecánica'] },
  '88250042': { semester: 2, name: 'Topografía I', credits: 2, cycle: 'Civil', prereqs: ['Dibujo de Ingeniería'] },
  '88250043': { semester: 2, name: 'Fundamentos de Geología', credits: 2, cycle: 'Civil', prereqs: ['Fundamentos de Química'] },
  '88250022': { semester: 2, name: 'Proyecto Integrador I', credits: 2, cycle: 'Civil', prereqs: ['Introducción a la Ing. Civil'] },

  // Semestre 3
  ETIC7606: { semester: 3, name: 'Ética General', credits: 1, cycle: 'CBFH', prereqs: [] },
  '55550009': { semester: 3, name: 'Ética General', credits: 1, cycle: 'CBFH', prereqs: [] },
  '88290075': { semester: 3, name: 'Programación y Algoritmia', credits: 2, cycle: 'Ciencias Básicas', prereqs: ['Matemática Básica'] },
  '99370094': { semester: 3, name: 'Cálculo Multivariable', credits: 3, cycle: 'Ciencias Básicas', prereqs: ['Cálculo Integral'] },
  '99370095': { semester: 3, name: 'Álgebra Lineal', credits: 2, cycle: 'Ciencias Básicas', prereqs: ['Geometría Analítica y Vectorial'] },
  '88250044': { semester: 3, name: 'Dinámica', credits: 2, cycle: 'Civil', prereqs: ['Estática'] },
  '99350036': { semester: 3, name: 'Ondas y Física Moderna', credits: 3, cycle: 'Ciencias Básicas', prereqs: ['Física Eléctrica'] },
  '88250045': { semester: 3, name: 'Topografía II', credits: 2, cycle: 'Civil', prereqs: ['Topografía I'] },
  '88250046': { semester: 3, name: 'Materiales de Ingeniería', credits: 3, cycle: 'Civil', prereqs: ['Fundamentos de Geología'] },

  // Semestre 4
  HUMA0003: { semester: 4, name: 'Cristología', credits: 2, cycle: 'CBFH', prereqs: [] },
  '55680006': { semester: 4, name: 'Cristología', credits: 2, cycle: 'CBFH', prereqs: [] },
  '99370096': { semester: 4, name: 'Ecuaciones Diferenciales', credits: 3, cycle: 'Ciencias Básicas', prereqs: ['Cálculo Multivariable'] },
  '99370097': { semester: 4, name: 'Métodos Numéricos', credits: 2, cycle: 'Ciencias Básicas', prereqs: ['Programación y Algoritmia', 'Álgebra Lineal'] },
  '88250048': { semester: 4, name: 'Mecánica de Fluidos', credits: 3, cycle: 'Civil', prereqs: ['Dinámica'] },
  '88250047': { semester: 4, name: 'Resistencia de Materiales', credits: 3, cycle: 'Civil', prereqs: ['Estática', 'Materiales de Ingeniería'] },
  '88250023': { semester: 4, name: 'Vías I', credits: 3, cycle: 'Civil', prereqs: ['Topografía II'] },
  '99370100': { semester: 4, name: 'Estadística para Ingeniería', credits: 2, cycle: 'Ciencias Básicas', prereqs: ['Cálculo Integral'] },

  // Semestre 5
  '60690001': { semester: 5, name: 'Emprendimiento y Responsabilidad Social', credits: 2, cycle: 'CBFH', prereqs: [] },
  '88250049': { semester: 5, name: 'Análisis de Estructuras', credits: 2, cycle: 'Civil', prereqs: ['Resistencia de Materiales'] },
  '88250024': { semester: 5, name: 'Proyecto Integrador II', credits: 2, cycle: 'Civil', prereqs: ['Proyecto Integrador I'] },
  '88250026': { semester: 5, name: 'Hidráulica', credits: 3, cycle: 'Civil', prereqs: ['Mecánica de Fluidos'] },
  '88250027': { semester: 5, name: 'Vías II', credits: 3, cycle: 'Civil', prereqs: ['Vías I'] },
  '88250025': { semester: 5, name: 'Construcción y Equipos', credits: 3, cycle: 'Civil', prereqs: ['Materiales de Ingeniería'] },

  // Semestre 6
  ETIC7607: { semester: 6, name: 'Ética Profesional', credits: 1, cycle: 'CBFH', prereqs: ['Ética General'] },
  '55550010': { semester: 6, name: 'Ética Profesional', credits: 1, cycle: 'CBFH', prereqs: ['Ética General'] },
  '88250050': { semester: 6, name: 'Mecánica de Suelos', credits: 3, cycle: 'Civil', prereqs: ['Fundamentos de Geología', 'Resistencia de Materiales'] },
  '88250029': { semester: 6, name: 'Concreto I', credits: 2, cycle: 'Civil', prereqs: ['Análisis de Estructuras'] },
  '88250030': { semester: 6, name: 'Fundamentos de Hidrología', credits: 3, cycle: 'Civil', prereqs: ['Hidráulica', 'Estadística para Ingeniería'] },
  '88250031': { semester: 6, name: 'Transporte', credits: 2, cycle: 'Civil', prereqs: ['Vías II'] },
  '88250028': { semester: 6, name: 'Programación y Presupuesto de Obras Civiles', credits: 2, cycle: 'Civil', prereqs: ['Construcción y Equipos'] },

  // Semestre 7
  '88250035': { semester: 7, name: 'Cimentaciones', credits: 3, cycle: 'Civil', prereqs: ['Mecánica de Suelos'] },
  '88250032': { semester: 7, name: 'Concreto II', credits: 3, cycle: 'Civil', prereqs: ['Concreto I'] },
  '88250033': { semester: 7, name: 'Acueducto', credits: 2, cycle: 'Civil', prereqs: ['Fundamentos de Hidrología'] },
  '88250034': { semester: 7, name: 'Alcantarillado', credits: 2, cycle: 'Civil', prereqs: ['Fundamentos de Hidrología'] },
  '88250036': { semester: 7, name: 'Contratación y Legislación', credits: 2, cycle: 'Civil', prereqs: ['Programación y Presupuesto'] },

  // Semestre 8
  '88250039': { semester: 8, name: 'Estancia Integradora', credits: 2, cycle: 'Civil', prereqs: ['Proyecto Integrador II'] },
  '88250037': { semester: 8, name: 'Diseño de Estructuras en Acero', credits: 2, cycle: 'Civil', prereqs: ['Concreto I'] },
  '88200030': { semester: 8, name: 'Ingeniería de Procesos Ambientales', credits: 2, cycle: 'Civil', prereqs: ['Hidráulica'] },
  '88250038': { semester: 8, name: 'Pavimentos', credits: 3, cycle: 'Civil', prereqs: ['Vías II', 'Mecánica de Suelos'] },

  // Semestre 9
  '88250040': { semester: 9, name: 'Trabajo de Grado', credits: 9, cycle: 'Civil', prereqs: ['Estancia Integradora'] },
};

const DAY_KEYS = [
  ['monday', 'Lunes'],
  ['tuesday', 'Martes'],
  ['wednesday', 'Miércoles'],
  ['thursday', 'Jueves'],
  ['friday', 'Viernes'],
  ['saturday', 'Sábado'],
];

function parseCookies(headers) {
  const raw = typeof headers.getSetCookie === 'function' ? headers.getSetCookie() : [];
  return raw.map((c) => c.split(';')[0]).join('; ');
}

function mergeCookies(oldJar, newHeader) {
  const map = new Map();
  for (const part of (oldJar || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) map.set(part.slice(0, idx).trim(), part.slice(idx + 1).trim());
  }
  for (const part of (newHeader || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) map.set(part.slice(0, idx).trim(), part.slice(idx + 1).trim());
  }
  return Array.from(map.entries()).map(([k, v]) => `${k}=${v}`).join('; ');
}

async function fetchTermCampusAll(term, campus = 'TMO') {
  const sid = Math.random().toString(36).slice(2, 7) + Date.now().toString();
  let jar = '';
  const rInit = await fetch(`${BASE}/term/termSelection?mode=search`, { redirect: 'follow' });
  jar = mergeCookies(jar, parseCookies(rInit.headers));
  const rTerm = await fetch(`${BASE}/term/search?mode=search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', Cookie: jar },
    body: `term=${encodeURIComponent(term)}&studyPath=&studyPathText=&startDatepicker=&endDatepicker=&uniqueSessionId=${encodeURIComponent(sid)}`,
  });
  jar = mergeCookies(jar, parseCookies(rTerm.headers));
  const rReset = await fetch(`${BASE}/classSearch/resetDataForm`, { method: 'POST', headers: { Cookie: jar } });
  jar = mergeCookies(jar, parseCookies(rReset.headers));

  const all = [];
  let offset = 0;
  let totalCount = Infinity;
  while (offset < totalCount) {
    const url =
      `${BASE}/searchResults/searchResults?txt_campus=${encodeURIComponent(campus)}` +
      `&txt_term=${encodeURIComponent(term)}&startDatepicker=&endDatepicker=` +
      `&uniqueSessionId=${encodeURIComponent(sid)}&pageOffset=${offset}&pageMaxSize=500` +
      `&sortColumn=subjectDescription&sortDirection=asc`;
    const res = await fetch(url, { headers: { Cookie: jar } });
    jar = mergeCookies(jar, parseCookies(res.headers));
    const json = await res.json();
    totalCount = Number(json.totalCount ?? 0);
    const rows = Array.isArray(json.data) ? json.data : [];
    all.push(...rows);
    if (rows.length === 0) break;
    offset += rows.length;
  }
  return all;
}

function normalizeSection(r, term) {
  const subj = String(r.subject || '').trim();
  const num = String(r.courseNumber || '').trim();
  const code = `${subj}-${num}`;
  const sc = `${subj}${num}`.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const pensumInfo = PENSUM_CIVIL_2019[sc] || null;
  const attrs = (r.sectionAttributes || []).map((a) => ({
    code: String(a.code || '').trim(),
    desc: dec(a.description),
  }));
  const attrCodes = new Set(attrs.map((a) => a.code));

  // Excluir cursos infantiles/adolescentes de colegios
  if (subj === 'LGAP' && /KIDS|TEENS/i.test(dec(r.courseTitle))) {
    return null;
  }

  const facultyList = (r.faculty || []).map((f) => dec(f.displayName)).filter(Boolean);
  const professor = facultyList.length > 0 ? facultyList.join(' / ') : 'Docente por asignar';

  const meetings = [];
  for (const mf of r.meetingsFaculty || []) {
    const mt = mf.meetingTime || {};
    const startTime = formatTime(mt.beginTime);
    const endTime = formatTime(mt.endTime);
    if (!startTime || !endTime) continue;
    const room = [dec(mt.building), dec(mt.room)].filter(Boolean).join(' ').trim() || 'Aula por asignar';
    const mTypeDesc = dec(mt.meetingTypeDescription || mt.meetingType || '').toLowerCase();
    const compType = mTypeDesc.includes('lab') || mTypeDesc.includes('práct') ? 'lab' : 'regular';
    for (const [key, dayEs] of DAY_KEYS) {
      if (mt[key]) {
        meetings.push({
          day: dayEs,
          startTime,
          endTime,
          classroom: room,
          building: dec(mt.building) || '',
          componentType: compType,
        });
      }
    }
  }

  const uniqMeetings = [];
  const seenM = new Set();
  for (const m of meetings) {
    const k = `${m.day}|${m.startTime}|${m.endTime}|${m.classroom}`;
    if (!seenM.has(k)) {
      seenM.add(k);
      uniqMeetings.push(m);
    }
  }

  const rawCr = Number(r.creditHours ?? r.creditHourLow ?? 0);
  const credits = rawCr > 0 ? rawCr : pensumInfo && term === '202710' ? pensumInfo.credits : 0;

  let title = dec(r.courseTitle);
  if (/^NTRODUCCI[ÓO]N/i.test(title)) {
    title = 'I' + title;
  }

  let bucket = 'otras_facultades';
  let semester = null;
  if (term === '202750') {
    bucket = 'formacion_continua';
  } else if (pensumInfo) {
    bucket = 'pensum_civil';
    semester = pensumInfo.semester;
  } else if (subj === '8825' || attrCodes.has('TOCO')) {
    bucket = 'optativas_civil';
  } else if (
    attrCodes.has('ELE') ||
    attrCodes.has('FLEX') ||
    attrCodes.has('CFHO') ||
    attrCodes.has('CBU') ||
    subj === 'DEPO' ||
    ['5555', '5568', 'HUMA', 'ETIC', 'CHFI', 'PGFI', '3313', 'COSO', 'PSAO', 'PSED'].includes(subj)
  ) {
    bucket = 'electivas_cbfh';
  }

  if (bucket === 'otras_facultades' && uniqMeetings.length === 0) {
    return null;
  }

  const isCivilAllocated =
    subj === '8825' || attrCodes.has('TBIC') || attrCodes.has('TPIC') || attrCodes.has('TOCO');

  return {
    term,
    nrc: `NRC ${r.courseReferenceNumber}`,
    nrcDigits: String(r.courseReferenceNumber),
    code,
    subject: subj,
    subjectName: dec(r.subjectDescription),
    subjectCourse: sc,
    title: pensumInfo && term === '202710' ? pensumInfo.name : title,
    credits,
    professor,
    scheduleType: dec(r.scheduleTypeDescription) || 'Presencial',
    seatsAvailable: Number(r.seatsAvailable ?? 0),
    maximumEnrollment: Number(r.maximumEnrollment ?? 0),
    attrCodes: Array.from(attrCodes),
    isCivilAllocated,
    bucket,
    semester,
    cycle:
      pensumInfo?.cycle ||
      (bucket === 'optativas_civil'
        ? 'Optativa Civil'
        : bucket === 'formacion_continua'
          ? 'Formación Continua'
          : bucket === 'electivas_cbfh'
            ? 'Electiva / CBFH'
            : dec(r.subjectDescription)),
    prereqs: pensumInfo?.prereqs || [],
    meetings: uniqMeetings,
  };
}

async function main() {
  const fromIdx = process.argv.indexOf('--from-file');
  let raw;
  if (fromIdx !== -1 && process.argv[fromIdx + 1]) {
    raw = JSON.parse(fs.readFileSync(process.argv[fromIdx + 1], 'utf8'));
  } else {
    console.log('Consultando API pública SIGAA Banner 9 UPB Montería (TMO)...');
    const [term202710, term202750] = await Promise.all([
      fetchTermCampusAll('202710', 'TMO'),
      fetchTermCampusAll('202750', 'TMO'),
    ]);
    raw = { term202710, term202750 };
  }

  const sections = [];
  for (const r of raw.term202710 || []) {
    const s = normalizeSection(r, '202710');
    if (s) sections.push(s);
  }
  for (const r of raw.term202750 || []) {
    const s = normalizeSection(r, '202750');
    if (s) sections.push(s);
  }

  // Ordenar: secciones con horario asignado primero, luego prioridad grupos Civil (TBIC/TPIC/TOCO), luego NRC
  sections.sort((a, b) => {
    const ma = a.meetings.length > 0 ? 0 : 1;
    const mb = b.meetings.length > 0 ? 0 : 1;
    if (ma !== mb) return ma - mb;
    if (a.isCivilAllocated !== b.isCivilAllocated) return a.isCivilAllocated ? -1 : 1;
    return Number(a.nrcDigits) - Number(b.nrcDigits);
  });

  const payload = {
    generatedAt: new Date().toISOString(),
    campus: 'TMO — UPB Seccional Montería',
    terms: ['202710', '202750'],
    totalSections: sections.length,
    sections,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload), 'utf8');
  console.log(`Catálogo generado: ${sections.length} secciones oficiales -> ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
