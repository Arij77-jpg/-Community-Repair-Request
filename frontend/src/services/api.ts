import type {
  BackendCategoryDto,
  BackendPublicIssueDto,
  BackendSessionDto,
  BackendStaffIssueDto,
  BackendStatus,
  BackendTrackingDto,
  NewIssueDraft,
  RepairIssue,
} from '../types';
import {
  CATEGORY_MAP,
  SAMPLE_PHOTOS,
  slugFromCategoryName,
  toDisplayStatus,
} from '../data/mockData';

const API_BASE = '/community-repair/api';

/**
 * Probes the Jakarta EE REST API (/community-repair/api/categories).
 * Returns categories when WildFly is running, or null so the UI stays in rich demo mode.
 */
export async function fetchLiveCategories(): Promise<BackendCategoryDto[] | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1600);
    const res = await fetch(`${API_BASE}/categories`, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as BackendCategoryDto[];
    return Array.isArray(data) && data.length > 0 ? data : null;
  } catch {
    return null;
  }
}

/**
 * Fetches public issues from the Jakarta EE backend and enriches them with
 * display fields (photos, upvotes, map coordinates) for the modern feed.
 */
export async function fetchLiveIssues(): Promise<RepairIssue[] | null> {
  try {
    const res = await fetch(`${API_BASE}/issues`);
    if (!res.ok) return null;
    const items = (await res.json()) as BackendPublicIssueDto[];
    if (!Array.isArray(items) || items.length === 0) return null;

    return items.map((item, idx) => {
      const slug = slugFromCategoryName(item.category);
      const pseudoCoords = [
        [52, 48],
        [28, 32],
        [70, 28],
        [60, 68],
        [22, 62],
        [42, 24],
      ];
      const [mapX, mapY] = pseudoCoords[idx % pseudoCoords.length];

      return {
        id: `live-${idx}-${item.title.slice(0, 8)}`,
        trackingCode: 'LIVE-PUBLIC',
        title: item.title,
        description: `Reported by a resident at ${item.location}. Track this issue using its private CR-XXXX-XXXX receipt code.`,
        categorySlug: slug,
        categoryName: item.category,
        location: item.location,
        priority: item.priority,
        status: item.status,
        displayStatus: toDisplayStatus(item.status),
        reportedAt: item.reportedAt,
        age: `${item.age} ago`,
        imageUrl: SAMPLE_PHOTOS[slug],
        upvotes: 12 + ((idx * 13) % 37),
        hasUpvoted: false,
        trackingStage:
          item.status === 'RESOLVED' || item.status === 'CLOSED'
            ? 4
            : item.status === 'IN_PROGRESS' || item.status === 'CLAIMED'
              ? 3
              : 1,
        comments: [],
        history: [
          {
            fromStatus: null,
            toStatus: toDisplayStatus(item.status),
            changedAt: item.reportedAt,
            by: 'Repair Team',
            note: `Current live status from server: ${item.status}.`,
          },
        ],
        mapX,
        mapY,
        heatWeight: item.priority === 'URGENT' ? 0.95 : 0.6,
      };
    });
  } catch {
    return null;
  }
}

/**
 * Submits a new repair request to POST /community-repair/api/issues when connected.
 */
