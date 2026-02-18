import { cn } from '../../lib/utils';

interface SkeletonProps {
  className?: string;
}

/**
 * Skeleton loading component with shimmer animation.
 * Used for content placeholders during async operations.
 */
export function Skeleton({ className }: SkeletonProps) {
  return <div className={cn('skeleton', className)} />;
}

/**
 * Movie card skeleton — matches the MovieCard layout.
 */
export function MovieCardSkeleton() {
  return (
    <div className="flex gap-3 rounded-lg border border-border p-3 animate-fade-in">
      {/* Poster placeholder */}
      <Skeleton className="h-[120px] w-[80px] flex-shrink-0 rounded-md" />

      {/* Content placeholder */}
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-full" />
        <div className="mt-auto flex gap-1">
          <Skeleton className="h-5 w-12 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      </div>
    </div>
  );
}

/**
 * Multiple skeleton cards for loading state.
 */
export function RecommendationsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-3 p-4">
      {Array.from({ length: count }, (_, i) => (
        <MovieCardSkeleton key={i} />
      ))}
    </div>
  );
}
