import { Star, Film, Tv } from 'lucide-react';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { useI18n } from '../hooks/useI18n';

interface MovieCardProps {
  title: string;
  mediaType?: 'movie' | 'tv';
  posterPath: string | null;
  releaseDate: string;
  voteAverage: number;
  reason: string;
  confidence: number;
  tags: string[];
  genres: Array<{ name: string }>;
  index: number;
}

const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w185';

/**
 * Media recommendation card with poster, details, and AI explanation.
 * Supports both movies and TV series.
 * Animated entrance with staggered delay.
 */
export function MovieCard({
  title,
  mediaType = 'movie',
  posterPath,
  releaseDate,
  voteAverage,
  reason,
  confidence,
  tags,
  genres,
  index,
}: MovieCardProps) {
  const { t } = useI18n();
  const year = releaseDate?.slice(0, 4) ?? '—';
  const imageUrl = posterPath ? `${TMDB_IMAGE_BASE}${posterPath}` : null;
  const confidencePercent = Math.round(confidence * 100);
  const isTV = mediaType === 'tv';

  return (
    <Card
      className="animate-slide-up overflow-hidden transition-all hover:border-primary/30"
      style={{ animationDelay: `${index * 100}ms` } as React.CSSProperties}
    >
      <div className="flex gap-3 p-3">
        {/* Poster */}
        <div className="relative h-[120px] w-[80px] flex-shrink-0 overflow-hidden rounded-md bg-muted">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              {t('movie.noPoster')}
            </div>
          )}

          {/* Confidence indicator */}
          <div className="absolute bottom-1 left-1 rounded-sm bg-black/70 px-1 py-0.5 text-[10px] font-medium text-white">
            {confidencePercent}%
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col gap-1.5 overflow-hidden">
          <div className="flex items-start justify-between gap-1">
            <h3 className="text-sm font-semibold leading-tight line-clamp-2">{title}</h3>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {/* Media type badge */}
            <span className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium ${
              isTV
                ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
                : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
            }`}>
              {isTV ? <Tv className="h-2.5 w-2.5" /> : <Film className="h-2.5 w-2.5" />}
              {isTV ? t('media.tv') : t('media.movie')}
            </span>
            <span>{year}</span>
            <span>•</span>
            <div className="flex items-center gap-0.5">
              <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />
              <span>{voteAverage.toFixed(1)}</span>
            </div>
          </div>

          {/* AI Reason */}
          <p className="text-xs leading-relaxed text-muted-foreground line-clamp-3">
            {reason}
          </p>

          {/* Tags */}
          <div className="mt-auto flex flex-wrap gap-1">
            {genres.slice(0, 2).map((g) => (
              <Badge key={g.name} variant="outline">
                {g.name}
              </Badge>
            ))}
            {tags.slice(0, 2).map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
