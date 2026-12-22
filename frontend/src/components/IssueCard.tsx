import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowBigUp,
  Clock,
  MapPin,
  MessageSquare,
} from 'lucide-react';
import type { RepairIssue } from '../types';
import { CATEGORY_MAP, PRIORITY_META, STATUS_META } from '../data/mockData';
import { CategoryIcon, IssuePhoto } from './CategoryIcon';

interface IssueCardProps {
  issue: RepairIssue;
  index: number;
  isHighlighted?: boolean;
  onUpvote: (id: string) => void;
  onSelect: (issue: RepairIssue) => void;
}

export function IssueCard({
  issue,
  index,
  isHighlighted = false,
  onUpvote,
  onSelect,
}: IssueCardProps) {
  const [popKey, setPopKey] = useState(0);
  const category = CATEGORY_MAP[issue.categorySlug];
  const statusMeta = STATUS_META[issue.displayStatus];
  const priorityMeta = PRIORITY_META[issue.priority];
  const isUrgent = issue.priority === 'URGENT' && issue.displayStatus !== 'Fixed';

  const handleUpvoteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPopKey((k) => k + 1);
    onUpvote(issue.id);
  };

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
      transition={{
        delay: Math.min(index * 0.055, 0.3),
        duration: 0.42,
        ease: [0.22, 1, 0.36, 1],
      }}
      onClick={() => onSelect(issue)}
      className={`group flex h-full cursor-pointer flex-col overflow-hidden rounded-3xl border bg-white p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/7 ${
        isHighlighted
          ? 'border-blue-500 ring-4 ring-blue-500/15'
          : 'border-slate-200/85 hover:border-slate-300'
      }`}
    >
      {/* Rounded photo frame with zoom-on-hover */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-slate-100">
        <IssuePhoto
          src={issue.imageUrl}
          alt={issue.title}
          slug={issue.categorySlug}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />

        {/* Subtle top scrim so floating badges stay razor-sharp */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-slate-900/40 via-slate-900/10 to-transparent" />

        {/* Category glass pill */}
        <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/88 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur-md">
          <span style={{ color: category.color }}>
            <CategoryIcon slug={issue.categorySlug} className="h-3.5 w-3.5" />
          </span>
          {category.shortName}
        </div>

        {/* Status pill with ambient pulse dot on Urgent */}
        <div
          className={`absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur-md ${statusMeta.badgeClass}`}
        >
          <span className="relative flex h-2 w-2">
            {isUrgent && (
              <span className="animate-urgent-ping absolute inline-flex h-full w-full rounded-full bg-rose-400" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                isUrgent ? 'bg-rose-500' : statusMeta.dotClass
              }`}
            />
          </span>
          {issue.displayStatus}
        </div>

        {/* Bottom-left Urgent callout pill when urgent & open */}
        {isUrgent && (
          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-rose-600/95 px-2.5 py-1 text-[11px] font-bold tracking-wide text-white uppercase shadow-md shadow-rose-900/20 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            Urgent Priority
          </div>
        )}

        {/* Priority badge for non-urgent high items */}
        {!isUrgent && issue.priority === 'HIGH' && issue.displayStatus !== 'Fixed' && (
          <div
            className={`absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md ${priorityMeta.badgeClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${priorityMeta.dotClass}`} />
            High
          </div>
        )}
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col px-1.5 pt-3.5 pb-1">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{issue.location}</span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 font-display text-[17px] leading-snug font-bold tracking-tight text-slate-900 transition-colors group-hover:text-blue-600">
          {issue.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-slate-500">
          {issue.description}
        </p>

        {/* Bottom action bar */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
          <div className="flex items-center gap-2">
            {/* Spring-animated Upvote Button */}
            <motion.button
              key={popKey}
              type="button"
              onClick={handleUpvoteClick}
              initial={popKey > 0 ? { scale: 0.88 } : false}
              animate={
                popKey > 0
                  ? { scale: [0.88, 1.18, 0.96, 1] }
                  : { scale: 1 }
              }
              transition={{ type: 'spring', stiffness: 520, damping: 16 }}
              whileTap={{ scale: 0.9 }}
              aria-pressed={Boolean(issue.hasUpvoted)}
              className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                issue.hasUpvoted
                  ? 'border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              {/* Subtle expanding halo ring when freshly upvoted */}
              {popKey > 0 && issue.hasUpvoted && (
                <motion.span
                  initial={{ scale: 0.7, opacity: 0.65 }}
                  animate={{ scale: 1.55, opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 rounded-xl border-2 border-blue-500"
                />
              )}
              <ArrowBigUp
                className={`h-4 w-4 ${issue.hasUpvoted ? 'fill-white' : ''}`}
              />
              <span className="tabular-nums">{issue.upvotes}</span>
            </motion.button>

            {/* Quick comment count button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(issue);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-transparent px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span className="tabular-nums">{issue.comments.length}</span>
            </button>
          </div>

          {/* Relative age */}
          <div className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <Clock className="h-3 w-3" />
            <span>{issue.age}</span>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
