import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Dumbbell,
  GraduationCap,
  Laptop,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import type { DeviceMode, StudentPreferences } from '../lib/studentPrefs';

interface StudentOnboardingModalProps {
  open: boolean;
  initialPrefs: StudentPreferences;
  isFirstTime: boolean;
  gymMonthlyCop: number;
  onSave: (next: StudentPreferences) => void;
  onClose: () => void;
}

export default function StudentOnboardingModal({
  open,
  initialPrefs,
  isFirstTime,
  gymMonthlyCop,
  onSave,
  onClose,
}: StudentOnboardingModalProps) {
  const [deviceMode, setDeviceMode] = useState<DeviceMode>(initialPrefs.deviceMode);
  const [usesUpbGym, setUsesUpbGym] = useState<boolean>(initialPrefs.usesUpbGym);
  const [gymMonthsInput, setGymMonthsInput] = useState<string>(
    initialPrefs.gymMonths ? String(initialPrefs.gymMonths) : ''
  );
  const [isSmallScreen, setIsSmallScreen] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    const small = typeof window !== 'undefined' && window.innerWidth < 768;
    setIsSmallScreen(small);
    setDeviceMode(initialPrefs.onboardingDone ? initialPrefs.deviceMode : small ? 'mobile' : 'desktop');
    setUsesUpbGym(initialPrefs.usesUpbGym);
    setGymMonthsInput(initialPrefs.gymMonths ? String(initialPrefs.gymMonths) : '');
  }, [open, initialPrefs]);

  if (!open) return null;

  const parsedMonths = (() => {
    const n = Number(gymMonthsInput);
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.min(12, Math.max(1, Math.round(n)));
  })();

  const handleConfirm = () => {
    onSave({
      onboardingDone: true,
      deviceMode,
      usesUpbGym,
      gymMonths: usesUpbGym ? parsedMonths : null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={() => {
        if (!isFirstTime) onClose();
      }}
    >
      <div
        className="w-full max-w-xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black tracking-tight">
                {isFirstTime ? '¡Bienvenido! Configura tu vista en 10 segundos' : 'Preferencias de Vista y Gimnasio UPB'}
              </h2>
              <p className="text-[11px] text-white/90">
                Planificador 2027-I · Ingeniería Civil UPB Montería
              </p>
            </div>
          </div>
          {!isFirstTime && (
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer p-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition-colors"
              title="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-5 overflow-y-auto">
          {/* PREGUNTA 1: COMPUTADOR VS TELÉFONO */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <label className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                1. ¿Desde qué dispositivo estás entrando?
              </label>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                Recomendado: Computador
              </span>
            </div>

            {isSmallScreen && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  Detectamos que estás en <strong>teléfono</strong>. Lo más recomendable es usar <strong>computador</strong> para armar y comparar tu horario con toda la pantalla, pero si prefieres seguir aquí activa el <strong>Modo Teléfono</strong> para verlo súper cómodo.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDeviceMode('desktop')}
                className={`cursor-pointer text-left p-3.5 rounded-2xl border-2 transition-all flex flex-col gap-1.5 ${
                  deviceMode === 'desktop'
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/35 shadow-xs'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 hover:border-emerald-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                    <Laptop className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Computador
                  </span>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                    Recomendado
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                  Malla completa del Pensum 2019 + catálogo y matriz semanal lado a lado. Ideal para armar el horario con precisión.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setDeviceMode('mobile')}
                className={`cursor-pointer text-left p-3.5 rounded-2xl border-2 transition-all flex flex-col gap-1.5 ${
                  deviceMode === 'mobile'
                    ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/35 shadow-xs'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 hover:border-sky-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                    <Smartphone className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    Teléfono
                  </span>
                  {deviceMode === 'mobile' && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sky-600 text-white inline-flex items-center gap-0.5">
                      <Check className="w-3 h-3" /> Activo
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                  Pensum en tarjetas grandes por semestre y horario en vista por día + descarga PDF directa sin tablas aplastadas.
                </p>
              </button>
            </div>
          </div>

          {/* PREGUNTA 2: GIMNASIO UPB CONDICIONAL */}
          <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-orange-500 shrink-0" />
              <label className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                2. ¿Vas a entrenar en el Gimnasio de la UPB?
              </label>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              Solo si vas al gimnasio del campus habilitamos los horarios oficiales, las ventanas libres para fijar tu entreno y el estimado de mensualidad. (Tu sección de <strong>Mis Actividades</strong> siempre estará disponible).
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setUsesUpbGym(false)}
                className={`cursor-pointer p-3 rounded-2xl border-2 text-left transition-all ${
                  !usesUpbGym
                    ? 'border-slate-800 dark:border-emerald-500 bg-slate-100 dark:bg-slate-800 font-bold'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 hover:border-slate-300'
                }`}
              >
                <div className="text-xs font-black text-slate-900 dark:text-white">No voy al Gym UPB</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Interfaz limpia sin botones de gimnasio
                </div>
              </button>

              <button
                type="button"
                onClick={() => setUsesUpbGym(true)}
                className={`cursor-pointer p-3 rounded-2xl border-2 text-left transition-all ${
                  usesUpbGym
                    ? 'border-orange-500 bg-orange-50/80 dark:bg-orange-950/35 font-bold'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 hover:border-orange-300'
                }`}
              >
                <div className="text-xs font-black text-slate-900 dark:text-white">Sí, voy al Gym UPB</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Habilitar horarios, ventanas y costo
                </div>
              </button>
            </div>

            {usesUpbGym && (
              <div className="p-3 rounded-2xl bg-orange-50/70 dark:bg-orange-950/25 border border-orange-200 dark:border-orange-800/60 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-orange-900 dark:text-orange-200">
                    ¿Cuántos meses planeas pagar en el semestre? (opcional)
                  </span>
                  <span className="text-[10px] font-mono text-orange-700 dark:text-orange-300">
                    Ref. ~${gymMonthlyCop.toLocaleString('es-CO')}/mes
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[1, 2, 3, 4, 5, 6].map((m) => {
                    const active = parsedMonths === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setGymMonthsInput(String(m))}
                        className={`cursor-pointer px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                          active
                            ? 'bg-orange-600 text-white border-orange-600'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-orange-200 dark:border-orange-800/70 hover:border-orange-400'
                        }`}
                      >
                        {m} {m === 1 ? 'mes' : 'meses'}
                      </button>
                    );
                  })}
                  <input
                    type="number"
                    min={1}
                    max={12}
                    placeholder="Otro"
                    value={gymMonthsInput}
                    onChange={(e) => setGymMonthsInput(e.target.value)}
                    className="w-20 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-orange-300 dark:border-orange-800 text-xs font-mono font-bold outline-none focus:border-orange-500"
                  />
                </div>
                {parsedMonths && (
                  <p className="text-[10px] text-orange-800 dark:text-orange-300 font-semibold">
                    Estimado referencial de gimnasio: {parsedMonths} {parsedMonths === 1 ? 'mes' : 'meses'} × ${gymMonthlyCop.toLocaleString('es-CO')} ={' '}
                    <span className="font-mono font-black">${(parsedMonths * gymMonthlyCop).toLocaleString('es-CO')}</span> (editable luego en Estimar Costo).
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="text-[10px] text-slate-500 dark:text-slate-400">
            Puedes cambiar entre PC/Teléfono o Gym UPB cuando quieras desde la barra superior.
          </span>
          <button
            type="button"
            onClick={handleConfirm}
            className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-colors"
          >
            <span>{isFirstTime ? 'Empezar ahora' : 'Guardar preferencias'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
