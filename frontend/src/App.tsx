import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, Sparkles } from 'lucide-react';
import type {
  BackendCategoryDto,
  Contributor,
  DisplayStatus,
  FilterTab,
  NewIssueDraft,
  NotificationItem,
  RepairIssue,
  ViewMode,
} from './types';
import {
  CATEGORY_MAP,
  CURRENT_USER,
  generateTrackingCode,
  INITIAL_ISSUES,
  INITIAL_NOTIFICATIONS,
  SAMPLE_PHOTOS,
  slugFromCategoryName,
  toDisplayStatus,
  TOP_CONTRIBUTORS,
} from './data/mockData';
import {
  fetchLiveCategories,
  fetchLiveIssues,
  submitLiveIssue,
  trackLiveIssue,
} from './services/api';
import { Navbar } from './components/Navbar';
import { HeroBento } from './components/HeroBento';
import { RepairFeed, type SortOption } from './components/RepairFeed';
import { NeighborhoodMap } from './components/NeighborhoodMap';
import { InteractiveMapView } from './components/InteractiveMapView';
import { LeaderboardCard, QuickTrackerCard } from './components/LeaderboardCard';
import { ReportDrawer } from './components/ReportDrawer';
import { IssueDetailDrawer } from './components/IssueDetailDrawer';
import { ShareModal } from './components/ShareModal';
import { ProfileImpactModal } from './components/ProfileImpactModal';
import { StaffConsoleModal } from './components/StaffConsoleModal';

const PRIORITY_RANK = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

interface ToastState {
  message: string;
  tone: 'success' | 'info';
}

