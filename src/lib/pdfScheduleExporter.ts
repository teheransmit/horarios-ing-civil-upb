import { jsPDF } from 'jspdf';
import autoTable, { type CellInput, type RowInput } from 'jspdf-autotable';
import type { CourseMeeting, DayName, ScheduleScenario, SigaaSection } from './types';
import { DAYS, formatUpbClassroom, toMinutes } from './scheduleUtils';

export { formatUpbClassroom };

interface TimeBand {
  startHour: number;
  endHour: number;
  label: string;
  shaded: boolean;
}

const BASE_TIME_BANDS: TimeBand[] = [
  { startHour: 6, endHour: 8, label: '6:00am -\n8:00am', shaded: true },
  { startHour: 8, endHour: 10, label: '8:00am -\n10:00am', shaded: false },
  { startHour: 10, endHour: 12, label: '10:00am -\n12:00m', shaded: true },
  { startHour: 12, endHour: 14, label: '12:00m -\n2:00pm', shaded: false },
  { startHour: 14, endHour: 16, label: '2:00pm -\n4:00pm', shaded: true },
  { startHour: 16, endHour: 18, label: '4:00pm -\n6:00pm', shaded: false },
  { startHour: 18, endHour: 20, label: '6:00pm -\n8:00pm', shaded: true },
];

const LATE_NIGHT_BAND: TimeBand = {
  startHour: 20,
  endHour: 22,
  label: '8:00pm -\n10:00pm',
  shaded: false,
};

interface SlotMeetingEntry {
  section: SigaaSection;
  meeting: CourseMeeting;
  displayTitle: string;
  nrcLine: string;
  roomLabel: string;
  categoryStyle: 'regular' | 'electiva' | 'optativa';
  isNonStandardTime: boolean;
  timeNote: string;
}

interface CustomCellMeta {
  kind: 'course';
  entries: SlotMeetingEntry[];
  shaded: boolean;
  isMergedTwoHour: boolean;
}

