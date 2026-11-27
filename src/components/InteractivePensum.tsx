import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  LayoutGrid,
  ListChecks,
  Lock,
  Maximize2,
  Minimize2,
  RotateCcw,
  Search,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import type { DeviceMode } from '../lib/studentPrefs';
import {
  evaluateStudentPensum,
  getAllAncestors,
  getAllDescendants,
  PENSUM_BY_S,
  PENSUM_CYCLES,
  PENSUM_SEMESTERS,
  PUBLIC_PENSUM_COURSES,
  type PensumCycleId,
  type PublicPensumCourse,
} from '../data/pensumCivil2019';

type FilterMode = 'all' | 'approved' | 'available' | 'locked';

const CYCLE_STYLE_LIGHT: Record<
  PensumCycleId,
  { band: string; cardBg: string; headerBg: string; border: string; badge: string }
> = {
  humanista: {
    band: 'bg-[#8EC5E8] text-[#0F172A] border-[#1E293B]',
    cardBg: 'bg-[#C4E3F7]',
    headerBg: 'bg-[#8EC5E8]',
    border: 'border-[#1E293B]',
    badge: 'bg-[#0369A1] text-[#FFFFFF]',
  },
  disciplinar: {
    band: 'bg-[#CFA0F5] text-[#0F172A] border-[#1E293B]',
    cardBg: 'bg-[#E4C9FB]',
    headerBg: 'bg-[#CFA0F5]',
    border: 'border-[#1E293B]',
    badge: 'bg-[#6B21A8] text-[#FFFFFF]',
  },
  profesional: {
    band: 'bg-[#FFF58A] text-[#0F172A] border-[#1E293B]',
    cardBg: 'bg-[#FFFBC7]',
    headerBg: 'bg-[#FFF270]',
    border: 'border-[#1E293B]',
    badge: 'bg-[#92400E] text-[#FFFFFF]',
  },
  integracion: {
    band: 'bg-[#92D050] text-[#0F172A] border-[#1E293B]',
    cardBg: 'bg-[#BEE68F]',
    headerBg: 'bg-[#92D050]',
    border: 'border-[#1E293B]',
    badge: 'bg-[#3F6212] text-[#FFFFFF]',
  },
};

const CYCLE_STYLE_DARK: Record<
  PensumCycleId,
  { band: string; cardBg: string; headerBg: string; border: string; badge: string }
> = {
  humanista: {
    band: 'bg-[#0C4A6E] text-[#F0F9FF] border-[#38BDF8]/50',
    cardBg: 'bg-[#082F49]',
    headerBg: 'bg-[#0C4A6E]',
    border: 'border-[#38BDF8]/40',
    badge: 'bg-[#38BDF8] text-[#082F49]',
  },
  disciplinar: {
    band: 'bg-[#581C87] text-[#FAF5FF] border-[#C084FC]/50',
    cardBg: 'bg-[#3B0764]',
    headerBg: 'bg-[#581C87]',
    border: 'border-[#C084FC]/40',
    badge: 'bg-[#C084FC] text-[#1E1B4B]',
  },
  profesional: {
    band: 'bg-[#78350F] text-[#FFFBEB] border-[#FBBF24]/50',
    cardBg: 'bg-[#451A03]',
    headerBg: 'bg-[#78350F]',
    border: 'border-[#FBBF24]/40',
    badge: 'bg-[#FBBF24] text-[#451A03]',
  },
  integracion: {
    band: 'bg-[#365314] text-[#F7FEE7] border-[#A3E635]/50',
    cardBg: 'bg-[#1A2E05]',
    headerBg: 'bg-[#365314]',
    border: 'border-[#A3E635]/40',
    badge: 'bg-[#A3E635] text-[#1A2E05]',
  },
};

interface InteractivePensumProps {
  approvedCourseIds: number[];
  darkMode: boolean;
  deviceMode: DeviceMode;
  onChangeApproved: (next: number[]) => void;
  onGoToSchedule: () => void;
}

