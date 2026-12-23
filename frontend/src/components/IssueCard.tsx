import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowBigUp,
  Calendar,
  CheckCircle2,
  Clock,
  HandHeart,
  MapPin,
  MessageSquare,
  Share2,
} from 'lucide-react';
import type { RepairIssue } from '../types';
import { CATEGORY_MAP, STATUS_META } from '../data/mockData';
import { CategoryIcon, IssuePhoto } from './CategoryIcon';
import { BeforeAfterSlider } from './BeforeAfterSlider';

interface IssueCardProps {
  issue: RepairIssue;
  index: number;
  isHighlighted?: boolean;
  onUpvote: (id: string) => void;
  onSelect: (issue: RepairIssue) => void;
  onShare: (issue: RepairIssue) => void;
  onJoinVolunteer: (id: string) => void;
}

export function IssueCard({
  issue,
  index,
  isHighlighted = false,
  onUpvote,
  onSelect,
  onShare,
  onJoinVolunteer,
}: IssueCardProps) {
  const [popKey, setPopKey] = useState(0);
  const category = CATEGORY_MAP[issue.categorySlug];
  const statusMeta = STATUS_META[issue.displayStatus];
  const isUrgent = issue.priority === 'URGENT' && issue.displayStatus !== 'Fixed';
  const hasBeforeAfter =
    issue.displayStatus === 'Fixed' &&
    Boolean(issue.beforeImageUrl) &&
    Boolean(issue.afterImageUrl);

  const volunteerPct = issue.volunteersGoal
    ? Math.min(100, Math.round(((issue.volunteersJoined || 0) / issue.volunteersGoal) * 100))
    : 0;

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
        delay: Math.min(index * 0.05, 0.28),
        duration: 0.42,
        ease: [0.22, 1, 0.36, 1],
      }}
      onClick={() => onSelect(issue)}
      className={`group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border bg-white p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/7 ${
        isHighlighted
          ? 'border-blue-500 ring-4 ring-blue-500/15'
          : issue.isCommunityFix
            ? 'border-teal-200/90 hover:border-teal-400'
            : 'border-slate-200/85 hover:border-slate-300'
      }`}
    >
      {/* Visual container: Interactive Before/After Slider for Fixed issues, zoomed photo otherwise */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-100">
        {hasBeforeAfter ? (
          <BeforeAfterSlider
            beforeSrc={issue.beforeImageUrl!}
            afterSrc={issue.afterImageUrl!}
            alt={issue.title}
            slug={issue.categorySlug}
            className="h-full w-full"
          />
        ) : (
          <IssuePhoto
            src={issue.imageUrl}
            alt={issue.title}
            slug={issue.categorySlug}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        )}

        {/* Top scrim for razor-sharp floating pills */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-slate-900/40 to-transparent" />

        {/* Category glass pill */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-sm backdrop-blur-md">
          <span style={{ color: category.color }}>
            <CategoryIcon slug={issue.categorySlug} className="h-3.5 w-3.5" />
          </span>
          {category.shortName}
        </div>

        {/* Status pill with ambient pulse dot on Urgent */}
        <div
          className={`pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur-md ${statusMeta.badgeClass}`}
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

        {/* Bottom-left contextual badge */}
        {isUrgent && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-rose-600/95 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase shadow-md backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            Urgent
          </div>
        )}
        {issue.isCommunityFix && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-teal-600/95 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase shadow-md backdrop-blur-sm">
            <HandHeart className="h-3 w-3" />
            Community Fix
          </div>
        )}
        {hasBeforeAfter && (
          <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/65 px-2 py-0.5 text-[9px] font-semibold text-white/95 backdrop-blur-sm">
            Drag to compare
          </div>
        )}
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col px-1 pt-3 pb-0.5">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
          <span className="inline-flex min-w-0 items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{issue.location}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-slate-400">
            <Clock className="h-3 w-3" />
            {issue.age}
          </span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 font-display text-[16px] leading-snug font-bold tracking-tight text-slate-900 transition-colors group-hover:text-blue-600">
          {issue.title}
        </h3>

        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-500">
          {issue.description}
        </p>

        {/* Community Fix volunteer event strip */}
        {issue.isCommunityFix && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-3 rounded-xl border border-teal-100 bg-teal-50/70 p-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[11px] font-bold text-teal-900">
                  <Calendar className="h-3 w-3 shrink-0 text-teal-600" />
                  <span className="truncate">{issue.volunteerEventDate}</span>
                </div>
                <p className="mt-0.5 text-[10px] font-semibold text-teal-700 tabular-nums">
                  {issue.volunteersJoined}/{issue.volunteersGoal} neighbors joined
                </p>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => onJoinVolunteer(issue.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                  issue.hasJoinedVolunteer
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-teal-600 text-white hover:bg-teal-700'
                }`}
              >
                <HandHeart className="h-3 w-3" />
                {issue.hasJoinedVolunteer ? 'Going!' : 'Join & Help'}
              </motion.button>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-teal-100">
              <motion.div
                initial={false}
                animate={{ width: `${volunteerPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500"
              />
            </div>
          </div>
        )}

        {/* Resolved verification indicator */}
        {issue.displayStatus === 'Fixed' && (
          <div className="mt-3 inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span className="tabular-nums">
              {issue.verifiedFixedCount ?? 0} neighbors confirmed fixed
            </span>
          </div>
        )}

        {/* Bottom action bar */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-1.5">
            {/* Spring-animated Upvote / "Me Too" Confirmation Button */}
            <motion.button
              key={popKey}
              type="button"
              onClick={handleUpvoteClick}
              initial={popKey > 0 ? { scale: 0.88 } : false}
              animate={popKey > 0 ? { scale: [0.88, 1.18, 0.96, 1] } : { scale: 1 }}
              transition={{ type: 'spring', stiffness: 520, damping: 16 }}
              whileTap={{ scale: 0.9 }}
              aria-pressed={Boolean(issue.hasUpvoted)}
              title='Confirm "Me Too" instead of filing a duplicate'
              className={`relative inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                issue.hasUpvoted
                  ? 'border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-600/25'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              {popKey > 0 && issue.hasUpvoted && (
                <motion.span
                  initial={{ scale: 0.7, opacity: 0.65 }}
                  animate={{ scale: 1.55, opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 rounded-xl border-2 border-blue-500"
                />
              )}
              <ArrowBigUp className={`h-4 w-4 ${issue.hasUpvoted ? 'fill-white' : ''}`} />
              <span>Me Too</span>
              <span className="tabular-nums opacity-90">· {issue.upvotes}</span>
            </motion.button>

            {/* Quick comment count */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(issue);
              }}
              aria-label={`${issue.comments.length} comments`}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span className="tabular-nums">{issue.comments.length}</span>
            </button>
          </div>

          {/* Quick Share button (opens Copy / WhatsApp / QR modal) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onShare(issue);
            }}
            aria-label="Share repair request"
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Share</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}
