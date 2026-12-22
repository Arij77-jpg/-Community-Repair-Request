import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Hammer,
  Plus,
  Search,
  Smile,
} from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';

interface HeroBentoProps {
  fixedCount: number;
  activeCount: number;
  urgentCount: number;
  onOpenReport: () => void;
  onFocusTracker: () => void;
}

const statCardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: 0.08 + i * 0.07,
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

export function HeroBento({
  fixedCount,
  activeCount,
  urgentCount,
  onOpenReport,
  onFocusTracker,
}: HeroBentoProps) {
  const stats = [
    {
      label: 'Issues fixed this month',
      value: 140 + fixedCount,
      suffix: '',
      trend: '+18% vs last mo',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600 ring-emerald-200/70',
      trendClass: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Avg. response time',
      value: 18,
      suffix: 'h',
      trend: '4h faster',
      icon: Clock,
      iconBg: 'bg-blue-50 text-blue-600 ring-blue-200/70',
      trendClass: 'text-blue-700 bg-blue-50',
    },
    {
      label: 'Active repairs now',
      value: activeCount,
      suffix: '',
      trend: `${urgentCount} urgent`,
      icon: Hammer,
      iconBg: 'bg-amber-50 text-amber-600 ring-amber-200/70',
      trendClass: 'text-rose-700 bg-rose-50',
    },
    {
      label: 'Neighbor satisfaction',
      value: 94,
      suffix: '%',
      trend: 'Based on 320 fixes',
      icon: Smile,
      iconBg: 'bg-violet-50 text-violet-600 ring-violet-200/70',
      trendClass: 'text-violet-700 bg-violet-50',
    },
  ];

  return (
    <section id="top" className="mx-auto max-w-7xl px-4 pt-6 pb-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Hero Bento Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl border border-slate-200/85 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7"
        >
          {/* Ambient glow shapes inside hero card */}
          <div className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-12 h-56 w-56 rounded-full bg-emerald-400/12 blur-3xl" />
          <div className="dot-grid pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_top_right,black_30%,transparent_75%)]" />

          <div className="relative z-10 flex h-full flex-col justify-between gap-6">
            <div>
              {/* Live eyebrow pill */}
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/85 px-3 py-1 text-xs font-semibold text-emerald-800 backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-urgent-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                Live neighborhood hub · Crews active today
              </div>

              <h1 className="mt-4 max-w-xl font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.08]">
                Spotted something broken?{' '}
                <span className="bg-gradient-to-r from-blue-600 to-emerald-500 bg-clip-text text-transparent">
                  Let&apos;s fix it together.
                </span>
              </h1>

              <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-slate-600">
                Report potholes, dark street lamps, or park hazards in under 60 seconds.
                Upvote neighbor priorities and follow every repair transparently from
                report to resolution.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <motion.button
                type="button"
                onClick={onOpenReport}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-slate-900/15 transition-colors hover:bg-blue-600"
              >
                <Plus className="h-4 w-4" strokeWidth={2.5} />
                Report a Repair
              </motion.button>

              <button
                type="button"
                onClick={onFocusTracker}
                className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white/90 px-4.5 py-3 text-sm font-semibold text-slate-700 transition-all hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-700"
              >
                <Search className="h-4 w-4" />
                Track by Ticket Code
              </button>

              <span className="hidden items-center gap-1 text-xs font-medium text-slate-400 sm:inline-flex">
                No account required
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </motion.div>

        {/* Right Bento Stats Cluster (2x2) */}
        <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:col-span-5">
          {stats.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                custom={i}
                variants={statCardVariants}
                initial="hidden"
                animate="visible"
                whileHover={{ y: -3 }}
                className="group relative flex flex-col justify-between rounded-3xl border border-slate-200/85 bg-white p-4.5 shadow-sm transition-shadow duration-200 hover:border-slate-300/90 hover:shadow-md sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-2xl ring-1 transition-transform duration-200 group-hover:scale-105 ${stat.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span
                    className={`hidden rounded-full px-2 py-0.5 text-[10px] font-semibold sm:inline-flex ${stat.trendClass}`}
                  >
                    {stat.trend}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[30px]">
                    <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-slate-500 sm:text-[13px]">
                    {stat.label}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
