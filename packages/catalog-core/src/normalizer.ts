import type { Movie } from '@streammind/shared-types';
import type { TMDBMovieResult, TMDBMovieDetail, TMDBTVResult, TMDBTVDetail, TMDBMultiResult } from './tmdb/tmdb-schemas';

/**
 * Normalizes external movie/TV data into the internal Movie format.
 *
 * This is a boundary adapter — external API shapes vary, but
 * our internal representation remains stable.
 *
 * Design decisions:
 * - All normalization happens at the system boundary.
 * - Invalid dates are handled gracefully.
 * - Genre IDs from list endpoints are mapped to Genre objects.
 * - TV series are normalized into the same Movie shape with mediaType='tv'.
 */
export class MovieNormalizer {
  /** Well-known TMDB movie genre ID → name mapping. */
  private static readonly MOVIE_GENRE_MAP: ReadonlyMap<number, string> = new Map([
    [28, 'Action'],
    [12, 'Adventure'],
    [16, 'Animation'],
    [35, 'Comedy'],
    [80, 'Crime'],
    [99, 'Documentary'],
    [18, 'Drama'],
    [10751, 'Family'],
    [14, 'Fantasy'],
    [36, 'History'],
    [27, 'Horror'],
    [10402, 'Music'],
    [9648, 'Mystery'],
    [10749, 'Romance'],
    [878, 'Science Fiction'],
    [10770, 'TV Movie'],
    [53, 'Thriller'],
    [10752, 'War'],
    [37, 'Western'],
  ]);

  /** Well-known TMDB TV genre ID → name mapping. */
  private static readonly TV_GENRE_MAP: ReadonlyMap<number, string> = new Map([
    [10759, 'Action & Adventure'],
    [16, 'Animation'],
    [35, 'Comedy'],
    [80, 'Crime'],
    [99, 'Documentary'],
    [18, 'Drama'],
    [10751, 'Family'],
    [10762, 'Kids'],
    [9648, 'Mystery'],
    [10763, 'News'],
    [10764, 'Reality'],
    [10765, 'Sci-Fi & Fantasy'],
    [10766, 'Soap'],
    [10767, 'Talk'],
    [10768, 'War & Politics'],
    [37, 'Western'],
  ]);



  /**
   * Normalize a TMDB movie list result (from /popular, /search).
   */
  fromTMDBResult(result: TMDBMovieResult): Movie {
    return {
      id: result.id,
      mediaType: 'movie',
      title: result.title,
      localizedTitle: result.title !== result.original_title ? result.title : undefined,
      overview: result.overview,
      releaseDate: this.normalizeDate(result.release_date),
      posterPath: result.poster_path,
      backdropPath: result.backdrop_path,
      voteAverage: Math.round(result.vote_average * 10) / 10,
      voteCount: result.vote_count,
      popularity: result.popularity,
      genres: result.genre_ids.map((id) => ({
        id,
        name: MovieNormalizer.MOVIE_GENRE_MAP.get(id) ?? 'Unknown',
      })),
      originalLanguage: result.original_language,
      adult: result.adult,
    };
  }

  /**
   * Normalize a TMDB movie detail result (from /movie/{id}).
   */
  fromTMDBDetail(detail: TMDBMovieDetail): Movie {
    return {
      id: detail.id,
      mediaType: 'movie',
      title: detail.title,
      localizedTitle: detail.title !== detail.original_title ? detail.title : undefined,
      overview: detail.overview,
      releaseDate: this.normalizeDate(detail.release_date),
      posterPath: detail.poster_path,
      backdropPath: detail.backdrop_path,
      voteAverage: Math.round(detail.vote_average * 10) / 10,
      voteCount: detail.vote_count,
      popularity: detail.popularity,
      genres: detail.genres.map((g) => ({ id: g.id, name: g.name })),
      originalLanguage: detail.original_language,
      adult: detail.adult,
    };
  }

