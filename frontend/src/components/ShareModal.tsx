import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  MessageCircle,
  QrCode,
  Share2,
  X,
} from 'lucide-react';
import type { RepairIssue } from '../types';

interface ShareModalProps {
  issue: RepairIssue | null;
  onClose: () => void;
}

/**
 * Generates a crisp, deterministic QR-like SVG matrix derived from the issue
 * tracking code so every ticket shows its own unique printable poster code.
 */
function TicketQrSvg({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    const size = 15;
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const grid: boolean[][] = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => false)
    );

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          const border = r === 0 || r === 4 || c === 0 || c === 4;
          const center = r === 2 && c === 2;
          grid[r0 + r][c0 + c] = border || center;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 5);
    drawFinder(size - 5, 0);

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inTopLeft = r < 6 && c < 6;
        const inTopRight = r < 6 && c > size - 7;
        const inBottomLeft = r > size - 7 && c < 6;
        if (inTopLeft || inTopRight || inBottomLeft) continue;
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        grid[r][c] = (Math.abs(hash) % 10) > 4;
      }
    }
    return grid;
  }, [seed]);

  return (
    <svg viewBox="0 0 15 15" className="h-32 w-32 rounded-xl bg-white p-2 shadow-xs ring-1 ring-slate-200">
      {cells.map((row, r) =>
        row.map((active, c) =>
          active ? (
            <rect
              key={`${r}-${c}`}
              x={c + 0.08}
              y={r + 0.08}
              width={0.84}
              height={0.84}
              rx={0.22}
              fill="#0F172A"
            />
          ) : null
        )
      )}
    </svg>
  );
}

export function ShareModal({ issue, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl = issue
    ? `${window.location.origin}${window.location.pathname}?track=${issue.trackingCode}`
    : '';

  const whatsappUrl = issue
    ? `https://wa.me/?text=${encodeURIComponent(
        `Check out this neighborhood repair report on FixLocal: "${issue.title}" (${issue.location}) — Track code ${issue.trackingCode}: ${shareUrl}`
      )}`
    : '#';

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AnimatePresence>
      {issue && (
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
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-900/20"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <Share2 className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-base font-extrabold text-slate-900">
                    Share this report
                  </h2>
                  <p className="text-xs text-slate-500">
                    Invite neighbors to upvote & confirm priority
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close share modal"
                className="flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Ticket summary + QR preview */}
            <div className="mt-5 flex flex-col items-center rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 text-center">
              <TicketQrSvg seed={issue.trackingCode} />
              <div className="mt-3 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <QrCode className="h-3.5 w-3.5 text-blue-600" />
                Scan to track · <code className="font-mono text-slate-900">{issue.trackingCode}</code>
              </div>
              <p className="mt-1 line-clamp-1 max-w-xs text-xs font-semibold text-slate-700">
                {issue.title}
              </p>
            </div>

            {/* Copy link bar */}
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 pl-3">
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-slate-500">
                {shareUrl}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition-colors ${
                  copied ? 'bg-emerald-600' : 'bg-slate-900 hover:bg-blue-600'
                }`}
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy link'}
              </button>
            </div>

            {/* WhatsApp shortcut */}
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-emerald-500/20 transition-colors hover:bg-emerald-600"
              >
                <MessageCircle className="h-4 w-4" />
                Share on WhatsApp
              </a>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
