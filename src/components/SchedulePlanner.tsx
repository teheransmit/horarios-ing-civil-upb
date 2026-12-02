import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Columns3,
  Copy,
  Download,
  Dumbbell,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Github,
  GraduationCap,
  Heart,
  HelpCircle,
  Info,
  Laptop,
  Layers,
  Lock,
  MessageSquareHeart,
  Moon,
  Plus,
  Search,
  Settings2,
  Share2,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Unlock,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import rawCatalog from '../data/sigaaCatalog2027.json';
import {
  evaluateStudentPensum,
  PENSUM_BY_SIGAA_CODE,
  type PublicPensumCourse,
} from '../data/pensumCivil2019';
import InteractivePensum from './InteractivePensum';
import FeedbackModal from './FeedbackModal';
import StudentOnboardingModal from './StudentOnboardingModal';
import {
  createDefaultPreferences,
  loadStudentPreferences,
  saveStudentPreferences,
  type StudentPreferences,
} from '../lib/studentPrefs';
import type {
  CourseGroup,
  CustomActivityBlock,
  DayName,
  ScheduleScenario,
  SigaaCatalogPayload,
  SigaaSection,
} from '../lib/types';
import {
  addMinutesToHHMM,
  computeGymWindows,
  DAYS,
  END_HOUR_GRID,
  findSectionClashes,
  formatCop,
  formatMeetingsSummary,
  formatUpbClassroom,
  generateScheduleIcs,
  getCourseColor,
  START_HOUR_GRID,
  toMinutes,
  TOTAL_MINUTES,
  UPB_GYM_HOURS,
} from '../lib/scheduleUtils';
import { exportUpbSchedulePdf } from '../lib/pdfScheduleExporter';

const CATALOG = rawCatalog as SigaaCatalogPayload;
const SCENARIOS_STORAGE_KEY = 'upb_civil_2027_scenarios_v1';
const ACTIVITIES_STORAGE_KEY = 'upb_civil_2027_activities_v1';
const THEME_STORAGE_KEY = 'upb_civil_2027_theme_v1';
const BUDGET_STORAGE_KEY = 'upb_civil_2027_budget_v1';
const PENSUM_APPROVED_STORAGE_KEY = 'upb_civil_2027_approved_pensum_v1';
const TIPS_DISMISSED_STORAGE_KEY = 'upb_civil_2027_tips_dismissed_v1';

// Enlaces públicos del proyecto y aportes voluntarios (sin teléfonos personales)
const GITHUB_PROFILE_URL = 'https://github.com/teheransmit';
const GITHUB_REPO_URL = 'https://github.com/teheransmit/horarios-ing-civil-upb';
const FACEBOOK_CIVIL_GROUP_URL = 'https://www.facebook.com/groups/3234945943456020';
const BREB_PUBLIC_KEY = '@STM159';
const PAYPAL_DONATE_URL =
  'https://www.paypal.com/donate/?business=santiagosmitttt%40gmail.com&no_recurring=0&item_name=Apoyo+Planificador+Horarios+Ing.+Civil+UPB&currency_code=USD';

type FilterTab =
  | 'eligible_for_me'
  | 'sem_1'
  | 'sem_2'
  | 'sem_3'
  | 'sem_4'
  | 'sem_5'
  | 'sem_6'
  | 'sem_7'
  | 'sem_8'
  | 'sem_9'
  | 'all_civil'
  | 'optativas_civil'
  | 'electivas_cbfh'
  | 'formacion_continua'
  | 'otras_facultades';

const SEMESTER_TABS: Array<{ id: FilterTab; label: string; semNum?: number }> = [
  { id: 'sem_1', label: 'Sem 1', semNum: 1 },
  { id: 'sem_2', label: 'Sem 2', semNum: 2 },
  { id: 'sem_3', label: 'Sem 3', semNum: 3 },
  { id: 'sem_4', label: 'Sem 4', semNum: 4 },
  { id: 'sem_5', label: 'Sem 5', semNum: 5 },
  { id: 'sem_6', label: 'Sem 6', semNum: 6 },
  { id: 'sem_7', label: 'Sem 7', semNum: 7 },
  { id: 'sem_8', label: 'Sem 8', semNum: 8 },
  { id: 'sem_9', label: 'Sem 9', semNum: 9 },
];

const CATEGORY_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all_civil', label: 'Todas Civil (Sem 1–9)' },
  { id: 'optativas_civil', label: 'Optativas Civil' },
  { id: 'electivas_cbfh', label: 'Electivas & CBFH' },
  { id: 'formacion_continua', label: 'Formación Continua (202750)' },
  { id: 'otras_facultades', label: 'Otras Facultades' },
];

const HOURS_ARRAY = Array.from({ length: END_HOUR_GRID - START_HOUR_GRID + 1 }, (_, i) => START_HOUR_GRID + i);

interface BudgetConfig {
  creditValueCop: number;
  discountPct: number;
  includeInsurance: boolean;
  insuranceCop: number;
  includeGym: boolean;
  gymMonths: number | null;
  gymMonthlyCop: number;
}

const DEFAULT_BUDGET: BudgetConfig = {
  creditValueCop: 575000,
  discountPct: 0,
  includeInsurance: true,
  insuranceCop: 36000,
  includeGym: false,
  gymMonths: null,
  gymMonthlyCop: 51700,
};

