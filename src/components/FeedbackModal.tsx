import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, MessageSquareHeart, Send, Star, X } from 'lucide-react';

// Endpoint público de Google Forms vinculado al Google Sheet en Drive (0% uso de Firestore)
export const FEEDBACK_FORM_CONFIG = {
  formResponseUrl:
    'https://docs.google.com/forms/d/e/1FAIpQLScfyowmN5aTjK7Q6f4Z17FHh5otnCORyeJM6Xuw4mNbQpwxGQ/formResponse',
  entries: {
    rating: 'entry.700947748',
    semester: 'entry.1113646082',
    category: 'entry.951106125',
    author: 'entry.1558790351',
    comment: 'entry.1580658859',
  },
};

const LOCAL_REVIEWS_KEY = 'upb_civil_2027_my_feedback_v1';

interface LocalReview {
  id: string;
  rating: number;
  semester: string;
  category: string;
  author: string;
  comment: string;
  createdAt: string;
  syncedToDrive: boolean;
}

const CATEGORIES = ['Sugerencia de mejora', 'Me encantó', 'Error de horario / NRC', 'Idea nueva'];
const SEMESTERS = [
  'Semestre 1',
  'Semestre 2',
  'Semestre 3',
  'Semestre 4',
  'Semestre 5',
  'Semestre 6',
  'Semestre 7',
  'Semestre 8',
  'Semestre 9',
  'Otro / Egresado',
];

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
  onSubmittedToast: (msg: string) => void;
}

export default function FeedbackModal({ open, onClose, onSubmittedToast }: FeedbackModalProps) {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [semester, setSemester] = useState<string>('Semestre 5');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [author, setAuthor] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedOk, setSubmittedOk] = useState(false);
  const [myReviews, setMyReviews] = useState<LocalReview[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LOCAL_REVIEWS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalReview[];
        if (Array.isArray(parsed)) setMyReviews(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  if (!open) return null;

  const activeStars = hoverRating || rating;
  const ratingLabels = ['', 'Necesita mejorar', 'Regular', 'Buena', 'Muy buena', '¡Excelente!'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    setSubmitting(true);
    let syncedToDrive = false;

    try {
      const cfg = FEEDBACK_FORM_CONFIG;
      if (cfg.formResponseUrl && cfg.entries.rating && cfg.entries.comment) {
        const formBody = new URLSearchParams();
        formBody.append(cfg.entries.rating, String(rating));
        if (cfg.entries.semester) formBody.append(cfg.entries.semester, semester);
        if (cfg.entries.category) formBody.append(cfg.entries.category, category);
        if (cfg.entries.author) formBody.append(cfg.entries.author, author.trim() || 'Anónimo');
        formBody.append(cfg.entries.comment, comment.trim());

        await fetch(cfg.formResponseUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: formBody.toString(),
        });
        syncedToDrive = true;
      }
    } catch {
      syncedToDrive = false;
    } finally {
      const item: LocalReview = {
        id: `fb-${Date.now()}`,
        rating,
        semester,
        category,
        author: author.trim() || 'Anónimo',
        comment: comment.trim(),
        createdAt: new Date().toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' }),
        syncedToDrive,
      };
      const next = [item, ...myReviews].slice(0, 10);
      setMyReviews(next);
      try {
        window.localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      setSubmitting(false);
      setSubmittedOk(true);
      setComment('');
      onSubmittedToast(
        syncedToDrive
          ? '¡Gracias! Tu calificación y comentario se guardaron en Google Drive.'
          : 'Comentario guardado localmente (pendiente de conectar enlace de Google Drive).'
      );
      window.setTimeout(() => {
        setSubmittedOk(false);
      }, 3200);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
              <MessageSquareHeart className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black tracking-tight">Tu opinión mejora esta página</h3>
              <p className="text-[11px] text-emerald-50">
                Califica con estrellas y deja ideas, mejoras o reportes de NRC
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer p-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition-colors"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {submittedOk ? (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h4 className="text-base font-black text-slate-900 dark:text-white">¡Gracias por tu comentario!</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Tu reseña ({rating} ★) fue registrada correctamente para seguir mejorando el planificador de Ingeniería Civil UPB.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Selector de Estrellas */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  ¿Qué tal te pareció la página?
                </span>
                <div className="flex items-center justify-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      onMouseEnter={() => setHoverRating(n)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="cursor-pointer p-1 transition-transform hover:scale-115"
                      title={`${n} estrella(s)`}
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          n <= activeStars
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400 block">
                  {activeStars} / 5 — {ratingLabels[activeStars]}
                </span>
              </div>

              {/* Categoría */}
              <div>
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1.5">
                  Tipo de comentario
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`cursor-pointer px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                        category === cat
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Semestre + Nombre opcional */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    Tu semestre
                  </span>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-emerald-500"
                  >
                    {SEMESTERS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    Nombre o apodo (opcional)
                  </span>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Anónimo"
                    maxLength={60}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-emerald-500"
                  />
                </label>
              </div>

              {/* Comentario */}
              <label className="block">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  Comentario o sugerencia *
                </span>
                <textarea
                  required
                  rows={3}
                  maxLength={1000}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Cuéntanos qué te gustó, qué materia faltó o qué mejora te gustaría ver..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-emerald-500 resize-none"
                />
              </label>

              <button
                type="submit"
                disabled={submitting || !comment.trim()}
                className="cursor-pointer w-full py-2.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white shadow-xs inline-flex items-center justify-center gap-2 transition-colors"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>{submitting ? 'Enviando...' : 'Enviar calificación y comentario'}</span>
              </button>
            </form>
          )}

          {/* Historial propio de envíos */}
          {myReviews.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Tus envíos recientes ({myReviews.length})
              </span>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {myReviews.map((r) => (
                  <div
                    key={r.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 text-[11px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-amber-600 dark:text-amber-400">
                        {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)} · {r.category}
                      </span>
                      <span className="text-[10px] text-slate-400">{r.createdAt}</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 mt-0.5">{r.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
