export type DeviceMode = 'desktop' | 'mobile';

export interface StudentPreferences {
  onboardingDone: boolean;
  deviceMode: DeviceMode;
  usesUpbGym: boolean;
  gymMonths: number | null;
}

export const PREFS_STORAGE_KEY = 'upb_civil_2027_prefs_v1';

export function detectDefaultDeviceMode(): DeviceMode {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 'mobile';
  }
  return 'desktop';
}

export function createDefaultPreferences(): StudentPreferences {
  return {
    onboardingDone: false,
    deviceMode: detectDefaultDeviceMode(),
    usesUpbGym: false,
    gymMonths: null,
  };
}

export function loadStudentPreferences(): StudentPreferences {
  const defaults = createDefaultPreferences();
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StudentPreferences>;
    const validMonths =
      typeof parsed.gymMonths === 'number' && Number.isFinite(parsed.gymMonths) && parsed.gymMonths >= 1
        ? Math.min(12, Math.round(parsed.gymMonths))
        : null;
    return {
      onboardingDone: Boolean(parsed.onboardingDone),
      deviceMode: parsed.deviceMode === 'mobile' || parsed.deviceMode === 'desktop' ? parsed.deviceMode : defaults.deviceMode,
      usesUpbGym: Boolean(parsed.usesUpbGym),
      gymMonths: validMonths,
    };
  } catch {
    return defaults;
  }
}

export function saveStudentPreferences(prefs: StudentPreferences): void {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}
