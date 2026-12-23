import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowBigUp,
  ArrowUpRight,
  Flame,
  HandHeart,
  Layers,
  MapPin,
  Share2,
  X,
} from 'lucide-react';
import type { RepairIssue } from '../types';
import { CATEGORY_MAP, PRIORITY_META } from '../data/mockData';
import { CategoryIcon, IssuePhoto } from './CategoryIcon';

interface InteractiveMapViewProps {
  issues: RepairIssue[];
  onUpvote: (id: string) => void;
  onInspectIssue: (issue: RepairIssue) => void;
  onJoinVolunteer: (id: string) => void;
  onShareIssue: (issue: RepairIssue) => void;
}

type MapFilter = 'all' | 'urgent' | 'progress' | 'fixed' | 'community';

export function InteractiveMapView({
  issues,
  onUpvote,
  onInspectIssue,
  onJoinVolunteer,
  onShareIssue,
}: InteractiveMapViewProps) {
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [mapFilter, setMapFilter] = useState<MapFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(issues[0]?.id || null);

  const visibleIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (mapFilter === 'urgent') return issue.priority === 'URGENT' && issue.displayStatus !== 'Fixed';
      if (mapFilter === 'progress') return issue.displayStatus === 'In Progress';
      if (mapFilter === 'fixed') return issue.displayStatus === 'Fixed';
      if (mapFilter === 'community') return Boolean(issue.isCommunityFix);
      return true;
    });
  }, [issues, mapFilter]);

  const activeIssue =
    visibleIssues.find((i) => i.id === selectedId) || visibleIssues[0] || null;

  const getPinStyle = (issue: RepairIssue) => {
    if (issue.displayStatus === 'Fixed') {
      return { bg: 'bg-emerald-500', ring: 'ring-emerald-300/60', ping: false, label: 'Fixed' };
    }
    if (issue.isCommunityFix) {
      return { bg: 'bg-teal-500', ring: 'ring-teal-300/60', ping: false, label: 'Community Fix' };
    }
    if (issue.priority === 'URGENT') {
      return { bg: 'bg-rose-500', ring: 'ring-rose-300/70', ping: true, label: 'Urgent' };
    }
    if (issue.displayStatus === 'In Progress') {
      return { bg: 'bg-amber-500', ring: 'ring-amber-300/60', ping: true, label: 'In Progress' };
    }
    return { bg: 'bg-blue-600', ring: 'ring-blue-300/60', ping: false, label: 'Pending' };
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8"
    >
      <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
        {/* Top map controls bar */}
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-white/90 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All Pins', dot: 'bg-slate-700' },
                { id: 'urgent', label: 'Urgent', dot: 'bg-rose-500' },
                { id: 'progress', label: 'In Progress', dot: 'bg-amber-500' },
                { id: 'fixed', label: 'Fixed', dot: 'bg-emerald-500' },
                { id: 'community', label: 'Community Fix', dot: 'bg-teal-500' },
              ] as const
            ).map((chip) => {
              const active = mapFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setMapFilter(chip.id)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${active ? 'bg-white' : chip.dot}`} />
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Toggleable Heatmap Overlay Button */}
          <button
            type="button"
            onClick={() => setShowHeatmap((h) => !h)}
            aria-pressed={showHeatmap}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-bold transition-all ${
              showHeatmap
                ? 'border-rose-500 bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-sm shadow-rose-500/25'
                : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50/50'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Heatmap Overlay: {showHeatmap ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Full stylized vector neighborhood map */}
        <div className="relative h-[520px] w-full overflow-hidden bg-[#EAF1F8] sm:h-[580px]">
          <svg
            viewBox="0 0 1000 560"
            className="h-full w-full"
            preserveAspectRatio="xMidYMid slice"
          >
            <rect width="1000" height="560" fill="#ECF2F8" />

            {/* City Blocks */}
            <g fill="#FFFFFF" opacity="0.92">
              <rect x="30" y="28" width="170" height="118" rx="18" />
              <rect x="230" y="24" width="210" height="122" rx="18" />
              <rect x="470" y="28" width="180" height="116" rx="18" />
              <rect x="34" y="182" width="155" height="150" rx="18" />
              <rect x="220" y="180" width="225" height="145" rx="18" />
              <rect x="475" y="178" width="195" height="148" rx="18" />
              <rect x="708" y="195" width="250" height="142" rx="18" />
              <rect x="230" y="362" width="220" height="162" rx="18" />
              <rect x="485" y="362" width="215" height="164" rx="18" />
              <rect x="735" y="378" width="225" height="152" rx="18" />
            </g>

            {/* Parks */}
            <rect x="690" y="24" width="275" height="140" rx="28" fill="#D1FAE5" />
            <circle cx="775" cy="92" r="34" fill="#A7F3D0" opacity="0.7" />
            <circle cx="885" cy="82" r="28" fill="#6EE7B7" opacity="0.45" />
            <rect x="32" y="364" width="166" height="162" rx="28" fill="#DCFCE7" />
            <circle cx="115" cy="445" r="40" fill="#BBF7D0" opacity="0.75" />

            {/* Canal */}
            <path
              d="M 0 510 C 180 460, 320 535, 580 495 C 760 465, 860 440, 1000 455"
              fill="none"
              stroke="#BFDBFE"
              strokeWidth="26"
              strokeLinecap="round"
            />

            {/* Main Avenues */}
            <g>
              <path d="M 0 162 H 1000" stroke="#FFFFFF" strokeWidth="22" />
              <path d="M 0 344 H 1000" stroke="#FFFFFF" strokeWidth="20" />
              <path d="M 208 0 V 560" stroke="#FFFFFF" strokeWidth="20" />
              <path d="M 458 0 V 560" stroke="#FFFFFF" strokeWidth="22" />
              <path d="M 684 0 V 560" stroke="#FFFFFF" strokeWidth="18" />
              <path
                d="M 0 162 H 1000"
                stroke="#94A3B8"
                strokeWidth="1.2"
                strokeDasharray="10 10"
                opacity="0.45"
              />
              <path
                d="M 458 0 V 560"
                stroke="#94A3B8"
                strokeWidth="1.2"
                strokeDasharray="10 10"
                opacity="0.45"
              />
            </g>

            {/* District Labels */}
            <g
              fill="#64748B"
              fontSize="13"
              fontWeight="800"
              fontFamily="Plus Jakarta Sans, Inter, sans-serif"
              letterSpacing="0.08em"
            >
              <text x="720" y="58" fill="#047857">
                JARDIN DES JASMINS
              </text>
              <text x="56" y="400" fill="#15803D">
                BELVÉDÈRE PARK
              </text>
              <text x="242" y="158" fontSize="10" fill="#64748B">
                AVENUE HABIB BOURGUIBA
              </text>
              <text x="478" y="339" fontSize="10" fill="#64748B">
                RUE DE MARSEILLE &amp; ROME
              </text>
              <text x="64" y="158" fontSize="10" fill="#64748B">
                RUE DES OLIVIERS
              </text>
            </g>
          </svg>

          {/* Toggleable Animated Heatmap Overlay */}
          <AnimatePresence>
            {showHeatmap && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="pointer-events-none absolute inset-0"
              >
                {visibleIssues.map((issue) => {
                  const weight = issue.heatWeight ?? 0.6;
                  const size = 140 + weight * 160;
                  const bg =
                    issue.displayStatus === 'Fixed'
                      ? 'radial-gradient(circle, rgba(16,185,129,0.42) 0%, rgba(16,185,129,0) 70%)'
                      : issue.priority === 'URGENT'
                        ? 'radial-gradient(circle, rgba(244,63,94,0.55) 0%, rgba(245,158,11,0.28) 42%, rgba(244,63,94,0) 72%)'
                        : 'radial-gradient(circle, rgba(245,158,11,0.45) 0%, rgba(245,158,11,0) 70%)';

                  return (
                    <div
                      key={`heat-${issue.id}`}
                      style={{
                        left: `${issue.mapX}%`,
                        top: `${issue.mapY}%`,
                        width: size,
                        height: size,
                        background: bg,
                      }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full blur-md"
                    />
                  );
                })}
                <div className="absolute top-4 right-4 inline-flex items-center gap-2 rounded-2xl border border-rose-200/80 bg-white/90 px-3 py-1.5 text-[11px] font-bold text-slate-800 shadow-sm backdrop-blur-md">
                  <Flame className="h-3.5 w-3.5 text-rose-500" />
                  High-issue density zone active
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Interactive Color-Coded Pulsing Pins */}
          {visibleIssues.map((issue) => {
            const style = getPinStyle(issue);
            const isSelected = activeIssue?.id === issue.id;

            return (
              <button
                key={issue.id}
                type="button"
                onClick={() => setSelectedId(issue.id)}
                style={{ left: `${issue.mapX}%`, top: `${issue.mapY}%` }}
                aria-label={`${issue.title} (${style.label})`}
                className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
              >
                {style.ping && (
                  <span
                    className={`animate-urgent-ping absolute inset-0 rounded-full ${style.bg} opacity-70`}
                  />
                )}
                <motion.div
                  animate={{ scale: isSelected ? 1.3 : 1 }}
                  whileHover={{ scale: 1.32 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                  className={`relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-white shadow-lg ring-4 ${style.bg} ${
                    isSelected ? 'ring-slate-900/25' : style.ring
                  }`}
                >
                  <CategoryIcon slug={issue.categorySlug} className="h-4 w-4" />
                </motion.div>
                {/* Hover mini label */}
                <span className="pointer-events-none absolute -top-8 left-1/2 hidden -translate-x-1/2 rounded-lg bg-slate-900 px-2 py-1 text-[10px] font-semibold whitespace-nowrap text-white shadow-md group-hover:block">
                  {issue.title.slice(0, 28)}
                </span>
              </button>
            );
          })}

          {/* Floating Legend */}
          <div className="absolute top-4 left-4 hidden items-center gap-3 rounded-2xl border border-white/70 bg-white/88 px-3.5 py-2 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur-md sm:flex">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Urgent
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> In Progress
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Fixed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-500" /> Community Fix
            </span>
          </div>

          {/* Floating Selected Issue Preview Card */}
          <AnimatePresence mode="wait">
            {activeIssue && (
              <motion.div
                key={activeIssue.id}
                initial={{ opacity: 0, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                className="absolute inset-x-4 bottom-4 z-10 flex max-w-md flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 p-3 shadow-2xl shadow-slate-900/15 backdrop-blur-xl sm:inset-x-auto sm:left-4 sm:w-[360px]"
              >
                <div className="flex items-start gap-3">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-2xl bg-slate-100">
                    <IssuePhoto
                      src={activeIssue.afterImageUrl || activeIssue.imageUrl}
                      alt={activeIssue.title}
                      slug={activeIssue.categorySlug}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[10px] font-bold tracking-wider uppercase"
                        style={{ color: CATEGORY_MAP[activeIssue.categorySlug].color }}
                      >
                        {CATEGORY_MAP[activeIssue.categorySlug].shortName} ·{' '}
                        {PRIORITY_META[activeIssue.priority].label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedId(null)}
                        aria-label="Hide preview"
                        className="cursor-pointer rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <h3 className="mt-0.5 line-clamp-2 font-display text-sm font-bold text-slate-900">
                      {activeIssue.title}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {activeIssue.location}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => onUpvote(activeIssue.id)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      activeIssue.hasUpvoted
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300'
                    }`}
                  >
                    <ArrowBigUp className={`h-3.5 w-3.5 ${activeIssue.hasUpvoted ? 'fill-white' : ''}`} />
                    Me Too · {activeIssue.upvotes}
                  </button>

                  {activeIssue.isCommunityFix && (
                    <button
                      type="button"
                      onClick={() => onJoinVolunteer(activeIssue.id)}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors ${
                        activeIssue.hasJoinedVolunteer
                          ? 'bg-emerald-600 text-white'
                          : 'bg-teal-50 text-teal-700 ring-1 ring-teal-200 hover:bg-teal-100'
                      }`}
                    >
                      <HandHeart className="h-3.5 w-3.5" />
                      {activeIssue.hasJoinedVolunteer ? 'Joined' : 'Join'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onShareIssue(activeIssue)}
                    aria-label="Share issue"
                    className="ml-auto inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onInspectIssue(activeIssue)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-600"
                  >
                    Details
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.section>
  );
}
