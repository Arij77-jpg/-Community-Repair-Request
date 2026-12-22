import { useState } from 'react';
import {
  AlertTriangle,
  Droplets,
  Lightbulb,
  Route,
  Trash2,
  Trees,
  Zap,
} from 'lucide-react';
import type { CategorySlug } from '../types';
import { CATEGORY_MAP } from '../data/mockData';

interface CategoryIconProps {
  slug: CategorySlug;
  className?: string;
}

export function CategoryIcon({ slug, className = 'h-4 w-4' }: CategoryIconProps) {
  switch (slug) {
    case 'roads':
      return <Route className={className} />;
    case 'lighting':
      return <Lightbulb className={className} />;
    case 'parks':
      return <Trees className={className} />;
    case 'plumbing':
      return <Droplets className={className} />;
    case 'waste':
      return <Trash2 className={className} />;
    case 'electricity':
      return <Zap className={className} />;
    default:
      return <AlertTriangle className={className} />;
  }
}

interface IssuePhotoProps {
  src: string;
  alt: string;
  slug: CategorySlug;
  className?: string;
}

/**
 * Renders an issue photo with smooth lazy loading and an intentional civic-tech
 * gradient fallback if an external image fails to load offline.
 */
export function IssuePhoto({ src, alt, slug, className = '' }: IssuePhotoProps) {
  const [failed, setFailed] = useState(false);
  const meta = CATEGORY_MAP[slug];

  if (failed || !src) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 via-white to-slate-200/80 ${className}`}
      >
        <div
          className="flex h-12 w-12 items-center justify-center rounded-2xl shadow-sm"
          style={{ backgroundColor: `${meta.color}18`, color: meta.color }}
        >
          <CategoryIcon slug={slug} className="h-6 w-6" />
        </div>
        <span className="text-xs font-medium text-slate-500">{meta.shortName} report photo</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
