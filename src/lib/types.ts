export type DayName = 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' | 'Sábado';

export type CatalogBucket =
  | 'pensum_civil'
  | 'optativas_civil'
  | 'electivas_cbfh'
  | 'formacion_continua'
  | 'otras_facultades';

export interface CourseMeeting {
  day: DayName;
  startTime: string;
  endTime: string;
  classroom: string;
  building: string;
  componentType: 'regular' | 'lab';
}

export interface SigaaSection {
  term: string;
  nrc: string;
  nrcDigits: string;
  code: string;
  subject: string;
  subjectName: string;
  subjectCourse: string;
  title: string;
  credits: number;
  professor: string;
  scheduleType: string;
  seatsAvailable: number;
  maximumEnrollment: number;
  attrCodes: string[];
  isCivilAllocated: boolean;
  bucket: CatalogBucket;
  semester: number | null;
  cycle: string;
  prereqs: string[];
  meetings: CourseMeeting[];
}

export interface SigaaCatalogPayload {
  generatedAt: string;
  campus: string;
  terms: string[];
  totalSections: number;
  sections: SigaaSection[];
}

export interface CourseGroup {
  groupKey: string;
  code: string;
  title: string;
  credits: number;
  bucket: CatalogBucket;
  semester: number | null;
  cycle: string;
  prereqs: string[];
  sections: SigaaSection[];
}

export interface CustomActivityBlock {
  id: string;
  label: string;
  days: DayName[];
  startTime: string;
  durationMin: number;
  enabled: boolean;
}

export interface ScheduleScenario {
  id: string;
  name: string;
  nrcs: string[];
  confirmedGymByDay: Record<string, string>;
  updatedAt: string;
}

export interface GymShiftBlock {
  days: DayName[];
  startTime: string;
  endTime: string;
  label: string;
}
