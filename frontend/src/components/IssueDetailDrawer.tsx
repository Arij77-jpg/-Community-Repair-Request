import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowBigUp,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  HandHeart,
  MapPin,
  MessageSquare,
  Send,
  Share2,
  ShieldCheck,
  ThumbsUp,
  Truck,
  X,
} from 'lucide-react';
import type { RepairIssue } from '../types';
import { CATEGORY_MAP, PRIORITY_META } from '../data/mockData';
import { CategoryIcon, IssuePhoto } from './CategoryIcon';
import { BeforeAfterSlider } from './BeforeAfterSlider';

interface IssueDetailDrawerProps {
  issue: RepairIssue | null;
  onClose: () => void;
  onUpvote: (id: string) => void;
  onAddComment: (issueId: string, body: string) => void;
  onVerifyFix: (issueId: string, verdict: 'fixed' | 'broken') => void;
  onJoinVolunteer: (issueId: string) => void;
  onShare: (issue: RepairIssue) => void;
}

const DELIVERY_STEPS = [
  { step: 1, title: 'Reported', sub: 'Logged in hub' },
  { step: 2, title: 'Verified', sub: 'Community backed' },
  { step: 3, title: 'In Progress', sub: 'Crew assigned' },
  { step: 4, title: 'Repaired', sub: 'Ready to verify' },
] as const;

