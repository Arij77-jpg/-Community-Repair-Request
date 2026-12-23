/**
 * Core domain types aligned with the Jakarta EE backend DTOs (docs/api.md)
 * plus next-gen civic platform fields: Before/After photos, delivery-style
 * tracking step, community verification votes, volunteer events, and gamification.
 */

export type BackendStatus =
  | 'OPEN'
  | 'CLAIMED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REJECTED';

/** Simplified resident-facing lifecycle pill shown on cards */
export type DisplayStatus = 'Pending' | 'In Progress' | 'Fixed';

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type CategorySlug =
  | 'roads'
  | 'lighting'
  | 'parks'
  | 'plumbing'
  | 'waste'
  | 'electricity';

export type FilterTab =
  | 'all'
  | 'roads'
  | 'lighting'
  | 'parks'
  | 'urgent'
  | 'community';

export type ViewMode = 'list' | 'map';

export interface IssueComment {
  id: string;
  author: string;
  role: 'Neighbor' | 'Repair Team';
  body: string;
  createdAt: string;
}

export interface StatusHistoryEntry {
  fromStatus: DisplayStatus | null;
  toStatus: DisplayStatus;
  changedAt: string;
  by: string;
  note: string;
}

export interface RepairIssue {
  id: string;
  trackingCode: string;
  title: string;
  description: string;
  categorySlug: CategorySlug;
  categoryName: string;
  categoryId?: number;
  location: string;
  priority: Priority;
  status: BackendStatus;
  displayStatus: DisplayStatus;
  reportedAt: string;
  age: string;
  /** Primary photo (also used as "Before" when beforeImageUrl is omitted) */
  imageUrl: string;
  /** Optional "Before / After" comparison imagery for Fixed issues */
  beforeImageUrl?: string;
  afterImageUrl?: string;
  /** Upvote / "Me Too" confirmation count */
  upvotes: number;
  hasUpvoted?: boolean;
  /** Delivery-style 4-step stage (1: Reported, 2: Verified, 3: In Progress, 4: Repaired) */
  trackingStage?: 1 | 2 | 3 | 4;
  assignedTeam?: string;
  eta?: string;
  /** Community verification votes for repaired issues */
  verifiedFixedCount?: number;
  stillBrokenCount?: number;
  userVerification?: 'fixed' | 'broken' | null;
  /** Community Fix / Volunteer event fields */
  isCommunityFix?: boolean;
  volunteerEventDate?: string;
  volunteersJoined?: number;
  volunteersGoal?: number;
  hasJoinedVolunteer?: boolean;
  comments: IssueComment[];
  history: StatusHistoryEntry[];
  /** Percentage coordinates (0-100) for the stylized neighborhood maps */
  mapX: number;
  mapY: number;
  /** Heatmap intensity weight (0.2 - 1.0) */
  heatWeight?: number;
  reporterName?: string;
}

export interface CategoryMeta {
  slug: CategorySlug;
  id: number;
  name: string;
  shortName: string;
  description: string;
  color: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

export interface Contributor {
  id: string;
  name: string;
  handle: string;
  badge: string;
  points: number;
  level: number;
  nextLevelPoints: number;
  reportsCount: number;
  verifiedFixes: number;
  volunteerHours: number;
  helpfulVotes: number;
  avatarUrl: string;
  accentClass: string;
  bio: string;
  earnedBadges: Array<{ label: string; desc: string; tone: 'amber' | 'blue' | 'emerald' | 'rose' }>;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  issueId?: string;
  type: 'fixed' | 'progress' | 'urgent' | 'upvote' | 'community';
}

export interface NewIssueDraft {
  categorySlug: CategorySlug;
  title: string;
  description: string;
  location: string;
  priority: Priority;
  imageUrl: string;
  reporterName: string;
  reporterContact: string;
  mapX: number;
  mapY: number;
  isCommunityFix?: boolean;
  volunteerEventDate?: string;
}

export interface BackendCategoryDto {
  id: number;
  name: string;
  description: string;
}

export interface BackendPublicIssueDto {
  title: string;
  category: string;
  location: string;
  priority: Priority;
  status: BackendStatus;
  reportedAt: string;
  age: string;
}

export interface BackendTrackingDto {
  trackingCode: string;
  issue: BackendPublicIssueDto;
  history: Array<{
    fromStatus: BackendStatus | null;
    toStatus: BackendStatus;
    changedAt: string;
    by: string;
    note: string | null;
  }>;
  comments: Array<{
    author: string;
    body: string;
    createdAt: string;
  }>;
}

export type StaffRole = 'TECHNICIAN' | 'ADMIN';

export interface BackendSessionDto {
  username: string;
  fullName: string;
  role: StaffRole;
  csrfToken: string;
}

export interface BackendStaffIssueDto {
  id: number;
  trackingCode: string;
  title: string;
  description: string;
  category: string;
  location: string;
  priority: Priority;
  status: BackendStatus;
  reporterName: string | null;
  reporterContact: string | null;
  claimedById: number | null;
  claimedByName: string | null;
  reportedAt: string;
  age: string;
  claimedAt: string | null;
  version: number;
  claimable: boolean;
}

