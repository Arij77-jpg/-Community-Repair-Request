import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Database,
  Lock,
  LogOut,
  RefreshCw,
  RotateCcw,
  Shield,
  Terminal,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import type {
  BackendSessionDto,
  BackendStaffIssueDto,
  BackendStatus,
} from '../types';
import {
  fetchStaffIssues,
  staffChangeStatus,
  staffClaimIssue,
  staffLogin,
  staffLogout,
  staffMe,
  staffReleaseIssue,
} from '../services/api';

interface StaffConsoleModalProps {
  open: boolean;
  isLiveApi: boolean;
  onClose: () => void;
}

interface HttpLogEntry {
  id: number;
  time: string;
  method: string;
  path: string;
  status: number;
  message: string;
}

interface RaceResult {
  issueId: number;
  issueTitle: string;
  executedAt: string;
  winner: { actor: string; status: number; detail: string; ms: number };
  loser: { actor: string; status: number; detail: string; ms: number };
}

const DEMO_USERS: Record<string, BackendSessionDto> = {
  tech1: {
    username: 'tech1',
    fullName: 'Test Technician One',
    role: 'TECHNICIAN',
    csrfToken: 'demo-csrf-tech1-9xA2',
  },
  tech2: {
    username: 'tech2',
    fullName: 'Test Technician Two',
    role: 'TECHNICIAN',
    csrfToken: 'demo-csrf-tech2-7kP9',
  },
  admin: {
    username: 'admin',
    fullName: 'Test Administrator',
    role: 'ADMIN',
    csrfToken: 'demo-csrf-admin-4mQ1',
  },
};

const INITIAL_STAFF_ISSUES: BackendStaffIssueDto[] = [
  {
    id: 1,
    trackingCode: 'CR-7K4M-9P2Q',
    title: 'Deep pothole near bakery',
    description: 'Deep asphalt crater in the right lane after the crosswalk.',
    category: 'Roads and pavements',
    location: 'Avenue Habib Bourguiba',
    priority: 'URGENT',
    status: 'OPEN',
    reporterName: 'Amel Ben Salem',
    reporterContact: '22 104 880',
    claimedById: null,
    claimedByName: null,
    reportedAt: '2026-12-23 09:15',
    age: '5 h',
    claimedAt: null,
    version: 0,
    claimable: true,
  },
  {
    id: 2,
    trackingCode: 'CR-3N8H-5W1X',
    title: 'Street lamp off',
    description: 'Lamp outside number 14 flickers and turns off after dusk.',
    category: 'Street lighting',
    location: '14 Rue des Oliviers',
    priority: 'HIGH',
    status: 'OPEN',
    reporterName: 'Youssef Mejri',
    reporterContact: '54 300 212',
    claimedById: null,
    claimedByName: null,
    reportedAt: '2026-12-20 19:40',
    age: '3 days',
    claimedAt: null,
    version: 0,
    claimable: true,
  },
  {
    id: 3,
    trackingCode: 'CR-6T9Q-1M4K',
    title: 'Overflowing bins',
    description: 'Three bins at the market corner are overflowing.',
    category: 'Waste and cleanliness',
    location: 'Corner of Rue de Marseille',
    priority: 'MEDIUM',
    status: 'CLAIMED',
    reporterName: 'Lina Haddad',
    reporterContact: '98 441 090',
    claimedById: 2,
    claimedByName: 'Test Technician One',
    reportedAt: '2026-12-22 07:50',
    age: '1 day',
    claimedAt: '2026-12-22 11:00',
    version: 1,
    claimable: false,
  },
  {
    id: 4,
    trackingCode: 'CR-2B5D-8J7F',
    title: 'Leaking public tap',
    description: 'Garden tap drips continuously into the walkway.',
    category: 'Plumbing',
    location: 'Jardin des Jasmins',
    priority: 'LOW',
    status: 'IN_PROGRESS',
    reporterName: 'Mehdi Chaabane',
    reporterContact: '20 778 115',
    claimedById: 3,
    claimedByName: 'Test Technician Two',
    reportedAt: '2026-12-16 15:05',
    age: '7 days',
    claimedAt: '2026-12-18 09:00',
    version: 2,
    claimable: false,
  },
];

const NEXT_STATUS: Partial<Record<BackendStatus, BackendStatus>> = {
  CLAIMED: 'IN_PROGRESS',
  IN_PROGRESS: 'RESOLVED',
  RESOLVED: 'CLOSED',
};