  /**
   * Normalize a TMDB TV list result (from /tv/popular, /search/tv).
   */
  fromTMDBTVResult(result: TMDBTVResult): Movie {
    return {
      id: result.id,
      mediaType: 'tv',
      title: result.name,
      localizedTitle: result.name !== result.original_name ? result.name : undefined,
      overview: result.overview,
      releaseDate: this.normalizeDate(result.first_air_date),
      posterPath: result.poster_path,
      backdropPath: result.backdrop_path,
      voteAverage: Math.round(result.vote_average * 10) / 10,
      voteCount: result.vote_count,
      popularity: result.popularity,
      genres: result.genre_ids.map((id) => ({
        id,
        name: MovieNormalizer.TV_GENRE_MAP.get(id) ?? MovieNormalizer.MOVIE_GENRE_MAP.get(id) ?? 'Unknown',
      })),
      originalLanguage: result.original_language,
      adult: false,
    };
  }

  /**
   * Normalize a TMDB TV detail result (from /tv/{id}).
   */
  fromTMDBTVDetail(detail: TMDBTVDetail): Movie {
    return {
      id: detail.id,
      mediaType: 'tv',
      title: detail.name,
      localizedTitle: detail.name !== detail.original_name ? detail.name : undefined,
      overview: detail.overview,
      releaseDate: this.normalizeDate(detail.first_air_date),
      posterPath: detail.poster_path,
      backdropPath: detail.backdrop_path,
      voteAverage: Math.round(detail.vote_average * 10) / 10,
      voteCount: detail.vote_count,
      popularity: detail.popularity,
      genres: detail.genres.map((g) => ({ id: g.id, name: g.name })),
      originalLanguage: detail.original_language,
      adult: false,
    };
  }

  /**
   * Normalize a TMDB multi-search result into internal Movie format.
   * Only handles 'movie' and 'tv' media types (skips 'person').
   */
  fromTMDBMultiResult(result: TMDBMultiResult): Movie | null {
    if (result.media_type === 'movie') {
      return {
        id: result.id,
        mediaType: 'movie',
        title: result.title ?? 'Unknown',
        localizedTitle: result.title !== result.original_title ? result.title : undefined,
        overview: result.overview,
        releaseDate: this.normalizeDate(result.release_date ?? ''),
        posterPath: result.poster_path,
        backdropPath: result.backdrop_path,
        voteAverage: Math.round(result.vote_average * 10) / 10,
        voteCount: result.vote_count,
        popularity: result.popularity,
        genres: result.genre_ids.map((id) => ({
          id,
          name: MovieNormalizer.MOVIE_GENRE_MAP.get(id) ?? 'Unknown',
        })),
        originalLanguage: result.original_language,
        adult: result.adult,
      };
    }

    if (result.media_type === 'tv') {
      return {
        id: result.id,
        mediaType: 'tv',
        title: result.name ?? 'Unknown',
        localizedTitle: result.name !== result.original_name ? result.name : undefined,
        overview: result.overview,
        releaseDate: this.normalizeDate(result.first_air_date ?? ''),
        posterPath: result.poster_path,
        backdropPath: result.backdrop_path,
        voteAverage: Math.round(result.vote_average * 10) / 10,
        voteCount: result.vote_count,
        popularity: result.popularity,
        genres: result.genre_ids.map((id) => ({
          id,
          name: MovieNormalizer.TV_GENRE_MAP.get(id) ?? MovieNormalizer.MOVIE_GENRE_MAP.get(id) ?? 'Unknown',
        })),
        originalLanguage: result.original_language,
        adult: false,
      };
    }

    // Skip 'person' results
    return null;
  }

  /**
   * Normalize a date string to YYYY-MM-DD format.
   * Returns '0000-01-01' for invalid or missing dates.
   */
  private normalizeDate(dateStr: string): string {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return '0000-01-01';
    }
    return dateStr;
  }
}