export function extractProfessorInitials(professor?: string): string {
  const raw = String(professor || '').split('/')[0].trim();
  if (!raw || /por asignar|sin docente|centro de lenguas|upb/i.test(raw)) {
    return '';
  }
  const clean = raw
    .replace(/\b(Ing|Dr|Dra|Mg|Msc|Prof|Esp)\.?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  const stopWords = new Set(['DE', 'DEL', 'LA', 'LAS', 'LOS', 'Y', 'SAN', 'SANTA']);

  if (clean.includes(',')) {
    // Formato oficial Banner 9: "GONZALEZ ARTEAGA, DAVID JESUS" -> "DG"
    const [lastPart, firstPart] = clean.split(',').map((p) => p.trim());
    const firstTokens = (firstPart || '')
      .split(/\s+/)
      .filter((w) => w.length > 0 && !stopWords.has(w.toUpperCase()));
    const lastTokens = (lastPart || '')
      .split(/\s+/)
      .filter((w) => w.length > 0 && !stopWords.has(w.toUpperCase()));
    const f = firstTokens[0]?.[0] || '';
    const l = lastTokens[0]?.[0] || '';
    return `${f}${l}`.toUpperCase();
  }

  // Formato "Nombre Apellido"
  const tokens = clean.split(/\s+/).filter((w) => w.length > 0 && !stopWords.has(w.toUpperCase()));
  if (tokens.length === 0) return '';
  if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
  if (tokens.length >= 4) {
    return `${tokens[0][0]}${tokens[2][0]}`.toUpperCase();
  }
  return `${tokens[0][0]}${tokens[1][0]}`.toUpperCase();
}

function formatSingleProfessor(rawSingle: string): string {
  const raw = rawSingle.trim();
  if (!raw || /por asignar|sin docente/i.test(raw)) return 'Docente por asignar';
  if (raw.includes(',')) {
    const [last, first] = raw.split(',').map((p) => p.trim());
    const combined = `${first} ${last}`.trim();
    return combined
      .toLowerCase()
      .replace(/(^|\s)([a-záéíóúñü])/g, (m) => m.toUpperCase());
  }
  return raw;
}

export function formatProfessorReadable(professor?: string): string {
  const raw = String(professor || '').trim();
  if (!raw || /por asignar|sin docente/i.test(raw)) return 'Docente por asignar';
  return raw
    .split('/')
    .map((part) => formatSingleProfessor(part))
    .join(' / ');
}

function classifyCategoryStyle(section: SigaaSection): 'regular' | 'electiva' | 'optativa' {
  if (section.bucket === 'optativas_civil' || /optativa/i.test(section.title)) {
    return 'optativa';
  }
  if (section.bucket === 'electivas_cbfh' || /electiva/i.test(section.title)) {
    return 'electiva';
  }
  return 'regular';
}

function buildSlotEntry(section: SigaaSection, meeting: CourseMeeting): SlotMeetingEntry {
  const isLab = meeting.componentType === 'lab' && !/\blab\b/i.test(section.title);
  const displayTitle = isLab ? `${section.title} Lab` : section.title;
  const initials = extractProfessorInitials(section.professor);
  const nrcLine = initials ? `NRC ${section.nrcDigits} ${initials}` : `NRC ${section.nrcDigits}`;
  const roomLabel = formatUpbClassroom(meeting.classroom, meeting.building);
  const startM = toMinutes(meeting.startTime);
  const endM = toMinutes(meeting.endTime);
  // Estándar UPB: bloques de 100–120 min iniciando en hora par (06,08,10,12,14,16,18,20)
  const isStandardBlock =
    startM % 120 === 0 && endM - startM >= 90 && endM - startM <= 125;
  return {
    section,
    meeting,
    displayTitle,
    nrcLine,
    roomLabel,
    categoryStyle: classifyCategoryStyle(section),
    isNonStandardTime: !isStandardBlock,
    timeNote: `${meeting.startTime}–${meeting.endTime}`,
  };
}

function getEntriesForHour(
  sections: SigaaSection[],
  day: DayName,
  hourStart: number
): SlotMeetingEntry[] {
  const slotStart = hourStart * 60;
  const slotEnd = (hourStart + 1) * 60;
  const entries: SlotMeetingEntry[] = [];

  for (const sec of sections) {
    for (const m of sec.meetings) {
      if (m.day !== day) continue;
      const mStart = toMinutes(m.startTime);
      const mEnd = toMinutes(m.endTime);
      // Evitar falsos solapes menores a 15 minutos
      const overlap = Math.min(mEnd, slotEnd) - Math.max(mStart, slotStart);
      if (overlap >= 15) {
        entries.push(buildSlotEntry(sec, m));
      }
    }
  }
  return entries;
}

function entriesSignature(entries: SlotMeetingEntry[]): string {
  return entries
    .map((e) => `${e.section.nrcDigits}|${e.meeting.componentType}|${e.roomLabel}`)
    .sort()
    .join(';;');
}

export function buildUpbSchedulePdfDoc(
  scenario: Pick<ScheduleScenario, 'name'>,
  selectedSections: SigaaSection[]
): jsPDF {
  // Tamaño exacto de HORARIO_CIVIL_202610.pdf: A4 horizontal (297mm × 210mm)
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297
  const pageHeight = doc.internal.pageSize.getHeight(); // 210
  const marginX = 8;
  const usableWidth = pageWidth - marginX * 2; // 281mm

  // Detectar si alguna clase pasa de las 8:00pm
  const hasLateNight = selectedSections.some((sec) =>
    sec.meetings.some((m) => toMinutes(m.endTime) > 20 * 60 + 10)
  );
  const bands: TimeBand[] = hasLateNight ? [...BASE_TIME_BANDS, LATE_NIGHT_BAND] : BASE_TIME_BANDS;

  const totalCredits = selectedSections.reduce((acc, s) => acc + (Number(s.credits) || 0), 0);
  const cleanTitle = (scenario.name || 'MI HORARIO').trim().toUpperCase();

  // Metadatos del PDF
  doc.setProperties({
    title: `Horario ${cleanTitle} - Ingenieria Civil UPB Monteria 2027-I`,
    subject: 'Horario Academico 202710 - Facultad de Ingenieria Civil UPB Monteria',
    creator: 'Planificador Horarios Ingenieria Civil UPB Monteria',
  });

  // CABECERA OFICIAL CENTRADA (réplica de HORARIO_CIVIL_202610.pdf)
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`${cleanTitle} — INGENIERÍA CIVIL`, pageWidth / 2, 10.5, { align: 'center' });

  doc.setFontSize(10.5);
  doc.text('202710', pageWidth / 2, 15.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  doc.text('UPB Seccional Montería · Periodo 2027-I', marginX, 15.2, { align: 'left' });
  doc.text(
    `${selectedSections.length} asignatura(s) · ${totalCredits} créditos`,
    pageWidth - marginX,
    15.2,
    { align: 'right' }
  );

  // Anchos de columna exactos: HORA (21mm) + 6 días × (ASIG 32mm + AULA 11.33mm) = 281mm
  const horaColW = 21;
  const dayColW = (usableWidth - horaColW) / 6; // 43.33mm
  const aulaColW = 11.3;
  const asigColW = dayColW - aulaColW; // ~32.03mm

  const columnStyles: Record<number, { cellWidth: number }> = {
    0: { cellWidth: horaColW },
  };
  for (let d = 0; d < 6; d++) {
    columnStyles[1 + d * 2] = { cellWidth: asigColW };
    columnStyles[2 + d * 2] = { cellWidth: aulaColW };
  }

  // Cabecera de 2 filas: HORA + LUNES..SÁBADO / ASIG + AULA
  const head: RowInput[] = [
    [
      {
        content: 'HORA',
        rowSpan: 2,
        styles: {
          halign: 'center',
          valign: 'middle',
          fontStyle: 'bold',
          fontSize: 7.5,
          fillColor: [255, 255, 255],
          textColor: [15, 23, 42],
        },
      },
      ...DAYS.map((d) => ({
        content: d.id.toUpperCase(),
        colSpan: 2,
        styles: {
          halign: 'center' as const,
          valign: 'middle' as const,
          fontStyle: 'bold' as const,
          fontSize: 7.8,
          fillColor: [255, 255, 255] as [number, number, number],
          textColor: [15, 23, 42] as [number, number, number],
        },
      })),
    ],
    DAYS.flatMap(() => [
      {
        content: 'ASIG',
        styles: {
          halign: 'center' as const,
          valign: 'middle' as const,
          fontStyle: 'bold' as const,
          fontSize: 6.6,
          fillColor: [248, 250, 252] as [number, number, number],
          textColor: [30, 41, 59] as [number, number, number],
          cellPadding: 0.9,
        },
      },
      {
        content: 'AULA',
        styles: {
          halign: 'center' as const,
          valign: 'middle' as const,
          fontStyle: 'bold' as const,
          fontSize: 6.6,
          fillColor: [248, 250, 252] as [number, number, number],
          textColor: [30, 41, 59] as [number, number, number],
          cellPadding: 0.9,
        },
      },
    ]),
  ];

  // Altura uniforme exacta por franja de 2 horas para llenar limpiamente 1 página A4 Horizontal
  // Tabla útil: de y=18 a y=188 (170mm), cabecera ~11mm => ~158mm repartidos entre las 7 u 8 franjas
  const bandHeight = Math.floor((158 / bands.length) * 10) / 10; // ~22.5mm para 7 franjas, ~19.7mm para 8
  const subRowMinHeight = Math.floor((bandHeight / 2) * 10) / 10; // ~11.2mm por hora

  // Almacenamiento de metadatos para dibujo vectorial personalizado de celdas ASIG (título + línea divisoria + NRC)
  const cellMetaMap = new Map<string, CustomCellMeta>();
  const body: RowInput[] = [];

  bands.forEach((band) => {
    const fillRgb: [number, number, number] = band.shaded ? [229, 231, 235] : [255, 255, 255];

    const daySlots = DAYS.map((day) => {
      const e1 = getEntriesForHour(selectedSections, day.id, band.startHour);
      const e2 = getEntriesForHour(selectedSections, day.id, band.startHour + 1);
      const sameTwoHour = entriesSignature(e1) === entriesSignature(e2);
      return { day, e1, e2, sameTwoHour };
    });

    const bandHasSplit = daySlots.some((s) => !s.sameTwoHour);
    const row1Idx = body.length;

    if (!bandHasSplit) {
      // Todos los días de esta franja son bloques uniformes de 2h o vacíos -> 1 sola fila con altura exacta bandHeight
      const row: CellInput[] = [
        {
          content: band.label,
          styles: {
            halign: 'center',
            valign: 'middle',
            fontStyle: 'bold',
            fontSize: 7.4,
            fillColor: fillRgb,
            textColor: [15, 23, 42],
            cellPadding: 1.2,
            minCellHeight: bandHeight,
          },
        },
      ];

      daySlots.forEach(({ e1 }, dIdx) => {
        const asigCol = 1 + dIdx * 2;
        if (e1.length === 0) {
          row.push({ content: '', styles: { fillColor: fillRgb, minCellHeight: bandHeight } });
          row.push({ content: '', styles: { fillColor: fillRgb, minCellHeight: bandHeight } });
        } else {
          cellMetaMap.set(`${row1Idx}:${asigCol}`, {
            kind: 'course',
            entries: e1,
            shaded: band.shaded,
            isMergedTwoHour: true,
          });
          row.push({
            content: '',
            styles: { fillColor: fillRgb, minCellHeight: bandHeight, cellPadding: 0.8 },
          });
          row.push({
            content: e1.map((e) => e.roomLabel).join('\n'),
            styles: {
              halign: 'center',
              valign: 'middle',
              fontStyle: 'bold',
              fontSize: e1.length > 1 ? 5.6 : 6.9,
              fillColor: fillRgb,
              textColor: [15, 23, 42],
              cellPadding: 0.8,
              minCellHeight: bandHeight,
            },
          });
        }
      });

      body.push(row);
      return;
    }

    // Al menos 1 día tiene división de 1 hora -> 2 sub-filas de exactamente subRowMinHeight cada una
    const row2Idx = row1Idx + 1;
    const row1: CellInput[] = [
      {
        content: band.label,
        rowSpan: 2,
        styles: {
          halign: 'center',
          valign: 'middle',
          fontStyle: 'bold',
          fontSize: 7.4,
          fillColor: fillRgb,
          textColor: [15, 23, 42],
          cellPadding: 1.2,
          minCellHeight: bandHeight,
        },
      },
    ];
    const row2: CellInput[] = [];

    daySlots.forEach(({ e1, e2, sameTwoHour }, dIdx) => {
      const asigCol = 1 + dIdx * 2;

      if (sameTwoHour) {
        if (e1.length === 0) {
          row1.push({ content: '', rowSpan: 2, styles: { fillColor: fillRgb, minCellHeight: bandHeight } });
          row1.push({ content: '', rowSpan: 2, styles: { fillColor: fillRgb, minCellHeight: bandHeight } });
        } else {
          cellMetaMap.set(`${row1Idx}:${asigCol}`, {
            kind: 'course',
            entries: e1,
            shaded: band.shaded,
            isMergedTwoHour: true,
          });
          row1.push({
            content: '',
            rowSpan: 2,
            styles: { fillColor: fillRgb, minCellHeight: bandHeight, cellPadding: 0.8 },
          });
          row1.push({
            content: e1.map((e) => e.roomLabel).join('\n'),
            rowSpan: 2,
            styles: {
              halign: 'center',
              valign: 'middle',
              fontStyle: 'bold',
              fontSize: e1.length > 1 ? 5.6 : 6.9,
              fillColor: fillRgb,
              textColor: [15, 23, 42],
              cellPadding: 0.8,
              minCellHeight: bandHeight,
            },
          });
        }
      } else {
        // Sub-fila 1 (primera hora de la franja)
        if (e1.length === 0) {
          row1.push({ content: '', styles: { fillColor: fillRgb, minCellHeight: subRowMinHeight } });
          row1.push({ content: '', styles: { fillColor: fillRgb, minCellHeight: subRowMinHeight } });
        } else {
          cellMetaMap.set(`${row1Idx}:${asigCol}`, {
            kind: 'course',
            entries: e1,
            shaded: band.shaded,
            isMergedTwoHour: false,
          });
          row1.push({
            content: '',
            styles: { fillColor: fillRgb, minCellHeight: subRowMinHeight, cellPadding: 0.5 },
          });
          row1.push({
            content: e1.map((e) => e.roomLabel).join('\n'),
            styles: {
              halign: 'center',
              valign: 'middle',
              fontStyle: 'bold',
              fontSize: 6.1,
              fillColor: fillRgb,
              textColor: [15, 23, 42],
              cellPadding: 0.5,
              minCellHeight: subRowMinHeight,
            },
          });
        }

        // Sub-fila 2 (segunda hora de la franja)
        if (e2.length === 0) {
          row2.push({ content: '', styles: { fillColor: fillRgb, minCellHeight: subRowMinHeight } });
          row2.push({ content: '', styles: { fillColor: fillRgb, minCellHeight: subRowMinHeight } });
        } else {
          cellMetaMap.set(`${row2Idx}:${asigCol}`, {
            kind: 'course',
            entries: e2,
            shaded: band.shaded,
            isMergedTwoHour: false,
          });
          row2.push({
            content: '',
            styles: { fillColor: fillRgb, minCellHeight: subRowMinHeight, cellPadding: 0.5 },
          });
          row2.push({
            content: e2.map((e) => e.roomLabel).join('\n'),
            styles: {
              halign: 'center',
              valign: 'middle',
              fontStyle: 'bold',
              fontSize: 6.1,
              fillColor: fillRgb,
              textColor: [15, 23, 42],
              cellPadding: 0.5,
              minCellHeight: subRowMinHeight,
            },
          });
        }
      }
    });

    body.push(row1);
    body.push(row2);
  });

  autoTable(doc, {
    startY: 18,
    margin: { left: marginX, right: marginX, bottom: 14 },
    theme: 'grid',
    head,
    body,
    columnStyles,
    styles: {
      font: 'helvetica',
      lineColor: [51, 65, 85],
      lineWidth: 0.25,
      overflow: 'linebreak',
    },
    headStyles: {
      lineColor: [30, 41, 59],
      lineWidth: 0.3,
    },
    didDrawCell: (data) => {
      if (data.section !== 'body') return;
      const meta = cellMetaMap.get(`${data.row.index}:${data.column.index}`);
      if (!meta || meta.entries.length === 0) return;

      const { x, y, width, height } = data.cell;
      const padX = 1.1;
      const maxTextW = Math.max(8, width - padX * 2);

      // Si hay más de una materia en la misma celda (cruce), apilar limpiamente
      if (meta.entries.length > 1) {
        const sliceH = height / meta.entries.length;
        meta.entries.forEach((entry, idx) => {
          const sy = y + idx * sliceH;
          if (idx > 0) {
            doc.setDrawColor(220, 38, 38);
            doc.setLineWidth(0.2);
            doc.line(x + 0.5, sy, x + width - 0.5, sy);
          }
          doc.setFont('helvetica', 'bolditalic');
          doc.setFontSize(5.4);
          doc.setTextColor(185, 28, 28);
          const shortTitle = doc.splitTextToSize(`[CRUCE] ${entry.displayTitle}`, maxTextW)[0] || entry.displayTitle;
          doc.text(shortTitle, x + width / 2, sy + sliceH * 0.42, { align: 'center' });
          doc.setFontSize(5.2);
          doc.text(entry.nrcLine, x + width / 2, sy + sliceH * 0.82, { align: 'center' });
        });
        return;
      }

      const entry = meta.entries[0];
      const isTwoHour = meta.isMergedTwoHour;

      // Color oficial UPB: Morado = Electiva, Rojo negrita = Optativa, Negro = Regular
      const setTitleStyle = () => {
        if (entry.categoryStyle === 'optativa') {
          doc.setTextColor(220, 38, 38);
          doc.setFont('helvetica', 'bolditalic');
        } else if (entry.categoryStyle === 'electiva') {
          doc.setTextColor(107, 33, 168);
          doc.setFont('helvetica', 'italic');
        } else {
          doc.setTextColor(15, 23, 42);
          doc.setFont('helvetica', 'italic');
        }
      };

      const footerBandH = isTwoHour ? 4.8 : 3.5;
      const dividerY = y + height - footerBandH;
      const titleAreaH = Math.max(4, dividerY - y);

      // Título de la materia (centrado en la zona superior, con ajuste automático de tamaño)
      setTitleStyle();
      let titleSize = isTwoHour ? 7.1 : 5.7;
      doc.setFontSize(titleSize);
      let lines: string[] = doc.splitTextToSize(entry.displayTitle, maxTextW);
      if (lines.length > (isTwoHour ? 3 : 2)) {
        titleSize = isTwoHour ? 6.1 : 5.1;
        doc.setFontSize(titleSize);
        lines = doc.splitTextToSize(entry.displayTitle, maxTextW).slice(0, isTwoHour ? 3 : 2);
      }

      const lineH = titleSize * 0.42;
      const showTimeSub = entry.isNonStandardTime && isTwoHour && lines.length <= 2;
      const totalBlockH = lines.length * lineH + (showTimeSub ? 2.6 : 0);
      let textY = y + (titleAreaH - totalBlockH) / 2 + lineH * 0.78;

      for (const ln of lines) {
        doc.text(ln, x + width / 2, textY, { align: 'center' });
        textY += lineH;
      }

      if (showTimeSub) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.4);
        doc.setTextColor(71, 85, 105);
        doc.text(entry.timeNote, x + width / 2, textY + 0.3, { align: 'center' });
      }

      // Línea divisoria interna (firma visual exacta del PDF de la Facultad)
      doc.setDrawColor(100, 116, 139);
      doc.setLineWidth(0.18);
      doc.line(x + 0.4, dividerY, x + width - 0.4, dividerY);

      // Franja inferior: NRC + Iniciales Docente (negrita cursiva)
      if (entry.categoryStyle === 'optativa') {
        doc.setTextColor(220, 38, 38);
      } else if (entry.categoryStyle === 'electiva') {
        doc.setTextColor(107, 33, 168);
      } else {
        doc.setTextColor(15, 23, 42);
      }
      doc.setFont('helvetica', 'bolditalic');
      doc.setFontSize(isTwoHour ? 6.7 : 5.4);
      doc.text(entry.nrcLine, x + width / 2, dividerY + footerBandH * 0.68, { align: 'center' });
    },
  });

  // PIE DE PÁGINA COMPACTO: Convenciones de color + equivalencia de iniciales de docentes + materias sin franja fija
  const finalY = Math.min(pageHeight - 13, ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 184) + 3.2);

  // Materias sin franja fija (ej. Trabajo de Grado / Virtual asíncrono)
  const unscheduled = selectedSections.filter((s) => s.meetings.length === 0);

  // Leyenda de docentes
  const profLegendMap = new Map<string, string>();
  for (const s of selectedSections) {
    const ini = extractProfessorInitials(s.professor);
    if (ini && !profLegendMap.has(ini)) {
      profLegendMap.set(ini, formatProfessorReadable(s.professor));
    }
  }
  const profLegend = Array.from(profLegendMap.entries())
    .map(([ini, full]) => `${ini}: ${full}`)
    .join('  ·  ');

  doc.setFontSize(6.4);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);

  const legendParts: string[] = [];
  if (profLegend) legendParts.push(`Docentes: ${profLegend}`);
  if (unscheduled.length > 0) {
    legendParts.push(
      `Sin franja fija: ${unscheduled.map((u) => `${u.title} (NRC ${u.nrcDigits})`).join(', ')}`
    );
  }

  let footerY = finalY;
  if (legendParts.length > 0) {
    const footerLines = doc.splitTextToSize(legendParts.join('   |   '), usableWidth).slice(0, 2);
    doc.text(footerLines, marginX, footerY);
    footerY += footerLines.length * 3.1;
  }

  // Línea de convenciones + pie institucional discreto
  const bottomY = Math.min(pageHeight - 4.2, Math.max(footerY + 1.5, pageHeight - 5.2));
  doc.setFontSize(6.2);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Convenciones:', marginX, bottomY);
  doc.setFont('helvetica', 'normal');
  doc.text('Negro: Pensum / Básica', marginX + 18, bottomY);
  doc.setTextColor(107, 33, 168);
  doc.text('·  Morado: Electiva / CBFH', marginX + 46, bottomY);
  doc.setTextColor(220, 38, 38);
  doc.text('·  Rojo: Optativa Civil', marginX + 78, bottomY);

  doc.setTextColor(100, 116, 139);
  doc.text(
    'Generado con Planificador Horarios Ing. Civil UPB · Oferta SIGAA 2027-I',
    pageWidth - marginX,
    bottomY,
    { align: 'right' }
  );

  return doc;
}

export function exportUpbSchedulePdf(
  scenario: Pick<ScheduleScenario, 'name'>,
  selectedSections: SigaaSection[]
): string {
  const doc = buildUpbSchedulePdfDoc(scenario, selectedSections);
  const safeName = (scenario.name || 'Mi_Horario')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const fileName = `Horario_UPB_Civil_2027-I_${safeName || 'Plan'}.pdf`;
  doc.save(fileName);
  return fileName;
}