export async function submitLiveIssue(
  draft: NewIssueDraft,
  categories: BackendCategoryDto[] | null
): Promise<{ trackingCode: string } | { error: string } | null> {
  if (!categories) return null;

  const targetMeta = CATEGORY_MAP[draft.categorySlug];
  const matched =
    categories.find((c) => c.name.toLowerCase().includes(targetMeta.shortName.toLowerCase())) ||
    categories.find((c) => slugFromCategoryName(c.name) === draft.categorySlug) ||
    categories[0];

  try {
    const res = await fetch(`${API_BASE}/issues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryId: matched.id,
        title: draft.title.trim(),
        description: draft.description.trim(),
        location: draft.location.trim(),
        priority: draft.priority,
        reporterName: draft.reporterName.trim() || undefined,
        reporterContact: draft.reporterContact.trim() || undefined,
      }),
    });

    if (res.status === 201) {
      const data = (await res.json()) as { trackingCode: string };
      return { trackingCode: data.trackingCode };
    }

    const err = await res.json().catch(() => null);
    return { error: err?.message || 'Could not submit issue to server.' };
  } catch {
    return null;
  }
}

/**
 * Looks up a request by CR-XXXX-XXXX tracking code against the live backend.
 */
export async function trackLiveIssue(code: string): Promise<BackendTrackingDto | null> {
  try {
    const res = await fetch(`${API_BASE}/issues/track/${encodeURIComponent(code.trim())}`);
    if (!res.ok) return null;
    return (await res.json()) as BackendTrackingDto;
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------
// Staff & Admin API helpers (session cookie + X-CSRF-Token header)
// ------------------------------------------------------------------

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  errorMessage?: string;
}

export async function staffLogin(
  username: string,
  password: string
): Promise<ApiResult<BackendSessionDto>> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const body = await res.json().catch(() => null);
  return res.ok
    ? { ok: true, status: res.status, data: body as BackendSessionDto }
    : { ok: false, status: res.status, errorMessage: body?.message || 'Login failed.' };
}

export async function staffMe(): Promise<ApiResult<BackendSessionDto>> {
  const res = await fetch(`${API_BASE}/auth/me`, { credentials: 'include' });
  const body = await res.json().catch(() => null);
  return res.ok
    ? { ok: true, status: res.status, data: body as BackendSessionDto }
    : { ok: false, status: res.status, errorMessage: body?.message || 'Not authenticated.' };
}

export async function staffLogout(csrfToken: string): Promise<ApiResult<null>> {
  const res = await fetch(`${API_BASE}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-CSRF-Token': csrfToken },
  });
  return { ok: res.ok, status: res.status, data: null };
}

export async function fetchStaffIssues(): Promise<ApiResult<BackendStaffIssueDto[]>> {
  const res = await fetch(`${API_BASE}/issues?view=staff`, { credentials: 'include' });
  const body = await res.json().catch(() => null);
  return res.ok
    ? { ok: true, status: res.status, data: body as BackendStaffIssueDto[] }
    : { ok: false, status: res.status, errorMessage: body?.message || 'Could not load staff issues.' };
}

export async function staffClaimIssue(
  id: number,
  csrfToken: string
): Promise<ApiResult<BackendStaffIssueDto>> {
  const res = await fetch(`${API_BASE}/issues/${id}/claim`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-CSRF-Token': csrfToken },
  });
  const body = await res.json().catch(() => null);
  return res.ok
    ? { ok: true, status: res.status, data: body as BackendStaffIssueDto }
    : { ok: false, status: res.status, errorMessage: body?.message || `HTTP ${res.status}` };
}

export async function staffReleaseIssue(
  id: number,
  version: number,
  csrfToken: string
): Promise<ApiResult<null>> {
  const res = await fetch(`${API_BASE}/issues/${id}/claim?version=${version}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'X-CSRF-Token': csrfToken },
  });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  return res.ok
    ? { ok: true, status: res.status, data: null }
    : { ok: false, status: res.status, errorMessage: body?.message || `HTTP ${res.status}` };
}

export async function staffChangeStatus(
  id: number,
  status: BackendStatus,
  version: number,
  csrfToken: string,
  note?: string
): Promise<ApiResult<BackendStaffIssueDto>> {
  const res = await fetch(`${API_BASE}/issues/${id}/status`, {
    method: 'PATCH',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
    },
    body: JSON.stringify({ status, version, note }),
  });
  const body = await res.json().catch(() => null);
  return res.ok
    ? { ok: true, status: res.status, data: body as BackendStaffIssueDto }
    : { ok: false, status: res.status, errorMessage: body?.message || `HTTP ${res.status}` };
}
