import { AnimatePresence, motion } from 'framer-motion';
import {
  Flame,
  HandHeart,
  LayoutGrid,
  Lightbulb,
  Route,
  SearchX,
  SlidersHorizontal,
  Trees,
} from 'lucide-react';
import type { DisplayStatus, FilterTab, RepairIssue } from '../types';
import { IssueCard } from './IssueCard';

export type SortOption = 'popular' | 'urgent' | 'newest';

interface RepairFeedProps {
  issues: RepairIssue[];
  activeTab: FilterTab;
  onTabChange: (tab: FilterTab) => void;
  statusFilter: 'ALL' | DisplayStatus;
  onStatusFilterChange: (status: 'ALL' | DisplayStatus) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  highlightedIssueId: string | null;
  onUpvote: (id: string) => void;
  onSelectIssue: (issue: RepairIssue) => void;
  onShareIssue: (issue: RepairIssue) => void;
  onJoinVolunteer: (id: string) => void;
  onResetFilters: () => void;
  tabCounts: Record<FilterTab, number>;
}

const FILTER_TABS: Array<{
  id: FilterTab;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { id: 'all', label: 'All', icon: LayoutGrid },
  { id: 'roads', label: 'Roads', icon: Route },
  { id: 'lighting', label: 'Lighting', icon: Lightbulb },
  { id: 'parks', label: 'Parks', icon: Trees },
  { id: 'urgent', label: 'Urgent', icon: Flame },
  { id: 'community', label: 'Community Fix', icon: HandHeart },
];

export function RepairFeed({
  issues,
  activeTab,
  onTabChange,
  statusFilter,
  onStatusFilterChange,
  sortBy,
  onSortChange,
  highlightedIssueId,
  onUpvote,
  onSelectIssue,
  onShareIssue,
  onJoinVolunteer,
  onResetFilters,
  tabCounts,
}: RepairFeedProps) {
  return (
    <div className="space-y-4">
      {/* Feed toolbar header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/85 bg-white/85 p-2.5 shadow-sm backdrop-blur-md xl:flex-row xl:items-center xl:justify-between">
        {/* Filter tabs with Framer Motion layoutId sliding pill indicator */}
        <div
          role="tablist"
          aria-label="Filter repair requests"
          className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-0.5 xl:pb-0"
        >
          {FILTER_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const isUrgentTab = tab.id === 'urgent';
            const isCommunityTab = tab.id === 'community';

            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.id)}
                className={`relative flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'text-white'
                    : isUrgentTab
                      ? 'text-rose-600 hover:bg-rose-50'
                      : isCommunityTab
                        ? 'text-teal-700 hover:bg-teal-50'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeFilterPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className={`absolute inset-0 rounded-xl shadow-sm ${
                      isUrgentTab
                        ? 'bg-gradient-to-r from-rose-500 to-orange-500 shadow-rose-500/25'
                        : isCommunityTab
                          ? 'bg-gradient-to-r from-teal-600 to-emerald-500 shadow-teal-500/25'
                          : 'bg-slate-900 shadow-slate-900/15'
                    }`}
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
                <span
                  className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : isUrgentTab
                        ? 'bg-rose-100 text-rose-700'
                        : isCommunityTab
                          ? 'bg-teal-100 text-teal-800'
                          : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {tabCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sort selector */}
        <div className="flex shrink-0 items-center gap-2 self-end xl:self-auto">
          <div className="relative inline-flex items-center">
            <SlidersHorizontal className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
            <select
              aria-label="Sort repair requests"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50/90 py-1.5 pr-7 pl-8 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-white focus:border-blue-500 focus:outline-none"
            >
              <option value="popular">Most Upvoted</option>
              <option value="urgent">Urgent First</option>
              <option value="newest">Newest</option>
            </select>
            <svg
              className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-400"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Quick status chips */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'Pending', 'In Progress', 'Fixed'] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => onStatusFilterChange(status)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                  active
                    ? 'border-blue-200 bg-blue-50 text-blue-700'
                    : 'border-transparent bg-transparent text-slate-500 hover:bg-white hover:text-slate-800'
                }`}
              >
                {status !== 'ALL' && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      status === 'Pending'
                        ? 'bg-amber-500'
                        : status === 'In Progress'
                          ? 'bg-blue-500'
                          : 'bg-emerald-500'
                    }`}
                  />
                )}
                {status === 'ALL' ? 'All statuses' : status}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-medium text-slate-400">
          Showing <strong className="font-semibold text-slate-700">{issues.length}</strong>{' '}
          {issues.length === 1 ? 'report' : 'reports'}
        </span>
      </div>

      {/* Cards Grid */}
      {issues.length > 0 ? (
        <motion.div layout className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {issues.map((issue, idx) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                index={idx}
                isHighlighted={highlightedIssueId === issue.id}
                onUpvote={onUpvote}
                onSelect={onSelectIssue}
                onShare={onShareIssue}
                onJoinVolunteer={onJoinVolunteer}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/75 px-6 py-16 text-center"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <SearchX className="h-7 w-7" />
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
            No matching repair requests
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Try clearing a filter or searching for another street name.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 cursor-pointer rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-600"
          >
            Reset all filters
          </button>
        </motion.div>
      )}
    </div>
  );
}
