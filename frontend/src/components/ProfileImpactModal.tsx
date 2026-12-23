import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  HeartHandshake,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { Contributor } from '../types';

interface ProfileImpactModalProps {
  profile: Contributor | null;
  onClose: () => void;
}

const BADGE_TONES = {
  amber: 'bg-amber-50 border-amber-200 text-amber-800',
  blue: 'bg-blue-50 border-blue-200 text-blue-800',
  emerald: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  rose: 'bg-rose-50 border-rose-200 text-rose-800',
};

export function ProfileImpactModal({ profile, onClose }: ProfileImpactModalProps) {
  const progressPct = profile
    ? Math.min(100, Math.round((profile.points / profile.nextLevelPoints) * 100))
    : 0;

  return (
    <AnimatePresence>
      {profile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20"
          >
            {/* Accent banner */}
            <div
              className={`relative h-24 bg-gradient-to-r ${profile.accentClass} p-4`}
            >
              <button
                type="button"
                onClick={onClose}
                aria-label="Close profile summary"
                className="absolute top-3.5 right-3.5 flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-xl bg-white/25 text-white backdrop-blur-md transition-colors hover:bg-white/40"
              >
                <X className="h-4 w-4" />
              </button>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                <Trophy className="h-3.5 w-3.5" />
                Level {profile.level} Civic Hero
              </span>
            </div>

            <div className="px-6 pb-6">
              {/* Avatar overlapping banner */}
              <div className="-mt-10 flex items-end justify-between gap-3">
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="h-20 w-20 rounded-2xl border-4 border-white bg-slate-100 object-cover shadow-md"
                />
                <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-extrabold text-blue-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="tabular-nums">{profile.points.toLocaleString()}</span> pts
                </div>
              </div>

              <div className="mt-3">
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  {profile.name}
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  {profile.handle} · {profile.badge}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{profile.bio}</p>
              </div>

              {/* Level progress bar */}
              <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-slate-700">Progress to Level {profile.level + 1}</span>
                  <span className="text-blue-600 tabular-nums">
                    {profile.points} / {profile.nextLevelPoints} pts
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500"
                  />
                </div>
              </div>

              {/* Impact metrics grid */}
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-3 text-center">
                  <Flame className="mx-auto h-4 w-4 text-rose-500" />
                  <div className="mt-1 font-display text-lg font-extrabold text-slate-900 tabular-nums">
                    {profile.reportsCount}
                  </div>
                  <div className="text-[10px] font-medium text-slate-500">Reports</div>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-white p-3 text-center">
                  <CheckCircle2 className="mx-auto h-4 w-4 text-emerald-500" />
                  <div className="mt-1 font-display text-lg font-extrabold text-slate-900 tabular-nums">
                    {profile.verifiedFixes}
                  </div>
                  <div className="text-[10px] font-medium text-slate-500">Verified</div>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-white p-3 text-center">
                  <Clock className="mx-auto h-4 w-4 text-blue-500" />
                  <div className="mt-1 font-display text-lg font-extrabold text-slate-900 tabular-nums">
                    {profile.volunteerHours}h
                  </div>
                  <div className="text-[10px] font-medium text-slate-500">Volunteered</div>
                </div>
              </div>

              {/* Earned badges */}
              <div className="mt-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                  <Award className="h-3.5 w-3.5 text-amber-500" />
                  Earned Badges
                </h3>
                <div className="space-y-2">
                  {profile.earnedBadges.map((b) => (
                    <div
                      key={b.label}
                      className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 ${BADGE_TONES[b.tone]}`}
                    >
                      <div className="flex items-center gap-2">
                        <HeartHandshake className="h-4 w-4 shrink-0" />
                        <div>
                          <p className="text-xs font-bold">{b.label}</p>
                          <p className="text-[11px] opacity-80">{b.desc}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
