/**
 * Core domain types aligned with the Jakarta EE backend DTOs (docs/api.md)
 * plus frontend-specific community engagement fields (photos, upvotes, map coordinates).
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

export type FilterTab = 'all' | 'roads' | 'lighting' | 'parks' | 'urgent';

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
  imageUrl: string;
  upvotes: number;
  hasUpvoted?: boolean;
  comments: IssueComment[];
  history: StatusHistoryEntry[];
  /** Percentage coordinates (0-100) for the stylized neighborhood map */
  mapX: number;
  mapY: number;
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
  reportsCount: number;
  helpfulVotes: number;
  avatarUrl: string;
  accentClass: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  issueId?: string;
  type: 'fixed' | 'progress' | 'urgent' | 'upvote';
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
