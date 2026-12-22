import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  CheckCircle2,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type { NotificationItem } from '../types';

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  onOpenReport: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onNotificationClick: (item: NotificationItem) => void;
  isLiveApi: boolean;
}

export function Navbar({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onOpenReport,
  notifications,
  onMarkAllRead,
  onNotificationClick,
  isLiveApi,
}: NavbarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  // Cmd/Ctrl + K quick focus for the search input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close notifications popover on outside click
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchQuery);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/75 bg-white/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Minimalist Civic Tech logo */}
        <a
          href="#top"
          className="group flex shrink-0 items-center gap-2.5 focus:outline-none"
        >
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500 text-white shadow-sm shadow-blue-600/25 transition-transform duration-200 group-hover:scale-105">
            <MapPin className="h-4.5 w-4.5" strokeWidth={2.4} />
            <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" />
          </div>
          <div className="hidden sm:block">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-[17px] font-extrabold tracking-tight text-slate-900">
                FixLocal
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                  isLiveApi
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                    : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/80'
                }`}
                title={
                  isLiveApi
                    ? 'Connected to WildFly Jakarta EE REST API'
                    : 'Running with interactive sample data (starts Live mode automatically when WildFly runs)'
                }
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isLiveApi ? 'bg-emerald-500' : 'bg-blue-500'
                  }`}
                />
                {isLiveApi ? 'Live' : 'Hub'}
              </span>
            </div>
            <p className="-mt-0.5 text-[11px] font-medium text-slate-500">
              Community Repair Network
            </p>
          </div>
        </a>

        {/* Quick Search Bar */}
        <form onSubmit={handleFormSubmit} className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search streets, issues, or CR-XXXX code..."
            className="w-full rounded-xl border border-slate-200/90 bg-slate-100/75 py-2 pr-16 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-blue-500/60 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 items-center gap-0.5 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-semibold text-slate-400 shadow-2xs sm:inline-flex">
              Ctrl K
            </kbd>
          )}
        </form>

        {/* Actions cluster */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {/* Primary CTA */}
          <motion.button
            type="button"
            onClick={onOpenReport}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/25 transition-colors hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 focus:outline-none sm:px-4"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            <span className="hidden md:inline">Report an Issue</span>
            <span className="md:hidden">Report</span>
          </motion.button>

          {/* Notifications bell + popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              className="relative flex h-9.5 w-9.5 cursor-pointer items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                  <span className="animate-urgent-ping absolute inline-flex h-full w-full rounded-full bg-rose-400" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-500" />
                </span>
              )}
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute right-0 mt-2.5 w-80 overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-xl shadow-slate-900/10 backdrop-blur-xl sm:w-96"
                >
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-xs font-bold tracking-wide text-slate-900 uppercase">
                      Neighborhood Updates
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="space-y-1">
                    {notifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onNotificationClick(item);
                          setNotifOpen(false);
                        }}
                        className={`flex w-full cursor-pointer items-start gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-slate-50 ${
                          item.unread ? 'bg-blue-50/50' : ''
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            item.type === 'fixed'
                              ? 'bg-emerald-100 text-emerald-700'
                              : item.type === 'progress'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {item.type === 'fixed' ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : item.type === 'progress' ? (
                            <Wrench className="h-4 w-4" />
                          ) : (
                            <Sparkles className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-semibold text-slate-900">
                              {item.title}
                            </p>
                            <span className="shrink-0 text-[11px] text-slate-400">
                              {item.time}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                            {item.detail}
                          </p>
                        </div>
                        {item.unread && (
                          <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                        )}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Resident avatar */}
          <button
            type="button"
            title="Signed in as Resident Neighbor"
            className="hidden h-9.5 w-9.5 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-blue-100 to-emerald-100 p-0.5 transition-transform hover:scale-105 sm:block"
          >
            <img
              src="https://api.dicebear.com/9.x/notionists/svg?seed=Resident&backgroundColor=eff6ff"
              alt="Resident avatar"
              className="h-full w-full rounded-[9px] object-cover"
            />
          </button>
        </div>
      </div>
    </header>
  );
}
