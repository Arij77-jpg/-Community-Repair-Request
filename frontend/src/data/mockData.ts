import type {
  BackendStatus,
  CategoryMeta,
  CategorySlug,
  Contributor,
  DisplayStatus,
  NotificationItem,
  Priority,
  RepairIssue,
} from '../types';

/**
 * Categories aligned with the Jakarta EE backend DataSeeder plus "Parks"
 * highlighted in the resident UI filter bar.
 */
export const CATEGORIES: CategoryMeta[] = [
  {
    slug: 'roads',
    id: 4,
    name: 'Roads and pavements',
    shortName: 'Roads',
    description: 'Potholes, cracked asphalt, broken sidewalks, missing signs',
    color: '#F43F5E',
    bgClass: 'bg-rose-50',
    textClass: 'text-rose-700',
    borderClass: 'border-rose-200/80',
  },
  {
    slug: 'lighting',
    id: 3,
    name: 'Street lighting',
    shortName: 'Lighting',
    description: 'Street lamps that are off, dim, or flickering at night',
    color: '#F59E0B',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-700',
    borderClass: 'border-amber-200/80',
  },
  {
    slug: 'parks',
    id: 6,
    name: 'Parks and gardens',
    shortName: 'Parks',
    description: 'Broken benches, playground equipment, fallen branches, lighting',
    color: '#10B981',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-200/80',
  },
  {
    slug: 'plumbing',
    id: 1,
    name: 'Plumbing',
    shortName: 'Plumbing',
    description: 'Leaking public taps, blocked drains, burst pipes',
    color: '#2563EB',
    bgClass: 'bg-blue-50',
    textClass: 'text-blue-700',
    borderClass: 'border-blue-200/80',
  },
  {
    slug: 'waste',
    id: 5,
    name: 'Waste and cleanliness',
    shortName: 'Waste',
    description: 'Overflowing recycling bins, litter hotspots, illegal dumping',
    color: '#0EA5E9',
    bgClass: 'bg-sky-50',
    textClass: 'text-sky-700',
    borderClass: 'border-sky-200/80',
  },
  {
    slug: 'electricity',
    id: 2,
    name: 'Electricity',
    shortName: 'Power',
    description: 'Damaged utility boxes, exposed cables, power outages',
    color: '#8B5CF6',
    bgClass: 'bg-violet-50',
    textClass: 'text-violet-700',
    borderClass: 'border-violet-200/80',
  },
];

export const CATEGORY_MAP: Record<CategorySlug, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.slug] = item;
    return acc;
  },
  {} as Record<CategorySlug, CategoryMeta>
);

export const PRIORITY_META: Record<
  Priority,
  { label: string; badgeClass: string; dotClass: string; description: string }
> = {
  LOW: {
    label: 'Low',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
    description: 'Cosmetic or routine maintenance',
  },
  MEDIUM: {
    label: 'Medium',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    dotClass: 'bg-blue-500',
    description: 'Inconvenience affecting daily use',
  },
  HIGH: {
    label: 'High',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
    description: 'Needs prompt crew attention',
  },
  URGENT: {
    label: 'Urgent',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
    description: 'Safety hazard requiring rapid dispatch',
  },
};

export const STATUS_META: Record<
  DisplayStatus,
  { badgeClass: string; dotClass: string; stepIndex: number }
> = {
  Pending: {
    badgeClass: 'bg-amber-50/95 text-amber-700 border-amber-200/90',
    dotClass: 'bg-amber-500',
    stepIndex: 0,
  },
  'In Progress': {
    badgeClass: 'bg-blue-50/95 text-blue-700 border-blue-200/90',
    dotClass: 'bg-blue-500',
    stepIndex: 1,
  },
  Fixed: {
    badgeClass: 'bg-emerald-50/95 text-emerald-700 border-emerald-200/90',
    dotClass: 'bg-emerald-500',
    stepIndex: 2,
  },
};

export function toDisplayStatus(status: BackendStatus): DisplayStatus {
  if (status === 'RESOLVED' || status === 'CLOSED') return 'Fixed';
  if (status === 'CLAIMED' || status === 'IN_PROGRESS') return 'In Progress';
  return 'Pending';
}

export function slugFromCategoryName(name: string): CategorySlug {
  const normalized = name.toLowerCase();
  if (normalized.includes('road') || normalized.includes('pavement')) return 'roads';
  if (normalized.includes('light') || normalized.includes('lamp')) return 'lighting';
  if (normalized.includes('park') || normalized.includes('garden')) return 'parks';
  if (normalized.includes('plumb') || normalized.includes('water')) return 'plumbing';
  if (normalized.includes('waste') || normalized.includes('bin') || normalized.includes('clean'))
    return 'waste';
  if (normalized.includes('electr') || normalized.includes('power')) return 'electricity';
  return 'roads';
}

