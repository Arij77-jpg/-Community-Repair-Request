import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowBigUp,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { DisplayStatus, RepairIssue } from '../types';
import { CATEGORY_MAP, PRIORITY_META, STATUS_META } from '../data/mockData';
import { CategoryIcon, IssuePhoto } from './CategoryIcon';

interface IssueDetailDrawerProps {
  issue: RepairIssue | null;
  onClose: () => void;
  onUpvote: (id: string) => void;
  onAddComment: (issueId: string, body: string) => void;
}

const STEPS: DisplayStatus[] = ['Pending', 'In Progress', 'Fixed'];

export function IssueDetailDrawer({
  issue,
  onClose,
  onUpvote,
  onAddComment,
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
            {/* Header Photo */}
            <div className="relative h-56 shrink-0 overflow-hidden bg-slate-100">
              <IssuePhoto
                src={issue.imageUrl}
                alt={issue.title}
                slug={issue.categorySlug}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/15 to-transparent" />

              <button
                type="button"
                onClick={onClose}
                aria-label="Close issue detail"
                className="absolute top-4 right-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/90 text-slate-800 shadow-md backdrop-blur-md transition-colors hover:bg-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>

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
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {/* Location + Tracking Code + Upvote */}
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
                  <span>{issue.hasUpvoted ? 'Boosted' : 'Boost'}</span>
                </motion.button>
              </div>

              {/* Status Progress Stepper */}
              <div>
                <h3 className="mb-2.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
                  Repair Progress
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {STEPS.map((step, idx) => {
                    const currentIdx = STATUS_META[issue.displayStatus].stepIndex;
                    const done = idx <= currentIdx;
                    return (
                      <div key={step} className="space-y-1.5">
                        <div
                          className={`h-2 rounded-full transition-colors ${
                            done
                              ? issue.displayStatus === 'Fixed'
                                ? 'bg-emerald-500'
                                : 'bg-blue-600'
                              : 'bg-slate-200'
                          }`}
                        />
                        <div className="flex items-center gap-1 text-[11px] font-semibold">
                          {done && (
                            <CheckCircle2
                              className={`h-3 w-3 ${
                                issue.displayStatus === 'Fixed'
                                  ? 'text-emerald-600'
                                  : 'text-blue-600'
                              }`}
                            />
                          )}
                          <span className={done ? 'text-slate-900' : 'text-slate-400'}>
                            {step}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Description */}
              <div>
                <h3 className="mb-1.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
                  Description
                </h3>
                <p className="text-sm leading-relaxed text-slate-700">
                  {issue.description}
                </p>
              </div>

              {/* Activity Timeline */}
              <div>
                <h3 className="mb-2.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
                  Status Timeline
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
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Community Updates ({issue.comments.length})
                  </h3>
                </div>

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