function createBlankScenario(name = 'Mi Horario 1'): ScheduleScenario {
  return {
    id: `scen-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    nrcs: [],
    confirmedGymByDay: {},
    updatedAt: new Date().toISOString(),
  };
}

export default function SchedulePlanner() {
  const [darkMode, setDarkMode] = useState<boolean>(false);
  // Arranca en Paso 1 ('pensum') por defecto para usuarios nuevos; quienes ya tienen horarios/pensum guardados pueden pasar directo a 'schedule'
  const [mainView, setMainView] = useState<'schedule' | 'pensum'>('pensum');
  const [approvedCourseIds, setApprovedCourseIds] = useState<number[]>([]);
  const [filterByPensum, setFilterByPensum] = useState<boolean>(true);
  const [hideLockedPrereqs, setHideLockedPrereqs] = useState<boolean>(false);
  const [showLockedSection, setShowLockedSection] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<FilterTab>('sem_1');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyScheduled, setOnlyScheduled] = useState(false);
  const [onlyCivilGroups, setOnlyCivilGroups] = useState(false);

  // Escenarios múltiples (persisten localmente en el navegador de cada estudiante)
  const [scenarios, setScenarios] = useState<ScheduleScenario[]>(() => [createBlankScenario('Horario Principal')]);
  const [activeScenarioId, setActiveScenarioId] = useState<string>('');
  const [editingScenarioId, setEditingScenarioId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [showCompare, setShowCompare] = useState(false);

  // Capas de la matriz (Gym UPB y Ventanas Gym APAGADOS por defecto para iniciar 100% en blanco)
  const [showGymHours, setShowGymHours] = useState(false);
  const [showGymWindows, setShowGymWindows] = useState(false);
  const [showActivities, setShowActivities] = useState(true);
  const [showActivityEditor, setShowActivityEditor] = useState(false);
  const [focusedActivityId, setFocusedActivityId] = useState<string | null>(null);
  const [activities, setActivities] = useState<CustomActivityBlock[]>([]);

  // Calculadora opcional de créditos / matrícula
  const [showBudgetCalc, setShowBudgetCalc] = useState(false);
  const [budget, setBudget] = useState<BudgetConfig>(DEFAULT_BUDGET);

  // Preferencias del estudiante: Computador vs. Teléfono + ¿Vas al Gym UPB?
  const [prefs, setPrefs] = useState<StudentPreferences>(() => createDefaultPreferences());
  const [showPrefsModal, setShowPrefsModal] = useState<boolean>(false);
  const [mobileScheduleTab, setMobileScheduleTab] = useState<'catalog' | 'grid'>('catalog');
  const [mobileSelectedDay, setMobileSelectedDay] = useState<DayName>('Lunes');
  const [mobileShowFullWeek, setMobileShowFullWeek] = useState<boolean>(false);

  const isMobileMode = prefs.deviceMode === 'mobile';
  const usesUpbGym = prefs.usesUpbGym;

  // Modales de Donaciones / Feedback / Guía Rápida
  const [showDonateModal, setShowDonateModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [tipsDismissed, setTipsDismissed] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  // Toast
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 4000);
  };

  // Mapa rápido NRC -> Sección
  const sectionByNrc = useMemo(() => {
    const map = new Map<string, SigaaSection>();
    for (const s of CATALOG.sections) {
      map.set(s.nrc, s);
      map.set(s.nrcDigits, s);
    }
    return map;
  }, []);

  // Hidratación inicial desde localStorage y enlace compartido (?plan=...)
  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'dark') {
        setDarkMode(true);
        document.documentElement.classList.add('dark');
      } else if (savedTheme === 'light') {
        setDarkMode(false);
        document.documentElement.classList.remove('dark');
      }
    } catch {
      // ignore
    }

    try {
      if (window.localStorage.getItem(TIPS_DISMISSED_STORAGE_KEY) === '1') {
        setTipsDismissed(true);
      }
    } catch {
      // ignore
    }

    const loadedPrefs = loadStudentPreferences();
    setPrefs(loadedPrefs);
    if (!loadedPrefs.onboardingDone) {
      setShowPrefsModal(true);
    }

    try {
      const rawBudget = window.localStorage.getItem(BUDGET_STORAGE_KEY);
      if (rawBudget) {
        const parsed = JSON.parse(rawBudget) as Partial<BudgetConfig>;
        const sanitizedMonths = loadedPrefs.usesUpbGym
          ? (typeof parsed.gymMonths === 'number' && parsed.gymMonths >= 1
              ? parsed.gymMonths
              : loadedPrefs.gymMonths)
          : null;
        setBudget((prev) => ({
          ...prev,
          ...parsed,
          includeGym: loadedPrefs.usesUpbGym ? Boolean(parsed.includeGym) : false,
          gymMonths: sanitizedMonths,
        }));
      } else if (loadedPrefs.usesUpbGym && loadedPrefs.gymMonths) {
        setBudget((prev) => ({ ...prev, includeGym: true, gymMonths: loadedPrefs.gymMonths }));
      }
    } catch {
      // ignore
    }

    try {
      const rawAct = window.localStorage.getItem(ACTIVITIES_STORAGE_KEY);
      if (rawAct) {
        const parsed = JSON.parse(rawAct) as CustomActivityBlock[];
        if (Array.isArray(parsed)) setActivities(parsed);
      }
    } catch {
      // ignore
    }

    try {
      const rawPensum = window.localStorage.getItem(PENSUM_APPROVED_STORAGE_KEY);
      if (rawPensum) {
        const parsed = JSON.parse(rawPensum) as number[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setApprovedCourseIds(parsed.filter((n) => typeof n === 'number'));
          setActiveTab('eligible_for_me');
          setMainView('schedule');
        }
      }
    } catch {
      // ignore
    }

    let loadedScenarios: ScheduleScenario[] = [];
    try {
      const rawScen = window.localStorage.getItem(SCENARIOS_STORAGE_KEY);
      if (rawScen) {
        const parsed = JSON.parse(rawScen) as ScheduleScenario[];
        if (Array.isArray(parsed) && parsed.length > 0) loadedScenarios = parsed;
      }
    } catch {
      // ignore
    }

    if (loadedScenarios.length === 0) {
      loadedScenarios = [createBlankScenario('Horario Principal')];
    }

    // Revisar si abrieron un enlace compartido (#plan=13812,13802,...)
    const hash = window.location.hash || '';
    const planMatch = hash.match(/plan=([0-9,]+)/);
    if (planMatch && planMatch[1]) {
      const sharedDigits = planMatch[1]
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      const validNrcs = sharedDigits
        .map((d) => sectionByNrc.get(d)?.nrc)
        .filter((n): n is string => Boolean(n));
      if (validNrcs.length > 0) {
        const sharedScen: ScheduleScenario = {
          id: `shared-${Date.now()}`,
          name: 'Horario Compartido',
          nrcs: Array.from(new Set(validNrcs)),
          confirmedGymByDay: {},
          updatedAt: new Date().toISOString(),
        };
        loadedScenarios = [sharedScen, ...loadedScenarios];
        setMainView('schedule');
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        showToast(`Se cargó un horario compartido con ${sharedScen.nrcs.length} NRC(s).`);
      }
    }

    setScenarios(loadedScenarios);
    setActiveScenarioId(loadedScenarios[0].id);
  }, [sectionByNrc]);

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const persistScenarios = (next: ScheduleScenario[]) => {
    setScenarios(next);
    try {
      window.localStorage.setItem(SCENARIOS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const persistActivities = (next: CustomActivityBlock[]) => {
    setActivities(next);
    try {
      window.localStorage.setItem(ACTIVITIES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const persistApprovedPensum = (next: number[]) => {
    setApprovedCourseIds(next);
    try {
      window.localStorage.setItem(PENSUM_APPROVED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }

    // Retirar automáticamente de todos los borradores cualquier materia que el usuario acaba de marcar como ya aprobada
    if (next.length > 0) {
      const nextApprovedSet = new Set(next);
      let removedCount = 0;
      const cleanedScenarios = scenarios.map((sc) => {
        const filteredNrcs = sc.nrcs.filter((nrc) => {
          const sec = sectionByNrc.get(nrc);
          if (!sec) return true;
          const codeKey = sec.subjectCourse.toUpperCase().replace(/[^A-Z0-9]/g, '');
          const pCourse = PENSUM_BY_SIGAA_CODE[codeKey];
          if (pCourse && nextApprovedSet.has(pCourse.s)) {
            removedCount++;
            return false;
          }
          return true;
        });
        return filteredNrcs.length === sc.nrcs.length ? sc : { ...sc, nrcs: filteredNrcs };
      });
      if (removedCount > 0) {
        persistScenarios(cleanedScenarios);
        showToast(`Se quitaron ${removedCount} materia(s) ya aprobadas de tu borrador de horario.`);
      }
    }
  };

  const studentPensum = useMemo(() => evaluateStudentPensum(approvedCourseIds), [approvedCourseIds]);
  const hasPensumProgress = approvedCourseIds.length > 0;
  const pensumFilterActive = filterByPensum && hasPensumProgress;

  // Verifica contra el Pensum en CUALQUIER pestaña (Civil, Formación Continua 202750, Electivas/CBFH, etc.)
  const resolveGroupPensumInfo = (
    group: CourseGroup
  ): {
    pensumCourse: PublicPensumCourse | null;
    status: 'approved' | 'available' | 'locked' | 'open';
    missingPrereqs: PublicPensumCourse[];
  } => {
    let found: PublicPensumCourse | null = null;
    for (const sec of group.sections) {
      const key = sec.subjectCourse.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (PENSUM_BY_SIGAA_CODE[key]) {
        found = PENSUM_BY_SIGAA_CODE[key];
        break;
      }
    }
    if (!found) return { pensumCourse: null, status: 'open', missingPrereqs: [] };
    return {
      pensumCourse: found,
      status: studentPensum.statusByS[found.s] || 'available',
      missingPrereqs: studentPensum.unmetPrereqsByS[found.s] || [],
    };
  };

  const updateBudget = (patch: Partial<BudgetConfig>) => {
    setBudget((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const activeScenario = useMemo(() => {
    return scenarios.find((s) => s.id === activeScenarioId) || scenarios[0];
  }, [scenarios, activeScenarioId]);

  const activeNrcs = activeScenario?.nrcs || [];
  const confirmedGymByDay = activeScenario?.confirmedGymByDay || {};

  const updateActiveScenario = (updater: (sc: ScheduleScenario) => ScheduleScenario) => {
    if (!activeScenario) return;
    const next = scenarios.map((s) =>
      s.id === activeScenario.id ? { ...updater(s), updatedAt: new Date().toISOString() } : s
    );
    persistScenarios(next);
  };

  const selectedSections = useMemo(() => {
    const out: SigaaSection[] = [];
    const seen = new Set<string>();
    for (const nrc of activeNrcs) {
      const sec = sectionByNrc.get(nrc);
      if (sec && !seen.has(sec.nrc)) {
        seen.add(sec.nrc);
        out.push(sec);
      }
    }
    return out;
  }, [activeNrcs, sectionByNrc]);

  // Agrupación del catálogo por materia (en pensum_civil unifica códigos equivalentes como ETIC-7607 / 5555-0010)
  const groupedCourses = useMemo<CourseGroup[]>(() => {
    const map = new Map<string, CourseGroup>();
    for (const sec of CATALOG.sections) {
      const key =
        sec.bucket === 'pensum_civil'
          ? `${sec.term}|${sec.bucket}|${sec.semester ?? 'x'}|${sec.title}`
          : `${sec.term}|${sec.bucket}|${sec.semester ?? 'x'}|${sec.subjectCourse}`;
      let g = map.get(key);
      if (!g) {
        g = {
          groupKey: key,
          code: sec.code,
          title: sec.title,
          credits: sec.credits,
          bucket: sec.bucket,
          semester: sec.semester,
          cycle: sec.cycle,
          prereqs: sec.prereqs,
          sections: [],
        };
        map.set(key, g);
      } else if (!g.code.split(' / ').includes(sec.code)) {
        g.code = `${g.code} / ${sec.code}`;
      }
      if (sec.credits > g.credits) g.credits = sec.credits;
      g.sections.push(sec);
    }

    const list = Array.from(map.values());
    list.sort((a, b) => {
      const sa = a.semester ?? 99;
      const sb = b.semester ?? 99;
      if (sa !== sb) return sa - sb;
      const ca = a.cycle === 'Civil' ? 0 : a.cycle === 'Ciencias Básicas' ? 1 : 2;
      const cb = b.cycle === 'Civil' ? 0 : b.cycle === 'Ciencias Básicas' ? 1 : 2;
      if (ca !== cb) return ca - cb;
      return a.title.localeCompare(b.title, 'es');
    });
    return list;
  }, []);

  // Contadores rápidos por pestaña (respetando filtro de Mi Pensum si está activo)
  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = {
      eligible_for_me: 0,
      all_civil: 0,
      optativas_civil: 0,
      electivas_cbfh: 0,
      formacion_continua: 0,
      otras_facultades: 0,
    };
    for (let i = 1; i <= 9; i++) counts[`sem_${i}`] = 0;

    for (const g of groupedCourses) {
      const info = resolveGroupPensumInfo(g);
      if (g.bucket === 'pensum_civil' && g.semester) {
        if (info.status === 'available') {
          counts.eligible_for_me += 1;
        }
        if (pensumFilterActive && info.status === 'approved') {
          continue;
        }
        if (pensumFilterActive && hideLockedPrereqs && info.status === 'locked') {
          continue;
        }
        counts[`sem_${g.semester}`] = (counts[`sem_${g.semester}`] || 0) + 1;
        counts.all_civil += 1;
      } else {
        if (pensumFilterActive && info.status === 'approved') {
          continue;
        }
        counts[g.bucket] = (counts[g.bucket] || 0) + 1;
      }
    }
    return counts;
  }, [groupedCourses, pensumFilterActive, hideLockedPrereqs, studentPensum]);

  // Filtrado de grupos según pestaña + búsqueda + toggles + Pensum (separa bloqueadas por prerrequisito en TODAS las pestañas)
  const { filteredGroups, lockedGroupsForView, hiddenApprovedCount } = useMemo(() => {
    const q = searchQuery
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    const inScope = groupedCourses.filter((g) => {
      if (q) {
        const hay = `${g.title} ${g.code} ${g.cycle} ${g.sections.map((s) => `${s.nrc} ${s.nrcDigits} ${s.professor} ${s.subjectName} ${s.attrCodes.join(' ')}`).join(' ')}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        return hay.includes(q);
      }

      if (activeTab === 'eligible_for_me') return g.bucket === 'pensum_civil';
      if (activeTab === 'all_civil') return g.bucket === 'pensum_civil';
      if (activeTab.startsWith('sem_')) {
        const targetSem = Number(activeTab.replace('sem_', ''));
        return g.bucket === 'pensum_civil' && g.semester === targetSem;
      }
      return g.bucket === activeTab;
    });

    const available: CourseGroup[] = [];
    const locked: Array<{ group: CourseGroup; missing: PublicPensumCourse[] }> = [];
    let approvedHidden = 0;

    for (const g of inScope) {
      const info = resolveGroupPensumInfo(g);
      if (pensumFilterActive && info.pensumCourse) {
        if (info.status === 'approved') {
          approvedHidden++;
          continue;
        }
        if (info.status === 'locked' && (hideLockedPrereqs || activeTab === 'eligible_for_me')) {
          locked.push({ group: g, missing: info.missingPrereqs });
          continue;
        }
      }

      let secs = g.sections;
      if (onlyScheduled) secs = secs.filter((s) => s.meetings.length > 0);
      if (onlyCivilGroups && g.bucket === 'pensum_civil') {
        const civ = secs.filter((s) => s.isCivilAllocated);
        if (civ.length > 0) secs = civ;
      }
      if (secs.length > 0) {
        available.push({ ...g, sections: secs });
      }
    }

    return {
      filteredGroups: available,
      lockedGroupsForView: locked,
      hiddenApprovedCount: approvedHidden,
    };
  }, [groupedCourses, activeTab, searchQuery, onlyScheduled, onlyCivilGroups, pensumFilterActive, hideLockedPrereqs, studentPensum]);

  // Bloques visuales de clases en la matriz
  const scheduleBlocks = useMemo(() => {
    const blocks: Array<{
      id: string;
      nrc: string;
      code: string;
      title: string;
      professor: string;
      classroom: string;
      day: DayName;
      startTime: string;
      endTime: string;
      top: number;
      height: number;
      startMin: number;
      endMin: number;
      color: ReturnType<typeof getCourseColor>;
    }> = [];

    for (const sec of selectedSections) {
      const color = getCourseColor(sec.subjectCourse);
      sec.meetings.forEach((m, idx) => {
        const startMin = Math.max(0, toMinutes(m.startTime) - START_HOUR_GRID * 60);
        const endMin = Math.min(TOTAL_MINUTES, Math.max(startMin + 20, toMinutes(m.endTime) - START_HOUR_GRID * 60));
        blocks.push({
          id: `${sec.nrc}-${m.day}-${m.startTime}-${idx}`,
          nrc: sec.nrc,
          code: sec.code,
          title: sec.title,
          professor: sec.professor,
          classroom: m.classroom,
          day: m.day,
          startTime: m.startTime,
          endTime: m.endTime,
          top: (startMin / TOTAL_MINUTES) * 100,
          height: ((endMin - startMin) / TOTAL_MINUTES) * 100,
          startMin,
          endMin,
          color,
        });
      });
    }
    return blocks;
  }, [selectedSections]);

  // Bloques de actividades personales flexibles (del usuario)
  const activityBlocks = useMemo(() => {
    if (!showActivities) return [];
    const list: Array<{
      id: string;
      actId: string;
      label: string;
      day: DayName;
      startTime: string;
      endTime: string;
      durationMin: number;
      top: number;
      height: number;
      startMin: number;
      endMin: number;
    }> = [];

    for (const act of activities) {
      if (!act.enabled || act.days.length === 0) continue;
      const endTime = addMinutesToHHMM(act.startTime, act.durationMin);
      const startMin = Math.max(0, toMinutes(act.startTime) - START_HOUR_GRID * 60);
      const endMin = Math.min(TOTAL_MINUTES, Math.max(startMin + 10, toMinutes(endTime) - START_HOUR_GRID * 60));
      for (const day of act.days) {
        list.push({
          id: `${act.id}-${day}`,
          actId: act.id,
          label: act.label,
          day,
          startTime: act.startTime,
          endTime,
          durationMin: act.durationMin,
          top: (startMin / TOTAL_MINUTES) * 100,
          height: ((endMin - startMin) / TOTAL_MINUTES) * 100,
          startMin,
          endMin,
        });
      }
    }
    return list;
  }, [showActivities, activities]);

  // Detección de cruces (académicos y con actividades personales)
  const conflicts = useMemo(() => {
    const warnings: string[] = [];
    for (const d of DAYS) {
      const dayClasses = scheduleBlocks.filter((b) => b.day === d.id).sort((a, b) => a.startMin - b.startMin);
      for (let i = 0; i < dayClasses.length - 1; i++) {
        for (let j = i + 1; j < dayClasses.length; j++) {
          if (dayClasses[i].endMin > dayClasses[j].startMin && dayClasses[i].nrc !== dayClasses[j].nrc) {
            warnings.push(
              `Cruce de clases el ${d.id}: ${dayClasses[i].title} (${dayClasses[i].startTime}–${dayClasses[i].endTime}) se cruza con ${dayClasses[j].title} (${dayClasses[j].startTime}–${dayClasses[j].endTime}).`
            );
          }
        }
      }
      if (showActivities) {
        const dayActs = activityBlocks.filter((a) => a.day === d.id);
        for (const c of dayClasses) {
          for (const a of dayActs) {
            if (c.startMin < a.endMin && c.endMin > a.startMin) {
              warnings.push(
                `Cruce con actividad personal (${d.id}): ${c.title} (${c.startTime}–${c.endTime}) coincide con «${a.label}» (${a.startTime}–${a.endTime}).`
              );
            }
          }
        }
      }
    }
    return Array.from(new Set(warnings));
  }, [scheduleBlocks, activityBlocks, showActivities]);

  // Franjas oficiales del Gimnasio UPB Montería
  const gymShiftBlocks = useMemo(() => {
    const out: Array<{ id: string; day: DayName; top: number; height: number; label: string }> = [];
    UPB_GYM_HOURS.forEach((shift, idx) => {
      const startMin = Math.max(0, toMinutes(shift.startTime) - START_HOUR_GRID * 60);
      const endMin = Math.min(TOTAL_MINUTES, toMinutes(shift.endTime) - START_HOUR_GRID * 60);
      shift.days.forEach((day) => {
        out.push({
          id: `gym-${day}-${idx}`,
          day,
          top: (startMin / TOTAL_MINUTES) * 100,
          height: ((endMin - startMin) / TOTAL_MINUTES) * 100,
          label: shift.label,
        });
      });
    });
    return out;
  }, []);

  // Ventanas libres de 1.5h / 2h dentro del horario del Gimnasio UPB
  const gymSuggestions = useMemo(
    () => computeGymWindows(selectedSections, activities, showActivities),
    [selectedSections, activities, showActivities]
  );

  // Totales de créditos y presupuesto opcional
  const totalCredits = useMemo(
    () => selectedSections.reduce((acc, s) => acc + (Number(s.credits) || 0), 0),
    [selectedSections]
  );

  const estimatedCosts = useMemo(() => {
    const netPerCredit = Math.round(budget.creditValueCop * (1 - Math.max(0, Math.min(100, budget.discountPct)) / 100));
    const creditsSubtotal = totalCredits * netPerCredit;
    const insurance = totalCredits > 0 && budget.includeInsurance ? budget.insuranceCop : 0;
    const activeGymMonths = usesUpbGym && budget.includeGym && budget.gymMonths ? budget.gymMonths : 0;
    const gymTotal = activeGymMonths * budget.gymMonthlyCop;
    return {
      netPerCredit,
      creditsSubtotal,
      insurance,
      tuitionTotal: creditsSubtotal + insurance,
      gymTotal,
      grandTotal: creditsSubtotal + insurance + gymTotal,
    };
  }, [totalCredits, budget, usesUpbGym]);

  // Selección de NRC en un grupo (1 grupo por materia; reemplaza NRCs que se cruzan exacto si el usuario lo elige)
  const handleSelectNrc = (group: CourseGroup, targetNrc: string) => {
    const groupNrcs = new Set(group.sections.map((s) => s.nrc));
    let next = activeNrcs.filter((n) => !groupNrcs.has(n));

    if (targetNrc === 'none') {
      updateActiveScenario((sc) => ({ ...sc, nrcs: next }));
      return;
    }

    const targetSec = sectionByNrc.get(targetNrc);
    if (!targetSec) return;

    // Verificar si cruza con otra materia ya seleccionada
    const currentWithoutGroup = selectedSections.filter((s) => !groupNrcs.has(s.nrc));
    const clashes = findSectionClashes(targetSec, currentWithoutGroup);

    next = [...next, targetNrc];
    updateActiveScenario((sc) => ({ ...sc, nrcs: next }));

    if (clashes.length > 0) {
      showToast(`Aviso: ${targetSec.title} (${targetSec.nrc}) se cruza con ${clashes.join(', ')}.`);
    }
  };

  // Agregar automáticamente las materias de 1 semestre SIN borrar las ya elegidas de otros semestres
  const handleLoadSemesterPreset = (semNum: number) => {
    const semGroups = groupedCourses.filter((g) => {
      if (g.bucket !== 'pensum_civil' || g.semester !== semNum) return false;
      if (pensumFilterActive) {
        const st = resolveGroupPensumInfo(g).status;
        if (st === 'approved') return false;
        if (hideLockedPrereqs && st === 'locked') return false;
      }
      return true;
    });

    const chosen: SigaaSection[] = [...selectedSections];
    const chosenNrcs: string[] = [...activeNrcs];
    const chosenSet = new Set(chosenNrcs);
    let addedCount = 0;

    for (const g of semGroups) {
      // Si ya hay algún NRC elegido de esta materia, respetarlo sin duplicar
      if (g.sections.some((s) => chosenSet.has(s.nrc))) continue;

      // Buscar el primer NRC sin cruce y con horario asignado (prioridad Civil)
      const candidates = g.sections;
      const nonClashingWithMeetings = candidates.find(
        (s) => s.meetings.length > 0 && findSectionClashes(s, chosen).length === 0
      );
      const fallback = candidates.find((s) => findSectionClashes(s, chosen).length === 0) || candidates[0];
      const pick = nonClashingWithMeetings || fallback;
      if (pick) {
        chosen.push(pick);
        chosenNrcs.push(pick.nrc);
        chosenSet.add(pick.nrc);
        addedCount += 1;
      }
    }

    if (addedCount === 0) {
      showToast(`Las materias habilitadas de Semestre ${semNum} ya están agregadas en tu horario.`);
      return;
    }

    updateActiveScenario((sc) => ({ ...sc, nrcs: chosenNrcs }));
    showToast(`+${addedCount} materia(s) de Semestre ${semNum} agregadas (sin borrar las de otros semestres).`);
  };

  const handleClearSchedule = () => {
    updateActiveScenario((sc) => ({ ...sc, nrcs: [], confirmedGymByDay: {} }));
    showToast('Horario en blanco (0 materias). Arma tu horario desde cero.');
  };

  const handleToggleGymSlot = (day: DayName, slotId: string, timeRange: string) => {
    const isSelected = confirmedGymByDay[day] === slotId;
    const next = { ...confirmedGymByDay };
    if (isSelected) {
      delete next[day];
      showToast(`Gym UPB liberado el ${day}.`);
    } else {
      next[day] = slotId;
      showToast(`Gym UPB fijado el ${day} (${timeRange}).`);
    }
    updateActiveScenario((sc) => ({ ...sc, confirmedGymByDay: next }));
  };

  // Gestión de escenarios múltiples
  const handleAddScenario = (duplicateCurrent: boolean) => {
    const idx = scenarios.length + 1;
    const base = duplicateCurrent && activeScenario
      ? {
          ...createBlankScenario(`${activeScenario.name} (Copia)`),
          nrcs: [...activeScenario.nrcs],
          confirmedGymByDay: { ...activeScenario.confirmedGymByDay },
        }
      : createBlankScenario(`Horario ${idx}`);
    persistScenarios([...scenarios, base]);
    setActiveScenarioId(base.id);
    showToast(duplicateCurrent ? `Escenario duplicado: «${base.name}».` : `Nuevo horario en blanco: «${base.name}».`);
  };

  const handleDeleteScenario = (id: string) => {
    if (scenarios.length <= 1) {
      handleClearSchedule();
      return;
    }
    const next = scenarios.filter((s) => s.id !== id);
    persistScenarios(next);
    if (activeScenarioId === id) setActiveScenarioId(next[0].id);
    showToast('Escenario eliminado.');
  };

  const handleSaveRename = (id: string) => {
    const trimmed = editingName.trim();
    if (trimmed) {
      persistScenarios(scenarios.map((s) => (s.id === id ? { ...s, name: trimmed } : s)));
    }
    setEditingScenarioId(null);
  };

  // Gestión de actividades personales editables
  const handleAddActivity = () => {
    const item: CustomActivityBlock = {
      id: `act-${Date.now()}`,
      label: 'Trabajo / Actividad',
      days: ['Lunes', 'Miércoles', 'Viernes'],
      startTime: '18:00',
      durationMin: 60,
      enabled: true,
    };
    persistActivities([...activities, item]);
    setFocusedActivityId(item.id);
    setShowActivities(true);
    setShowActivityEditor(true);
  };

  const handleAddExternalGym = () => {
    const item: CustomActivityBlock = {
      id: `gym-ext-${Date.now()}`,
      label: 'Mi Gym (Externo)',
      days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'],
      startTime: '18:00',
      durationMin: 120,
      enabled: true,
    };
    persistActivities([...activities, item]);
    setFocusedActivityId(item.id);
    setShowActivities(true);
    setShowActivityEditor(true);
    showToast('Bloque «Mi Gym (Externo)» agregado (2h). Ajusta la hora (ej. 06:00 o 18:00) y los días a tu gusto.');
  };

  const updateActivity = (id: string, patch: Partial<CustomActivityBlock>) => {
    persistActivities(activities.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const toggleActivityDay = (id: string, day: DayName) => {
    persistActivities(
      activities.map((a) => {
        if (a.id !== id) return a;
        const has = a.days.includes(day);
        return { ...a, days: has ? a.days.filter((d) => d !== day) : [...a.days, day] };
      })
    );
  };

  const deleteActivity = (id: string) => {
    persistActivities(activities.filter((a) => a.id !== id));
    if (focusedActivityId === id) setFocusedActivityId(null);
  };

  // Métricas para tabla comparadora de escenarios
  const computeScenarioStats = (sc: ScheduleScenario) => {
    const secs = sc.nrcs.map((n) => sectionByNrc.get(n)).filter((s): s is SigaaSection => Boolean(s));
    const credits = secs.reduce((sum, s) => sum + (Number(s.credits) || 0), 0);
    const daysUsed = new Set<DayName>();
    let clashes = 0;

    for (const d of DAYS) {
      const mList = secs
        .flatMap((s) =>
          s.meetings
            .filter((m) => m.day === d.id)
            .map((m) => ({ nrc: s.nrc, s: toMinutes(m.startTime), e: toMinutes(m.endTime) }))
        )
        .sort((a, b) => a.s - b.s);
      if (mList.length > 0) daysUsed.add(d.id);
      for (let i = 0; i < mList.length - 1; i++) {
        if (mList[i].e > mList[i + 1].s && mList[i].nrc !== mList[i + 1].nrc) clashes++;
      }
    }

    const netPerCredit = Math.round(budget.creditValueCop * (1 - budget.discountPct / 100));
    const activeGymMonths = usesUpbGym && budget.includeGym && budget.gymMonths ? budget.gymMonths : 0;
    const estTotal =
      credits * netPerCredit +
      (credits > 0 && budget.includeInsurance ? budget.insuranceCop : 0) +
      activeGymMonths * budget.gymMonthlyCop;

    return {
      coursesCount: secs.length,
      credits,
      daysCount: daysUsed.size,
      fridayFree: !daysUsed.has('Viernes'),
      saturdayFree: !daysUsed.has('Sábado'),
      gymPinnedCount: Object.keys(sc.confirmedGymByDay || {}).length,
      clashes,
      estTotal,
    };
  };

  // Acciones rápidas: copiar NRCs, compartir link, exportar .ics
  const handleCopyNrcs = () => {
    if (selectedSections.length === 0) {
      showToast('Selecciona al menos una materia primero.');
      return;
    }
    const text = selectedSections
      .map((s) => `${s.nrcDigits} — ${s.title} (${s.code}, ${s.credits} cr.) | ${formatMeetingsSummary(s.meetings)}`)
      .join('\n');
    navigator.clipboard
      ?.writeText(text)
      .then(() => showToast(`Copiados ${selectedSections.length} NRC(s) al portapapeles.`))
      .catch(() => showToast('No se pudo acceder al portapapeles.'));
  };

  const handleShareLink = () => {
    if (selectedSections.length === 0) {
      showToast('Agrega al menos una materia antes de compartir el enlace.');
      return;
    }
    const digits = selectedSections.map((s) => s.nrcDigits).join(',');
    const url = `${window.location.origin}${window.location.pathname}#plan=${digits}`;
    navigator.clipboard
      ?.writeText(url)
      .then(() => showToast('Enlace del horario copiado. Compártelo por WhatsApp con tus compañeros.'))
      .catch(() => showToast(`Enlace listo: ${url}`));
  };

  const handleCopyBrebKey = () => {
    navigator.clipboard
      ?.writeText(BREB_PUBLIC_KEY)
      .then(() => {
        setCopiedKey(true);
        showToast(`Llave Bre-B ${BREB_PUBLIC_KEY} copiada al portapapeles.`);
        window.setTimeout(() => setCopiedKey(false), 2600);
      })
      .catch(() => showToast(`Llave Bre-B: ${BREB_PUBLIC_KEY}`));
  };

  const handleExportIcs = () => {
    if (selectedSections.length === 0) {
      showToast('No hay materias seleccionadas para exportar.');
      return;
    }
    const ics = generateScheduleIcs(selectedSections, activeScenario?.name || '2027-I');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Horario_UPB_Civil_2027-1_${(activeScenario?.name || 'plan').replace(/[^a-zA-Z0-9_-]/g, '_')}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Archivo .ics descargado (listo para Google Calendar / Apple Calendar).');
  };

  const handleExportPdf = () => {
    if (selectedSections.length === 0) {
      showToast('Selecciona al menos una materia para descargar tu horario en PDF formato UPB.');
      return;
    }
    try {
      const fileName = exportUpbSchedulePdf(activeScenario || { name: 'Mi Horario' }, selectedSections);
      showToast(`PDF formato oficial UPB descargado (${fileName}).`);
    } catch (err) {
      console.error('[PDF UPB] Error generando PDF:', err);
      const detail = err instanceof Error ? err.message : String(err);
      showToast(`No se pudo generar el PDF: ${detail}`);
    }
  };

  const handleExportCsv = () => {
    if (selectedSections.length === 0) {
      showToast('Selecciona al menos una materia para descargar tu horario editable en Excel (.csv).');
      return;
    }
    const escapeCsv = (val: string | number) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = ['NRC', 'Código', 'Materia', 'Créditos', 'Horario', 'Docente'];
    const rows = selectedSections.map((sec) => [
      sec.nrcDigits,
      sec.code,
      sec.title,
      sec.credits,
      formatMeetingsSummary(sec.meetings),
      sec.professor,
    ]);
    const csvContent = '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCsv).join(';')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Horario_UPB_Civil_2027-1_${(activeScenario?.name || 'plan').replace(/[^a-zA-Z0-9_-]/g, '_')}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Horario editable descargado para Excel (.csv).');
  };

  const handleSavePrefs = (nextPrefs: StudentPreferences) => {
    setPrefs(nextPrefs);
    saveStudentPreferences(nextPrefs);
    setShowPrefsModal(false);

    if (!nextPrefs.usesUpbGym) {
      setShowGymHours(false);
      setShowGymWindows(false);
      updateBudget({ includeGym: false, gymMonths: null });
    } else {
      const nextMonths = nextPrefs.gymMonths ?? budget.gymMonths;
      updateBudget({
        gymMonths: nextMonths,
        includeGym: nextMonths !== null && nextMonths > 0,
      });
    }

    const modeLabel = nextPrefs.deviceMode === 'mobile' ? 'Modo Teléfono' : 'Modo Computador';
    const gymLabel = nextPrefs.usesUpbGym ? 'Gym UPB activado' : 'sin Gym UPB';
    showToast(`Preferencias guardadas: ${modeLabel} · ${gymLabel}.`);
  };

  const handleQuickToggleDeviceMode = () => {
    const nextMode = prefs.deviceMode === 'mobile' ? 'desktop' : 'mobile';
    const nextPrefs: StudentPreferences = { ...prefs, onboardingDone: true, deviceMode: nextMode };
    setPrefs(nextPrefs);
    saveStudentPreferences(nextPrefs);
    showToast(
      nextMode === 'mobile'
        ? 'Cambiado a Modo Teléfono (tarjetas y vista por día).'
        : 'Cambiado a Modo Computador (malla y matriz completa).'
    );
  };

  const handleQuickEnableGym = () => {
    const nextPrefs: StudentPreferences = { ...prefs, onboardingDone: true, usesUpbGym: true };
    setPrefs(nextPrefs);
    saveStudentPreferences(nextPrefs);
    showToast('Opciones de Gimnasio UPB habilitadas. Puedes indicar cuántos meses vas en Estimar Costo.');
  };

  const currentSemNumber = activeTab.startsWith('sem_') ? Number(activeTab.replace('sem_', '')) : null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Toast flotante */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 max-w-md px-4 py-3 rounded-2xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-xl border border-slate-700 dark:border-slate-300 text-xs font-semibold flex items-center gap-2.5 animate-fade-in">
          <Info className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Barra Superior Institucional */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-sm shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h1 className="text-sm sm:text-lg font-black tracking-tight text-slate-900 dark:text-white truncate">
                  {isMobileMode ? 'Horarios Civil 2027-I' : 'Planificador de Horarios 2027-I · Ingeniería Civil'}
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                  UPB Montería
                </span>
              </div>
              <p className={`text-[11px] text-slate-500 dark:text-slate-400 ${isMobileMode ? 'hidden sm:block' : ''}`}>
                Oferta oficial ({CATALOG.totalSections} secciones: Pregrado 202710 + Formación Continua 202750) · Organizado por semestres 1–9 · 100% local
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleExportPdf}
              className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold bg-rose-600 hover:bg-rose-500 text-white shadow-xs transition-colors"
              title="Descargar horario armado en PDF con el formato oficial A4 horizontal de Ingeniería Civil UPB"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>PDF UPB</span>
            </button>

            <button
              type="button"
              onClick={handleExportIcs}
              className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition-colors"
              title="Descargar archivo .ics para Google Calendar o Apple Calendar"
            >
              <Download className="w-3.5 h-3.5" />
              <span className={isMobileMode ? 'hidden sm:inline' : ''}>Exportar .ics</span>
              {isMobileMode && <span className="sm:hidden">.ics</span>}
            </button>

            <button
              type="button"
              onClick={handleCopyNrcs}
              className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 transition-colors"
              title="Copiar lista de NRCs seleccionados para matricular en SIGAA"
            >
              <Copy className="w-3.5 h-3.5" />
              <span className={isMobileMode ? 'hidden sm:inline' : ''}>Copiar NRCs</span>
              {isMobileMode && <span className="sm:hidden">NRCs</span>}
            </button>

            <button
              type="button"
              onClick={handleShareLink}
              className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 transition-colors"
              title="Generar enlace directo para compartir este horario"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Compartir</span>
            </button>

            <button
              type="button"
              onClick={handleQuickToggleDeviceMode}
              className={`cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold border transition-colors ${
                isMobileMode
                  ? 'bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 border-sky-300 dark:border-sky-700'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
              title={isMobileMode ? 'Estás en Modo Teléfono — clic para cambiar a Modo Computador' : 'Estás en Modo Computador — clic para cambiar a Modo Teléfono'}
            >
              {isMobileMode ? <Smartphone className="w-3.5 h-3.5" /> : <Laptop className="w-3.5 h-3.5" />}
              <span>{isMobileMode ? 'Móvil' : 'PC'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPrefsModal(true)}
              className="cursor-pointer p-1.5 sm:p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
              title="Configurar dispositivo (PC/Teléfono) y Gimnasio UPB"
            >
              <Settings2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <a
              href={FACEBOOK_CIVIL_GROUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-[#1877F2] hover:bg-[#166FE5] text-white shadow-xs transition-colors"
              title="Abrir Grupo Oficial de Ingeniería Civil UPB en Facebook (avisos, novedades y comunicados)"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Grupo Civil FB</span>
              <span className="sm:hidden">FB Civil</span>
            </a>

            <a
              href={GITHUB_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 shadow-xs transition-colors"
              title="Ver perfil de GitHub (@teheransmit)"
            >
              <Github className="w-3.5 h-3.5" />
              <span className="hidden md:inline">@teheransmit</span>
            </a>

            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/50 dark:hover:bg-teal-900/60 text-teal-800 dark:text-teal-300 border border-teal-300/80 dark:border-teal-700/70 transition-colors"
              title="Guía rápida de 4 pasos para armar y descargar tu horario sin enredos"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">¿Cómo usar?</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFeedbackModal(true)}
              className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700/70 transition-colors"
              title="Calificar la página con estrellas y dejar comentarios o sugerencias"
            >
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              <span className="hidden sm:inline">Opinar</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDonateModal(true)}
              className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white shadow-xs transition-all"
              title="Apoyar el proyecto con un aporte voluntario (Bre-B Nu o PayPal)"
            >
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span className="hidden sm:inline">Apoyar</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="cursor-pointer p-1.5 sm:p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
              title={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 space-y-4">
        {/* CONMUTADOR PRINCIPAL: 1. MI PENSUM (QUÉ YA CURSASTE) ↔ 2. ARMAR HORARIO 2027-I */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMainView('pensum')}
              className={`cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                mainView === 'pensum'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>1. Mi Pensum (Qué ya cursaste)</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                  mainView === 'pensum'
                    ? 'bg-white/20 text-white'
                    : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {hasPensumProgress ? `${studentPensum.approvedCount}/59` : 'Nuevo'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMainView('schedule')}
              className={`cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                mainView === 'schedule'
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>2. Armar Horario 2027-I</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                  mainView === 'schedule'
                    ? 'bg-white/20 text-white'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                {totalCredits} cr
              </span>
            </button>
          </div>

          {hasPensumProgress ? (
            <div className="flex flex-wrap items-center gap-2 px-2">
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                Pensum activo: {studentPensum.approvedCredits} cr aprobados · {tabCounts.eligible_for_me || 0} materias habilitadas en 2027-I
              </span>
              {mainView === 'schedule' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                    <input
                      type="checkbox"
                      checked={filterByPensum}
                      onChange={(e) => setFilterByPensum(e.target.checked)}
                      className="accent-emerald-600"
                    />
                    <span>Ocultar ya vistas</span>
                  </label>
                  {filterByPensum && (
                    <label
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700"
                      title="Actívalo si solo quieres ver materias cuyos prerrequisitos ya aprobaste (desactívalo para combinar libremente semestres como 6.°, 7.° y 8.°)"
                    >
                      <input
                        type="checkbox"
                        checked={hideLockedPrereqs}
                        onChange={(e) => setHideLockedPrereqs(e.target.checked)}
                        className="accent-amber-600"
                      />
                      <span>Ocultar bloqueadas</span>
                    </label>
                  )}
                </div>
              )}
            </div>
          ) : (
            mainView === 'schedule' && (
              <button
                type="button"
                onClick={() => setMainView('pensum')}
                className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>¿Quieres ver solo las materias que puedes cursar? Marca tu Pensum →</span>
              </button>
            )
          )}
        </div>

        {/* Tip rápido descartable de 1 línea para evitar enredos al marcar pensum o mezclar semestres */}
        {!tipsDismissed && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-teal-50/80 dark:bg-teal-950/35 border border-teal-200/80 dark:border-teal-800/60 text-[11px] text-teal-900 dark:text-teal-200">
            <div className="flex items-center gap-2 min-w-0">
              <Info className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>
                {mainView === 'pensum' ? (
                  <>
                    <strong>Tip rápido:</strong> marca tu último semestre aprobado y luego toca cualquier materia individual si aún te falta cursarla.
                  </>
                ) : (
                  <>
                    <strong>Tip rápido:</strong> puedes mezclar semestres (6.°, 7.°, 8.° y electivas) sin miedo — tus materias no se borran. Descarga en <strong>PDF UPB</strong>, <strong>Excel (.csv)</strong> o copia tu enlace en <strong>Compartir</strong>.
                  </>
                )}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowGuideModal(true)}
                className="cursor-pointer font-extrabold underline hover:text-teal-700 dark:hover:text-white"
              >
                Ver guía (4 pasos)
              </button>
              <button
                type="button"
                onClick={() => {
                  setTipsDismissed(true);
                  try {
                    window.localStorage.setItem(TIPS_DISMISSED_STORAGE_KEY, '1');
                  } catch {
                    // ignore
                  }
                }}
                className="cursor-pointer p-0.5 rounded-md hover:bg-teal-200/60 dark:hover:bg-teal-800/60 text-teal-700 dark:text-teal-300"
                title="Ocultar tip"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {mainView === 'pensum' ? (
          <InteractivePensum
            approvedCourseIds={approvedCourseIds}
            darkMode={darkMode}
            deviceMode={prefs.deviceMode}
            onChangeApproved={(next) => {
              persistApprovedPensum(next);
              if (next.length > 0) {
                setFilterByPensum(true);
                setActiveTab('eligible_for_me');
              }
            }}
            onGoToSchedule={() => {
              if (approvedCourseIds.length > 0) {
                setFilterByPensum(true);
                setActiveTab('eligible_for_me');
              }
              setMainView('schedule');
            }}
          />
        ) : (
          <>
        {/* PANEL 1: GESTOR DE MÚLTIPLES HORARIOS Y COMPARADOR */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 mr-1">
                <Layers className="w-3.5 h-3.5" /> Mis Horarios:
              </span>

              {scenarios.map((sc) => {
                const isActive = sc.id === activeScenario?.id;
                const st = computeScenarioStats(sc);
                return (
                  <div
                    key={sc.id}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs transition-all ${
                      isActive
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs font-bold'
                        : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                    }`}
                  >
                    {editingScenarioId === sc.id ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveRename(sc.id);
                            if (e.key === 'Escape') setEditingScenarioId(null);
                          }}
                          autoFocus
                          className="w-32 px-1.5 py-0.5 rounded bg-white text-slate-900 text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRename(sc.id)}
                          className="cursor-pointer p-0.5 rounded hover:bg-black/15"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setActiveScenarioId(sc.id)}
                          className="cursor-pointer flex items-center gap-1.5"
                        >
                          <span>{sc.name}</span>
                          <span
                            className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {st.credits} cr
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingScenarioId(sc.id);
                            setEditingName(sc.name);
                          }}
                          className="cursor-pointer p-0.5 opacity-75 hover:opacity-100"
                          title="Renombrar horario"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        {scenarios.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteScenario(sc.id)}
                            className="cursor-pointer p-0.5 opacity-75 hover:opacity-100"
                            title="Eliminar horario"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => handleAddScenario(false)}
                className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-dashed border-slate-300 dark:border-slate-600 transition-colors"
                title="Crear otro horario en blanco para probar combinaciones"
              >
                <Plus className="w-3.5 h-3.5" /> Nuevo
              </button>

              <button
                type="button"
                onClick={() => handleAddScenario(true)}
                className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors"
                title="Duplicar el horario actual para modificar una variante"
              >
                <Copy className="w-3 h-3" /> Duplicar
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowCompare((v) => !v)}
                className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  showCompare
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" />
                <span>Comparar ({scenarios.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setShowBudgetCalc((v) => !v)}
                className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  showBudgetCalc
                    ? 'bg-teal-600 text-white border-teal-500'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Estimar Costo</span>
              </button>

              <button
                type="button"
                onClick={handleClearSchedule}
                className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 transition-colors"
                title="Dejar este horario completamente en blanco (0 materias)"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>En blanco</span>
              </button>
            </div>
          </div>

          {/* Tabla Comparadora de Escenarios */}
          {showCompare && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-2 px-2.5">Horario</th>
                    <th className="py-2 px-2.5">Materias</th>
                    <th className="py-2 px-2.5">Créditos</th>
                    <th className="py-2 px-2.5">Días con clase</th>
                    <th className="py-2 px-2.5">Viernes</th>
                    <th className="py-2 px-2.5">Sábado</th>
                    {usesUpbGym && <th className="py-2 px-2.5">Gym UPB fijado</th>}
                    <th className="py-2 px-2.5">Cruces</th>
                    <th className="py-2 px-2.5">Costo estimado</th>
                  </tr>
                </thead>
                <tbody>
                  {scenarios.map((sc) => {
                    const st = computeScenarioStats(sc);
                    const isActive = sc.id === activeScenario?.id;
                    return (
                      <tr
                        key={sc.id}
                        onClick={() => setActiveScenarioId(sc.id)}
                        className={`border-b border-slate-100 dark:border-slate-800/70 cursor-pointer transition-colors hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 ${
                          isActive ? 'bg-emerald-50/80 dark:bg-emerald-950/30 font-bold' : ''
                        }`}
                      >
                        <td className="py-2 px-2.5 text-slate-900 dark:text-white flex items-center gap-1.5">
                          {isActive && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
                          {sc.name}
                        </td>
                        <td className="py-2 px-2.5 font-mono">{st.coursesCount} NRCs</td>
                        <td className="py-2 px-2.5 font-mono font-bold text-indigo-700 dark:text-indigo-300">{st.credits} cr</td>
                        <td className="py-2 px-2.5 font-mono">{st.daysCount} días</td>
                        <td className="py-2 px-2.5">{st.fridayFree ? '✅ Libre' : '📚 Con clase'}</td>
                        <td className="py-2 px-2.5">{st.saturdayFree ? '✅ Libre' : '📚 Con clase'}</td>
                        {usesUpbGym && <td className="py-2 px-2.5 font-mono">{st.gymPinnedCount} días</td>}
                        <td className="py-2 px-2.5">
                          {st.clashes === 0 ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">✅ 0</span>
                          ) : (
                            <span className="text-rose-600 dark:text-rose-400 font-bold">⚠️ {st.clashes}</span>
                          )}
                        </td>
                        <td className="py-2 px-2.5 font-mono">{formatCop(st.estTotal)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Calculadora opcional de créditos y Gym UPB (100% configurable por cada estudiante) */}
          {showBudgetCalc && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <label className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 block">
                  <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 block mb-1">
                    Valor por crédito 2027 (COP)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={budget.creditValueCop}
                    onChange={(e) => updateBudget({ creditValueCop: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold outline-none focus:border-emerald-500"
                  />
                </label>

                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 block mb-1">
                    Beca / Descuento (%)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={budget.discountPct}
                      onChange={(e) =>
                        updateBudget({ discountPct: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })
                      }
                      className="w-16 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold outline-none focus:border-emerald-500"
                    />
                    <div className="flex flex-wrap gap-1">
                      {[0, 10, 25, 50].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => updateBudget({ discountPct: pct })}
                          className={`cursor-pointer px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            budget.discountPct === pct
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={budget.includeInsurance}
                      onChange={(e) => updateBudget({ includeInsurance: e.target.checked })}
                      className="accent-emerald-600"
                    />
                    <span>Seguro estudiantil ({formatCop(budget.insuranceCop)})</span>
                  </label>

                  {usesUpbGym ? (
                    <div className="pt-1.5 border-t border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={budget.includeGym}
                          onChange={(e) => updateBudget({ includeGym: e.target.checked })}
                          className="accent-orange-600"
                        />
                        <span>Incluir Gym UPB ({formatCop(budget.gymMonthlyCop)}/mes)</span>
                      </label>
                      {budget.includeGym && (
                        <div className="flex flex-wrap items-center gap-1.5 pl-5">
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                            ¿Cuántos meses?
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={12}
                            placeholder="Ej: 4"
                            value={budget.gymMonths ?? ''}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const n = raw === '' ? null : Math.max(1, Math.min(12, Math.round(Number(raw) || 1)));
                              updateBudget({ gymMonths: n });
                              const nextPrefs: StudentPreferences = { ...prefs, gymMonths: n };
                              setPrefs(nextPrefs);
                              saveStudentPreferences(nextPrefs);
                            }}
                            className="w-16 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-orange-300 dark:border-orange-700 text-xs font-mono font-bold outline-none focus:border-orange-500"
                          />
                          <div className="flex flex-wrap gap-1">
                            {[1, 2, 3, 4, 5, 6].map((m) => (
                              <button
                                key={`b-gym-m-${m}`}
                                type="button"
                                onClick={() => {
                                  updateBudget({ gymMonths: m });
                                  const nextPrefs: StudentPreferences = { ...prefs, gymMonths: m };
                                  setPrefs(nextPrefs);
                                  saveStudentPreferences(nextPrefs);
                                }}
                                className={`cursor-pointer px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  budget.gymMonths === m
                                    ? 'bg-orange-600 text-white'
                                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {m}m
                              </button>
                            ))}
                          </div>
                          {!budget.gymMonths && (
                            <span className="text-[10px] text-orange-600 dark:text-orange-400 font-semibold w-full">
                              Indica cuántos meses vas para sumarlo al estimado.
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleQuickEnableGym}
                      className="cursor-pointer text-[11px] font-semibold text-orange-700 dark:text-orange-300 hover:underline inline-flex items-center gap-1 pt-0.5"
                    >
                      <Dumbbell className="w-3 h-3" />
                      <span>¿Vas al Gym UPB? Activar estimado</span>
                    </button>
                  )}
                </div>

                <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex flex-col justify-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-100">
                    Total Estimado ({totalCredits} cr.)
                  </span>
                  <span className="text-lg font-black font-mono tabular-nums">
                    {formatCop(estimatedCosts.grandTotal)}
                  </span>
                  <span className="text-[10px] text-emerald-100/90">
                    Crédito neto: {formatCop(estimatedCosts.netPerCredit)}
                    {usesUpbGym && budget.includeGym && budget.gymMonths
                      ? ` · Gym (${budget.gymMonths}m): ${formatCop(estimatedCosts.gymTotal)}`
                      : ''}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Barra de Resumen Rápido y Toggles de Capas */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs px-2.5 py-1 rounded-lg bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 font-bold font-mono">
                {totalCredits} Créditos ({selectedSections.length} mat.)
              </span>
              {conflicts.length === 0 ? (
                <span className="text-xs px-2.5 py-1 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 font-bold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 0 cruces
                </span>
              ) : (
                <span className="text-xs px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold inline-flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> {conflicts.length} cruce(s)
                </span>
              )}
              {usesUpbGym && Object.keys(confirmedGymByDay).length > 0 && (
                <span className="text-xs px-2.5 py-1 rounded-lg bg-orange-500/12 text-orange-700 dark:text-orange-300 font-bold inline-flex items-center gap-1">
                  <Dumbbell className="w-3.5 h-3.5" /> Gym fijado: {Object.keys(confirmedGymByDay).length} día(s)
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {usesUpbGym ? (
                <>
                  <button
                    type="button"
                    onClick={() => setShowGymHours((v) => !v)}
                    className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                      showGymHours
                        ? 'bg-orange-600 text-white border-orange-500 shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Dumbbell className="w-3.5 h-3.5" />
                    <span>Horarios Gym UPB</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowGymWindows((v) => !v)}
                    className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                      showGymWindows
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Ventanas Gym (Clic para fijar)</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleQuickEnableGym}
                  className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-50 hover:bg-orange-50 dark:bg-slate-800/70 dark:hover:bg-orange-950/30 text-slate-600 hover:text-orange-700 dark:text-slate-300 dark:hover:text-orange-300 border border-dashed border-slate-300 dark:border-slate-700 transition-colors"
                  title="Habilita horarios y ventanas del Gimnasio UPB solo si entrenas en el campus"
                >
                  <Dumbbell className="w-3.5 h-3.5" />
                  <span>¿Vas al Gym UPB?</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowActivities(true);
                  setShowActivityEditor((v) => !v);
                }}
                className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  showActivityEditor || activities.length > 0
                    ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-400/70'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Mis Actividades / Gym externo ({activities.filter((a) => a.enabled).length})</span>
              </button>
            </div>
          </div>
        </section>

        {/* Editor inline de Actividades Personales Flexibles (Trabajo, Transporte, Monitorías, etc.) */}
        {showActivityEditor && (
          <section className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-black text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Mis Actividades / Gym Externo (100% editables)
                </h3>
                <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                  Agrega tu gimnasio externo (fuera de la UPB), trabajo, transporte o monitorías. Se guardan solo en tu navegador y detectan cruces en tiempo real.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleAddExternalGym}
                  className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
                  title="Crear bloque rápido de gimnasio externo (2 horas, L–V, hora editable)"
                >
                  <Dumbbell className="w-3.5 h-3.5" /> + Gym externo (2h)
                </button>
                <button
                  type="button"
                  onClick={handleAddActivity}
                  className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-amber-600 hover:bg-amber-500 text-white"
                >
                  <Plus className="w-3.5 h-3.5" /> Agregar actividad
                </button>
                <button
                  type="button"
                  onClick={() => setShowActivityEditor(false)}
                  className="cursor-pointer p-1.5 rounded-xl text-slate-500 hover:bg-amber-200/50 dark:hover:bg-amber-900/50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {activities.length === 0 ? (
              <div className="p-4 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-dashed border-amber-300 dark:border-amber-800 text-center text-xs text-slate-600 dark:text-slate-300">
                No tienes actividades registradas todavía. Pulsa <strong>+ Gym externo (2h)</strong> para agregar tu gimnasio fuera de la UPB o <strong>+ Agregar actividad</strong> para trabajo u otros compromisos.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {activities.map((act) => {
                  const endStr = addMinutesToHHMM(act.startTime, act.durationMin);
                  const isFocused = focusedActivityId === act.id;
                  return (
                    <div
                      key={act.id}
                      className={`p-3 rounded-xl border space-y-2.5 transition-all ${
                        isFocused
                          ? 'bg-white dark:bg-slate-900 border-amber-500 ring-2 ring-amber-400/40'
                          : 'bg-white/90 dark:bg-slate-900/80 border-amber-200/80 dark:border-amber-800/50'
                      } ${!act.enabled ? 'opacity-55' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={act.enabled}
                            onChange={(e) => updateActivity(act.id, { enabled: e.target.checked })}
                            className="accent-amber-600 cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={act.label}
                            onChange={(e) => updateActivity(act.id, { label: e.target.value })}
                            className="w-full text-xs font-extrabold bg-transparent border-b border-transparent focus:border-amber-500 outline-none truncate"
                          />
                        </div>
                        <span className="text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 shrink-0">
                          {act.startTime}–{endStr}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteActivity(act.id)}
                          className="cursor-pointer p-1 rounded text-slate-400 hover:text-rose-500"
                          title="Eliminar actividad"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="block">
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block mb-0.5">Inicio</span>
                          <input
                            type="time"
                            min="06:00"
                            max="21:30"
                            value={act.startTime}
                            onChange={(e) => updateActivity(act.id, { startTime: e.target.value || '08:00' })}
                            className="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono outline-none"
                          />
                        </label>
                        <label className="block">
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block mb-0.5">Duración (min)</span>
                          <input
                            type="number"
                            min={10}
                            max={360}
                            step={5}
                            value={act.durationMin}
                            onChange={(e) =>
                              updateActivity(act.id, {
                                durationMin: Math.max(10, Math.min(360, Number(e.target.value) || 30)),
                              })
                            }
                            className="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono outline-none"
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {[30, 45, 60, 90, 120].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => updateActivity(act.id, { durationMin: m })}
                            className={`cursor-pointer px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              act.durationMin === m
                                ? 'bg-amber-600 text-white'
                                : 'bg-amber-100/70 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {m}m
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1">
                        {DAYS.map((d) => {
                          const on = act.days.includes(d.id);
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => toggleActivityDay(act.id, d.id)}
                              className={`cursor-pointer flex-1 py-1 rounded-md text-[10px] font-bold ${
                                on
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {d.short}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Alertas de cruces */}
        {conflicts.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block mb-1">Cruces detectados en «{activeScenario?.name}»:</span>
              <ul className="list-disc pl-4 space-y-0.5">
                {conflicts.map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* CONMUTADOR MÓVIL DEDICADO: ELEGIR MATERIAS ↔ MI HORARIO */}
        {isMobileMode && (
          <div className="sticky top-[56px] z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setMobileScheduleTab('catalog')}
              className={`cursor-pointer py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                mobileScheduleTab === 'catalog'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Elegir Materias</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileScheduleTab('grid')}
              className={`cursor-pointer py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                mobileScheduleTab === 'grid'
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Mi Horario ({selectedSections.length})</span>
            </button>
          </div>
        )}

        {/* CUERPO PRINCIPAL: SELECTOR POR SEMESTRES (IZQUIERDA) + MATRIZ VISUAL SEMANAL (DERECHA) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* COLUMNA IZQUIERDA: FILTROS POR SEMESTRE + TARJETAS DE MATERIAS */}
          <aside className={`lg:col-span-5 xl:col-span-4 space-y-3 ${isMobileMode && mobileScheduleTab !== 'catalog' ? 'hidden' : ''}`}>
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
              {/* Buscador Global */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar materia, NRC, código o docente en toda la UPB..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-emerald-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="cursor-pointer absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Botón rápido Disponibles para mí (cuando el estudiante marcó su Pensum) */}
              {pensumFilterActive && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveTab('eligible_for_me');
                  }}
                  className={`cursor-pointer w-full px-3 py-2 rounded-xl text-xs font-extrabold transition-all border flex items-center justify-between ${
                    !searchQuery && activeTab === 'eligible_for_me'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                      : 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300 border-emerald-300/70 dark:border-emerald-800/70 hover:bg-emerald-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Disponibles según mi Pensum</span>
                  </span>
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/15">
                    {tabCounts.eligible_for_me || 0}
                  </span>
                </button>
              )}

              {/* Selector de Semestres 1 a 9 (oculta semestres ya 100% cursados cuando Mi Pensum está activo) */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1.5">
                  {pensumFilterActive
                    ? 'Semestres con materias pendientes por cursar'
                    : 'Pensum Ingeniería Civil por Semestre'}
                </span>
                {(() => {
                  const completedSems: string[] = [];
                  const visibleTabs = SEMESTER_TABS.filter((tab) => {
                    if (!pensumFilterActive || !tab.semNum) return true;
                    const semSum = studentPensum.semesterSummaries.find((s) => s.meta.semester === tab.semNum);
                    const isFullyApproved = Boolean(
                      semSum && semSum.totalCourses > 0 && semSum.approvedCourses === semSum.totalCourses
                    );
                    if (isFullyApproved) {
                      completedSems.push(tab.label);
                      return false;
                    }
                    // Si el semestre no tiene ninguna materia habilitada ahora (todas bloqueadas o aprobadas), ocultarlo (incluido Sem 9)
                    if ((tabCounts[tab.id] || 0) === 0) {
                      return false;
                    }
                    return true;
                  });

                  return (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-4 gap-1">
                        {visibleTabs.map((tab) => {
                          const isActive = !searchQuery && activeTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => {
                                setSearchQuery('');
                                setActiveTab(tab.id);
                              }}
                              className={`cursor-pointer px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all border flex items-center justify-between ${
                                isActive
                                  ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-500 shadow-xs'
                                  : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                              }`}
                            >
                              <span>{tab.label}</span>
                              <span className={`text-[9px] font-mono ${isActive ? 'text-emerald-300 dark:text-white/90' : 'text-slate-400'}`}>
                                {tabCounts[tab.id] || 0}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {completedSems.length > 0 && (
                        <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold px-2 py-1 rounded-lg bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50">
                          ✓ Semestres cursados ocultos: {completedSems.join(', ')}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Categorías Adicionales */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1.5">
                  Optativas, Electivas &amp; Formación Continua
                </span>
                <div className="flex flex-wrap gap-1">
                  {CATEGORY_TABS.map((tab) => {
                    const isActive = !searchQuery && activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setActiveTab(tab.id);
                        }}
                        className={`cursor-pointer px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all border ${
                          isActive
                            ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                        }`}
                      >
                        {tab.label} <span className="opacity-75 font-mono">({tabCounts[tab.id] || 0})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filtros rápidos + Botón 1-clic Cargar Semestre */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyScheduled}
                      onChange={(e) => setOnlyScheduled(e.target.checked)}
                      className="accent-emerald-600"
                    />
                    <span>Solo con horario</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyCivilGroups}
                      onChange={(e) => setOnlyCivilGroups(e.target.checked)}
                      className="accent-emerald-600"
                    />
                    <span>Priorizar grupos Civil</span>
                  </label>
                </div>

                {!searchQuery && currentSemNumber !== null && currentSemNumber <= 8 && (
                  <button
                    type="button"
                    onClick={() => handleLoadSemesterPreset(currentSemNumber)}
                    className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
                    title={`Agregar las materias habilitadas de Semestre ${currentSemNumber} sin borrar las que ya elegiste de otros semestres`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>+ Agregar Sem {currentSemNumber}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Nota especial para Semestre 9 */}
            {!searchQuery && activeTab === 'sem_9' && (
              <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800/60 text-xs text-indigo-900 dark:text-indigo-200 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Semestre IX — Trabajo de Grado (9 cr.) + Optativa III (3 cr.)
                </div>
                <p className="text-[11px] opacity-90">
                  <strong>Trabajo de Grado (8825-0040)</strong> se inscribe directamente por modalidad (tesis, práctica empresarial, diplomado o semillero) sin franja fija en la matriz. Usa la pestaña <strong>Optativas Civil</strong> para elegir tu Optativa III.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('optativas_civil')}
                  className="cursor-pointer mt-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold text-[11px]"
                >
                  Ver Optativas de Civil →
                </button>
              </div>
            )}

            {/* Lista scrolleable de materias del filtro actual */}
            <div className="space-y-2.5 max-h-[760px] overflow-y-auto pr-1">
              {filteredGroups.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                  <p>
                    {pensumFilterActive && hiddenApprovedCount > 0
                      ? `Ya aprobaste todas las materias de esta sección (${hiddenApprovedCount} ocultas según tu Pensum).`
                      : 'No se encontraron materias habilitadas con ese filtro.'}
                  </p>
                  {pensumFilterActive && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('eligible_for_me')}
                      className="cursor-pointer px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                    >
                      Ver mis {tabCounts.eligible_for_me || 0} materias disponibles →
                    </button>
                  )}
                </div>
              ) : (
                filteredGroups.map((group) => {
                  const color = getCourseColor(group.sections[0]?.subjectCourse || group.code);
                  const selectedNrcInGroup =
                    group.sections.find((s) => activeNrcs.includes(s.nrc))?.nrc || 'none';
                  const isAnySelected = selectedNrcInGroup !== 'none';
                  const pensumInfo = pensumFilterActive ? resolveGroupPensumInfo(group) : null;
                  const missingPrereqs =
                    pensumInfo && pensumInfo.status === 'locked' ? pensumInfo.missingPrereqs : [];

                  return (
                    <div
                      key={group.groupKey}
                      className={`bg-white dark:bg-slate-900 rounded-2xl border p-3 transition-all ${
                        isAnySelected
                          ? 'border-emerald-500/70 ring-1 ring-emerald-500/20 shadow-xs'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {/* Cabecera de la materia */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${color.dot}`} />
                            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">
                              {group.title}
                            </h3>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                            <span className="font-mono font-semibold">{group.code}</span>
                            {group.semester && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300">
                                Sem {group.semester}
                              </span>
                            )}
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                              {group.cycle}
                            </span>
                          </div>
                          {missingPrereqs.length > 0 ? (
                            <p className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold mt-1">
                              ⚠ Prerreq. pendiente: {missingPrereqs.map((p) => p.name).join(', ')} (puedes agregarla igual)
                            </p>
                          ) : group.prereqs.length > 0 ? (
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                              Prerreq.: {group.prereqs.join(', ')}
                            </p>
                          ) : null}
                        </div>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 shrink-0">
                          {group.credits} cr
                        </span>
                      </div>

                      {/* Opciones de NRC */}
                      <div className="space-y-1.5">
                        {/* Opción No matricular */}
                        <label
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-[11px] cursor-pointer transition-colors ${
                            !isAnySelected
                              ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 font-semibold text-slate-700 dark:text-slate-200'
                              : 'bg-transparent border-slate-200/70 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <input
                              type="radio"
                              name={`grp-${group.groupKey}`}
                              checked={!isAnySelected}
                              onChange={() => handleSelectNrc(group, 'none')}
                              className="accent-slate-600"
                            />
                            <span>No matricular</span>
                          </span>
                          <span className="text-[10px] font-mono opacity-60">{group.sections.length} grupo(s)</span>
                        </label>

                        {/* Cada NRC oficial */}
                        {group.sections.map((sec) => {
                          const isChecked = selectedNrcInGroup === sec.nrc;
                          const otherSelected = selectedSections.filter(
                            (o) => !group.sections.some((gs) => gs.nrc === o.nrc)
                          );
                          const clashes = findSectionClashes(sec, otherSelected);
                          const summary = formatMeetingsSummary(sec.meetings);
                          const rooms = Array.from(new Set(sec.meetings.map((m) => m.classroom))).join(', ');

                          return (
                            <label
                              key={sec.nrc}
                              className={`block px-2.5 py-2 rounded-xl border text-[11px] cursor-pointer transition-all ${
                                isChecked
                                  ? `${color.selectedCard} shadow-xs`
                                  : clashes.length > 0
                                    ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200/80 dark:border-rose-900/50 hover:border-rose-400'
                                    : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80 hover:border-emerald-400'
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <input
                                  type="radio"
                                  name={`grp-${group.groupKey}`}
                                  checked={isChecked}
                                  onChange={() => handleSelectNrc(group, sec.nrc)}
                                  className="mt-0.5 accent-emerald-600 shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center justify-between gap-1">
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                                          isChecked
                                            ? color.badge
                                            : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100'
                                        }`}
                                      >
                                        {sec.nrc}
                                      </span>
                                      {group.code.includes(' / ') && (
                                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                          {sec.code}
                                        </span>
                                      )}
                                      {sec.isCivilAllocated && group.bucket === 'pensum_civil' && (
                                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                                          Civil
                                        </span>
                                      )}
                                      {sec.term === '202750' && (
                                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300">
                                          202750
                                        </span>
                                      )}
                                    </div>
                                    {sec.maximumEnrollment > 0 && (
                                      <span
                                        className={`text-[10px] font-mono ${
                                          sec.seatsAvailable > 0
                                            ? 'text-emerald-600 dark:text-emerald-400'
                                            : 'text-amber-600 dark:text-amber-400'
                                        }`}
                                      >
                                        Cupos: {sec.seatsAvailable}/{sec.maximumEnrollment}
                                      </span>
                                    )}
                                  </div>

                                  <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 mt-1 truncate">
                                    {sec.professor}
                                  </div>
                                  <div className="text-[10px] font-mono text-slate-600 dark:text-slate-300 mt-0.5">
                                    {summary}
                                  </div>
                                  {rooms && (
                                    <div className="text-[9px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                      Aula: {rooms}
                                    </div>
                                  )}
                                  {clashes.length > 0 && (
                                    <div className="mt-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                                      <AlertTriangle className="w-3 h-3 shrink-0" />
                                      <span className="truncate">Cruza con: {clashes.join(', ')}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}

              {/* Bloqueadas por prerrequisito (cuando el filtro de Mi Pensum está activo) */}
              {pensumFilterActive && lockedGroupsForView.length > 0 && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60 p-3 space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowLockedSection((v) => !v)}
                    className="cursor-pointer w-full flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-rose-500" />
                      <span>Bloqueadas por prerrequisito ({lockedGroupsForView.length})</span>
                    </span>
                    <span className="text-[10px] underline">
                      {showLockedSection ? 'Ocultar' : 'Ver cuáles faltan'}
                    </span>
                  </button>

                  {showLockedSection && (
                    <div className="space-y-1.5 pt-1">
                      {lockedGroupsForView.map(({ group, missing }) => (
                        <div
                          key={group.groupKey}
                          className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-[11px] opacity-80"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-700 dark:text-slate-200">{group.title}</span>
                            <span className="text-[10px] font-mono text-slate-400">
                              Sem {group.semester} · {group.credits} cr
                            </span>
                          </div>
                          <div className="text-[10px] text-rose-600 dark:text-rose-400 mt-0.5 font-semibold">
                            Falta aprobar: {missing.map((m) => m.name).join(', ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>

          {/* COLUMNA DERECHA: MATRIZ SEMANAL CONTINUA + RESUMEN DE NRCS */}
          <section className={`lg:col-span-7 xl:col-span-8 space-y-4 ${isMobileMode && mobileScheduleTab !== 'grid' ? 'hidden' : ''}`}>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h2 className="text-sm font-black text-slate-900 dark:text-white">
                    {isMobileMode && !mobileShowFullWeek ? `Agenda por Día — ${activeScenario?.name}` : `Matriz Semanal 2027-I — ${activeScenario?.name}`}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {isMobileMode && (
                    <button
                      type="button"
                      onClick={() => setMobileShowFullWeek((v) => !v)}
                      className="cursor-pointer px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800"
                    >
                      {mobileShowFullWeek ? 'Vista Agenda por día' : 'Ver matriz semanal completa'}
                    </button>
                  )}
                  {!isMobileMode && (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {usesUpbGym
                        ? '6:00 AM – 10:00 PM · Haz clic en las franjas verdes para fijar tu entreno en el Gym UPB'
                        : '6:00 AM – 10:00 PM · Pasa sobre una materia o pulsa × para quitarla'}
                    </span>
                  )}
                </div>
              </div>

              {isMobileMode && !mobileShowFullWeek ? (
                /* VISTA AGENDA MÓVIL POR DÍA (CERO SCROLL HORIZONTAL) */
                <div className="space-y-3">
                  <div className="grid grid-cols-6 gap-1">
                    {DAYS.map((d) => {
                      const count = scheduleBlocks.filter((b) => b.day === d.id).length;
                      const active = mobileSelectedDay === d.id;
                      return (
                        <button
                          key={`mob-day-${d.id}`}
                          type="button"
                          onClick={() => setMobileSelectedDay(d.id)}
                          className={`cursor-pointer py-2 px-1 rounded-xl border text-center transition-all flex flex-col items-center ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <span className="text-[11px] font-black">{d.short}</span>
                          <span
                            className={`text-[9px] font-mono mt-0.5 px-1.5 rounded-full ${
                              active
                                ? 'bg-white/20 text-white'
                                : count > 0
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'text-slate-400'
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    const dayClasses = scheduleBlocks
                      .filter((b) => b.day === mobileSelectedDay)
                      .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
                    const dayActs = showActivities
                      ? activityBlocks
                          .filter((a) => a.day === mobileSelectedDay)
                          .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime))
                      : [];
                    const dayGym = usesUpbGym && showGymWindows
                      ? gymSuggestions.filter((s) => s.day === mobileSelectedDay)
                      : [];

                    if (dayClasses.length === 0 && dayActs.length === 0 && dayGym.length === 0) {
                      return (
                        <div className="py-8 px-4 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
                          <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            Sin clases el {mobileSelectedDay}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Cambia de día arriba o ve a <strong>Elegir Materias</strong> para inscribir grupos.
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-2">
                        {dayClasses.map((blk) => (
                          <div
                            key={`mob-blk-${blk.id}`}
                            className={`rounded-2xl border-l-4 p-3 text-white shadow-xs flex items-start justify-between gap-2 ${blk.color.bg} ${blk.color.border}`}
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="text-[11px] font-mono font-bold opacity-95">
                                {blk.startTime} – {blk.endTime} · Aula {formatUpbClassroom(blk.classroom)}
                              </div>
                              <div className="text-sm font-black leading-tight">{blk.title}</div>
                              <div className="text-[11px] opacity-90 truncate">
                                {blk.nrc} · {blk.professor}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveScenario((sc) => ({
                                  ...sc,
                                  nrcs: sc.nrcs.filter((n) => n !== blk.nrc),
                                }))
                              }
                              className="cursor-pointer p-1.5 rounded-xl bg-black/20 hover:bg-black/35 shrink-0"
                              title="Quitar materia"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}

                        {dayActs.map((act) => (
                          <button
                            key={`mob-act-${act.id}`}
                            type="button"
                            onClick={() => {
                              setFocusedActivityId(act.actId);
                              setShowActivityEditor(true);
                            }}
                            className="cursor-pointer w-full text-left rounded-2xl border border-dashed border-amber-500 bg-amber-50 dark:bg-amber-950/40 p-3 flex items-center justify-between gap-2"
                          >
                            <div>
                              <div className="text-[11px] font-mono font-bold text-amber-800 dark:text-amber-300">
                                {act.startTime} – {act.endTime} · Actividad personal
                              </div>
                              <div className="text-xs font-black text-amber-950 dark:text-amber-100">{act.label}</div>
                            </div>
                            <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 underline">Editar</span>
                          </button>
                        ))}

                        {dayGym.map((sug) => {
                          const isPinned = confirmedGymByDay[mobileSelectedDay] === sug.slotId;
                          return (
                            <button
                              key={`mob-gym-${sug.slotId}`}
                              type="button"
                              onClick={() => handleToggleGymSlot(mobileSelectedDay, sug.slotId, sug.timeRange)}
                              className={`cursor-pointer w-full text-left rounded-2xl border border-dashed p-3 flex items-center justify-between gap-2 ${
                                isPinned
                                  ? 'bg-emerald-600 text-white border-emerald-400'
                                  : 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200 border-emerald-400'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <Zap className="w-4 h-4 shrink-0" />
                                <div>
                                  <div className="text-xs font-black">
                                    {isPinned ? `Gym UPB fijado (${sug.type})` : `Ventana libre Gym UPB (${sug.type})`}
                                  </div>
                                  <div className="text-[11px] font-mono opacity-90">{sug.timeRange}</div>
                                </div>
                              </div>
                              <span className="text-[10px] font-bold underline">
                                {isPinned ? 'Soltar' : 'Fijar'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {selectedSections.length > 0 && (
                    <button
                      type="button"
                      onClick={handleExportPdf}
                      className="cursor-pointer w-full py-2.5 px-4 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-500 text-white shadow-xs flex items-center justify-center gap-2"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Descargar Horario en PDF (Formato Oficial UPB)</span>
                    </button>
                  )}
                </div>
              ) : (
              <div className="overflow-x-auto">
                <div className="min-w-[660px]">
                  {/* Encabezado de días */}
                  <div className="grid grid-cols-[54px_repeat(6,1fr)] border-b border-slate-200 dark:border-slate-800 pb-2 mb-1">
                    <div className="text-[10px] font-bold uppercase text-slate-400 text-center">Hora</div>
                    {DAYS.map((d) => (
                      <div key={d.id} className="text-xs font-extrabold text-center text-slate-700 dark:text-slate-200">
                        {d.id}
                      </div>
                    ))}
                  </div>

                  {/* Grilla horaria */}
                  <div className="grid grid-cols-[54px_repeat(6,1fr)] relative" style={{ height: '740px' }}>
                    {/* Columna de horas */}
                    <div className="relative border-r border-slate-200 dark:border-slate-800">
                      {HOURS_ARRAY.map((h) => {
                        const topPct = (((h - START_HOUR_GRID) * 60) / TOTAL_MINUTES) * 100;
                        return (
                          <div
                            key={h}
                            className="absolute right-2 -translate-y-1/2 text-[10px] font-mono text-slate-400 dark:text-slate-500"
                            style={{ top: `${topPct}%` }}
                          >
                            {h}:00
                          </div>
                        );
                      })}
                    </div>

                    {/* Columnas por día */}
                    {DAYS.map((day) => {
                      const dayGymSug = gymSuggestions.filter((s) => s.day === day.id);
                      return (
                        <div
                          key={day.id}
                          className="relative border-r last:border-r-0 border-slate-100 dark:border-slate-800/70"
                        >
                          {/* Líneas horizontales de hora */}
                          {HOURS_ARRAY.map((h) => {
                            const topPct = (((h - START_HOUR_GRID) * 60) / TOTAL_MINUTES) * 100;
                            return (
                              <div
                                key={h}
                                className="absolute left-0 right-0 border-t border-slate-100 dark:border-slate-800/60 pointer-events-none"
                                style={{ top: `${topPct}%` }}
                              />
                            );
                          })}

                          {/* Capa 1: Horarios oficiales Gym UPB Montería */}
                          {usesUpbGym &&
                            showGymHours &&
                            gymShiftBlocks
                              .filter((g) => g.day === day.id)
                              .map((g) => (
                                <div
                                  key={g.id}
                                  title={`${g.label}: horario oficial Gimnasio UPB Montería`}
                                  className="absolute left-0.5 right-0.5 rounded-md border border-orange-300/60 dark:border-orange-700/40 bg-orange-500/7 dark:bg-orange-500/8 pointer-events-none z-0 flex items-start justify-center pt-0.5"
                                  style={{ top: `${g.top}%`, height: `${g.height}%` }}
                                >
                                  <span className="text-[8px] font-bold uppercase tracking-wider text-orange-600/70 dark:text-orange-400/70">
                                    Gym UPB
                                  </span>
                                </div>
                              ))}

                          {/* Capa 2: Ventanas disponibles para entrenar en el Gym UPB (clic para fijar) */}
                          {usesUpbGym &&
                            showGymWindows &&
                            dayGymSug.map((sug) => {
                              const isPinned = confirmedGymByDay[day.id] === sug.slotId;
                              const topPct = (sug.start / TOTAL_MINUTES) * 100;
                              const heightPct = (sug.duration / TOTAL_MINUTES) * 100;
                              return (
                                <button
                                  key={sug.slotId}
                                  type="button"
                                  onClick={() => handleToggleGymSlot(day.id, sug.slotId, sug.timeRange)}
                                  title={`Ventana libre Gym UPB (${sug.timeRange}) — Clic para ${isPinned ? 'soltar' : 'fijar'}`}
                                  className={`cursor-pointer absolute left-1 right-1 rounded-lg border border-dashed px-1 flex flex-col items-center justify-center transition-all z-10 ${
                                    isPinned
                                      ? 'bg-emerald-600/90 text-white border-emerald-400 shadow-sm'
                                      : 'bg-emerald-500/12 hover:bg-emerald-500/22 text-emerald-800 dark:text-emerald-200 border-emerald-500/50'
                                  }`}
                                  style={{ top: `${topPct}%`, height: `${heightPct}%` }}
                                >
                                  <span className="text-[9px] font-extrabold inline-flex items-center gap-0.5">
                                    <Zap className="w-2.5 h-2.5" />
                                    {isPinned ? `Gym Fijado (${sug.type})` : `Gym ${sug.type}`}
                                  </span>
                                  <span className="text-[8px] font-mono opacity-90">{sug.timeRange}</span>
                                </button>
                              );
                            })}

                          {/* Capa 3: Actividades Personales Editables */}
                          {showActivities &&
                            activityBlocks
                              .filter((a) => a.day === day.id)
                              .map((blk) => (
                                <button
                                  key={blk.id}
                                  type="button"
                                  onClick={() => {
                                    setFocusedActivityId(blk.actId);
                                    setShowActivityEditor(true);
                                  }}
                                  title={`${blk.label} (${blk.startTime}–${blk.endTime}) — Clic para editar`}
                                  className="cursor-pointer absolute left-1 right-1 rounded-md border border-dashed border-amber-500 bg-amber-500/20 dark:bg-amber-900/50 hover:bg-amber-500/35 px-1 flex items-center justify-center gap-1 z-15 overflow-hidden"
                                  style={{ top: `${blk.top}%`, height: `${Math.max(blk.height, 2.8)}%` }}
                                >
                                  <Clock className="w-2.5 h-2.5 text-amber-700 dark:text-amber-300 shrink-0" />
                                  <span className="text-[8px] font-extrabold text-amber-900 dark:text-amber-200 truncate">
                                    {blk.label}
                                  </span>
                                </button>
                              ))}

                          {/* Capa 4: Bloques de Materias Seleccionadas */}
                          {scheduleBlocks
                            .filter((b) => b.day === day.id)
                            .map((blk) => (
                              <div
                                key={blk.id}
                                title={`${blk.title} (${blk.nrc}) · ${blk.startTime}–${blk.endTime} · ${blk.classroom} · ${blk.professor}`}
                                className={`group absolute left-1 right-1 rounded-lg shadow-sm border-l-4 p-1.5 text-white overflow-hidden z-20 transition-transform hover:scale-[1.01] ${blk.color.bg} ${blk.color.border}`}
                                style={{ top: `${blk.top}%`, height: `${Math.max(blk.height, 4.2)}%` }}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateActiveScenario((sc) => ({
                                      ...sc,
                                      nrcs: sc.nrcs.filter((n) => n !== blk.nrc),
                                    }))
                                  }
                                  className="cursor-pointer opacity-0 group-hover:opacity-100 absolute top-1 right-1 w-4 h-4 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center transition-opacity"
                                  title="Quitar materia del horario"
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                                <div className="flex flex-col h-full overflow-hidden pr-3">
                                  <span className="text-[10px] font-black leading-tight truncate">{blk.title}</span>
                                  <span className="text-[9px] font-mono opacity-95 truncate">
                                    {blk.startTime}–{blk.endTime}
                                  </span>
                                  <span className="text-[8px] opacity-90 truncate mt-auto">
                                    {blk.nrc} · {blk.classroom}
                                  </span>
                                </div>
                              </div>
                            ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              )}
            </div>

            {/* Tabla Resumen de Materias y NRCs Seleccionados */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <CalendarPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Resumen para Matrícula en SIGAA ({selectedSections.length} materias · {totalCredits} créditos)
                </h3>
                {selectedSections.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportPdf}
                      className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-rose-600 hover:bg-rose-500 text-white shadow-xs transition-colors"
                    >
                      <FileText className="w-3 h-3" /> Descargar PDF (UPB)
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition-colors"
                      title="Descargar tabla editable en Excel / Google Sheets (.csv)"
                    >
                      <FileSpreadsheet className="w-3 h-3" /> Excel editable (.csv)
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyNrcs}
                      className="cursor-pointer text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" /> Copiar lista completa
                    </button>
                  </div>
                )}
              </div>

              {selectedSections.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  Tu horario está en blanco. Elige un <strong>Semestre (1–9)</strong>, <strong>Optativas Civil</strong>, <strong>Electivas &amp; CBFH</strong> o <strong>Formación Continua</strong> a la izquierda para empezar a armarlo.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="py-2 px-2">NRC</th>
                        <th className="py-2 px-2">Materia</th>
                        <th className="py-2 px-2">Cr.</th>
                        <th className="py-2 px-2">Horario</th>
                        <th className="py-2 px-2">Docente</th>
                        <th className="py-2 px-2 text-right">Quitar</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedSections.map((sec) => (
                        <tr
                          key={sec.nrc}
                          className="border-b border-slate-100 dark:border-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        >
                          <td className="py-2 px-2 font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                            {sec.nrcDigits}
                          </td>
                          <td className="py-2 px-2">
                            <div className="font-bold text-slate-900 dark:text-white">{sec.title}</div>
                            <div className="text-[10px] font-mono text-slate-500">{sec.code}</div>
                          </td>
                          <td className="py-2 px-2 font-mono">{sec.credits}</td>
                          <td className="py-2 px-2 font-mono text-[11px]">{formatMeetingsSummary(sec.meetings)}</td>
                          <td className="py-2 px-2 text-slate-600 dark:text-slate-300">{sec.professor}</td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveScenario((sc) => ({
                                  ...sc,
                                  nrcs: sc.nrcs.filter((n) => n !== sec.nrc),
                                }))
                              }
                              className="cursor-pointer p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              title="Quitar materia"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>
          </>
        )}

        {/* Footer informativo con GitHub, Feedback y Apoyo Voluntario */}
        <footer className="pt-4 pb-8 text-center text-[11px] text-slate-500 dark:text-slate-400 space-y-2">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <a
              href={FACEBOOK_CIVIL_GROUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1877F2]/10 dark:bg-[#1877F2]/20 border border-[#1877F2]/40 text-[#1877F2] dark:text-sky-300 font-bold hover:bg-[#1877F2]/20 transition-colors"
              title="Abrir Grupo Oficial de Ingeniería Civil UPB en Facebook (avisos, novedades y comunicados)"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Grupo Oficial Ing. Civil UPB (Facebook)</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <a
              href={GITHUB_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:border-slate-400 transition-colors"
            >
              <Github className="w-3.5 h-3.5" />
              <span>GitHub · @teheransmit</span>
            </a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-semibold hover:border-emerald-400 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Código abierto (Repositorio)</span>
            </a>
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/50 dark:hover:bg-teal-900/60 text-teal-800 dark:text-teal-300 border border-teal-300/80 dark:border-teal-700/70 transition-colors"
              title="Guía rápida de 4 pasos para armar y descargar tu horario sin enredos"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">¿Cómo usar?</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFeedbackModal(true)}
              className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 font-bold hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors"
            >
              <MessageSquareHeart className="w-3.5 h-3.5" />
              <span>Calificar / Dejar Feedback</span>
            </button>
            <button
              type="button"
              onClick={() => setShowDonateModal(true)}
              className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/70 text-purple-700 dark:text-purple-300 font-bold hover:bg-purple-100 dark:hover:bg-purple-900/50 transition-colors"
            >
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span>Donar / Apoyar (Bre-B {BREB_PUBLIC_KEY} · PayPal)</span>
            </button>
          </div>
          <p>
            Datos públicos extraídos de la oferta académica SIGAA Banner 9 — Universidad Pontificia Bolivariana, Seccional Montería (Periodos 202710 y 202750).
          </p>
          <p>
            Herramienta estudiantil independiente · Los cupos y horarios definitivos siempre se confirman oficialmente en el portal SIGAA al momento de matricular.
          </p>
        </footer>
      </main>

      {/* MODAL DE FEEDBACK (ESTRELLAS + COMENTARIOS -> GOOGLE DRIVE SHEETS) */}
      <FeedbackModal
        open={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        onSubmittedToast={showToast}
      />

      {/* MODAL DE BIENVENIDA / PREFERENCIAS (COMPUTADOR VS TELÉFONO + GYM UPB) */}
      <StudentOnboardingModal
        open={showPrefsModal}
        initialPrefs={prefs}
        isFirstTime={!prefs.onboardingDone}
        gymMonthlyCop={budget.gymMonthlyCop}
        onSave={handleSavePrefs}
        onClose={() => setShowPrefsModal(false)}
      />

      {/* MODAL DE APOYO / DONACIONES VOLUNTARIAS + QR BRE-B NU + PAYPAL + GITHUB */}
      {showDonateModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowDonateModal(false)}
        >
          <div
            className="w-full max-w-lg max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera del Modal */}
            <div className="px-5 py-4 bg-gradient-to-r from-purple-700 via-fuchsia-600 to-teal-500 text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
                  <Heart className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight">Apoyar este proyecto</h3>
                  <p className="text-[11px] text-white/90">
                    100% gratis para estudiantes de Ingeniería Civil UPB Montería
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDonateModal(false)}
                className="cursor-pointer p-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition-colors"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Si esta herramienta te ahorró tiempo armando tu horario 2027-I y quieres apoyar el mantenimiento y futuras actualizaciones del catálogo SIGAA, puedes dejar un aporte voluntario o darle una estrella en GitHub:
              </p>

              {/* OPCIÓN 1: BRE-B | NU CON TARJETA QR EDITADA Y LLAVE @STM159 */}
              <div className="rounded-2xl border border-purple-200 dark:border-purple-800/70 bg-gradient-to-br from-purple-50 via-white to-teal-50/70 dark:from-purple-950/40 dark:via-slate-900 dark:to-teal-950/30 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black tracking-tight bg-gradient-to-r from-teal-500 to-emerald-500 bg-clip-text text-transparent">
                      Bre-B
                    </span>
                    <span className="text-purple-400 font-light">|</span>
                    <span className="text-base font-black tracking-tight text-purple-700 dark:text-purple-400">
                      Nu
                    </span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    Colombia · $0 comisión · Al instante
                  </span>
                </div>

                {/* Código QR Bre-B | Nu puro recortado (sin número personal ni texto extra) */}
                <div className="flex justify-center">
                  <div className="p-2.5 rounded-2xl bg-white border border-purple-200/90 dark:border-purple-700/70 shadow-sm">
                    <img
                      src="./qr-breb-nu.png"
                      alt="Código QR Bre-B Nu — Llave @STM159"
                      className="w-44 h-44 sm:w-48 sm:h-48 object-contain block"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white dark:bg-slate-950/70 border border-purple-200/80 dark:border-purple-800/60 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 block">
                      Llave Bre-B (cualquier banco)
                    </span>
                    <span className="text-xl font-black font-mono tracking-tight text-slate-900 dark:text-white select-all">
                      {BREB_PUBLIC_KEY}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyBrebKey}
                    className={`cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs ${
                      copiedKey
                        ? 'bg-emerald-600 text-white'
                        : 'bg-purple-700 hover:bg-purple-600 text-white'
                    }`}
                  >
                    {copiedKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey ? '¡Llave copiada!' : `Copiar ${BREB_PUBLIC_KEY}`}</span>
                  </button>
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                  Escanea el QR o desde <strong>Nequi, Bancolombia, Daviplata, Nu</strong> entra a <strong>Bre-B / Transferir con llave</strong> y pega <strong>{BREB_PUBLIC_KEY}</strong>. Llega en segundos y sin costo.
                </p>
              </div>

              {/* OPCIÓN 2: PAYPAL */}
              <div className="rounded-2xl border border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-sky-800 dark:text-sky-300">PayPal</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300">
                      Tarjeta o Saldo PayPal
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Aporte voluntario seguro en línea desde cualquier país o tarjeta.
                  </p>
                </div>
                <a
                  href={PAYPAL_DONATE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#0070BA] hover:bg-[#005EA6] text-white shadow-xs transition-colors"
                >
                  <span>Donar con PayPal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* OPCIÓN 3: GITHUB DEL CREADOR */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <a
                  href={GITHUB_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  <Github className="w-4 h-4" />
                  <span>github.com/teheransmit</span>
                </a>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors"
                >
                  <span>⭐ Dejar estrella en GitHub</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE GUÍA RÁPIDA (4 PASOS) */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight">Cómo armar tu horario en 4 pasos</h3>
                  <p className="text-[11px] text-white/90">Guía rápida · Ingeniería Civil UPB Montería</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="cursor-pointer p-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition-colors"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 overflow-y-auto text-xs text-slate-700 dark:text-slate-200">
              <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 flex gap-3">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white font-black text-xs flex items-center justify-center shrink-0">1</span>
                <div>
                  <p className="font-extrabold text-slate-900 dark:text-white">Marca lo que ya aprobaste en «1. Mi Pensum»</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    Usa el botón rápido de tu último semestre cursado y luego haz clic en cualquier materia individual para marcarla como <strong>aprobada</strong> o dejarla <strong>pendiente</strong>.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/60 flex gap-3">
                <span className="w-6 h-6 rounded-full bg-sky-600 text-white font-black text-xs flex items-center justify-center shrink-0">2</span>
                <div>
                  <p className="font-extrabold text-slate-900 dark:text-white">Mezcla semestres sin miedo en «2. Armar Horario»</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    Puedes combinar materias de 6.°, 7.°, 8.°, optativas, electivas o inglés. Cambiar de pestaña o pulsar <strong>+ Agregar Sem X</strong> <strong>nunca borra</strong> las materias que ya elegiste de otros semestres.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 flex gap-3">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0">3</span>
                <div>
                  <p className="font-extrabold text-slate-900 dark:text-white">Compara varias opciones de horario</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    Usa <strong>+ Nuevo</strong> o <strong>Duplicar</strong> en «Mis Horarios» para crear Plan A y Plan B sin perder tu borrador. Todo se guarda automático en tu navegador.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 flex gap-3">
                <span className="w-6 h-6 rounded-full bg-rose-600 text-white font-black text-xs flex items-center justify-center shrink-0">4</span>
                <div>
                  <p className="font-extrabold text-slate-900 dark:text-white">Descarga o guarda tu enlace editable</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    Descarga en <strong>PDF UPB</strong> (formato oficial para imprimir), en <strong>Excel editable (.csv)</strong> para modificarlo aparte, o pulsa <strong>Compartir</strong> para guardar tu enlace y volver a editarlo cuando quieras.
                  </p>
                </div>
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="cursor-pointer px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition-colors"
                >
                  ¡Entendido, vamos a armar mi horario!
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
