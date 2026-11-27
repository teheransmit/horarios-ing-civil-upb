import type { CourseMeeting, CustomActivityBlock, DayName, GymShiftBlock, SigaaSection } from './types';

export const DAYS: Array<{ id: DayName; short: string; icsCode: string }> = [
  { id: 'Lunes', short: 'Lun', icsCode: 'MO' },
  { id: 'Martes', short: 'Mar', icsCode: 'TU' },
  { id: 'Miércoles', short: 'Mié', icsCode: 'WE' },
  { id: 'Jueves', short: 'Jue', icsCode: 'TH' },
  { id: 'Viernes', short: 'Vie', icsCode: 'FR' },
  { id: 'Sábado', short: 'Sáb', icsCode: 'SA' },
];

export const START_HOUR_GRID = 6;
export const END_HOUR_GRID = 22;
export const TOTAL_MINUTES = (END_HOUR_GRID - START_HOUR_GRID) * 60;

// Horarios oficiales del Gimnasio UPB Seccional Montería
export const UPB_GYM_HOURS: GymShiftBlock[] = [
  {
    days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'],
    startTime: '06:00',
    endTime: '11:30',
    label: 'Gym UPB (AM)',
  },
  {
    days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'],
    startTime: '16:00',
    endTime: '19:00',
    label: 'Gym UPB (PM)',
  },
  {
    days: ['Sábado'],
    startTime: '07:00',
    endTime: '11:00',
    label: 'Gym UPB (Sáb)',
  },
];

export interface CourseColorStyle {
  bg: string;
  border: string;
  dot: string;
  selectedCard: string;
  badge: string;
}

const COURSE_PALETTE: CourseColorStyle[] = [
  {
    bg: 'bg-teal-600/95',
    border: 'border-teal-300',
    dot: 'bg-teal-500',
    selectedCard: 'bg-teal-500/12 border-teal-500/60',
    badge: 'bg-teal-600 text-white',
  },
  {
    bg: 'bg-indigo-600/95',
    border: 'border-indigo-300',
    dot: 'bg-indigo-500',
    selectedCard: 'bg-indigo-500/12 border-indigo-500/60',
    badge: 'bg-indigo-600 text-white',
  },
  {
    bg: 'bg-rose-600/95',
    border: 'border-rose-300',
    dot: 'bg-rose-500',
    selectedCard: 'bg-rose-500/12 border-rose-500/60',
    badge: 'bg-rose-600 text-white',
  },
  {
    bg: 'bg-sky-600/95',
    border: 'border-sky-300',
    dot: 'bg-sky-500',
    selectedCard: 'bg-sky-500/12 border-sky-500/60',
    badge: 'bg-sky-600 text-white',
  },
  {
    bg: 'bg-emerald-600/95',
    border: 'border-emerald-300',
    dot: 'bg-emerald-500',
    selectedCard: 'bg-emerald-500/12 border-emerald-500/60',
    badge: 'bg-emerald-600 text-white',
  },
  {
    bg: 'bg-violet-600/95',
    border: 'border-violet-300',
    dot: 'bg-violet-500',
    selectedCard: 'bg-violet-500/12 border-violet-500/60',
    badge: 'bg-violet-600 text-white',
  },
  {
    bg: 'bg-amber-600/95',
    border: 'border-amber-300',
    dot: 'bg-amber-500',
    selectedCard: 'bg-amber-500/12 border-amber-500/60',
    badge: 'bg-amber-600 text-white',
  },
  {
    bg: 'bg-cyan-600/95',
    border: 'border-cyan-300',
    dot: 'bg-cyan-500',
    selectedCard: 'bg-cyan-500/12 border-cyan-500/60',
    badge: 'bg-cyan-600 text-white',
  },
  {
    bg: 'bg-fuchsia-600/95',
    border: 'border-fuchsia-300',
    dot: 'bg-fuchsia-500',
    selectedCard: 'bg-fuchsia-500/12 border-fuchsia-500/60',
    badge: 'bg-fuchsia-600 text-white',
  },
  {
    bg: 'bg-blue-600/95',
    border: 'border-blue-300',
    dot: 'bg-blue-500',
    selectedCard: 'bg-blue-500/12 border-blue-500/60',
    badge: 'bg-blue-600 text-white',
  },
];

export function getCourseColor(seed: string): CourseColorStyle {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return COURSE_PALETTE[hash % COURSE_PALETTE.length];
}

