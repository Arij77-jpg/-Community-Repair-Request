import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowBigUp,
  ArrowUpRight,
  Crosshair,
  Maximize2,
  Minimize2,
  Navigation,
} from 'lucide-react';
import type { RepairIssue } from '../types';
import { CATEGORY_MAP } from '../data/mockData';
import { CategoryIcon, IssuePhoto } from './CategoryIcon';

interface NeighborhoodMapProps {
  issues: RepairIssue[];
  selectedPinId: string | null;
  onPinSelect: (id: string | null) => void;
  onInspectIssue: (issue: RepairIssue) => void;
}

export function NeighborhoodMap({
  issues,
  selectedPinId,
  onPinSelect,
  onInspectIssue,
}: NeighborhoodMapProps) {
  const [zoomed, setZoomed] = useState(false);

  const activeIssue =
    issues.find((i) => i.id === selectedPinId) ||
    issues.find((i) => i.priority === 'URGENT' && i.displayStatus !== 'Fixed') ||
    issues[0];

  const getPinStyle = (issue: RepairIssue) => {
    if (issue.displayStatus === 'Fixed') {
      return { bg: 'bg-emerald-500', ring: 'ring-emerald-200', ping: false };
    }
    if (issue.priority === 'URGENT') {
      return { bg: 'bg-rose-500', ring: 'ring-rose-200', ping: true };
    }
    if (issue.displayStatus === 'In Progress') {
      return { bg: 'bg-blue-600', ring: 'ring-blue-200', ping: false };
    }
    return { bg: 'bg-amber-500', ring: 'ring-amber-200', ping: false };
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.16, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden rounded-3xl border border-slate-200/85 bg-white p-4 shadow-sm"
    >
      {/* Card Header */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Navigation className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900">
              Neighborhood Map
            </h2>
            <p className="text-[11px] font-medium text-slate-500">
              {issues.filter((i) => i.priority === 'URGENT' && i.displayStatus !== 'Fixed').length}{' '}
              urgent · {issues.length} live pins
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPinSelect(null)}
            title="Reset focus"
            className="flex h-7.5 w-7.5 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-white hover:text-slate-900"
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            title={zoomed ? 'Zoom out' : 'Zoom in'}
            className="flex h-7.5 w-7.5 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-white hover:text-slate-900"
          >
            {zoomed ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Stylized Vector Map Canvas */}
      <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-[#EFF4F9]">
        <motion.div
          animate={{ scale: zoomed ? 1.24 : 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          className="relative h-full w-full origin-center"
        >
          {/* Crisp stylized city blocks, parks & avenues */}
          <svg
            viewBox="0 0 400 280"
            className="h-full w-full"
            preserveAspectRatio="xMidYMid slice"
          >
            {/* Base blocks */}
            <rect width="400" height="280" fill="#EEF3F8" />
            <g fill="#FFFFFF" opacity="0.9">
              <rect x="18" y="18" width="76" height="58" rx="10" />
              <rect x="110" y="16" width="90" height="56" rx="10" />
              <rect x="218" y="14" width="66" height="58" rx="10" />
              <rect x="18" y="94" width="68" height="72" rx="10" />
              <rect x="104" y="94" width="98" height="68" rx="10" />
              <rect x="218" y="92" width="78" height="66" rx="10" />
              <rect x="312" y="102" width="72" height="76" rx="10" />
              <rect x="104" y="182" width="104" height="76" rx="10" />
              <rect x="224" y="178" width="82" height="82" rx="10" />
              <rect x="322" y="192" width="64" height="70" rx="10" />
            </g>

            {/* Green parks */}
            <rect x="298" y="16" width="86" height="72" rx="16" fill="#D1FAE5" />
            <rect x="18" y="182" width="72" height="80" rx="16" fill="#DCFCE7" />
            <circle cx="340" cy="52" r="14" fill="#A7F3D0" opacity="0.7" />
            <circle cx="52" cy="218" r="16" fill="#BBF7D0" opacity="0.8" />

            {/* Subtle canal / river curve */}
            <path
              d="M 0 250 C 90 230, 140 275, 250 255 C 330 240, 360 220, 400 228"
              fill="none"
              stroke="#BFDBFE"
              strokeWidth="12"
              strokeLinecap="round"
            />

            {/* Main Avenues */}
            <g stroke="#CBD5E1" strokeWidth="1.5" opacity="0.7">
              <path d="M 0 83 H 400" stroke="#FFFFFF" strokeWidth="10" />
              <path d="M 0 170 H 400" stroke="#FFFFFF" strokeWidth="9" />
              <path d="M 95 0 V 280" stroke="#FFFFFF" strokeWidth="9" />
              <path d="M 209 0 V 280" stroke="#FFFFFF" strokeWidth="10" />
              <path d="M 304 0 V 280" stroke="#FFFFFF" strokeWidth="8" />
              {/* Avenue center dashes */}
              <path
                d="M 0 83 H 400"
                stroke="#94A3B8"
                strokeWidth="0.9"
                strokeDasharray="6 6"
                opacity="0.45"
              />
              <path
                d="M 209 0 V 280"
                stroke="#94A3B8"
                strokeWidth="0.9"
                strokeDasharray="6 6"
                opacity="0.45"
              />
            </g>

            {/* District Labels */}
            <g
              fill="#64748B"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="Inter, sans-serif"
              letterSpacing="0.06em"
            >
              <text x="308" y="34" fill="#059669">
                JASMIN PARK
              </text>
              <text x="26" y="200" fill="#15803D">
                BELVÉDÈRE
              </text>
              <text x="115" y="79" fill="#64748B" fontSize="7">
                AV. H. BOURGUIBA
              </text>
              <text x="214" y="138" fill="#64748B" fontSize="6.5">
                RUE DE ROME
              </text>
            </g>
          </svg>

          {/* Interactive Pins */}
          {issues.map((issue) => {
            const style = getPinStyle(issue);
            const isSelected = activeIssue?.id === issue.id;

            return (
              <button
                key={issue.id}
                type="button"
                onClick={() => onPinSelect(issue.id)}
                style={{ left: `${issue.mapX}%`, top: `${issue.mapY}%` }}
                aria-label={`View pin: ${issue.title}`}
                className="group/pin absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
              >
                {style.ping && (
                  <span
                    className={`animate-urgent-ping absolute inset-0 rounded-full ${style.bg} opacity-65`}
                  />
                )}
                <motion.span
                  animate={{ scale: isSelected ? 1.28 : 1 }}
                  whileHover={{ scale: 1.3 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                  className={`relative flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-white shadow-md ring-4 ${style.bg} ${
                    isSelected ? 'ring-slate-900/20' : style.ring
                  }`}
                >
                  <CategoryIcon slug={issue.categorySlug} className="h-3 w-3" />
                </motion.span>
              </button>
            );
          })}
        </motion.div>

        {/* Mini floating legend */}
        <div className="absolute bottom-2.5 left-2.5 flex items-center gap-2 rounded-full border border-white/60 bg-white/88 px-2.5 py-1 text-[10px] font-semibold text-slate-600 shadow-sm backdrop-blur-md">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-rose-500" /> Urgent
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-blue-600" /> Active
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Fixed
          </span>
        </div>
      </div>

      {/* Selected Pin Preview Card */}
      <AnimatePresence mode="wait">
        {activeIssue && (
          <motion.div
            key={activeIssue.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            onClick={() => onInspectIssue(activeIssue)}
            className="mt-3 flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200/85 bg-slate-50/80 p-2.5 transition-colors hover:border-blue-300 hover:bg-blue-50/40"
          >
            <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-200">
              <IssuePhoto
                src={activeIssue.imageUrl}
                alt={activeIssue.title}
                slug={activeIssue.categorySlug}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span
                  className="text-[10px] font-bold tracking-wide uppercase"
                  style={{ color: CATEGORY_MAP[activeIssue.categorySlug].color }}
                >
                  {CATEGORY_MAP[activeIssue.categorySlug].shortName}
                </span>
                <span className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-500">
                  <ArrowBigUp className="h-3 w-3" />
                  {activeIssue.upvotes}
                </span>
              </div>
              <p className="truncate text-xs font-bold text-slate-900">
                {activeIssue.title}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {activeIssue.location}
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-slate-500 shadow-2xs ring-1 ring-slate-200/80">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
