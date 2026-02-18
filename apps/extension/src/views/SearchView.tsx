import { useState } from 'react';
import { Search, Sparkles, Clock, Zap } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { MovieCard } from '../components/MovieCard';
import { ErrorState } from '../components/ErrorState';
import { RecommendationsSkeleton } from '../components/ui/Skeleton';
import { Badge } from '../components/ui/Badge';
import { useRecommendations } from '../hooks/useRecommendations';

interface SearchViewProps {
  apiKey: string;
  provider: string;
  model: string;
  onDisconnect: () => void;
}

const EXAMPLE_QUERIES = [
  'Mind-bending sci-fi like Inception',
  'Feel-good comedies for a rainy day',
  'Dark psychological thrillers',
  'Animated movies for adults',
];

/**
 * Main search view — where users discover movies.
 */
export function SearchView({ apiKey, provider, model, onDisconnect: _onDisconnect }: SearchViewProps) {
  const [query, setQuery] = useState('');
  const { results, isLoading, error, search, clear: _clear } = useRecommendations(apiKey, provider, model);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    search(query);
  };

  const handleExampleClick = (example: string) => {
    setQuery(example);
    search(example);
  };

  return (
    <div className="flex flex-col">
      {/* Search Bar */}
      <form onSubmit={handleSubmit} className="border-b border-border p-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What kind of movie are you in the mood for?"
              className="pl-9"
              disabled={isLoading}
            />
          </div>
          <Button type="submit" disabled={isLoading || !query.trim()} size="icon">
            <Sparkles className="h-4 w-4" />
          </Button>
        </div>
      </form>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto">
        {/* Loading State */}
        {isLoading && <RecommendationsSkeleton count={3} />}

        {/* Error State */}
        {error && !isLoading && (
          <ErrorState error={error} onRetry={() => search(query)} />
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
              <span>{results.recommendations.length} results</span>
            </div>

            {/* Movie Cards */}
            {results.recommendations.map((rec, index) => {
              const enriched = results.enrichedMovies?.find((m) => m.id === rec.movie.id);
              return (
                <MovieCard
                  key={rec.movie.id}
                  title={rec.movie.title}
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
              <h3 className="text-sm font-medium">Discover your next movie</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Describe what you're in the mood for, and AI will find the perfect match.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              {EXAMPLE_QUERIES.map((q) => (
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
