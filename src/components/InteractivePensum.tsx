import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  GraduationCap,
  Info,
  Lock,
  RotateCcw,
  Sparkles,
  Unlock,
} from 'lucide-react';
import {
  evaluateStudentPensum,
  getAllAncestors,
  getAllDescendants,
  PENSUM_BY_S,
  PENSUM_CYCLES,
  PENSUM_SEMESTERS,
  PUBLIC_PENSUM_COURSES,
  type PublicPensumCourse,
} from '../data/pensumCivil2019';

interface InteractivePensumProps {
  approvedCourseIds: number[];
  onChangeApproved: (next: number[]) => void;
  onGoToSchedule: () => void;
}

export default function InteractivePensum({
  approvedCourseIds,
  onChangeApproved,
  onGoToSchedule,
}: InteractivePensumProps) {
  const [cascadePrereqs, setCascadePrereqs] = useState(true);
  const [hoveredS, setHoveredS] = useState<number | null>(null);

  const state = useMemo(() => evaluateStudentPensum(approvedCourseIds), [approvedCourseIds]);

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
        // Si desmarca una materia, también desmarca las que dependían de ella
        for (const desc of getAllDescendants(course.s)) {
          next.delete(desc);
        }
      }
    } else {
      next.add(course.s);
      if (cascadePrereqs) {
        // Si marca p. ej. Vías II, aprueba automáticamente toda su cadena anterior (Vías I -> Top II -> Top I -> Dibujo)
        for (const anc of getAllAncestors(course.s)) {
          next.add(anc);
        }
      }
    }

    onChangeApproved(Array.from(next).sort((a, b) => a - b));
  };

  const handleMarkUpToSemester = (maxSem: number) => {
    const next = new Set<number>();
    for (const c of PUBLIC_PENSUM_COURSES) {
      if (c.semester <= maxSem) next.add(c.s);
    }
    onChangeApproved(Array.from(next).sort((a, b) => a - b));
  };

  const handleToggleEntireSemester = (sem: number) => {
    const semCourses = PUBLIC_PENSUM_COURSES.filter((c) => c.semester === sem);
    const allMarked = semCourses.every((c) => state.approvedSet.has(c.s));
    const next = new Set(approvedCourseIds);

    if (allMarked) {
      for (const c of semCourses) {
        next.delete(c.s);
        if (cascadePrereqs) {
          for (const d of getAllDescendants(c.s)) next.delete(d);
        }
      }
    } else {
      for (const c of semCourses) {
        next.add(c.s);
        if (cascadePrereqs) {
          for (const a of getAllAncestors(c.s)) next.add(a);
        }
      }
    }
    onChangeApproved(Array.from(next).sort((a, b) => a - b));
  };

  const coursesBySem = useMemo(() => {
    const map: Record<number, PublicPensumCourse[]> = {};
    for (let s = 1; s <= 9; s++) {
      map[s] = PUBLIC_PENSUM_COURSES.filter((c) => c.semester === s).sort((a, b) => a.row - b.row);
    }
    return map;
  }, []);

  const cycleById = useMemo(() => Object.fromEntries(PENSUM_CYCLES.map((c) => [c.id, c])), []);
  const saberProMissing = Math.max(0, state.saberProThreshold - state.approvedCredits);

  return (
    <div className="space-y-4">
      {/* Banner principal de avance & controles rápidos */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <GraduationCap className="w-4 h-4" />
                Paso 1 · Marca qué materias ya cursaste (Plan Civil 2019)
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                Se guarda solo en tu navegador
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Haz clic sobre las materias que ya aprobaste. Con el <strong>modo cascada activo</strong>, si marcas por ejemplo <strong>Vías II</strong>, automáticamente se marcan sus prerrequisitos anteriores (<em>Vías I → Topografía II → Topografía I → Dibujo</em>) y al pasar a <strong>Armar Horario</strong> solo verás tus materias habilitadas.
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToSchedule}
            className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-all shrink-0"
          >
            <span>Armar Horario ({state.availableCount} habilitadas)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* KPIs de progreso */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50">
            <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">
              Créditos Aprobados
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-black font-mono text-emerald-800 dark:text-emerald-200 tabular-nums">
                {state.approvedCredits}
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">/ {state.totalCredits} cr ({state.progressPct}%)</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-emerald-200/70 dark:bg-emerald-900/50 mt-1.5 overflow-hidden">
              <div
                className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                style={{ width: `${state.progressPct}%` }}
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/50">
            <span className="text-[10px] font-bold uppercase text-sky-700 dark:text-sky-400 block">
              Disponibles para Cursar
            </span>
            <div className="text-xl font-black font-mono text-sky-800 dark:text-sky-200 mt-0.5 tabular-nums">
              {state.availableCount} <span className="text-xs font-sans font-semibold text-slate-500 dark:text-slate-400">materias</span>
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              Prerrequisitos cumplidos al 100%
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 block">
              Bloqueadas por Prerreq.
            </span>
            <div className="text-xl font-black font-mono text-slate-800 dark:text-slate-200 mt-0.5 tabular-nums">
              {state.lockedCount} <span className="text-xs font-sans font-semibold text-slate-500 dark:text-slate-400">materias</span>
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              Se ocultan/bloquean en el horario
            </span>
          </div>

          <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/50">
            <span className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-400 block">
              Meta Saber Pro (75%)
            </span>
            <div className="text-xl font-black font-mono text-indigo-800 dark:text-indigo-200 mt-0.5 tabular-nums">
              {saberProMissing === 0 ? '✅ Habilitado' : `Faltan ${saberProMissing} cr`}
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              Requisito oficial: {state.saberProThreshold} créditos
            </span>
          </div>
        </div>

        {/* Barra de atajos rápidos por semestre + toggle cascada */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1 inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Atajo rápido (ya aprobé todo hasta):
            </span>
            {[1, 2, 3, 4, 5, 6, 7].map((sem) => (
              <button
                key={sem}
                type="button"
                onClick={() => handleMarkUpToSemester(sem)}
                className="cursor-pointer px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-emerald-600 hover:text-white dark:bg-slate-800 dark:hover:bg-emerald-600 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
              >
                Sem {sem}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <input
                type="checkbox"
                checked={cascadePrereqs}
                onChange={(e) => setCascadePrereqs(e.target.checked)}
                className="accent-emerald-600"
              />
              <GitBranch className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Auto-marcar prerrequisitos (cascada)</span>
            </label>

            <button
              type="button"
              onClick={() => onChangeApproved([])}
              className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpiar todo</span>
            </button>
          </div>
        </div>

        {/* Leyenda visual */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-3 h-3 rounded bg-emerald-600 inline-block" /> Aprobada (oculta en horario)
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-3 h-3 rounded bg-sky-500/20 border border-sky-500 inline-block" /> Habilitada para matricular
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-3 h-3 rounded bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 inline-block" /> Bloqueada por prerrequisito
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 ml-auto">
            <Info className="w-3.5 h-3.5" /> Pasa el cursor sobre cualquier materia para ver sus prerrequisitos y qué desbloquea
          </span>
        </div>
      </section>

      {/* MALLA CURRICULAR INTERACTIVA (9 SEMESTRES) */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 shadow-xs overflow-x-auto">
        <div className="grid grid-cols-9 gap-2.5 min-w-[1180px]">
          {PENSUM_SEMESTERS.map((semMeta) => {
            const semCourses = coursesBySem[semMeta.semester] || [];
            const semApproved = semCourses.filter((c) => state.approvedSet.has(c.s)).length;
            const allSemApproved = semCourses.length > 0 && semApproved === semCourses.length;

            return (
              <div key={semMeta.semester} className="flex flex-col gap-2">
                {/* Encabezado de columna del semestre (clicable para marcar/desmarcar semestre entero) */}
                <button
                  type="button"
                  onClick={() => handleToggleEntireSemester(semMeta.semester)}
                  title={`Clic para ${allSemApproved ? 'desmarcar' : 'marcar'} todo Semestre ${semMeta.roman}`}
                  className={`cursor-pointer p-2 rounded-xl border text-left transition-all ${
                    allSemApproved
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black">Sem {semMeta.roman}</span>
                    <span
                      className={`text-[10px] font-mono font-bold ${
                        allSemApproved ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {semMeta.credits} cr
                    </span>
                  </div>
                  <div className="text-[10px] mt-0.5 opacity-85">
                    {semApproved}/{semCourses.length} cursadas
                  </div>
                </button>

                {/* Tarjetas de materias del semestre */}
                <div className="space-y-2">
                  {semCourses.map((course) => {
                    const status = state.statusByS[course.s];
                    const missing = state.unmetPrereqsByS[course.s] || [];
                    const cycle = cycleById[course.cycle];
                    const isHovered = hoveredS === course.s;
                    const isAncestorOfHover = hoveredRelations.ancestors.has(course.s);
                    const isDescendantOfHover = hoveredRelations.descendants.has(course.s);

                    let cardStyle = '';
                    if (status === 'approved') {
                      cardStyle =
                        'bg-emerald-600 text-white border-emerald-500 shadow-xs hover:bg-emerald-700';
                    } else if (status === 'available') {
                      cardStyle =
                        'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-sky-400/80 dark:border-sky-500/60 ring-1 ring-sky-400/20 hover:border-emerald-500';
                    } else {
                      cardStyle =
                        'bg-slate-100/80 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700/80 hover:border-slate-400 opacity-80';
                    }

                    const highlightRing = isHovered
                      ? 'ring-2 ring-indigo-500 scale-[1.02] z-10'
                      : isAncestorOfHover
                        ? 'ring-2 ring-amber-400'
                        : isDescendantOfHover
                          ? 'ring-2 ring-emerald-400'
                          : '';

                    const prereqNames = course.prereqs
                      .map((p) => PENSUM_BY_S[p]?.name)
                      .filter(Boolean)
                      .join(', ');

                    return (
                      <button
                        key={course.s}
                        type="button"
                        onClick={() => handleToggleCourse(course)}
                        onMouseEnter={() => setHoveredS(course.s)}
                        onMouseLeave={() => setHoveredS(null)}
                        title={
                          status === 'approved'
                            ? `${course.name} (Aprobada) — Clic para desmarcar`
                            : missing.length > 0
                              ? `${course.name} — Prerrequisitos faltantes: ${missing.map((m) => m.name).join(', ')}. Clic si ya la cursaste (auto-aprueba su cadena).`
                              : `${course.name} (Habilitada) — Clic para marcar como aprobada`
                        }
                        className={`cursor-pointer w-full text-left p-2 rounded-xl border transition-all relative flex flex-col gap-1 ${cardStyle} ${highlightRing}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                              status === 'approved'
                                ? 'bg-white/20 text-white'
                                : `${cycle.accentBg} ${cycle.accentText}`
                            }`}
                          >
                            {course.credits} cr
                          </span>
                          {status === 'approved' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-white shrink-0" />
                          ) : status === 'available' ? (
                            <Unlock className="w-3 h-3 text-sky-500 shrink-0" />
                          ) : (
                            <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                          )}
                        </div>

                        <div className="text-[11px] font-extrabold leading-tight">
                          {course.name}
                        </div>

                        <div
                          className={`text-[9px] font-mono ${
                            status === 'approved' ? 'text-emerald-100' : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {course.pdfCode}
                        </div>

                        {status === 'locked' && missing.length > 0 && (
                          <div className="text-[9px] leading-tight text-rose-600 dark:text-rose-400 font-semibold mt-0.5">
                            Req: {missing.map((m) => m.name).join(', ')}
                          </div>
                        )}
                        {status === 'available' && prereqNames && (
                          <div className="text-[9px] leading-tight text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5">
                            ✓ Desbloqueada
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