/** Curated street & neighborhood locations for quick pin selection in the form */
export const NEIGHBORHOOD_STREETS: Array<{ label: string; mapX: number; mapY: number }> = [
  { label: 'Avenue Habib Bourguiba, near the bakery', mapX: 52, mapY: 48 },
  { label: '14 Rue des Oliviers', mapX: 28, mapY: 32 },
  { label: 'Jardin des Jasmins, North Entrance', mapX: 70, mapY: 28 },
  { label: 'Corner of Rue de Marseille & Rue de Rome', mapX: 60, mapY: 68 },
  { label: 'Parc du Belvédère, West Trail', mapX: 22, mapY: 62 },
  { label: 'Place de la République Crosswalk', mapX: 42, mapY: 24 },
];

/** Quick sample photos users can click inside the report drawer */
export const SAMPLE_PHOTOS: Record<CategorySlug, string> = {
  roads:
    'https://images.unsplash.com/photo-1741996950906-5faf36413669?auto=format&fit=crop&w=900&q=80',
  lighting:
    'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=900&q=80',
  parks:
    'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?auto=format&fit=crop&w=900&q=80',
  plumbing:
    'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=900&q=80',
  waste:
    'https://images.unsplash.com/photo-1604187351574-c75ca79f5807?auto=format&fit=crop&w=900&q=80',
  electricity:
    'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=900&q=80',
};

/**
 * Rich mock repair requests mirroring the seeded issues in DataSeeder.java
 * plus additional neighborhood reports so the Bento feed and map feel immediately alive.
 */