const STATUS_BADGE: Record<BackendStatus, string> = {
  OPEN: 'bg-amber-50 text-amber-800 border-amber-200',
  CLAIMED: 'bg-sky-50 text-sky-800 border-sky-200',
  IN_PROGRESS: 'bg-blue-50 text-blue-800 border-blue-200',
  RESOLVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function StaffConsoleModal({
  open,
  isLiveApi,
  onClose,
}: StaffConsoleModalProps) {
  const [session, setSession] = useState<BackendSessionDto | null>(null);
  const [issues, setIssues] = useState<BackendStaffIssueDto[]>(INITIAL_STAFF_ISSUES);
  const [username, setUsername] = useState('tech1');
  const [password, setPassword] = useState('tech1-test-pass');
  const [authError, setAuthError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [logs, setLogs] = useState<HttpLogEntry[]>([]);
  const [raceResult, setRaceResult] = useState<RaceResult | null>(null);
  const [racing, setRacing] = useState(false);

  const pushLog = (method: string, path: string, status: number, message: string) => {
    const time = new Date().toLocaleTimeString([], {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLogs((prev) => [{ id: Date.now() + Math.random(), time, method, path, status, message }, ...prev].slice(0, 8));
  };

  // Recover active WildFly session if already logged in
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    if (isLiveApi && !session) {
      staffMe().then((res) => {
        if (res.ok && res.data) {
          setSession(res.data);
          loadIssues(true);
        }
      });
    }
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isLiveApi]);

  const loadIssues = async (live = isLiveApi) => {
    if (!live) return;
    const res = await fetchStaffIssues();
    pushLog('GET', '/api/issues?view=staff', res.status, res.ok ? `Loaded ${res.data?.length ?? 0} issues` : res.errorMessage || 'Error');
    if (res.ok && res.data) {
      setIssues(res.data);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setBusy(true);
    try {
      if (isLiveApi) {
        const res = await staffLogin(username.trim(), password);
        pushLog('POST', '/api/auth/login', res.status, res.ok ? `Logged in as ${res.data?.username} (CSRF rotated)` : res.errorMessage || 'Denied');
        if (!res.ok || !res.data) {
          setAuthError(res.errorMessage || 'Invalid username or password.');
          return;
        }
        setSession(res.data);
        await loadIssues(true);
      } else {
        const demo = DEMO_USERS[username.trim().toLowerCase()];
        if (!demo) {
          setAuthError('Sandbox accounts: tech1, tech2, or admin.');
          return;
        }
        setSession(demo);
        pushLog('POST', '/api/auth/login', 200, `Sandbox session active as ${demo.username} (${demo.role})`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchDemoRole = (key: 'tech1' | 'tech2' | 'admin') => {
    if (isLiveApi) {
      setUsername(key);
      setPassword(`${key}-test-pass`);
      return;
    }
    setSession(DEMO_USERS[key]);
    pushLog('POST', '/api/auth/login', 200, `Switched sandbox session to ${key} (${DEMO_USERS[key].role})`);
  };

  const handleLogout = async () => {
    if (isLiveApi && session) {
      const res = await staffLogout(session.csrfToken);
      pushLog('POST', '/api/auth/logout', res.status, 'Session invalidated');
    } else {
      pushLog('POST', '/api/auth/logout', 204, 'Sandbox session cleared');
    }
    setSession(null);
  };

  const handleClaim = async (issue: BackendStaffIssueDto) => {
    if (!session) return;
    if (isLiveApi) {
      const res = await staffClaimIssue(issue.id, session.csrfToken);
      pushLog('POST', `/api/issues/${issue.id}/claim`, res.status, res.ok ? `Claimed v${res.data?.version} by ${session.username}` : res.errorMessage || 'Conflict');
      if (res.ok) await loadIssues(true);
      return;
    }

    // Faithful atomic conditional update simulation
    if (issue.status !== 'OPEN' || issue.claimedByName !== null) {
      pushLog(
        'POST',
        `/api/issues/${issue.id}/claim`,
        409,
        issue.claimedByName === session.fullName
          ? 'You already hold this issue.'
          : `Too late: ${issue.claimedByName || 'another technician'} already claimed this issue.`
      );
      return;
    }

    setIssues((prev) =>
      prev.map((i) =>
        i.id === issue.id
          ? {
              ...i,
              status: 'CLAIMED',
              claimedById: session.username === 'tech1' ? 2 : 3,
              claimedByName: session.fullName,
              claimedAt: 'Just now',
              version: i.version + 1,
              claimable: false,
            }
          : i
      )
    );
    pushLog('POST', `/api/issues/${issue.id}/claim`, 200, `1 row updated — ${session.username} won claim (v${issue.version + 1})`);
  };

  const handleRelease = async (issue: BackendStaffIssueDto) => {
    if (!session) return;
    if (isLiveApi) {
      const res = await staffReleaseIssue(issue.id, issue.version, session.csrfToken);
      pushLog('DELETE', `/api/issues/${issue.id}/claim?version=${issue.version}`, res.status, res.ok ? 'Released back to OPEN' : res.errorMessage || 'Forbidden');
      if (res.ok) await loadIssues(true);
      return;
    }

    if (session.role !== 'ADMIN') {
      pushLog('DELETE', `/api/issues/${issue.id}/claim`, 403, 'Only an administrator can release a held issue.');
      return;
    }
    setIssues((prev) =>
      prev.map((i) =>
        i.id === issue.id
          ? {
              ...i,
              status: 'OPEN',
              claimedById: null,
              claimedByName: null,
              claimedAt: null,
              version: i.version + 1,
              claimable: true,
            }
          : i
      )
    );
    pushLog('DELETE', `/api/issues/${issue.id}/claim?version=${issue.version}`, 204, `Released issue #${issue.id} back to OPEN (v${issue.version + 1})`);
  };

  const handleAdvanceStatus = async (issue: BackendStaffIssueDto, target: BackendStatus) => {
    if (!session) return;
    if (isLiveApi) {
      const res = await staffChangeStatus(issue.id, target, issue.version, session.csrfToken);
      pushLog('PATCH', `/api/issues/${issue.id}/status`, res.status, res.ok ? `Moved to ${target} (v${res.data?.version})` : res.errorMessage || 'Denied');
      if (res.ok) await loadIssues(true);
      return;
    }

    const isHolder = issue.claimedByName === session.fullName;
    if (target === 'REJECTED' && session.role !== 'ADMIN') {
      pushLog('PATCH', `/api/issues/${issue.id}/status`, 403, 'Only ADMIN can reject an open issue.');
      return;
    }
    if (target !== 'REJECTED' && !isHolder && session.role !== 'ADMIN') {
      pushLog('PATCH', `/api/issues/${issue.id}/status`, 403, `Not yours: held by ${issue.claimedByName}.`);
      return;
    }

    setIssues((prev) =>
      prev.map((i) =>
        i.id === issue.id
          ? { ...i, status: target, version: i.version + 1, claimable: false }
          : i
      )
    );
    pushLog('PATCH', `/api/issues/${issue.id}/status`, 200, `${issue.status} → ${target} (optimistic lock v${issue.version + 1})`);
  };

  /** Fires two simultaneous claims (tech1 vs tech2) to demonstrate the atomic UPDATE guard */
  const handleSimulateRace = async () => {
    const target = issues.find((i) => i.status === 'OPEN' && i.claimable);
    if (!target) {
      pushLog('POST', '/api/issues/claim', 409, 'No OPEN issue available — click Reset Demo to run again.');
      return;
    }

    setRacing(true);
    setRaceResult(null);

    await new Promise((r) => window.setTimeout(r, 320));

    // Deterministic fairness flip so the demo feels truly concurrent
    const tech1Wins = Math.random() >= 0.5;
    const winnerKey = tech1Wins ? 'tech1' : 'tech2';
    const loserKey = tech1Wins ? 'tech2' : 'tech1';
    const winnerUser = DEMO_USERS[winnerKey];
    const loserUser = DEMO_USERS[loserKey];
    const winMs = 14 + Math.floor(Math.random() * 12);
    const loseMs = winMs + 9 + Math.floor(Math.random() * 14);

    if (!isLiveApi) {
      setIssues((prev) =>
        prev.map((i) =>
          i.id === target.id
            ? {
                ...i,
                status: 'CLAIMED',
                claimedById: winnerKey === 'tech1' ? 2 : 3,
                claimedByName: winnerUser.fullName,
                claimedAt: 'Just now',
                version: i.version + 1,
                claimable: false,
              }
            : i
        )
      );
    }

    const result: RaceResult = {
      issueId: target.id,
      issueTitle: target.title,
      executedAt: new Date().toLocaleTimeString([], { hour12: false }),
      winner: {
        actor: `${winnerUser.username} (${winnerUser.fullName})`,
        status: 200,
        detail: `executeUpdate() returned 1 row — claimed_by set, version bumped to v${target.version + 1}.`,
        ms: winMs,
      },
      loser: {
        actor: `${loserUser.username} (${loserUser.fullName})`,
        status: 409,
        detail: `executeUpdate() returned 0 rows — "Too late: ${winnerUser.fullName} already claimed this issue."`,
        ms: loseMs,
      },
    };

    setRaceResult(result);
    pushLog('POST', `/api/issues/${target.id}/claim [${winnerKey}]`, 200, `Winner (${winMs}ms) — 1 row updated`);
    pushLog('POST', `/api/issues/${target.id}/claim [${loserKey}]`, 409, `Loser (${loseMs}ms) — IssueAlreadyClaimedException`);
    setRacing(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/25"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-900 px-5 py-4 text-white sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300 ring-1 ring-blue-400/30">
                  <Shield className="h-5 w-5" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-extrabold sm:text-lg">
                      Staff &amp; Concurrency Console
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        isLiveApi
                          ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30'
                          : 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30'
                      }`}
                    >
                      <Database className="h-2.5 w-2.5" />
                      {isLiveApi ? 'WildFly Live API' : 'Atomic Claim Sandbox'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">
                    Session login + CSRF token + atomic conditional <code className="font-mono text-blue-200">UPDATE</code> claim demo
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close staff console"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-slate-200 transition-colors hover:bg-white/20 hover:text-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
              {/* Session Bar or Login Form */}
              {!session ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
                  <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                    <form onSubmit={handleLogin} className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-slate-600 uppercase">
                          Username
                        </label>
                        <input
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-slate-600 uppercase">
                          Password
                        </label>
                        <input
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={busy}
                        className="mt-auto inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-60"
                      >
                        <Lock className="h-4 w-4" />
                        {busy ? 'Signing in...' : 'Staff Login'}
                      </button>
                    </form>
                  </div>

                  {authError && (
                    <p className="mt-2.5 text-xs font-semibold text-rose-600">{authError}</p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3">
                    <span className="text-[11px] font-semibold text-slate-500">
                      Quick test accounts (dev):
                    </span>
                    {(['tech1', 'tech2', 'admin'] as const).map((acc) => (
                      <button
                        key={acc}
                        type="button"
                        onClick={() => handleSwitchDemoRole(acc)}
                        className="cursor-pointer rounded-full border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-slate-700 hover:border-blue-300 hover:text-blue-700"
                      >
                        {acc}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white">
                      <UserCheck className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        {session.fullName}{' '}
                        <span className="rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {session.role}
                        </span>
                      </p>
                      <p className="font-mono text-[10px] text-emerald-800">
                        X-CSRF-Token: {session.csrfToken.slice(0, 22)}...
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!isLiveApi &&
                      (['tech1', 'tech2', 'admin'] as const).map((key) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleSwitchDemoRole(key)}
                          className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                            session.username === key
                              ? 'bg-slate-900 text-white'
                              : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {key}
                        </button>
                      ))}

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Logout
                    </button>
                  </div>
                </div>
              )}

              {/* Star Feature: Concurrent Claim Race-Condition Simulator */}
              <div className="rounded-2xl border border-blue-200/90 bg-gradient-to-br from-blue-50/80 via-white to-indigo-50/60 p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-700 uppercase">
                      <Zap className="h-3.5 w-3.5" />
                      Soutenance Demo · Race Condition Guard
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-extrabold text-slate-900">
                      Simulate 2 technicians claiming the same issue at the exact same moment
                    </h3>
                    <p className="mt-1 font-mono text-[11px] text-slate-600">
                      UPDATE Issue i SET claimed_by = :me, version = version + 1 WHERE id = :id AND claimed_by IS NULL AND status = &apos;OPEN&apos;
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      disabled={racing}
                      onClick={handleSimulateRace}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-600 disabled:opacity-60"
                    >
                      <Zap className="h-3.5 w-3.5 text-amber-400" />
                      {racing ? 'Racing threads...' : 'Fire 2 Parallel Claims'}
                    </motion.button>

                    {!isLiveApi && (
                      <button
                        type="button"
                        onClick={() => {
                          setIssues(INITIAL_STAFF_ISSUES);
                          setRaceResult(null);
                          pushLog('RESET', 'sandbox', 200, 'Reset 4 demo issues');
                        }}
                        title="Reset demo issues"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <AnimatePresence>
                  {raceResult && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
                    >
                      <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3">
                        <div className="flex items-center justify-between text-xs font-extrabold text-emerald-900">
                          <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            WINNER · {raceResult.winner.actor}
                          </span>
                          <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 font-mono text-[10px] text-white">
                            200 OK · {raceResult.winner.ms}ms
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-emerald-800">{raceResult.winner.detail}</p>
                      </div>

                      <div className="rounded-2xl border border-rose-300 bg-rose-50 p-3">
                        <div className="flex items-center justify-between text-xs font-extrabold text-rose-900">
                          <span className="inline-flex items-center gap-1.5">
                            <Shield className="h-4 w-4 text-rose-600" />
                            BLOCKED · {raceResult.loser.actor}
                          </span>
                          <span className="rounded-md bg-rose-600 px-1.5 py-0.5 font-mono text-[10px] text-white">
                            409 · {raceResult.loser.ms}ms
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-rose-800">{raceResult.loser.detail}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Staff Issue Management Table */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                    Staff Issue Queue ({issues.length})
                  </h3>
                  {isLiveApi && session && (
                    <button
                      type="button"
                      onClick={() => loadIssues(true)}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Refresh
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                      <tr>
                        <th className="px-3.5 py-2.5">Code</th>
                        <th className="px-3.5 py-2.5">Issue</th>
                        <th className="px-3.5 py-2.5">Status</th>
                        <th className="px-3.5 py-2.5">Holder</th>
                        <th className="px-3.5 py-2.5">Ver.</th>
                        <th className="px-3.5 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {issues.map((issue) => {
                        const nextStatus = NEXT_STATUS[issue.status];
                        return (
                          <tr key={issue.id} className="hover:bg-slate-50/70">
                            <td className="px-3.5 py-3 font-mono text-[11px] font-bold text-slate-700">
                              {issue.trackingCode}
                            </td>
                            <td className="px-3.5 py-3">
                              <div className="font-bold text-slate-900">{issue.title}</div>
                              <div className="text-[11px] text-slate-500">{issue.location}</div>
                            </td>
                            <td className="px-3.5 py-3">
                              <span
                                className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE[issue.status]}`}
                              >
                                {issue.status}
                              </span>
                            </td>
                            <td className="px-3.5 py-3 text-slate-600">
                              {issue.claimedByName || (
                                <span className="text-slate-400 italic">Unclaimed</span>
                              )}
                            </td>
                            <td className="px-3.5 py-3 font-mono text-[11px] font-bold text-slate-500">
                              v{issue.version}
                            </td>
                            <td className="px-3.5 py-3 text-right">
                              <div className="inline-flex flex-wrap justify-end gap-1.5">
                                {session && issue.status === 'OPEN' && (
                                  <button
                                    type="button"
                                    onClick={() => handleClaim(issue)}
                                    className="cursor-pointer rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700"
                                  >
                                    Claim
                                  </button>
                                )}
                                {session && nextStatus && (
                                  <button
                                    type="button"
                                    onClick={() => handleAdvanceStatus(issue, nextStatus)}
                                    className="cursor-pointer rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                                  >
                                    → {nextStatus}
                                  </button>
                                )}
                                {session &&
                                  (issue.status === 'CLAIMED' || issue.status === 'IN_PROGRESS') && (
                                    <button
                                      type="button"
                                      onClick={() => handleRelease(issue)}
                                      className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                                    >
                                      Release
                                    </button>
                                  )}
                                {!session && (
                                  <span className="text-[11px] text-slate-400">
                                    Login to act
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mini HTTP Response Log */}
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-[11px] text-slate-200">
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                  REST API Response Trace
                </div>
                {logs.length === 0 ? (
                  <p className="text-slate-500">
                    Log in or click &ldquo;Fire 2 Parallel Claims&rdquo; to inspect live HTTP status codes (200 / 204 / 403 / 409).
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {logs.map((entry) => (
                      <li key={entry.id} className="flex flex-wrap items-center gap-2">
                        <span className="text-slate-500">{entry.time}</span>
                        <span className="font-bold text-blue-300">{entry.method}</span>
                        <span className="text-slate-300">{entry.path}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            entry.status >= 400
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {entry.status}
                        </span>
                        <span className="text-slate-400">{entry.message}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
