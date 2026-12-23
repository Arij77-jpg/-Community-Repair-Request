import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowBigUp,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  HandHeart,
  ImagePlus,
  MapPin,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { CategorySlug, NewIssueDraft, Priority, RepairIssue } from '../types';
import {
  CATEGORIES,
  NEIGHBORHOOD_STREETS,
  PRIORITY_META,
  SAMPLE_PHOTOS,
} from '../data/mockData';
import { CategoryIcon } from './CategoryIcon';

interface ReportDrawerProps {
  open: boolean;
  existingIssues: RepairIssue[];
  onClose: () => void;
  onSubmit: (draft: NewIssueDraft) => Promise<{ trackingCode: string }>;
  onBoostExisting: (issueId: string) => void;
}

const INITIAL_DRAFT: NewIssueDraft = {
  categorySlug: 'roads',
  title: '',
  description: '',
  location: '',
  priority: 'HIGH',
  imageUrl: '',
  reporterName: '',
  reporterContact: '',
  mapX: 52,
  mapY: 48,
  isCommunityFix: false,
  volunteerEventDate: 'Sat, Jan 2 · 10:00 AM',
};

export function ReportDrawer({
  open,
  existingIssues,
  onClose,
  onSubmit,
  onBoostExisting,
}: ReportDrawerProps) {
  const [draft, setDraft] = useState<NewIssueDraft>(INITIAL_DRAFT);
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [dismissedDupId, setDismissedDupId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  /** Smart Anti-Duplicate detection matching category, street, or keywords */
  const possibleDuplicate = useMemo(() => {
    const loc = draft.location.trim().toLowerCase();
    const title = draft.title.trim().toLowerCase();
    const openIssues = existingIssues.filter((i) => i.displayStatus !== 'Fixed');

    const match = openIssues.find((issue) => {
      if (issue.id === dismissedDupId) return false;
      const locMatch =
        loc.length >= 3 &&
        (issue.location.toLowerCase().includes(loc) ||
          loc.includes(issue.location.toLowerCase().split(',')[0]));
      const wordMatch =
        title.length >= 4 &&
        title
          .split(/\s+/)
          .some((w) => w.length >= 4 && issue.title.toLowerCase().includes(w));
      const catNearby =
        issue.categorySlug === draft.categorySlug &&
        Math.hypot(issue.mapX - draft.mapX, issue.mapY - draft.mapY) < 22 &&
        (loc.length >= 2 || title.length >= 2);
      return locMatch || wordMatch || catNearby;
    });

    return match || null;
  }, [draft.categorySlug, draft.location, draft.title, draft.mapX, draft.mapY, existingIssues, dismissedDupId]);

  const handleCloseAndReset = () => {
    onClose();
    window.setTimeout(() => {
      setSubmittedCode(null);
      setErrors({});
      setDraft(INITIAL_DRAFT);
      setCopied(false);
      setDismissedDupId(null);
    }, 250);
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, image: 'Please upload a PNG, JPG, or WebP photo.' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image: 'Image must be smaller than 5 MB.' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setDraft((prev) => ({ ...prev, imageUrl: String(reader.result) }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next.image;
        return next;
      });
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleMiniMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(10, Math.min(90, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    setDraft((prev) => ({
      ...prev,
      mapX: x,
      mapY: y,
      location: prev.location || `Pinned spot (${x}%, ${y}%) · Central District`,
    }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!draft.title.trim()) next.title = 'Give the problem a short, clear title.';
    if (draft.title.trim().length > 120) next.title = 'Keep the title under 120 characters.';
    if (!draft.description.trim())
      next.description = 'Add a quick detail so the crew knows what to bring.';
    if (!draft.location.trim()) next.location = 'Tell us where the issue is or drop a pin.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const result = await onSubmit({
        ...draft,
        imageUrl: draft.imageUrl || SAMPLE_PHOTOS[draft.categorySlug],
      });
      setSubmittedCode(result.trackingCode);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!submittedCode) return;
    await navigator.clipboard.writeText(submittedCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={handleCloseAndReset}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
          />

          <motion.div
            initial={{ x: '100%', opacity: 0.9 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl shadow-slate-900/20"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                  {submittedCode ? 'Request Submitted!' : 'Submit a Repair Request'}
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  {submittedCode
                    ? 'Save your ticket code to track live crew updates.'
                    : 'Smart duplicate check keeps the neighborhood queue clean.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseAndReset}
                aria-label="Close drawer"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <AnimatePresence mode="wait">
                {submittedCode ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                    className="flex h-full flex-col items-center justify-center py-8 text-center"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 18, delay: 0.08 }}
                      className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-600 shadow-lg shadow-emerald-500/20"
                    >
                      <CheckCircle2 className="h-9 w-9" />
                    </motion.div>

                    <h3 className="mt-5 font-display text-2xl font-extrabold text-slate-900">
                      +30 Civic Points Earned!
                    </h3>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
                      Your repair report is live on the feed and map so neighbors can
                      confirm it with &ldquo;Me Too&rdquo;.
                    </p>

                    <div className="mt-6 w-full max-w-sm rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                        Your Tracking Code
                      </span>
                      <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
                        <code className="font-mono text-lg font-bold tracking-wider text-slate-900">
                          {submittedCode}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyCode}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-600"
                        >
                          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copied ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCloseAndReset}
                      className="mt-6 cursor-pointer rounded-2xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-600/25 transition-colors hover:bg-blue-700"
                    >
                      Back to Neighborhood Feed
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    id="report-form"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    onSubmit={handleSubmit}
                    className="space-y-5"
                  >
                    {/* Smart Anti-Duplicate Alert Banner */}
                    <AnimatePresence>
                      {possibleDuplicate && (
                        <motion.div
                          initial={{ opacity: 0, y: -8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -8, scale: 0.98 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                          className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50/70 p-3.5 shadow-sm"
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                              <AlertCircle className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-extrabold text-amber-950">
                                Similar issue reported ~120m away
                              </p>
                              <p className="mt-0.5 truncate text-xs font-semibold text-amber-900">
                                &ldquo;{possibleDuplicate.title}&rdquo;
                              </p>
                              <p className="mt-0.5 text-[11px] text-amber-800/80">
                                Tap &ldquo;Me Too&rdquo; to boost its priority instead of filing a duplicate!
                              </p>
                              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onBoostExisting(possibleDuplicate.id);
                                    handleCloseAndReset();
                                  }}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-amber-700"
                                >
                                  <ArrowBigUp className="h-3.5 w-3.5 fill-white" />
                                  Me Too · Boost ({possibleDuplicate.upvotes})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDismissedDupId(possibleDuplicate.id)}
                                  className="cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100/80"
                                >
                                  Mine is different
                                </button>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* 1. Drag-and-drop Photo Upload */}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                          Photo Evidence
                        </label>
                        {!draft.imageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                imageUrl: SAMPLE_PHOTOS[prev.categorySlug],
                              }))
                            }
                            className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700"
                          >
                            <Sparkles className="h-3 w-3" />
                            Use sample photo
                          </button>
                        )}
                      </div>

                      {draft.imageUrl ? (
                        <div className="group relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                          <img
                            src={draft.imageUrl}
                            alt="Upload preview"
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-slate-900/70 to-transparent p-3">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                              <Camera className="h-3.5 w-3.5" />
                              Photo ready
                            </span>
                            <button
                              type="button"
                              onClick={() => setDraft((prev) => ({ ...prev, imageUrl: '' }))}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/90 px-2.5 py-1 text-xs font-semibold text-rose-600 backdrop-blur-sm hover:bg-white"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragging(true);
                          }}
                          onDragLeave={() => setIsDragging(false)}
                          onDrop={handleDrop}
                          onClick={() => fileInputRef.current?.click()}
                          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center transition-all ${
                            isDragging
                              ? 'border-blue-500 bg-blue-50/70'
                              : 'border-slate-200 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/40'
                          }`}
                        >
                          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-xs ring-1 ring-slate-200/80">
                            <ImagePlus className="h-5 w-5" />
                          </div>
                          <p className="mt-2 text-xs font-semibold text-slate-800">
                            Drag & drop a photo, or{' '}
                            <span className="text-blue-600 underline decoration-blue-300 underline-offset-2">
                              browse
                            </span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            PNG, JPG or WebP · Max 5 MB
                          </p>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) processFile(file);
                            }}
                            className="hidden"
                          />
                        </div>
                      )}
                      {errors.image && (
                        <p className="mt-1 text-xs font-medium text-rose-600">{errors.image}</p>
                      )}
                    </div>

                    {/* 2. Category Selector Chips */}
                    <div>
                      <label className="mb-2 block text-xs font-bold tracking-wide text-slate-700 uppercase">
                        Category
                      </label>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {CATEGORIES.map((cat) => {
                          const selected = draft.categorySlug === cat.slug;
                          return (
                            <motion.button
                              key={cat.slug}
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  categorySlug: cat.slug as CategorySlug,
                                }))
                              }
                              className={`flex cursor-pointer items-center gap-2 rounded-2xl border px-3 py-2 text-left text-xs font-semibold transition-all ${
                                selected
                                  ? 'border-blue-600 bg-blue-50/80 text-blue-800 ring-2 ring-blue-500/15'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              <span
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                                style={{
                                  backgroundColor: `${cat.color}18`,
                                  color: cat.color,
                                }}
                              >
                                <CategoryIcon slug={cat.slug} className="h-3.5 w-3.5" />
                              </span>
                              <span className="truncate">{cat.shortName}</span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 3. Issue Title & Details */}
                    <div className="space-y-3">
                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <label
                            htmlFor="issue-title"
                            className="text-xs font-bold tracking-wide text-slate-700 uppercase"
                          >
                            Short Title
                          </label>
                          <span className="text-[11px] font-medium text-slate-400">
                            {draft.title.length}/120
                          </span>
                        </div>
                        <input
                          id="issue-title"
                          type="text"
                          value={draft.title}
                          maxLength={120}
                          onChange={(e) => {
                            setDraft((prev) => ({ ...prev, title: e.target.value }));
                            if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
                          }}
                          placeholder="e.g., Pothole near bakery or Park bench cleanup"
                          className={`w-full rounded-xl border bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none ${
                            errors.title
                              ? 'border-rose-400 focus:border-rose-500'
                              : 'border-slate-200 focus:border-blue-500'
                          }`}
                        />
                        {errors.title && (
                          <p className="mt-1 text-xs font-medium text-rose-600">{errors.title}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="issue-desc"
                          className="mb-1 block text-xs font-bold tracking-wide text-slate-700 uppercase"
                        >
                          Details
                        </label>
                        <textarea
                          id="issue-desc"
                          rows={2}
                          value={draft.description}
                          onChange={(e) => {
                            setDraft((prev) => ({ ...prev, description: e.target.value }));
                            if (errors.description)
                              setErrors((prev) => ({ ...prev, description: '' }));
                          }}
                          placeholder="Describe the hazard or what tools volunteers should bring..."
                          className={`w-full resize-none rounded-xl border bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none ${
                            errors.description
                              ? 'border-rose-400 focus:border-rose-500'
                              : 'border-slate-200 focus:border-blue-500'
                          }`}
                        />
                        {errors.description && (
                          <p className="mt-1 text-xs font-medium text-rose-600">
                            {errors.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* 4. Location Pin Input + Mini-Map */}
                    <div>
                      <label
                        htmlFor="issue-location"
                        className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase"
                      >
                        Location &amp; Map Pin
                      </label>
                      <div className="relative">
                        <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-blue-600" />
                        <input
                          id="issue-location"
                          type="text"
                          value={draft.location}
                          onChange={(e) => {
                            setDraft((prev) => ({ ...prev, location: e.target.value }));
                            if (errors.location) setErrors((prev) => ({ ...prev, location: '' }));
                          }}
                          placeholder="Street address, corner, or landmark"
                          className={`w-full rounded-xl border bg-slate-50/60 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none ${
                            errors.location
                              ? 'border-rose-400 focus:border-rose-500'
                              : 'border-slate-200 focus:border-blue-500'
                          }`}
                        />
                      </div>
                      {errors.location && (
                        <p className="mt-1 text-xs font-medium text-rose-600">{errors.location}</p>
                      )}

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {NEIGHBORHOOD_STREETS.slice(0, 3).map((st) => (
                          <button
                            key={st.label}
                            type="button"
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                location: st.label,
                                mapX: st.mapX,
                                mapY: st.mapY,
                              }))
                            }
                            className="cursor-pointer rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            {st.label.split(',')[0]}
                          </button>
                        ))}
                      </div>

                      <div
                        onClick={handleMiniMapClick}
                        title="Click anywhere to drop the issue pin"
                        className="relative mt-2.5 h-24 w-full cursor-crosshair overflow-hidden rounded-2xl border border-slate-200 bg-[#EEF3F8]"
                      >
                        <svg viewBox="0 0 400 140" className="h-full w-full" preserveAspectRatio="none">
                          <rect x="20" y="14" width="84" height="44" rx="8" fill="#FFFFFF" />
                          <rect x="122" y="14" width="110" height="44" rx="8" fill="#FFFFFF" />
                          <rect x="252" y="14" width="128" height="44" rx="8" fill="#D1FAE5" />
                          <rect x="20" y="76" width="102" height="48" rx="8" fill="#DCFCE7" />
                          <rect x="140" y="76" width="118" height="48" rx="8" fill="#FFFFFF" />
                          <rect x="276" y="76" width="104" height="48" rx="8" fill="#FFFFFF" />
                          <path d="M0 67 H400" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="5 5" />
                          <path d="M131 0 V140" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="5 5" />
                          <path d="M266 0 V140" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="5 5" />
                        </svg>
                        <motion.div
                          animate={{ left: `${draft.mapX}%`, top: `${draft.mapY}%` }}
                          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
                        >
                          <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-md">
                            <MapPin className="h-3.5 w-3.5" />
                          </div>
                        </motion.div>
                      </div>
                    </div>

                    {/* 5. Community Fix Volunteer Event Toggle */}
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          isCommunityFix: !prev.isCommunityFix,
                        }))
                      }
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all ${
                        draft.isCommunityFix
                          ? 'border-teal-400 bg-teal-50/80 ring-2 ring-teal-500/15'
                          : 'border-slate-200 bg-slate-50/60 hover:border-teal-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                            draft.isCommunityFix
                              ? 'bg-teal-600 text-white'
                              : 'bg-white text-teal-600 ring-1 ring-slate-200'
                          }`}
                        >
                          <HandHeart className="h-4.5 w-4.5" />
                        </span>
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            Host as a Community Fix event
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Let neighbors click &ldquo;Join &amp; Help&rdquo; for a weekend cleanup
                          </p>
                        </div>
                      </div>
                      <span
                        className={`h-5 w-9 rounded-full p-0.5 transition-colors ${
                          draft.isCommunityFix ? 'bg-teal-600' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                            draft.isCommunityFix ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </button>

                    {/* 6. Urgency Level Selector */}
                    <div>
                      <label className="mb-2 block text-xs font-bold tracking-wide text-slate-700 uppercase">
                        Urgency Level
                      </label>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {(['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as Priority[]).map((level) => {
                          const meta = PRIORITY_META[level];
                          const active = draft.priority === level;
                          return (
                            <motion.button
                              key={level}
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              onClick={() => setDraft((prev) => ({ ...prev, priority: level }))}
                              className={`flex cursor-pointer flex-col items-start rounded-2xl border p-2.5 text-left transition-all ${
                                active
                                  ? level === 'URGENT'
                                    ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-500/20'
                                    : level === 'HIGH'
                                      ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-500/20'
                                      : 'border-blue-500 bg-blue-50 ring-2 ring-blue-500/20'
                                  : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                                <span className="text-xs font-bold text-slate-900">
                                  {meta.label}
                                </span>
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 7. Optional Reporter Details */}
                    <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-100 bg-slate-50/75 p-3.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="reporter-name"
                          className="mb-1 block text-[11px] font-semibold text-slate-600"
                        >
                          Your Name <span className="text-slate-400">(optional)</span>
                        </label>
                        <input
                          id="reporter-name"
                          type="text"
                          value={draft.reporterName}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, reporterName: e.target.value }))
                          }
                          placeholder="Anonymous neighbor"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="reporter-contact"
                          className="mb-1 block text-[11px] font-semibold text-slate-600"
                        >
                          Phone / Email <span className="text-slate-400">(private)</span>
                        </label>
                        <input
                          id="reporter-contact"
                          type="text"
                          value={draft.reporterContact}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, reporterContact: e.target.value }))
                          }
                          placeholder="Only repair staff can see"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Sticky Footer */}
            {!submittedCode && (
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-white/95 px-6 py-4 backdrop-blur-md">
                <button
                  type="button"
                  onClick={handleCloseAndReset}
                  className="cursor-pointer rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  form="report-form"
                  disabled={submitting}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-colors hover:bg-blue-700 disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Repair Request'}
                </motion.button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