export const INITIAL_ISSUES: RepairIssue[] = [
  {
    id: 'iss-101',
    trackingCode: 'CR-7K4M-9P2Q',
    title: 'Deep pothole near the central bakery crosswalk',
    description:
      'A wide asphalt crater has opened in the right lane right after the pedestrian crossing. Cyclists and cars are swerving sharply into oncoming traffic during rush hour.',
    categorySlug: 'roads',
    categoryName: 'Roads and pavements',
    categoryId: 4,
    location: 'Avenue Habib Bourguiba, near the bakery',
    priority: 'URGENT',
    status: 'OPEN',
    displayStatus: 'Pending',
    reportedAt: '2026-12-22 09:15',
    age: '5 h ago',
    imageUrl:
      'https://images.unsplash.com/photo-1741996950906-5faf36413669?auto=format&fit=crop&w=900&q=80',
    upvotes: 48,
    hasUpvoted: false,
    mapX: 52,
    mapY: 48,
    reporterName: 'Amel Ben Salem',
    comments: [
      {
        id: 'c-1',
        author: 'Karim T.',
        role: 'Neighbor',
        body: 'Almost bent my bike wheel there this morning! Definitely needs temporary cones before tonight.',
        createdAt: '3 h ago',
      },
      {
        id: 'c-2',
        author: 'Repair Team',
        role: 'Repair Team',
        body: 'Logged as high-priority road hazard. Asphalt patch crew is scheduled to inspect this afternoon.',
        createdAt: '1 h ago',
      },
    ],
    history: [
      {
        fromStatus: null,
        toStatus: 'Pending',
        changedAt: 'Today, 09:15',
        by: 'Amel Ben Salem',
        note: 'Report submitted with photo evidence.',
      },
    ],
  },
  {
    id: 'iss-102',
    trackingCode: 'CR-3N8H-5W1X',
    title: 'Three street lamps out along Rue des Oliviers',
    description:
      'The LED lamps in front of numbers 12, 14, and 16 flicker briefly at dusk and then go completely dark. The sidewalk feels unsafe after 6 PM for commuters and students.',
    categorySlug: 'lighting',
    categoryName: 'Street lighting',
    categoryId: 3,
    location: '14 Rue des Oliviers',
    priority: 'URGENT',
    status: 'IN_PROGRESS',
    displayStatus: 'In Progress',
    reportedAt: '2026-12-20 19:40',
    age: '2 days ago',
    imageUrl:
      'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=900&q=80',
    upvotes: 36,
    hasUpvoted: true,
    mapX: 28,
    mapY: 32,
    reporterName: 'Youssef Mejri',
    comments: [
      {
        id: 'c-3',
        author: 'Repair Team',
        role: 'Repair Team',
        body: 'Our electrician isolated a faulty relay box at corner #12. Replacement driver units arrived today.',
        createdAt: '4 h ago',
      },
    ],
    history: [
      {
        fromStatus: null,
        toStatus: 'Pending',
        changedAt: '2 days ago',
        by: 'Youssef Mejri',
        note: 'Reported dark block outside #14.',
      },
      {
        fromStatus: 'Pending',
        toStatus: 'In Progress',
        changedAt: 'Yesterday, 14:20',
        by: 'Repair Team',
        note: 'Claimed by night-lighting crew; relay inspection started.',
      },
    ],
  },
  {
    id: 'iss-103',
    trackingCode: 'CR-9V2C-4L6R',
    title: 'Splintered wooden bench beside kids playground',
    description:
      'Two center slats on the shaded bench overlooking the swings have snapped loose, exposing sharp bolt heads at child height.',
    categorySlug: 'parks',
    categoryName: 'Parks and gardens',
    categoryId: 6,
    location: 'Jardin des Jasmins, North Entrance',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    displayStatus: 'In Progress',
    reportedAt: '2026-12-21 11:10',
    age: '1 day ago',
    imageUrl:
      'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?auto=format&fit=crop&w=900&q=80',
    upvotes: 29,
    hasUpvoted: false,
    mapX: 70,
    mapY: 28,
    reporterName: 'Sonia Gharbi',
    comments: [
      {
        id: 'c-4',
        author: 'Nadia M.',
        role: 'Neighbor',
        body: 'Thank you for flagging this! We wrapped a ribbon around the broken slat earlier so kids spot it.',
        createdAt: '18 h ago',
      },
    ],
    history: [
      {
        fromStatus: null,
        toStatus: 'Pending',
        changedAt: 'Yesterday, 11:10',
        by: 'Sonia Gharbi',
        note: 'Bench hazard reported near playground gate.',
      },
      {
        fromStatus: 'Pending',
        toStatus: 'In Progress',
        changedAt: 'Today, 08:30',
        by: 'Repair Team',
        note: 'Carpentry team scheduled hardwood replacement.',
      },
    ],
  },
  {
    id: 'iss-104',
    trackingCode: 'CR-2B5D-8J7F',
    title: 'Leaking public garden fountain tap',
    description:
      'The brass water fountain near the eastern flowerbeds has been dripping steadily all week, creating a muddy pool across the gravel path.',
    categorySlug: 'plumbing',
    categoryName: 'Plumbing',
    categoryId: 1,
    location: 'Jardin des Jasmins, East Path',
    priority: 'LOW',
    status: 'RESOLVED',
    displayStatus: 'Fixed',
    reportedAt: '2026-12-16 15:05',
    age: '6 days ago',
    imageUrl:
      'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=900&q=80',
    upvotes: 19,
    hasUpvoted: false,
    mapX: 80,
    mapY: 46,
    reporterName: 'Mehdi Chaabane',
    comments: [
      {
        id: 'c-5',
        author: 'Repair Team',
        role: 'Repair Team',
        body: 'Valve washer and sealing ring replaced. Fountain pressure tested with zero drips!',
        createdAt: '1 day ago',
      },
      {
        id: 'c-6',
        author: 'Mehdi Chaabane',
        role: 'Neighbor',
        body: 'Checked on my evening walk—completely dry now. Awesome turnaround!',
        createdAt: '20 h ago',
      },
    ],
    history: [
      {
        fromStatus: null,
        toStatus: 'Pending',
        changedAt: '6 days ago',
        by: 'Mehdi Chaabane',
        note: 'Reported steady leak at garden tap.',
      },
      {
        fromStatus: 'Pending',
        toStatus: 'In Progress',
        changedAt: '3 days ago',
        by: 'Repair Team',
        note: 'Plumber dispatched with replacement cartridge.',
      },
      {
        fromStatus: 'In Progress',
        toStatus: 'Fixed',
        changedAt: '1 day ago',
        by: 'Repair Team',
        note: 'Repaired and verified dry.',
      },
    ],
  },
  {
    id: 'iss-105',
    trackingCode: 'CR-6T9Q-1M4K',
    title: 'Overflowing recycling bins at market corner',
    description:
      'All three recycling bins on the corner have been full since Monday morning. Cardboard boxes are spilling onto the narrow pavement and blowing into the street.',
    categorySlug: 'waste',
    categoryName: 'Waste and cleanliness',
    categoryId: 5,
    location: 'Corner of Rue de Marseille & Rue de Rome',
    priority: 'MEDIUM',
    status: 'OPEN',
    displayStatus: 'Pending',
    reportedAt: '2026-12-22 07:50',
    age: '6 h ago',
    imageUrl:
      'https://images.unsplash.com/photo-1604187351574-c75ca79f5807?auto=format&fit=crop&w=900&q=80',
    upvotes: 24,
    hasUpvoted: false,
    mapX: 60,
    mapY: 68,
    reporterName: 'Lina Haddad',
    comments: [
      {
        id: 'c-7',
        author: 'Omar K.',
        role: 'Neighbor',
        body: 'Wind is pushing paper bags onto the road—extra pickup route would help a lot.',
        createdAt: '2 h ago',
      },
    ],
    history: [
      {
        fromStatus: null,
        toStatus: 'Pending',
        changedAt: 'Today, 07:50',
        by: 'Lina Haddad',
        note: 'Requested extra sanitation collection.',
      },
    ],
  },
  {
    id: 'iss-106',
    trackingCode: 'CR-8F3Z-6P2N',
    title: 'Cracked pavement slabs along school walkway',
    description:
      'Tree roots lifted four concrete slabs right outside the primary school gate, creating a 5cm trip edge for parents with strollers and elderly residents.',
    categorySlug: 'roads',
    categoryName: 'Roads and pavements',
    categoryId: 4,
    location: 'Parc du Belvédère, West Trail',
    priority: 'HIGH',
    status: 'RESOLVED',
    displayStatus: 'Fixed',
    reportedAt: '2026-12-17 08:25',
    age: '5 days ago',
    imageUrl:
      'https://images.unsplash.com/photo-1764471444641-1d6e1da7798a?auto=format&fit=crop&w=900&q=80',
    upvotes: 52,
    hasUpvoted: true,
    mapX: 22,
    mapY: 62,
    reporterName: 'Rania Tounsi',
    comments: [
      {
        id: 'c-8',
        author: 'Repair Team',
        role: 'Repair Team',
        body: 'Slabs re-leveled with root barrier padding installed to prevent repeat buckling.',
        createdAt: '2 days ago',
      },
    ],
    history: [
      {
        fromStatus: null,
        toStatus: 'Pending',
        changedAt: '5 days ago',
        by: 'Rania Tounsi',
        note: 'Sidewalk trip hazard flagged near school gate.',
      },
      {
        fromStatus: 'Pending',
        toStatus: 'In Progress',
        changedAt: '4 days ago',
        by: 'Repair Team',
        note: 'Sidewalk masonry crew assigned.',
      },
      {
        fromStatus: 'In Progress',
        toStatus: 'Fixed',
        changedAt: '2 days ago',
        by: 'Repair Team',
        note: 'New flat pavers laid and marked safe.',
      },
    ],
  },
];