export function IssueDetailDrawer({
  issue,
  onClose,
  onUpvote,
  onAddComment,
  onVerifyFix,
  onJoinVolunteer,
  onShare,
}: IssueDetailDrawerProps) {
  const [commentText, setCommentText] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!issue) return;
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
  }, [issue, onClose]);

  const handleCopy = async (code: string) => {
    await navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!issue || !commentText.trim()) return;
    onAddComment(issue.id, commentText.trim());
    setCommentText('');
  };

  const currentStage = issue
    ? issue.trackingStage ??
      (issue.displayStatus === 'Fixed' ? 4 : issue.displayStatus === 'In Progress' ? 3 : 1)
    : 1;

  const hasBeforeAfter =
    issue?.displayStatus === 'Fixed' &&
    Boolean(issue.beforeImageUrl) &&
    Boolean(issue.afterImageUrl);

  return (
    <AnimatePresence>
      {issue && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl shadow-slate-900/20"
          >
            {/* Header Visual: Before/After slider for Fixed issues */}
            <div className="relative h-60 shrink-0 overflow-hidden bg-slate-100">
              {hasBeforeAfter ? (
                <BeforeAfterSlider
                  beforeSrc={issue.beforeImageUrl!}
                  afterSrc={issue.afterImageUrl!}
                  alt={issue.title}
                  slug={issue.categorySlug}
                  className="h-full w-full"
                />
              ) : (
                <>
                  <IssuePhoto
                    src={issue.imageUrl}
                    alt={issue.title}
                    slug={issue.categorySlug}
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/15 to-transparent" />
                </>
              )}

              {/* Top controls */}
              <div className="absolute top-4 right-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onShare(issue)}
                  aria-label="Share issue"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/90 text-slate-800 shadow-md backdrop-blur-md hover:bg-white"
                >
                  <Share2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close issue detail"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/90 text-slate-800 shadow-md backdrop-blur-md hover:bg-white"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {!hasBeforeAfter && (
                <div className="absolute inset-x-5 bottom-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-800 backdrop-blur-md">
                      <span style={{ color: CATEGORY_MAP[issue.categorySlug].color }}>
                        <CategoryIcon slug={issue.categorySlug} className="h-3.5 w-3.5" />
                      </span>
                      {CATEGORY_MAP[issue.categorySlug].shortName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold backdrop-blur-md ${
                        PRIORITY_META[issue.priority].badgeClass
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          PRIORITY_META[issue.priority].dotClass
                        }`}
                      />
                      {PRIORITY_META[issue.priority].label}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl leading-snug font-extrabold text-white">
                    {issue.title}
                  </h2>
                </div>
              )}
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {hasBeforeAfter && (
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Repaired · Drag photo above to compare
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl leading-snug font-extrabold text-slate-900">
                    {issue.title}
                  </h2>
                </div>
              )}

              {/* Location + Tracking Code + Me Too */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/85 bg-slate-50/75 p-3.5">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                    <span className="truncate">{issue.location}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
                    <Clock className="h-3 w-3" />
                    <span>Reported {issue.age}</span>
                    {issue.trackingCode !== 'LIVE-PUBLIC' && (
                      <>
                        <span>·</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(issue.trackingCode)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 ring-1 ring-slate-200 hover:ring-blue-300"
                        >
                          {issue.trackingCode}
                          {copied ? (
                            <Check className="h-2.5 w-2.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-2.5 w-2.5 text-slate-400" />
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => onUpvote(issue.id)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                    issue.hasUpvoted
                      ? 'border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-600/25'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700'
                  }`}
                >
                  <ArrowBigUp className={`h-4 w-4 ${issue.hasUpvoted ? 'fill-white' : ''}`} />
                  <span className="tabular-nums">{issue.upvotes}</span>
                  <span>{issue.hasUpvoted ? 'Confirmed' : 'Me Too'}</span>
                </motion.button>
              </div>

              {/* Delivery-Style 4-Step Repair Tracking Progress Bar */}
              <div className="rounded-2xl border border-slate-200/85 bg-white p-4 shadow-2xs">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-700 uppercase">
                    <Truck className="h-3.5 w-3.5 text-blue-600" />
                    Repair Tracking
                  </h3>
                  {issue.eta && (
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                      {issue.eta}
                    </span>
                  )}
                </div>

                {/* Progress Track */}
                <div className="relative mb-3 px-2">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${((currentStage - 1) / 3) * 100}%` }}
                      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                      className={`h-full rounded-full ${
                        currentStage === 4
                          ? 'bg-gradient-to-r from-blue-600 to-emerald-500'
                          : 'bg-blue-600'
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {DELIVERY_STEPS.map((s) => {
                    const done = s.step <= currentStage;
                    const isCurrent = s.step === currentStage;
                    return (
                      <div key={s.step} className="text-center">
                        <div
                          className={`mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-extrabold transition-all ${
                            done
                              ? currentStage === 4
                                ? 'bg-emerald-500 text-white'
                                : isCurrent
                                  ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                                  : 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          {done && s.step < currentStage ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            s.step
                          )}
                        </div>
                        <p
                          className={`text-[10px] font-bold leading-tight ${
                            done ? 'text-slate-900' : 'text-slate-400'
                          }`}
                        >
                          {s.title}
                        </p>
                        <p className="mt-0.5 hidden text-[9px] text-slate-400 sm:block">
                          {s.sub}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {issue.assignedTeam && (
                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
                    <span className="text-slate-500">Assigned team</span>
                    <span className="font-bold text-slate-800">{issue.assignedTeam}</span>
                  </div>
                )}
              </div>

              {/* Community Verification Prompt for Repaired Issues */}
              {issue.displayStatus === 'Fixed' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/60 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-emerald-950">
                        Community Verification
                      </h3>
                      <p className="mt-0.5 text-xs text-emerald-800/80">
                        Walked by recently? Confirm the repair to earn <strong>+25 pts</strong>.
                      </p>
                    </div>
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => onVerifyFix(issue.id, 'fixed')}
                      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                        issue.userVerification === 'fixed'
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                          : 'border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-100/60'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      Yes, it&apos;s fixed! ({issue.verifiedFixedCount ?? 0})
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => onVerifyFix(issue.id, 'broken')}
                      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                        issue.userVerification === 'broken'
                          ? 'border-rose-600 bg-rose-600 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:text-rose-700'
                      }`}
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Still broken ({issue.stillBrokenCount ?? 0})
                    </motion.button>
                  </div>
                </motion.div>
              )}

              {/* Community Fix Volunteer Event Card */}
              {issue.isCommunityFix && (
                <div className="rounded-2xl border border-teal-200 bg-teal-50/75 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-800">
                        <Calendar className="h-3.5 w-3.5" />
                        {issue.volunteerEventDate}
                      </span>
                      <p className="mt-0.5 text-xs font-semibold text-teal-700">
                        {issue.volunteersJoined}/{issue.volunteersGoal} neighbors signed up
                      </p>
                    </div>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onJoinVolunteer(issue.id)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors ${
                        issue.hasJoinedVolunteer
                          ? 'bg-emerald-600'
                          : 'bg-teal-600 hover:bg-teal-700'
                      }`}
                    >
                      <HandHeart className="h-4 w-4" />
                      {issue.hasJoinedVolunteer ? 'Joined!' : 'Join & Help'}
                    </motion.button>
                  </div>
                </div>
              )}

              {/* Description */}
              <div>
                <h3 className="mb-1.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
                  Description
                </h3>
                <p className="text-sm leading-relaxed text-slate-700">{issue.description}</p>
              </div>

              {/* Activity Timeline */}
              <div>
                <h3 className="mb-2.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
                  Activity Log
                </h3>
                <ol className="space-y-3 border-l-2 border-slate-100 pl-4">
                  {issue.history.map((entry, idx) => (
                    <li key={`${entry.changedAt}-${idx}`} className="relative">
                      <span
                        className={`absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-white ${
                          entry.toStatus === 'Fixed'
                            ? 'bg-emerald-500'
                            : entry.toStatus === 'In Progress'
                              ? 'bg-blue-600'
                              : 'bg-amber-500'
                        }`}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {entry.toStatus}
                        </span>
                        <span className="text-[11px] text-slate-400">{entry.changedAt}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">{entry.note}</p>
                      <p className="text-[11px] font-medium text-slate-400">by {entry.by}</p>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Neighbor & Crew Comments */}
              <div>
                <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Community Updates ({issue.comments.length})
                </h3>

                <div className="space-y-2.5">
                  {issue.comments.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-4 text-center text-xs text-slate-500">
                      No comments yet — share an update or confirm if you saw this issue too.
                    </p>
                  ) : (
                    issue.comments.map((comment) => (
                      <div
                        key={comment.id}
                        className={`rounded-2xl border p-3 ${
                          comment.role === 'Repair Team'
                            ? 'border-blue-200/80 bg-blue-50/60'
                            : 'border-slate-200/80 bg-slate-50/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                            {comment.role === 'Repair Team' && (
                              <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                            )}
                            {comment.author}
                            {comment.role === 'Repair Team' && (
                              <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white uppercase">
                                Official
                              </span>
                            )}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {comment.createdAt}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-700">
                          {comment.body}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Comment Composer Footer */}
            <form
              onSubmit={handleCommentSubmit}
              className="flex items-center gap-2 border-t border-slate-100 bg-white px-5 py-3.5"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a helpful neighbor update..."
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              <motion.button
                type="submit"
                whileTap={{ scale: 0.94 }}
                disabled={!commentText.trim()}
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
              >
                <Send className="h-4 w-4" />
              </motion.button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