export default function App() {
  const [issues, setIssues] = useState<RepairIssue[]>(INITIAL_ISSUES);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );
  const [currentUser, setCurrentUser] = useState<Contributor>(CURRENT_USER);
  const [liveCategories, setLiveCategories] = useState<BackendCategoryDto[] | null>(
    null
  );
  const [isLiveApi, setIsLiveApi] = useState(false);

  // View, filter & search state
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [statusFilter, setStatusFilter] = useState<'ALL' | DisplayStatus>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [searchQuery, setSearchQuery] = useState('');

  // Interactive panels & modals
  const [reportOpen, setReportOpen] = useState(false);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [shareIssue, setShareIssue] = useState<RepairIssue | null>(null);
  const [activeProfile, setActiveProfile] = useState<Contributor | null>(null);
  const [staffOpen, setStaffOpen] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const trackerInputRef = useRef<HTMLInputElement>(null);

  const showToast = (message: string, tone: 'success' | 'info' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3200);
  };

  const awardPoints = (amount: number, extra?: Partial<Contributor>) => {
    setCurrentUser((prev) => ({
      ...prev,
      points: prev.points + amount,
      ...extra,
    }));
  };

  // Auto-connect to the Jakarta EE WildFly REST API when running locally
  useEffect(() => {
    let mounted = true;
    (async () => {
      const cats = await fetchLiveCategories();
      if (!mounted || !cats) return;
      setLiveCategories(cats);
      setIsLiveApi(true);
      const liveItems = await fetchLiveIssues();
      if (mounted && liveItems && liveItems.length > 0) {
        setIssues(liveItems);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Derive live counts for filter tabs & hero metrics
  const tabCounts = useMemo<Record<FilterTab, number>>(
    () => ({
      all: issues.length,
      roads: issues.filter((i) => i.categorySlug === 'roads').length,
      lighting: issues.filter((i) => i.categorySlug === 'lighting').length,
      parks: issues.filter((i) => i.categorySlug === 'parks').length,
      urgent: issues.filter(
        (i) => i.priority === 'URGENT' && i.displayStatus !== 'Fixed'
      ).length,
      community: issues.filter((i) => Boolean(i.isCommunityFix)).length,
    }),
    [issues]
  );

  const fixedCount = useMemo(
    () => issues.filter((i) => i.displayStatus === 'Fixed').length,
    [issues]
  );

  const activeVolunteers = useMemo(() => {
    const base = 23;
    const joined = issues.reduce((sum, i) => sum + (i.volunteersJoined || 0), 0);
    return base + joined;
  }, [issues]);

  // Filtered & sorted feed
  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matches = issues.filter((issue) => {
      if (activeTab === 'roads' && issue.categorySlug !== 'roads') return false;
      if (activeTab === 'lighting' && issue.categorySlug !== 'lighting') return false;
      if (activeTab === 'parks' && issue.categorySlug !== 'parks') return false;
      if (
        activeTab === 'urgent' &&
        !(issue.priority === 'URGENT' && issue.displayStatus !== 'Fixed')
      ) {
        return false;
      }
      if (activeTab === 'community' && !issue.isCommunityFix) return false;
      if (statusFilter !== 'ALL' && issue.displayStatus !== statusFilter) return false;

      if (q) {
        const hay = `${issue.title} ${issue.description} ${issue.location} ${issue.categoryName} ${issue.trackingCode}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    return [...matches].sort((a, b) => {
      if (sortBy === 'urgent') {
        const pDiff = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
        if (pDiff !== 0) return pDiff;
        return b.upvotes - a.upvotes;
      }
      if (sortBy === 'newest') {
        return b.reportedAt.localeCompare(a.reportedAt);
      }
      return b.upvotes - a.upvotes;
    });
  }, [issues, activeTab, statusFilter, searchQuery, sortBy]);

  const selectedIssue = useMemo(
    () => issues.find((i) => i.id === selectedIssueId) || null,
    [issues, selectedIssueId]
  );

  const handleUpvote = (id: string) => {
    let becameVoted = false;
    setIssues((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextVoted = !item.hasUpvoted;
        becameVoted = nextVoted;
        return {
          ...item,
          hasUpvoted: nextVoted,
          upvotes: item.upvotes + (nextVoted ? 1 : -1),
        };
      })
    );
    if (becameVoted) {
      awardPoints(5);
    }
  };

  const handleBoostFromDuplicate = (id: string) => {
    const target = issues.find((i) => i.id === id);
    if (!target) return;
    if (!target.hasUpvoted) {
      handleUpvote(id);
    }
    setSelectedIssueId(id);
    setSelectedPinId(id);
    showToast('Boosted existing report with "Me Too" (+5 pts) — duplicate avoided!');
  };

  const handleJoinVolunteer = (issueId: string) => {
    let joinedNow = false;
    setIssues((prev) =>
      prev.map((item) => {
        if (item.id !== issueId) return item;
        const nextJoined = !item.hasJoinedVolunteer;
        joinedNow = nextJoined;
        return {
          ...item,
          hasJoinedVolunteer: nextJoined,
          volunteersJoined: Math.max(0, (item.volunteersJoined || 0) + (nextJoined ? 1 : -1)),
        };
      })
    );
    if (joinedNow) {
      awardPoints(40, { volunteerHours: currentUser.volunteerHours + 2 });
      showToast("You're signed up for Community Fix! (+40 pts)");
    } else {
      showToast('Removed your spot from the volunteer list.', 'info');
    }
  };

  const handleVerifyFix = (issueId: string, verdict: 'fixed' | 'broken') => {
    let earned = false;
    setIssues((prev) =>
      prev.map((item) => {
        if (item.id !== issueId) return item;
        const prevVote = item.userVerification ?? null;
        if (prevVote === verdict) return item;

        let fixedCountVal = item.verifiedFixedCount ?? 0;
        let brokenCountVal = item.stillBrokenCount ?? 0;
        if (prevVote === 'fixed') fixedCountVal = Math.max(0, fixedCountVal - 1);
        if (prevVote === 'broken') brokenCountVal = Math.max(0, brokenCountVal - 1);
        if (verdict === 'fixed') fixedCountVal += 1;
        if (verdict === 'broken') brokenCountVal += 1;
        if (!prevVote) earned = true;

        return {
          ...item,
          userVerification: verdict,
          verifiedFixedCount: fixedCountVal,
          stillBrokenCount: brokenCountVal,
        };
      })
    );

    if (earned) {
      awardPoints(25, { verifiedFixes: currentUser.verifiedFixes + 1 });
    }
    showToast(
      verdict === 'fixed'
        ? earned
          ? 'Thanks for confirming the repair! (+25 pts)'
          : 'Updated your verification to Fixed.'
        : 'Flagged as still needing attention — crew notified.',
      verdict === 'fixed' ? 'success' : 'info'
    );
  };

  const handleAddComment = (issueId: string, body: string) => {
    setIssues((prev) =>
      prev.map((item) =>
        item.id === issueId
          ? {
              ...item,
              comments: [
                ...item.comments,
                {
                  id: `c-${Date.now()}`,
                  author: `${currentUser.name} (Neighbor)`,
                  role: 'Neighbor',
                  body,
                  createdAt: 'Just now',
                },
              ],
            }
          : item
      )
    );
    awardPoints(10);
    showToast('Update posted (+10 pts).', 'info');
  };

  const handleLookupCode = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    setLookupError(null);

    const localMatch = issues.find((i) => i.trackingCode.toUpperCase() === code);
    if (localMatch) {
      setSelectedIssueId(localMatch.id);
      setSelectedPinId(localMatch.id);
      return;
    }

    if (isLiveApi) {
      const liveTrack = await trackLiveIssue(code);
      if (liveTrack) {
        const slug = slugFromCategoryName(liveTrack.issue.category);
        const mapped: RepairIssue = {
          id: `track-${liveTrack.trackingCode}`,
          trackingCode: liveTrack.trackingCode,
          title: liveTrack.issue.title,
          description: `Live ticket lookup for ${liveTrack.issue.location}.`,
          categorySlug: slug,
          categoryName: liveTrack.issue.category,
          location: liveTrack.issue.location,
          priority: liveTrack.issue.priority,
          status: liveTrack.issue.status,
          displayStatus: toDisplayStatus(liveTrack.issue.status),
          reportedAt: liveTrack.issue.reportedAt,
          age: `${liveTrack.issue.age} ago`,
          imageUrl: SAMPLE_PHOTOS[slug],
          upvotes: 1,
          hasUpvoted: false,
          trackingStage:
            liveTrack.issue.status === 'RESOLVED' || liveTrack.issue.status === 'CLOSED'
              ? 4
              : liveTrack.issue.status === 'IN_PROGRESS' || liveTrack.issue.status === 'CLAIMED'
                ? 3
                : 1,
          comments: liveTrack.comments.map((c, idx) => ({
            id: `lc-${idx}`,
            author: c.author,
            role: 'Repair Team',
            body: c.body,
            createdAt: c.createdAt,
          })),
          history: liveTrack.history.map((h) => ({
            fromStatus: h.fromStatus ? toDisplayStatus(h.fromStatus) : null,
            toStatus: toDisplayStatus(h.toStatus),
            changedAt: h.changedAt,
            by: h.by,
            note: h.note || 'Status updated.',
          })),
          mapX: 50,
          mapY: 50,
        };
        setIssues((prev) => [mapped, ...prev]);
        setSelectedIssueId(mapped.id);
        return;
      }
    }

    setLookupError(`No ticket found for "${code}". Try ${issues[0]?.trackingCode}.`);
  };

  const handleSubmitIssue = async (
    draft: NewIssueDraft
  ): Promise<{ trackingCode: string }> => {
    let trackingCode = generateTrackingCode();

    if (isLiveApi && liveCategories) {
      const apiResult = await submitLiveIssue(draft, liveCategories);
      if (apiResult && 'trackingCode' in apiResult) {
        trackingCode = apiResult.trackingCode;
      } else if (apiResult && 'error' in apiResult) {
        showToast(apiResult.error, 'info');
      }
    }

    const meta = CATEGORY_MAP[draft.categorySlug];
    const nowLabel = new Date().toISOString().slice(0, 16).replace('T', ' ');

    const newIssue: RepairIssue = {
      id: `iss-${Date.now()}`,
      trackingCode,
      title: draft.title.trim(),
      description: draft.description.trim(),
      categorySlug: draft.categorySlug,
      categoryName: meta.name,
      categoryId: meta.id,
      location: draft.location.trim(),
      priority: draft.priority,
      status: 'OPEN',
      displayStatus: 'Pending',
      reportedAt: nowLabel,
      age: 'Just now',
      imageUrl: draft.imageUrl,
      upvotes: 1,
      hasUpvoted: true,
      trackingStage: 1,
      assignedTeam: draft.isCommunityFix ? 'Community Volunteers' : 'Triage Queue',
      eta: draft.isCommunityFix ? draft.volunteerEventDate : 'Awaiting crew assignment',
      isCommunityFix: draft.isCommunityFix,
      volunteerEventDate: draft.isCommunityFix ? draft.volunteerEventDate : undefined,
      volunteersJoined: draft.isCommunityFix ? 1 : undefined,
      volunteersGoal: draft.isCommunityFix ? 10 : undefined,
      hasJoinedVolunteer: draft.isCommunityFix ? true : undefined,
      mapX: draft.mapX,
      mapY: draft.mapY,
      heatWeight: draft.priority === 'URGENT' ? 0.95 : 0.6,
      reporterName: draft.reporterName.trim() || currentUser.name,
      comments: [],
      history: [
        {
          fromStatus: null,
          toStatus: 'Pending',
          changedAt: 'Just now',
          by: draft.reporterName.trim() || currentUser.name,
          note: draft.isCommunityFix
            ? 'Hosted as a neighborhood Community Fix event.'
            : 'Report submitted with location pin and photo.',
        },
      ],
    };

    setIssues((prev) => [newIssue, ...prev]);
    awardPoints(30, { reportsCount: currentUser.reportsCount + 1 });
    setSelectedPinId(newIssue.id);
    setActiveTab(draft.isCommunityFix ? 'community' : 'all');
    setStatusFilter('ALL');
    setSortBy('newest');
    setNotifications((prev) => [
      {
        id: `n-${Date.now()}`,
        title: draft.isCommunityFix ? 'Community Fix live!' : 'Your report is live!',
        detail: `${newIssue.title} (${trackingCode}) earned +30 pts.`,
        time: 'Just now',
        unread: true,
        issueId: newIssue.id,
        type: draft.isCommunityFix ? 'community' : 'progress',
      },
      ...prev,
    ]);
    showToast(`Report submitted · Ticket ${trackingCode} (+30 pts)`);
    return { trackingCode };
  };

  return (
    <div className="civic-backdrop min-h-screen">
      {/* Sticky Glassmorphic Navbar with View Toggle & Profile Pill */}
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={(q) => {
          if (/^CR-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(q.trim())) {
            handleLookupCode(q);
          }
        }}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onOpenReport={() => setReportOpen(true)}
        onOpenStaffConsole={() => setStaffOpen(true)}
        notifications={notifications}
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
        }
        onNotificationClick={(item) => {
          setNotifications((prev) =>
            prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n))
          );
          if (item.issueId) {
            setSelectedIssueId(item.issueId);
            setSelectedPinId(item.issueId);
          }
        }}
        currentUser={currentUser}
        onOpenProfile={() => setActiveProfile(currentUser)}
        isLiveApi={isLiveApi}
      />

      <main className="pb-16">
        <HeroBento
          fixedCount={fixedCount}
          activeVolunteers={activeVolunteers}
          urgentCount={tabCounts.urgent}
          communityFixCount={tabCounts.community}
          onOpenReport={() => setReportOpen(true)}
          onOpenMapView={() => setViewMode(viewMode === 'map' ? 'list' : 'map')}
        />

        {/* Animated List View ↔ Full Interactive Map View */}
        <AnimatePresence mode="wait">
          {viewMode === 'map' ? (
            <InteractiveMapView
              key="map-view"
              issues={filteredIssues}
              onUpvote={handleUpvote}
              onInspectIssue={(issue) => setSelectedIssueId(issue.id)}
              onJoinVolunteer={handleJoinVolunteer}
              onShareIssue={setShareIssue}
            />
          ) : (
            <motion.section
              key="list-view"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8"
            >
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                {/* Primary Interactive Repair Request Feed */}
                <div className="lg:col-span-8">
                  <RepairFeed
                    issues={filteredIssues}
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                    statusFilter={statusFilter}
                    onStatusFilterChange={setStatusFilter}
                    sortBy={sortBy}
                    onSortChange={setSortBy}
                    highlightedIssueId={selectedPinId}
                    onUpvote={handleUpvote}
                    onSelectIssue={(issue) => {
                      setSelectedIssueId(issue.id);
                      setSelectedPinId(issue.id);
                    }}
                    onShareIssue={setShareIssue}
                    onJoinVolunteer={handleJoinVolunteer}
                    onResetFilters={() => {
                      setActiveTab('all');
                      setStatusFilter('ALL');
                      setSearchQuery('');
                    }}
                    tabCounts={tabCounts}
                  />
                </div>

                {/* Sticky Interactive Sidebar Widgets */}
                <aside className="space-y-4 lg:sticky lg:top-22 lg:col-span-4">
                  <NeighborhoodMap
                    issues={issues}
                    selectedPinId={selectedPinId}
                    onPinSelect={setSelectedPinId}
                    onInspectIssue={(issue) => setSelectedIssueId(issue.id)}
                  />

                  <LeaderboardCard
                    contributors={TOP_CONTRIBUTORS}
                    onSelectHero={setActiveProfile}
                  />

                  <QuickTrackerCard
                    ref={trackerInputRef}
                    onLookup={handleLookupCode}
                    sampleCode={issues[0]?.trackingCode || 'CR-7K4M-9P2Q'}
                    lookupError={lookupError}
                  />
                </aside>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Civic Tech Footer */}
      <footer className="border-t border-slate-200/75 bg-white/60 py-6 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-medium">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            <span>
              <strong className="font-semibold text-slate-800">FixLocal</strong> ·
              Community Repair Requests Platform
            </span>
          </div>
          <p className="text-center text-slate-400 sm:text-right">
            {isLiveApi
              ? 'Connected to Jakarta EE WildFly API (/community-repair/api)'
              : 'Interactive preview ready · Auto-connects to /community-repair/api when WildFly runs'}
          </p>
        </div>
      </footer>

      {/* Slide-Over Report Request Drawer with Smart Anti-Duplicate Alert */}
      <ReportDrawer
        open={reportOpen}
        existingIssues={issues}
        onClose={() => setReportOpen(false)}
        onSubmit={handleSubmitIssue}
        onBoostExisting={handleBoostFromDuplicate}
      />

      {/* Slide-Over Issue Detail Drawer with 4-Step Tracking & Community Verification */}
      <IssueDetailDrawer
        issue={selectedIssue}
        onClose={() => setSelectedIssueId(null)}
        onUpvote={handleUpvote}
        onAddComment={handleAddComment}
        onVerifyFix={handleVerifyFix}
        onJoinVolunteer={handleJoinVolunteer}
        onShare={setShareIssue}
      />

      {/* Share Modal (Copy Link, WhatsApp, Printable QR Code) */}
      <ShareModal issue={shareIssue} onClose={() => setShareIssue(null)} />

      {/* Gamification Profile / Hero Impact Modal */}
      <ProfileImpactModal
        profile={activeProfile}
        onClose={() => setActiveProfile(null)}
      />

      {/* Staff & Concurrency Console (Session Login + CSRF + Atomic Claim Demo) */}
      <StaffConsoleModal
        open={staffOpen}
        isLiveApi={isLiveApi}
        onClose={() => setStaffOpen(false)}
      />

      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-slate-800/10 bg-slate-900 px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-white shadow-xl shadow-slate-900/25"
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-blue-400" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