export const TOP_CONTRIBUTORS: Contributor[] = [
  {
    id: 'u-1',
    name: 'Amel Ben Salem',
    handle: '@amel.civic',
    badge: 'Road Watcher',
    reportsCount: 23,
    helpfulVotes: 184,
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=Amel&backgroundColor=dbeafe',
    accentClass: 'from-amber-400 to-orange-500',
  },
  {
    id: 'u-2',
    name: 'Youssef Mejri',
    handle: '@youssef.m',
    badge: 'Night Owl',
    reportsCount: 19,
    helpfulVotes: 152,
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=Youssef&backgroundColor=d1fae5',
    accentClass: 'from-slate-300 to-slate-500',
  },
  {
    id: 'u-3',
    name: 'Sonia Gharbi',
    handle: '@sonia.parks',
    badge: 'Green Keeper',
    reportsCount: 15,
    helpfulVotes: 129,
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=Sonia&backgroundColor=ffe4e6',
    accentClass: 'from-amber-600 to-amber-700',
  },
  {
    id: 'u-4',
    name: 'Mehdi Chaabane',
    handle: '@mehdi.c',
    badge: 'Drain Detective',
    reportsCount: 11,
    helpfulVotes: 94,
    avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=Mehdi&backgroundColor=e0e7ff',
    accentClass: 'from-blue-400 to-blue-600',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-1',
    title: 'Issue Fixed near Belvédère',
    detail: 'Cracked pavement slabs along the school walkway were re-leveled.',
    time: '20m ago',
    unread: true,
    issueId: 'iss-106',
    type: 'fixed',
  },
  {
    id: 'n-2',
    title: 'Crew Dispatched: Rue des Oliviers',
    detail: 'Electrician team started replacing the faulty relay box.',
    time: '2h ago',
    unread: true,
    issueId: 'iss-102',
    type: 'progress',
  },
  {
    id: 'n-3',
    title: 'High community priority',
    detail: 'Your upvoted pothole report reached 48 neighbor boosts!',
    time: '4h ago',
    unread: false,
    issueId: 'iss-101',
    type: 'upvote',
  },
];

/** Generates a tracking code matching the backend CR-XXXX-XXXX alphabet (no confusable chars). */
export function generateTrackingCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const chunk = () =>
    Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
  return `CR-${chunk()}-${chunk()}`;
}