export function toMinutes(hhmm: string): number {
  const [h, m] = String(hhmm || '06:00').split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 360;
  return h * 60 + m;
}

export function formatMinToHHMM(minFromGridStart: number): string {
  const absMin = START_HOUR_GRID * 60 + minFromGridStart;
  const hh = String(Math.floor(absMin / 60)).padStart(2, '0');
  const mm = String(absMin % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function addMinutesToHHMM(startTime: string, durationMin: number): string {
  const startTotal = toMinutes(startTime || '06:00');
  const clamped = Math.min(END_HOUR_GRID * 60, Math.max(START_HOUR_GRID * 60 + 5, startTotal + Math.max(5, durationMin)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatMeetingsSummary(meetings: CourseMeeting[]): string {
  if (!meetings || meetings.length === 0) return 'Horario por asignar en SIGAA';
  const bySlot = new Map<string, string[]>();
  for (const m of meetings) {
    const tag = m.componentType === 'lab' ? `${m.startTime}–${m.endTime} (Lab)` : `${m.startTime}–${m.endTime}`;
    const shortDay = DAYS.find((d) => d.id === m.day)?.short || m.day.slice(0, 2);
    const list = bySlot.get(tag) || [];
    if (!list.includes(shortDay)) list.push(shortDay);
    bySlot.set(tag, list);
  }
  return Array.from(bySlot.entries())
    .map(([slot, days]) => `${days.join('/')} ${slot}`)
    .join(' · ');
}

export function formatCop(amount: number): string {
  return `$${Math.round(amount).toLocaleString('es-CO')}`;
}

export function formatUpbClassroom(classroom?: string, building?: string): string {
  const raw = String(classroom || '').trim();
  if (!raw || /por asignar|sin aula|virtual/i.test(raw)) {
    if (/virtual/i.test(raw)) return 'Virtual';
    return 'Por asignar';
  }
  const blockMatch = raw.match(/^MOPB0?(\d+)\s+(.+)$/i);
  if (blockMatch) {
    return `${blockMatch[2].trim()} B${blockMatch[1]}`;
  }
  const bld = String(building || '').trim();
  const bldMatch = bld.match(/^MOPB0?(\d+)$/i);
  if (bldMatch && !raw.includes(`B${bldMatch[1]}`)) {
    const cleanRoom = raw.replace(/^MOPB0?\d+\s*/i, '').trim();
    return `${cleanRoom} B${bldMatch[1]}`;
  }
  const genericMop = raw.match(/^MOP([A-Z]+)\s+(.+)$/i);
  if (genericMop) {
    return `${genericMop[2].trim()} ${genericMop[1]}`;
  }
  return raw.replace(/\s+/g, ' ').slice(0, 14);
}

export function meetingsOverlap(a: CourseMeeting, b: CourseMeeting): boolean {
  if (a.day !== b.day) return false;
  return toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(a.endTime) > toMinutes(b.startTime);
}

export function findSectionClashes(target: SigaaSection, selectedSections: SigaaSection[]): string[] {
  const clashes: string[] = [];
  for (const other of selectedSections) {
    if (other.nrc === target.nrc || other.subjectCourse === target.subjectCourse) continue;
    for (const m1 of target.meetings) {
      for (const m2 of other.meetings) {
        if (meetingsOverlap(m1, m2)) {
          if (!clashes.includes(other.title)) clashes.push(other.title);
        }
      }
    }
  }
  return clashes;
}

export interface GymWindowSuggestion {
  slotId: string;
  day: DayName;
  start: number;
  duration: number;
  type: '2h' | '1.5h';
  timeRange: string;
}

export function computeGymWindows(
  selectedSections: SigaaSection[],
  activities: CustomActivityBlock[],
  includeActivities: boolean
): GymWindowSuggestion[] {
  const suggestions: GymWindowSuggestion[] = [];

  for (const dayInfo of DAYS) {
    const busy = [
      ...selectedSections.flatMap((sec) =>
        sec.meetings
          .filter((m) => m.day === dayInfo.id)
          .map((m) => ({
            s: Math.max(0, toMinutes(m.startTime) - START_HOUR_GRID * 60),
            e: Math.min(TOTAL_MINUTES, toMinutes(m.endTime) - START_HOUR_GRID * 60),
          }))
      ),
      ...(includeActivities
        ? activities
            .filter((a) => a.enabled && a.days.includes(dayInfo.id))
            .map((a) => {
              const endStr = addMinutesToHHMM(a.startTime, a.durationMin);
              return {
                s: Math.max(0, toMinutes(a.startTime) - START_HOUR_GRID * 60),
                e: Math.min(TOTAL_MINUTES, toMinutes(endStr) - START_HOUR_GRID * 60),
              };
            })
        : []),
    ].sort((a, b) => a.s - b.s);

    const dayGymSessions = UPB_GYM_HOURS.filter((s) => s.days.includes(dayInfo.id));
    for (const session of dayGymSessions) {
      const sStart = toMinutes(session.startTime) - START_HOUR_GRID * 60;
      const sEnd = toMinutes(session.endTime) - START_HOUR_GRID * 60;
      let cur = sStart;

      for (const blk of busy) {
        if (blk.e > cur && blk.s < sEnd) {
          const gap = blk.s - cur;
          if (gap >= 120) {
            const dur = 120;
            suggestions.push({
              slotId: `${dayInfo.id}|${cur}|${dur}`,
              day: dayInfo.id,
              start: cur,
              duration: dur,
              type: '2h',
              timeRange: `${formatMinToHHMM(cur)}–${formatMinToHHMM(cur + dur)}`,
            });
          } else if (gap >= 90) {
            suggestions.push({
              slotId: `${dayInfo.id}|${cur}|${gap}`,
              day: dayInfo.id,
              start: cur,
              duration: gap,
              type: '1.5h',
              timeRange: `${formatMinToHHMM(cur)}–${formatMinToHHMM(cur + gap)}`,
            });
          }
          cur = Math.max(cur, blk.e);
        }
      }

      if (sEnd > cur) {
        const gap = sEnd - cur;
        if (gap >= 120) {
          const dur = 120;
          suggestions.push({
            slotId: `${dayInfo.id}|${cur}|${dur}`,
            day: dayInfo.id,
            start: cur,
            duration: dur,
            type: '2h',
            timeRange: `${formatMinToHHMM(cur)}–${formatMinToHHMM(cur + dur)}`,
          });
        } else if (gap >= 90) {
          suggestions.push({
            slotId: `${dayInfo.id}|${cur}|${gap}`,
            day: dayInfo.id,
            start: cur,
            duration: gap,
            type: '1.5h',
            timeRange: `${formatMinToHHMM(cur)}–${formatMinToHHMM(cur + gap)}`,
          });
        }
      }
    }
  }

  return suggestions;
}

export function generateScheduleIcs(sections: SigaaSection[], scenarioName: string): string {
  // Inicio de semestre 2027-I UPB Montería: Lunes 25 de enero de 2027 -> Fin: 29 de mayo de 2027
  const dayOffset: Record<DayName, number> = {
    Lunes: 0,
    Martes: 1,
    Miércoles: 2,
    Jueves: 3,
    Viernes: 4,
    Sábado: 5,
  };
  const baseDate = new Date(2027, 0, 25); // 25 Jan 2027
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const formatIcsDate = (d: Date, hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(h)}${pad2(m)}00`;
  };

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Horarios Ing Civil UPB Monteria//2027-I//ES',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:Horario UPB 2027-I - ${scenarioName}`,
    'X-WR-TIMEZONE:America/Bogota',
  ];

  for (const sec of sections) {
    sec.meetings.forEach((m, idx) => {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + (dayOffset[m.day] ?? 0));
      const icsDay = DAYS.find((x) => x.id === m.day)?.icsCode || 'MO';
      lines.push(
        'BEGIN:VEVENT',
        `UID:${sec.nrcDigits}-${idx}-202710@upb-civil-monteria`,
        `SUMMARY:${sec.title} (${sec.nrc})`,
        `LOCATION:${m.classroom} - UPB Montería`,
        `DESCRIPTION:Código: ${sec.code}\\nNRC: ${sec.nrcDigits}\\nDocente: ${sec.professor}\\nCréditos: ${sec.credits}`,
        `DTSTART;TZID=America/Bogota:${formatIcsDate(d, m.startTime)}`,
        `DTEND;TZID=America/Bogota:${formatIcsDate(d, m.endTime)}`,
        `RRULE:FREQ=WEEKLY;UNTIL=20270529T235959Z;BYDAY=${icsDay}`,
        'END:VEVENT'
      );
    });
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
