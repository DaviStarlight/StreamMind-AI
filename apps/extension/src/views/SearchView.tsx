import { useState } from 'react';
import { Search, Sparkles, Clock, Zap, Film, Tv } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { MovieCard } from '../components/MovieCard';
import { ErrorState } from '../components/ErrorState';
import { RecommendationsSkeleton } from '../components/ui/Skeleton';
import { Badge } from '../components/ui/Badge';
import { useRecommendations } from '../hooks/useRecommendations';
import { useI18n } from '../hooks/useI18n';
import { getExampleQueries } from '../lib/i18n';

const RESULT_COUNT_OPTIONS = [5, 10, 15, 20] as const;

interface SearchViewProps {
  apiKey: string;
  provider: string;
  model: string;
  onDisconnect: () => void;
}

/**
 * Main search view — where users discover movies & TV series.
 */
export function SearchView({ apiKey, provider, model, onDisconnect: _onDisconnect }: SearchViewProps) {
  const [query, setQuery] = useState('');
  const [maxResults, setMaxResults] = useState<number>(5);
  const { t, locale } = useI18n();
  const { results, isLoading, error, search, clear: _clear } = useRecommendations(apiKey, provider, model, locale);
  const exampleQueries = getExampleQueries(locale);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    search(query, maxResults);
  };

  const handleExampleClick = (example: string) => {
    setQuery(example);
    search(example, maxResults);
  };

  return (
    <div className="flex flex-col">
      {/* Search Bar + Controls */}
      <form onSubmit={handleSubmit} className="border-b border-border p-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('search.placeholder')}
              className="pl-9"
              disabled={isLoading}
            />
          </div>
          <Button type="submit" disabled={isLoading || !query.trim()} size="icon">
            <Sparkles className="h-4 w-4" />
          </Button>
        </div>

        {/* Result Count Selector */}
        <div className="mt-2 flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{t('search.resultCount')}:</span>
          <div className="flex gap-1">
            {RESULT_COUNT_OPTIONS.map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => setMaxResults(count)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  maxResults === count
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                }`}
              >
                {count}
              </button>
            ))}
          </div>
        </div>
      </form>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto">
        {/* Loading State */}
        {isLoading && <RecommendationsSkeleton count={Math.min(maxResults, 5)} />}

        {/* Error State */}
        {error && !isLoading && (
          <ErrorState error={error} onRetry={() => search(query, maxResults)} />
        )}

        {/* Results */}
        {results && !isLoading && (
          <div className="flex flex-col gap-3 p-4">
            {/* Meta bar */}
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  <span>{results.model}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>{(results.processingTimeMs / 1000).toFixed(1)}s</span>
                </div>
                {results.tokensUsed && <span>{results.tokensUsed} tokens</span>}
              </div>
              <div className="flex items-center gap-1.5">
                {/* Count movies vs TV */}
                {(() => {
                  const movieCount = results.recommendations.filter(
                    (r) => !r.movie.mediaType || r.movie.mediaType === 'movie'
                  ).length;
                  const tvCount = results.recommendations.filter(
                    (r) => r.movie.mediaType === 'tv'
                  ).length;
                  return (
                    <>
                      {movieCount > 0 && (
                        <span className="flex items-center gap-0.5">
                          <Film className="h-3 w-3" />
                          {movieCount}
                        </span>
                      )}
                      {tvCount > 0 && (
                        <span className="flex items-center gap-0.5">
                          <Tv className="h-3 w-3" />
                          {tvCount}
                        </span>
                      )}
                    </>
                  );
                })()}
                <span>{results.recommendations.length} {t('search.results')}</span>
              </div>
            </div>

            {/* Media Cards */}
            {results.recommendations.map((rec, index) => {
              const enriched = results.enrichedMovies?.find((m) => m.id === rec.movie.id);
              const mediaType = rec.movie.mediaType ?? enriched?.mediaType ?? 'movie';
              return (
                <MovieCard
                  key={`${mediaType}-${rec.movie.id}`}
                  title={rec.movie.title}
                  mediaType={mediaType as 'movie' | 'tv'}
                  posterPath={enriched?.posterPath ?? null}
                  releaseDate={enriched?.releaseDate ?? ''}
                  voteAverage={enriched?.voteAverage ?? 0}
                  reason={rec.reason}
                  confidence={rec.confidence}
                  tags={rec.tags}
                  genres={enriched?.genres ?? []}
                  index={index}
                />
              );
            })}
          </div>
        )}

        {/* Empty State — Example Queries */}
        {!results && !isLoading && !error && (
          <div className="flex flex-col items-center gap-4 px-6 py-8 animate-fade-in">
            <div className="rounded-full bg-primary/10 p-3">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
            <div className="text-center">
              <h3 className="text-sm font-medium">{t('search.discover.title')}</h3>
              <p className="mt-1 text-xs text-muted-foreground max-w-[280px]">
                {t('search.discover.subtitle')}
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              {exampleQueries.map((q) => (
                <button
                  key={q}
                  onClick={() => handleExampleClick(q)}
                  className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="mt-4 text-center">
              <Badge variant="outline">{provider} · {model}</Badge>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
