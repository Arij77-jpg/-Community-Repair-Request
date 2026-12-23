import { useCallback, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import type { CategorySlug } from '../types';
import { IssuePhoto } from './CategoryIcon';

interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  alt: string;
  slug: CategorySlug;
  /** Compact height for cards vs taller height inside detail drawer */
  className?: string;
}

/**
 * Interactive pointer & touch draggable Before / After comparison slider.
 * Stops click propagation so dragging the handle inside a feed card never
 * accidentally opens the detail drawer.
 */
export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  alt,
  slug,
  className = 'aspect-[16/10]',
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(4, Math.min(96, raw)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    setIsDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    updatePosition(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    e.stopPropagation();
    updatePosition(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    e.stopPropagation();
    setIsDragging(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role="slider"
      aria-label={`Before and after comparison for ${alt}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(position)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') setPosition((p) => Math.max(4, p - 6));
        if (e.key === 'ArrowRight') setPosition((p) => Math.min(96, p + 6));
      }}
      className={`relative w-full cursor-ew-resize touch-none select-none overflow-hidden bg-slate-200 ${className}`}
    >
      {/* After image (full background) */}
      <IssuePhoto
        src={afterSrc}
        alt={`${alt} — after repair`}
        slug={slug}
        className="pointer-events-none h-full w-full object-cover"
      />

      {/* Before image (clipped dynamically using clip-path for buttery GPU performance) */}
      <div
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        className="pointer-events-none absolute inset-0"
      >
        <IssuePhoto
          src={beforeSrc}
          alt={`${alt} — before repair`}
          slug={slug}
          className="h-full w-full object-cover brightness-95 saturate-75"
        />
      </div>

      {/* Subtle corner labels */}
      <span
        className={`pointer-events-none absolute bottom-2.5 left-2.5 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase backdrop-blur-md transition-opacity ${
          position < 18 ? 'opacity-0' : 'opacity-100'
        }`}
      >
        Before
      </span>
      <span
        className={`pointer-events-none absolute right-2.5 bottom-2.5 rounded-full bg-emerald-600/90 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase backdrop-blur-md transition-opacity ${
          position > 82 ? 'opacity-0' : 'opacity-100'
        }`}
      >
        After
      </span>

      {/* Divider line + tactile drag handle */}
      <div
        style={{ left: `${position}%` }}
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_12px_rgba(15,23,42,0.55)]"
      >
        <div
          className={`absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-slate-900/90 text-white shadow-lg transition-transform ${
            isDragging ? 'scale-110 bg-emerald-600' : 'scale-100'
          }`}
        >
          <MoveHorizontal className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
}
