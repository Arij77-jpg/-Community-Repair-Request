import { forwardRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  ChevronRight,
  Search,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { Contributor } from '../types';

interface LeaderboardCardProps {
  contributors: Contributor[];
  onSelectHero: (person: Contributor) => void;
}

export function LeaderboardCard({
  contributors,
  onSelectHero,
}: LeaderboardCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.24, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-3xl border border-slate-200/85 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="mb-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Trophy className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900">
              Neighborhood Heroes
            </h2>
            <p className="text-[11px] font-medium text-slate-500">
              Tap a hero to view badges &amp; impact
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
          <Sparkles className="h-3 w-3" /> Dec
        </span>
      </div>

      <ul className="space-y-2">
        {contributors.map((person, idx) => (
          <li key={person.id}>
            <button
              type="button"
              onClick={() => onSelectHero(person)}
              className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl p-2 text-left transition-all hover:bg-slate-50 hover:ring-1 hover:ring-slate-200/80"
            >
              {/* Rank badge */}
              <div
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-[11px] font-extrabold text-white shadow-2xs ${
                  idx === 0
                    ? 'from-amber-400 to-orange-500'
                    : idx === 1
                      ? 'from-slate-400 to-slate-600'
                      : idx === 2
                        ? 'from-amber-600 to-amber-800'
                        : 'from-blue-500 to-blue-600'
                }`}
              >
                {idx + 1}
              </div>

              <img
                src={person.avatarUrl}
                alt={person.name}
                className="h-9.5 w-9.5 shrink-0 rounded-xl border border-slate-200 bg-slate-100 object-cover transition-transform group-hover:scale-105"
              />

              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-900 group-hover:text-blue-600">
                  {person.name}
                </p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 group-hover:bg-blue-50 group-hover:text-blue-700">
                    <Award className="h-2.5 w-2.5 text-amber-500" />
                    {person.badge}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <div className="text-right">
                  <div className="font-display text-sm font-extrabold text-slate-900 tabular-nums">
                    {person.points}
                  </div>
                  <div className="text-[10px] font-medium text-slate-400">pts</div>
                </div>
                <ChevronRight className="h-3.5 w-3.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-500" />
              </div>
            </button>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

interface QuickTrackerCardProps {
  onLookup: (code: string) => void;
  sampleCode: string;
  lookupError?: string | null;
}

export const QuickTrackerCard = forwardRef<HTMLInputElement, QuickTrackerCardProps>(
  ({ onLookup, sampleCode, lookupError }, ref) => {
    const [code, setCode] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!code.trim()) return;
      onLookup(code.trim().toUpperCase());
    };

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-3xl border border-slate-200/85 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 p-5 text-white shadow-sm"
      >
        <div className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-blue-500/25 blur-2xl" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-300">
            <Search className="h-3.5 w-3.5" />
            Track a Ticket
          </div>
          <h3 className="mt-1 font-display text-base font-bold text-white">
            Have a repair code?
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Enter your <code className="font-mono text-blue-200">CR-XXXX-XXXX</code> code
            to view live delivery-style repair status.
          </p>

          <form onSubmit={handleSubmit} className="mt-3.5 flex gap-2">
            <input
              ref={ref}
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder={sampleCode}
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/10 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-400 focus:border-blue-400 focus:bg-white/15 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Track code"
              className="flex shrink-0 cursor-pointer items-center justify-center rounded-xl bg-blue-500 px-3 py-2 text-white transition-colors hover:bg-blue-400"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {lookupError && (
            <p className="mt-2 text-[11px] font-medium text-rose-300">{lookupError}</p>
          )}

          <button
            type="button"
            onClick={() => {
              setCode(sampleCode);
              onLookup(sampleCode);
            }}
            className="mt-2.5 cursor-pointer text-[11px] font-medium text-slate-400 underline decoration-slate-600 underline-offset-2 transition-colors hover:text-white"
          >
            Try demo code: {sampleCode}
          </button>
        </div>
      </motion.div>
    );
  }
);

QuickTrackerCard.displayName = 'QuickTrackerCard';