export default function InteractivePensum({
  approvedCourseIds,
  darkMode,
  deviceMode,
  onChangeApproved,
  onGoToSchedule,
}: InteractivePensumProps) {
  const [cascadePrereqs, setCascadePrereqs] = useState(true);
  const [sheetTheme, setSheetTheme] = useState<'official_pdf' | 'dark_studio'>('official_pdf');
  const [compactFit, setCompactFit] = useState(true);
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredS, setHoveredS] = useState<number | null>(null);
  const [mobileSelectedSem, setMobileSelectedSem] = useState<number>(1);
  const [forceFullPdfGrid, setForceFullPdfGrid] = useState<boolean>(false);

  useEffect(() => {
    if (deviceMode === 'desktop') {
      setForceFullPdfGrid(false);
    }
  }, [deviceMode]);

  const showMobileCards = deviceMode === 'mobile' && !forceFullPdfGrid;

  const isLightSheet = sheetTheme === 'official_pdf' && !darkMode ? true : sheetTheme === 'official_pdf';
  const palette = isLightSheet ? CYCLE_STYLE_LIGHT : CYCLE_STYLE_DARK;

  const state = useMemo(() => evaluateStudentPensum(approvedCourseIds), [approvedCourseIds]);

  const gridMap = useMemo(() => {
    const m = new Map<string, PublicPensumCourse>();
    for (const c of PUBLIC_PENSUM_COURSES) {
      m.set(`${c.row}-${c.semester}`, c);
    }
    return m;
  }, []);

  const hoveredRelations = useMemo(() => {
    if (hoveredS === null) return { ancestors: new Set<number>(), descendants: new Set<number>() };
    return {
      ancestors: new Set(getAllAncestors(hoveredS)),
      descendants: new Set(getAllDescendants(hoveredS)),
    };
  }, [hoveredS]);

  const handleToggleCourse = (course: PublicPensumCourse) => {
    const next = new Set(approvedCourseIds);
    const wasApproved = next.has(course.s);

    if (wasApproved) {
      next.delete(course.s);
      if (cascadePrereqs) {
        for (const desc of getAllDescendants(course.s)) next.delete(desc);
      }
    } else {
      next.add(course.s);
      if (cascadePrereqs) {
        for (const anc of getAllAncestors(course.s)) next.add(anc);
      }
    }

    onChangeApproved(Array.from(next).sort((a, b) => a - b));
  };

  // Marca TODAS las materias desde Semestre 1 hasta Semestre maxSem (incluyendo CBFH sin prerrequisito)
  const handleMarkUpToSemester = (maxSem: number) => {
    const next = new Set<number>();
    for (const c of PUBLIC_PENSUM_COURSES) {
      if (c.semester <= maxSem) next.add(c.s);
    }
    onChangeApproved(Array.from(next).sort((a, b) => a - b));
  };

  // Al hacer clic en la cabecera romana I..IX: si está incompleto marca ese semestre (+ todos los anteriores si cascada está activa); si ya está completo lo desmarca
  const handleToggleSemesterColumn = (sem: number) => {
    const semCourses = PUBLIC_PENSUM_COURSES.filter((c) => c.semester === sem);
    const allMarked = semCourses.every((c) => state.approvedSet.has(c.s));
    const next = new Set(approvedCourseIds);

    if (allMarked) {
      for (const c of PUBLIC_PENSUM_COURSES) {
        if (c.semester === sem || (cascadePrereqs && c.semester > sem)) {
          next.delete(c.s);
        }
      }
    } else {
      for (const c of PUBLIC_PENSUM_COURSES) {
        if (c.semester === sem || (cascadePrereqs && c.semester < sem)) {
          next.add(c.s);
        }
      }
    }
    onChangeApproved(Array.from(next).sort((a, b) => a - b));
  };

  const normalizedQuery = searchQuery
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const matchesFilter = (c: PublicPensumCourse): boolean => {
    const st = state.statusByS[c.s];
    if (filterMode === 'approved' && st !== 'approved') return false;
    if (filterMode === 'available' && st !== 'available') return false;
    if (filterMode === 'locked' && st !== 'locked') return false;
    if (normalizedQuery) {
      const hay = `${c.name} ${c.pdfCode} #${c.s} ${c.sigaaCodes.join(' ')}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(normalizedQuery);
    }
    return true;
  };

  const saberProMissing = Math.max(0, state.saberProThreshold - state.approvedCredits);

  return (
    <div className="space-y-4">
      {/* BARRA SUPERIOR DE INSTRUCCIÓN Y ATAJOS RÁPIDOS */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                Plan de Estudios 2019 · Ingeniería Civil UPB Montería
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Paso 1: Marca qué materias ya cursaste
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
              Pensum Ingeniería Civil — Plan 2019
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Haz clic en cada materia que ya aprobaste (o pulsa en un número romano <strong>I–IX</strong> para marcar hasta ese semestre). Al pasar a <strong>Armar Horario</strong>, desaparecerán todas tus materias ya cursadas y quedarán bloqueadas las que no cumplan prerrequisitos.
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToSchedule}
            className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-all shrink-0"
          >
            <span>Ir a Armar Horario ({state.availableCount} habilitadas)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Atajos rápidos por semestre + cascada + búsqueda + tema hoja PDF */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Ya cursé todo hasta:
            </span>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
              <button
                key={sem}
                type="button"
                onClick={() => handleMarkUpToSemester(sem)}
                className="cursor-pointer px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-emerald-600 hover:text-white dark:bg-slate-800 dark:hover:bg-emerald-600 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
              >
                Sem {sem}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onChangeApproved([])}
              className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 transition-colors"
              title="Desmarcar todas las materias"
            >
              <RotateCcw className="w-3 h-3" /> Limpiar
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <input
                type="checkbox"
                checked={cascadePrereqs}
                onChange={(e) => setCascadePrereqs(e.target.checked)}
                className="accent-emerald-600"
              />
              <GitBranch className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Cascada automática</span>
            </label>

            <div className="relative flex-1 sm:flex-none min-w-[160px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar materia, código o #S..."
                className="w-full sm:w-48 pl-8 pr-6 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-emerald-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {deviceMode === 'mobile' && (
              <button
                type="button"
                onClick={() => setForceFullPdfGrid((v) => !v)}
                className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800"
              >
                {showMobileCards ? <LayoutGrid className="w-3.5 h-3.5" /> : <ListChecks className="w-3.5 h-3.5" />}
                <span>{showMobileCards ? 'Ver malla PDF' : 'Vista tarjetas'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSheetTheme((t) => (t === 'official_pdf' ? 'dark_studio' : 'official_pdf'))}
              className="cursor-pointer px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
            >
              {isLightSheet ? 'Hoja Oficial PDF' : 'Modo Oscuro'}
            </button>

            {!showMobileCards && (
              <button
                type="button"
                onClick={() => setCompactFit((v) => !v)}
                className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
              >
                {compactFit ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
                <span>{compactFit ? 'Ampliar' : 'Compactar'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Filtros de estado rápido */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `Todas (${PUBLIC_PENSUM_COURSES.length})`],
                ['approved', `Aprobadas (${state.approvedCount})`],
                ['available', `Disponibles (${state.availableCount})`],
                ['locked', `Bloqueadas (${state.lockedCount})`],
              ] as Array<[FilterMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFilterMode(mode)}
                className={`cursor-pointer px-2.5 py-1 rounded-lg font-bold border transition-colors ${
                  filterMode === mode
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {!showMobileCards && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Pasa el mouse sobre una materia para ver <strong>REQ</strong> (prerrequisitos) y <strong>ABRE</strong> (qué desbloquea)
            </span>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* MODO TELÉFONO OPTIMIZADO: TARJETAS TÁCTILES POR SEMESTRE (I–IX)        */}
      {/* ===================================================================== */}
      {showMobileCards ? (
        <div className="space-y-3 pb-16">
          {/* Selector táctil horizontal de semestres */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-2.5 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                Elige un semestre para marcar lo cursado:
              </span>
              <span className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
                {state.approvedCredits}/{state.totalCredits} cr
              </span>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {state.semesterSummaries.map((semSum) => {
                const { meta } = semSum;
                const isActive = !normalizedQuery && mobileSelectedSem === meta.semester;
                const isComplete = semSum.approvedCourses === semSum.totalCourses && semSum.totalCourses > 0;
                return (
                  <button
                    key={`mob-sem-${meta.semester}`}
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setMobileSelectedSem(meta.semester);
                    }}
                    className={`cursor-pointer shrink-0 px-3 py-2 rounded-xl border text-center transition-all flex flex-col items-center min-w-[64px] ${
                      isActive
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : isComplete
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span className="text-xs font-black">Sem {meta.roman}</span>
                    <span className={`text-[10px] font-mono ${isActive ? 'text-white/90' : 'opacity-75'}`}>
                      {semSum.approvedCourses}/{semSum.totalCourses}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Acciones rápidas del semestre activo */}
            {!normalizedQuery && (() => {
              const activeSemSum = state.semesterSummaries.find((s) => s.meta.semester === mobileSelectedSem);
              if (!activeSemSum) return null;
              const isAllDone =
                activeSemSum.approvedCourses === activeSemSum.totalCourses && activeSemSum.totalCourses > 0;
              return (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                  <div className="text-xs">
                    <span className="font-black text-slate-900 dark:text-white">
                      Semestre {activeSemSum.meta.roman}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-1.5 font-mono">
                      ({activeSemSum.approvedCredits}/{activeSemSum.meta.cr} cr)
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleSemesterColumn(activeSemSum.meta.semester)}
                      className={`cursor-pointer px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
                        isAllDone
                          ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                          : 'bg-emerald-600 text-white border-emerald-600'
                      }`}
                    >
                      {isAllDone
                        ? `Desmarcar Sem ${activeSemSum.meta.roman}`
                        : `Marcar todo Sem ${activeSemSum.meta.roman}`}
                    </button>
                    {activeSemSum.meta.semester > 1 && !isAllDone && (
                      <button
                        type="button"
                        onClick={() => handleMarkUpToSemester(activeSemSum.meta.semester)}
                        className="cursor-pointer px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                      >
                        Hasta Sem {activeSemSum.meta.semester}
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Tarjetas táctiles de materias con colores oficiales del Plan 2019 */}
          <div className="space-y-2.5">
            {(() => {
              const list = PUBLIC_PENSUM_COURSES.filter((c) => {
                if (!normalizedQuery && c.semester !== mobileSelectedSem) return false;
                return matchesFilter(c);
              }).sort((a, b) => a.semester - b.semester || a.row - b.row);

              if (list.length === 0) {
                return (
                  <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                    No hay materias en este semestre con el filtro seleccionado.
                  </div>
                );
              }

              return list.map((course) => {
                const st = state.statusByS[course.s];
                const cStyle = palette[course.cycle];
                const cycleMeta = PENSUM_CYCLES.find((cy) => cy.id === course.cycle);
                const reqNames = course.prereqs.map((id) => PENSUM_BY_S[id]?.name).filter(Boolean);
                const missingNames = (state.unmetPrereqsByS[course.s] || []).map((c) => c.name);
                const unlocksNames = getAllDescendants(course.s)
                  .slice(0, 3)
                  .map((id) => PENSUM_BY_S[id]?.name)
                  .filter(Boolean);

                return (
                  <button
                    key={`mob-course-${course.s}`}
                    type="button"
                    onClick={() => handleToggleCourse(course)}
                    className={`cursor-pointer w-full text-left rounded-2xl border-2 overflow-hidden transition-all active:scale-[0.99] shadow-xs ${
                      st === 'approved'
                        ? 'border-emerald-600 ring-2 ring-emerald-500/25'
                        : st === 'locked'
                          ? `${cStyle.border} opacity-80`
                          : cStyle.border
                    } ${cStyle.cardBg}`}
                  >
                    {/* Banda superior con color oficial del ciclo */}
                    <div
                      className={`px-3 py-1.5 flex items-center justify-between gap-2 border-b ${cStyle.headerBg} ${cStyle.border}`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[10px] font-black font-mono px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/15">
                          #{course.s}
                        </span>
                        <span className="text-[10px] font-extrabold uppercase truncate">
                          {cycleMeta?.shortLabel || course.cycle}
                        </span>
                        {normalizedQuery && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/60 dark:bg-black/30">
                            Sem {PENSUM_SEMESTERS[course.semester - 1]?.roman}
                          </span>
                        )}
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                          st === 'approved'
                            ? 'bg-emerald-600 text-white'
                            : st === 'available'
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-600 text-white'
                        }`}
                      >
                        {st === 'approved' ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> Aprobada
                          </>
                        ) : st === 'available' ? (
                          <>
                            <Unlock className="w-3 h-3" /> Disponible
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" /> Bloqueada
                          </>
                        )}
                      </span>
                    </div>

                    {/* Cuerpo de la tarjeta */}
                    <div className="p-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-black text-sm leading-snug text-slate-900 dark:text-white">
                          {course.name}
                        </div>
                        <span className="shrink-0 text-[11px] font-mono font-black px-2 py-0.5 rounded-lg bg-white/80 dark:bg-slate-900/70 text-slate-900 dark:text-white border border-black/10">
                          {course.credits} cr
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono opacity-85 text-slate-800 dark:text-slate-200">
                        <span>Cód: {course.pdfCode}</span>
                        <span>·</span>
                        <span>HP {course.hp} | HI {course.hi}</span>
                      </div>

                      {reqNames.length > 0 && (
                        <div className="text-[11px] text-slate-800 dark:text-slate-200 pt-0.5">
                          <span className="font-extrabold">REQ:</span> {reqNames.join(', ')}
                        </div>
                      )}
                      {st === 'locked' && missingNames.length > 0 && (
                        <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                          Falta aprobar: {missingNames.join(', ')}
                        </div>
                      )}
                      {unlocksNames.length > 0 && st !== 'approved' && (
                        <div className="text-[10px] text-slate-700 dark:text-slate-300 opacity-90">
                          <span className="font-bold">ABRE:</span> {unlocksNames.join(', ')}
                        </div>
                      )}
                    </div>
                  </button>
                );
              });
            })()}
          </div>

          {/* Barra flotante inferior en móvil para pasar directo a Armar Horario */}
          <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2 shadow-lg">
            <div className="text-[11px]">
              <div className="font-black text-slate-900 dark:text-white">
                {state.approvedCount}/59 cursadas · {state.approvedCredits} cr
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                {state.availableCount} materias habilitadas para 2027-I
              </div>
            </div>
            <button
              type="button"
              onClick={onGoToSchedule}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shrink-0"
            >
              <span>Armar Horario</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
      /* ===================================================================== */
      /* DOCUMENTO OFICIAL INTERACTIVO (RÉPLICA EXACTA 1:1 DEL PDF UPB 2019)   */
      /* ===================================================================== */
      <div
        className={`rounded-3xl border shadow-md overflow-hidden transition-colors ${
          isLightSheet
            ? 'bg-[#FFFFFF] border-[#CBD5E1] text-[#0F172A]'
            : 'bg-[#0D1017] border-white/10 text-[#F1F5F9]'
        }`}
      >
        {/* Cabecera Oficial del Documento UPB */}
        <div
          className={`px-5 py-3.5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isLightSheet
              ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A]'
              : 'bg-[#111827] border-white/10 text-[#F8FAFC]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-700 via-amber-500 to-rose-900 flex items-center justify-center text-white font-black text-xs shadow-sm shrink-0">
              UPB
            </div>
            <div>
              <div
                className={`text-[11px] font-bold tracking-wider uppercase ${
                  isLightSheet ? 'text-[#334155]' : 'text-[#CBD5E1]'
                }`}
              >
                Universidad Pontificia Bolivariana — Seccional Montería
              </div>
              <div
                className={`text-sm sm:text-base font-extrabold tracking-tight ${
                  isLightSheet ? 'text-[#0F172A]' : 'text-[#FFFFFF]'
                }`}
              >
                FACULTAD DE INGENIERÍA CIVIL · PLAN DE ESTUDIOS 2019
              </div>
            </div>
          </div>

          {/* Leyenda de estados */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#059669] text-[#FFFFFF]">
              <CheckCircle2 className="w-3 h-3" /> Aprobada
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0284C7] text-[#FFFFFF]">
              <Unlock className="w-3 h-3" /> Disponible
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#475569] text-[#FFFFFF]">
              <Lock className="w-3 h-3" /> Bloqueada
            </span>
          </div>
        </div>

        {/* Matriz 9 Semestres × 16 Filas exactas del PDF */}
        <div className="overflow-x-auto p-3 sm:p-4">
          <div className={compactFit ? 'min-w-[1080px] w-full' : 'min-w-[1380px] w-full'}>
            {/* Cabecera de Columnas: CAPACIDADES HUMANAS Y COMPETENCIAS + I..IX */}
            <div className="grid grid-cols-[118px_repeat(9,minmax(0,1fr))] gap-1.5 mb-2">
              <div
                className={`border-2 px-2 py-1.5 flex items-center justify-center text-center text-[10px] font-extrabold leading-tight uppercase ${
                  isLightSheet
                    ? 'border-[#1E293B] bg-[#FFFFFF] text-[#0F172A]'
                    : 'border-[#475569] bg-[#111827] text-[#F1F5F9]'
                }`}
              >
                Capacidades Humanas y Competencias
              </div>

              {state.semesterSummaries.map((semSum) => {
                const { meta } = semSum;
                const completedAll = semSum.approvedCourses === semSum.totalCourses && semSum.totalCourses > 0;
                const pct = Math.round((semSum.approvedCredits / meta.cr) * 100);
                return (
                  <button
                    key={`sem-hdr-${meta.semester}`}
                    type="button"
                    onClick={() => handleToggleSemesterColumn(meta.semester)}
                    title={`Clic para ${completedAll ? 'desmarcar' : 'marcar como cursado'} Semestre ${meta.roman}${cascadePrereqs ? ' (y anteriores)' : ''}`}
                    className="cursor-pointer flex flex-col gap-1 text-left group"
                  >
                    {/* Caja Número Romano */}
                    <div
                      className={`border-2 text-center py-0.5 font-extrabold text-xs tracking-wide relative transition-colors ${
                        completedAll
                          ? 'border-[#059669] bg-[#D1FAE5] text-[#065F46]'
                          : isLightSheet
                            ? 'border-[#1E293B] bg-[#FFFFFF] group-hover:bg-[#F1F5F9] text-[#0F172A]'
                            : 'border-[#475569] bg-[#111827] group-hover:bg-[#1E293B] text-[#FFFFFF]'
                      }`}
                    >
                      <span>{meta.roman}</span>
                      {completedAll && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] absolute right-1 top-1/2 -translate-y-1/2" />
                      )}
                    </div>

                    {/* Caja HP | HI | Cr en rojo (exacta del PDF) */}
                    <div
                      className={`grid grid-cols-3 border text-center text-[10px] font-extrabold tabular-nums ${
                        isLightSheet
                          ? 'border-[#1E293B] bg-[#FFFFFF] text-[#BE123C]'
                          : 'border-[#475569] bg-[#111827] text-[#FB7185]'
                      }`}
                    >
                      <div className="border-r border-current/30 py-0.5" title="Horas Presenciales">
                        {meta.hp}
                      </div>
                      <div className="border-r border-current/30 py-0.5" title="Horas Independientes">
                        {meta.hi}
                      </div>
                      <div className="py-0.5" title="Créditos del semestre">
                        {meta.cr}
                      </div>
                    </div>

                    {/* Barra viva de avance por semestre */}
                    <div className="flex items-center gap-1 px-0.5">
                      <div
                        className={`flex-1 h-1.5 rounded-full overflow-hidden ${
                          isLightSheet ? 'bg-[#E2E8F0]' : 'bg-[#1E293B]'
                        }`}
                      >
                        <div
                          className={`h-full transition-all duration-300 ${
                            completedAll ? 'bg-[#10B981]' : 'bg-[#0EA5E9]'
                          }`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                      <span
                        className={`text-[9px] font-mono font-bold tabular-nums ${
                          completedAll
                            ? isLightSheet
                              ? 'text-[#047857]'
                              : 'text-[#34D399]'
                            : isLightSheet
                              ? 'text-[#334155]'
                              : 'text-[#94A3B8]'
                        }`}
                      >
                        {semSum.approvedCredits}/{meta.cr}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 4 BANDAS DE CICLOS (exactas al PDF: filas 1, 2-8, 9-14, 15-16) */}
            <div className="space-y-2">
              {PENSUM_CYCLES.map((cycle) => {
                const cycleSummary = state.cycleSummaries.find((s) => s.meta.id === cycle.id)!;
                const rows: number[] = [];
                for (let r = cycle.rowStart; r <= cycle.rowEnd; r++) rows.push(r);
                const cStyle = palette[cycle.id];

                return (
                  <div
                    key={`cycle-${cycle.id}`}
                    className="grid grid-cols-[118px_1fr] gap-1.5 items-stretch"
                  >
                    {/* Banda izquierda del Ciclo */}
                    <div
                      className={`border-2 px-2 py-2 flex flex-col items-center justify-center text-center gap-1.5 ${cStyle.band}`}
                    >
                      <span className="text-[10px] font-extrabold leading-snug uppercase tracking-tight">
                        {cycle.label}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-extrabold tabular-nums ${cStyle.badge}`}
                      >
                        {cycleSummary.approvedCredits}/{cycleSummary.totalCredits} cr
                      </span>
                    </div>

                    {/* Filas exactas de materias dentro del ciclo */}
                    <div className="space-y-1.5">
                      {rows.map((rowNum) => (
                        <div
                          key={`row-${cycle.id}-${rowNum}`}
                          className="grid grid-cols-9 gap-1.5 items-stretch"
                        >
                          {PENSUM_SEMESTERS.map((sem) => {
                            const course = gridMap.get(`${rowNum}-${sem.semester}`);
                            if (!course) {
                              return (
                                <div
                                  key={`empty-${rowNum}-${sem.semester}`}
                                  className={compactFit ? 'min-h-[68px]' : 'min-h-[80px]'}
                                />
                              );
                            }

                            const status = state.statusByS[course.s];
                            const missing = state.unmetPrereqsByS[course.s] || [];
                            const isHovered = hoveredS === course.s;
                            const isAncestor = hoveredRelations.ancestors.has(course.s);
                            const isDescendant = hoveredRelations.descendants.has(course.s);
                            const passesFilter = matchesFilter(course);

                            const dimForHover =
                              hoveredS !== null && !isHovered && !isAncestor && !isDescendant;
                            const dimmed = dimForHover || !passesFilter;

                            let ringClass = '';
                            if (isHovered) {
                              ringClass = 'ring-2 ring-blue-600 scale-[1.03] z-20 shadow-lg';
                            } else if (isAncestor) {
                              ringClass = 'ring-2 ring-amber-500 z-10 shadow-md';
                            } else if (isDescendant) {
                              ringClass = 'ring-2 ring-emerald-500 z-10 shadow-md';
                            } else if (status === 'approved') {
                              ringClass = 'ring-1 ring-[#059669]';
                            }

                            const baseOpacity = dimmed
                              ? 'opacity-30'
                              : status === 'locked' && !isHovered && !isAncestor && !isDescendant
                                ? 'opacity-65 hover:opacity-100'
                                : 'opacity-100';

                            const tooltip =
                              status === 'approved'
                                ? `${course.name} (#${course.s}) · Aprobada — Clic para desmarcar`
                                : missing.length > 0
                                  ? `${course.name} (#${course.s}) · Falta aprobar: ${missing.map((m) => m.name).join(', ')}. Clic si ya la cursaste.`
                                  : `${course.name} (#${course.s}) · Disponible — Clic para marcar como aprobada`;

                            return (
                              <button
                                key={`course-${course.s}`}
                                type="button"
                                onMouseEnter={() => setHoveredS(course.s)}
                                onMouseLeave={() => setHoveredS((prev) => (prev === course.s ? null : prev))}
                                onClick={() => handleToggleCourse(course)}
                                title={tooltip}
                                className={`cursor-pointer group relative text-left flex flex-col justify-between border transition-all duration-150 select-none ${cStyle.border} ${cStyle.cardBg} ${ringClass} ${baseOpacity} ${
                                  compactFit ? 'min-h-[70px]' : 'min-h-[82px]'
                                }`}
                              >
                                {isAncestor && (
                                  <span className="absolute -top-2 -left-1 z-30 px-1 rounded bg-amber-500 text-slate-950 text-[8px] font-extrabold uppercase shadow-xs">
                                    REQ
                                  </span>
                                )}
                                {isDescendant && (
                                  <span className="absolute -top-2 -right-1 z-30 px-1 rounded bg-emerald-500 text-slate-950 text-[8px] font-extrabold uppercase shadow-xs">
                                    ABRE
                                  </span>
                                )}

                                {/* Barra superior 4 celdas idéntica al PDF: HP | HI | Cr | S */}
                                <div
                                  className={`grid grid-cols-4 border-b text-center font-mono tabular-nums ${
                                    isLightSheet
                                      ? 'border-[#1E293B] text-[#0F172A]'
                                      : 'border-white/25 text-[#F8FAFC]'
                                  } ${cStyle.headerBg} ${compactFit ? 'text-[9px]' : 'text-[10px]'}`}
                                >
                                  <span className="border-r border-current/25 py-0.5">{course.hp}</span>
                                  <span className="border-r border-current/25 py-0.5">{course.hi}</span>
                                  <span className="border-r border-current/25 py-0.5 font-bold">{course.credits}</span>
                                  <span className="py-0.5 font-extrabold">{course.s}</span>
                                </div>

                                {/* Cuerpo central: Nombre + Ribbon de Estado */}
                                <div className="px-1.5 py-1 flex-1 flex flex-col items-center justify-center text-center gap-0.5">
                                  <span
                                    className={`font-bold leading-[1.12] line-clamp-2 ${
                                      isLightSheet ? 'text-[#0F172A]' : 'text-[#F8FAFC]'
                                    } ${compactFit ? 'text-[9.5px]' : 'text-[11px]'}`}
                                  >
                                    {course.name}
                                  </span>
                                  <div className="flex items-center justify-center mt-0.5">
                                    {status === 'approved' ? (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-xs bg-[#047857] text-[#FFFFFF] text-[9px] font-mono font-extrabold leading-tight">
                                        <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                                        Aprobada
                                      </span>
                                    ) : status === 'available' ? (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-xs bg-[#0369A1] text-[#FFFFFF] text-[9px] font-mono font-bold leading-tight">
                                        <Unlock className="w-2.5 h-2.5 shrink-0" />
                                        Libre
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-xs bg-[#475569] text-[#FFFFFF] text-[9px] font-mono font-bold leading-tight">
                                        <Lock className="w-2.5 h-2.5 shrink-0" />
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Barra inferior 3 celdas idéntica al PDF: P | C | Cod */}
                                <div
                                  className={`grid grid-cols-[1.1fr_0.45fr_1.45fr] border-t text-center font-mono tabular-nums ${
                                    isLightSheet
                                      ? 'border-[#1E293B] bg-[#FFFFFF] text-[#0F172A]'
                                      : 'border-white/25 bg-[#090D16] text-[#E2E8F0]'
                                  } ${compactFit ? 'text-[8px]' : 'text-[9px]'}`}
                                >
                                  <span
                                    className="border-r border-current/25 px-0.5 py-0.5 truncate"
                                    title={
                                      course.prereqs.length
                                        ? `Prerrequisitos: ${course.prereqs.map((p) => `#${p} ${PENSUM_BY_S[p]?.name || ''}`).join(', ')}`
                                        : 'Sin prerrequisitos'
                                    }
                                  >
                                    {course.prereqs.join(',')}
                                  </span>
                                  <span className="border-r border-current/25 py-0.5 truncate">
                                    {course.coreqs.join(',')}
                                  </span>
                                  <span className="px-0.5 py-0.5 truncate font-semibold">
                                    {course.pdfCode}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* PIE OFICIAL DEL DOCUMENTO: CONVENCIONES + OBSERVACIONES Y REQUISITOS DE GRADO */}
            <div
              className={`grid grid-cols-1 lg:grid-cols-12 gap-3 mt-5 pt-4 border-t ${
                isLightSheet ? 'border-[#CBD5E1]' : 'border-[#1E293B]'
              }`}
            >
              {/* CONVENCIONES */}
              <div
                className={`lg:col-span-7 border-2 p-3 ${
                  isLightSheet
                    ? 'border-[#1E293B] bg-[#FFFFFF] text-[#0F172A]'
                    : 'border-[#334155] bg-[#111827] text-[#F1F5F9]'
                }`}
              >
                <div className="text-center text-xs font-extrabold uppercase tracking-wider mb-2.5">
                  CONVENCIONES
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                  <div className="md:col-span-4 space-y-1.5 text-[10px]">
                    <div
                      className={`border font-mono ${
                        isLightSheet ? 'border-[#1E293B]' : 'border-[#475569]'
                      }`}
                    >
                      <div className="grid grid-cols-4 border-b border-current/40 text-center font-bold">
                        <span className="border-r border-current/40 py-0.5">HP</span>
                        <span className="border-r border-current/40 py-0.5">HI</span>
                        <span className="border-r border-current/40 py-0.5">Cr.</span>
                        <span className="py-0.5">S</span>
                      </div>
                      <div className="text-center py-1 font-extrabold">CURSO</div>
                      <div className="grid grid-cols-4 border-t border-current/40 text-center font-bold">
                        <span className="border-r border-current/40 py-0.5">P</span>
                        <span className="border-r border-current/40 py-0.5">C</span>
                        <span className="col-span-2 py-0.5">Cod</span>
                      </div>
                    </div>
                    <div className="space-y-0.5 leading-tight opacity-90">
                      <div><strong>HP:</strong> Horas Presenciales</div>
                      <div><strong>HI:</strong> Horas Independientes</div>
                      <div><strong>Cr.:</strong> Créditos</div>
                      <div><strong>S:</strong> Consecutivo</div>
                      <div><strong>P:</strong> Prerrequisito</div>
                      <div><strong>C:</strong> Correquisito</div>
                      <div><strong>Cod:</strong> Código Curso</div>
                    </div>
                  </div>

                  <div className="md:col-span-8">
                    <table className="w-full text-[11px] border-collapse">
                      <thead>
                        <tr
                          className={
                            isLightSheet
                              ? 'bg-[#F1F5F9] border border-[#1E293B] text-[#0F172A]'
                              : 'bg-[#1E293B] border border-[#475569] text-[#F8FAFC]'
                          }
                        >
                          <th className="text-left px-2 py-1 font-extrabold border-r border-current/30">
                            Ciclos
                          </th>
                          <th className="text-center px-2 py-1 font-extrabold border-r border-current/30">
                            Créditos (Aprobados / Total)
                          </th>
                          <th className="text-center px-2 py-1 font-extrabold">Materias</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.cycleSummaries.map((cs) => {
                          const pct = Math.round((cs.approvedCredits / Math.max(1, cs.totalCredits)) * 100);
                          return (
                            <tr
                              key={`tbl-cycle-${cs.meta.id}`}
                              className={
                                isLightSheet
                                  ? 'border border-[#1E293B] text-[#0F172A]'
                                  : 'border border-[#334155] text-[#F1F5F9]'
                              }
                            >
                              <td className="px-2 py-1 border-r border-current/25">
                                <div className="flex items-center gap-1.5 font-semibold">
                                  <span
                                    className="w-3 h-3 rounded-xs border border-[#1E293B] shrink-0"
                                    style={{ backgroundColor: cs.meta.pdfBgHex }}
                                  />
                                  <span>{cs.meta.shortLabel}</span>
                                </div>
                              </td>
                              <td className="px-2 py-1 border-r border-current/25">
                                <div className="flex items-center justify-between gap-2 font-mono font-bold tabular-nums">
                                  <span className={isLightSheet ? 'text-[#047857]' : 'text-[#34D399]'}>
                                    {cs.approvedCredits} / {cs.totalCredits}
                                  </span>
                                  <span className="text-[10px] opacity-75">{pct}%</span>
                                </div>
                                <div
                                  className={`h-1 w-full rounded-full overflow-hidden mt-0.5 ${
                                    isLightSheet ? 'bg-[#E2E8F0]' : 'bg-[#1E293B]'
                                  }`}
                                >
                                  <div className="h-full bg-[#10B981]" style={{ width: `${pct}%` }} />
                                </div>
                              </td>
                              <td className="px-2 py-1 text-center font-mono font-bold tabular-nums">
                                {cs.approvedCourses}/{cs.totalCourses}
                              </td>
                            </tr>
                          );
                        })}
                        <tr
                          className={`font-extrabold ${
                            isLightSheet
                              ? 'bg-[#F1F5F9] border border-[#1E293B] text-[#0F172A]'
                              : 'bg-[#1E293B] border border-[#475569] text-[#FFFFFF]'
                          }`}
                        >
                          <td className="px-2 py-1.5 border-r border-current/30">TOTALES</td>
                          <td className="px-2 py-1.5 text-center font-mono tabular-nums border-r border-current/30">
                            {state.approvedCredits} / {state.totalCredits} cr ({state.progressPct.toFixed(1)}%)
                          </td>
                          <td className="px-2 py-1.5 text-center font-mono tabular-nums">
                            {state.approvedCount} / {PUBLIC_PENSUM_COURSES.length}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* OBSERVACIONES Y REQUISITOS DE GRADO (100% genéricos UPB) */}
              <div
                className={`lg:col-span-5 border-2 p-3 flex flex-col justify-between gap-2.5 ${
                  isLightSheet
                    ? 'border-[#1E293B] bg-[#FFFFFF] text-[#0F172A]'
                    : 'border-[#334155] bg-[#111827] text-[#F1F5F9]'
                }`}
              >
                <div>
                  <div className="text-center text-xs font-extrabold uppercase tracking-wider mb-2">
                    Observaciones y Requisitos de Grado
                  </div>
                  <ol className="list-decimal pl-4 space-y-2 text-[11px] leading-snug">
                    <li className="flex items-start justify-between gap-2">
                      <span>Cumplir a cabalidad con los cursos del pensum (142 créditos) y los requisitos no-pensum.</span>
                      <span
                        className={`shrink-0 px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${
                          isLightSheet ? 'bg-[#D1FAE5] text-[#065F46]' : 'bg-[#064E3B] text-[#6EE7B7]'
                        }`}
                      >
                        {state.approvedCredits}/{state.totalCredits} cr
                      </span>
                    </li>
                    <li>
                      Los cursos no-pensum son: <strong>Deportes</strong>, <strong>Informática / Ofimática</strong> y <strong>12 niveles de Inglés</strong>.
                    </li>
                    <li>
                      Acreditar nivel de competencia <strong>B2 en inglés</strong>, según lo establecido por el Marco Común Europeo.
                    </li>
                    <li>
                      Certificar un total de <strong>200 horas</strong> de actividad extracurricular para optar al título.
                    </li>
                    <li className="flex items-start justify-between gap-2">
                      <span>Presentar la prueba <strong>Saber Pro</strong> al completar el 75% de los créditos (107 cr.).</span>
                      <span
                        className={`shrink-0 px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${
                          saberProMissing === 0
                            ? isLightSheet
                              ? 'bg-[#D1FAE5] text-[#065F46]'
                              : 'bg-[#064E3B] text-[#6EE7B7]'
                            : isLightSheet
                              ? 'bg-[#FEF3C7] text-[#92400E]'
                              : 'bg-[#78350F] text-[#FDE68A]'
                        }`}
                      >
                        {saberProMissing === 0 ? '✓ Habilitado' : `Faltan ${saberProMissing} cr`}
                      </span>
                    </li>
                  </ol>
                </div>

                <div className="pt-2 border-t border-current/15 flex items-center justify-between text-[10px] opacity-75">
                  <span>Plan de Estudios 2019 · UPB Montería</span>
                  <span>Facultad de Ingeniería Civil</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
