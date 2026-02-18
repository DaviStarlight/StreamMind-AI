/**
 * Internationalization (i18n) system for StreamMind AI.
 *
 * Supports: English (en), Portuguese (pt)
 *
 * Design:
 * - Flat key-value translations for simplicity.
 * - Type-safe keys via TypeScript.
 * - Language preference persisted in chrome.storage / localStorage.
 */

export type Locale = 'en' | 'pt';

export const SUPPORTED_LOCALES: { code: Locale; label: string; flag: string }[] = [
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'pt', label: 'Português', flag: '🇧🇷' },
];

const en = {
  // ─── Header ────────────────────────────────
  'header.connected': 'Connected',
  'header.settings': 'Settings',

  // ─── Search View ───────────────────────────
  'search.placeholder': 'Describe what you want to watch...',
  'search.discover.title': 'Discover movies & TV series',
  'search.discover.subtitle': 'Describe what you\'re in the mood for — any prompt works. AI will analyze genres, themes, mood, and style to find the perfect match.',
  'search.results': 'results',
  'search.tokens': 'tokens',
  'search.resultCount': 'Results',
  'search.example.1': 'Movies similar to Coraline',
  'search.example.2': 'Dark psychological thrillers like Black Mirror',
  'search.example.3': 'Feel-good comedies for a rainy day',
  'search.example.4': 'Anime series with deep storylines',
  'search.example.5': 'Sci-fi movies with time travel',
  'search.example.6': 'True crime documentaries',

  // ─── Setup View ────────────────────────────
  'setup.title': 'Connect Your AI',
  'setup.subtitle': 'Bring your own API key. It\'s stored locally and never sent to our servers.',
  'setup.provider': 'Provider',
  'setup.apiKey': 'API Key',
  'setup.model': 'Model',
  'setup.connect': 'Connect',
  'setup.security': '🔒 Your key is encrypted and stored locally. Never sent to StreamMind servers.',
  'setup.soon': 'soon',
  'setup.model.gpt4omini': 'GPT-4o Mini (Fast & Affordable)',
  'setup.model.gpt4o': 'GPT-4o (Best Quality)',
  'setup.model.gpt4turbo': 'GPT-4 Turbo',
  'setup.model.gpt35turbo': 'GPT-3.5 Turbo (Cheapest)',

  // ─── Error State ───────────────────────────
  'error.title': 'Something went wrong',
  'error.retry': 'Try again',
  'error.network': 'Network error — is the backend running?',
  'error.recommendations': 'Failed to get recommendations',

  // ─── Movie/Media Card ──────────────────────
  'movie.noPoster': 'No poster',
  'media.movie': 'Movie',
  'media.tv': 'TV Series',

  // ─── Language ──────────────────────────────
  'language.label': 'Language',
} as const;

const pt: Record<keyof typeof en, string> = {
  // ─── Header ────────────────────────────────
  'header.connected': 'Conectado',
  'header.settings': 'Configurações',

  // ─── Search View ───────────────────────────
  'search.placeholder': 'Descreva o que você quer assistir...',
  'search.discover.title': 'Descubra filmes e séries',
  'search.discover.subtitle': 'Descreva o que você quer assistir — qualquer prompt funciona. A IA analisará gêneros, temas, clima e estilo para encontrar a combinação perfeita.',
  'search.results': 'resultados',
  'search.tokens': 'tokens',
  'search.resultCount': 'Resultados',
  'search.example.1': 'Filmes parecidos com Coraline',
  'search.example.2': 'Thrillers psicológicos sombrios como Black Mirror',
  'search.example.3': 'Comédias leves para um dia chuvoso',
  'search.example.4': 'Séries de anime com histórias profundas',
  'search.example.5': 'Filmes de ficção científica com viagem no tempo',
  'search.example.6': 'Documentários de true crime',

  // ─── Setup View ────────────────────────────
  'setup.title': 'Conecte sua IA',
  'setup.subtitle': 'Traga sua própria chave de API. Ela fica armazenada localmente e nunca é enviada aos nossos servidores.',
  'setup.provider': 'Provedor',
  'setup.apiKey': 'Chave da API',
  'setup.model': 'Modelo',
  'setup.connect': 'Conectar',
  'setup.security': '🔒 Sua chave é criptografada e armazenada localmente. Nunca enviada aos servidores do StreamMind.',
  'setup.soon': 'em breve',
  'setup.model.gpt4omini': 'GPT-4o Mini (Rápido e Acessível)',
  'setup.model.gpt4o': 'GPT-4o (Melhor Qualidade)',
  'setup.model.gpt4turbo': 'GPT-4 Turbo',
  'setup.model.gpt35turbo': 'GPT-3.5 Turbo (Mais Barato)',

  // ─── Error State ───────────────────────────
  'error.title': 'Algo deu errado',
  'error.retry': 'Tentar novamente',
  'error.network': 'Erro de rede — o servidor está rodando?',
  'error.recommendations': 'Falha ao obter recomendações',

  // ─── Movie/Media Card ──────────────────────
  'movie.noPoster': 'Sem poster',
  'media.movie': 'Filme',
  'media.tv': 'Série',

  // ─── Language ──────────────────────────────
  'language.label': 'Idioma',
};

const translations: Record<Locale, Record<string, string>> = { en, pt };

export type TranslationKey = keyof typeof en;

/**
 * Get a translated string for the given locale and key.
 */
export function t(locale: Locale, key: TranslationKey): string {
  return translations[locale]?.[key] ?? translations.en[key] ?? key;
}

/**
 * Get the example queries array for the given locale.
 */
export function getExampleQueries(locale: Locale): string[] {
  return [
    t(locale, 'search.example.1'),
    t(locale, 'search.example.2'),
    t(locale, 'search.example.3'),
    t(locale, 'search.example.4'),
    t(locale, 'search.example.5'),
    t(locale, 'search.example.6'),
  ];
}

/**
 * Detect the best initial locale based on browser language.
 */
export function detectLocale(): Locale {
  const lang = navigator.language?.toLowerCase() ?? 'en';
  if (lang.startsWith('pt')) return 'pt';
  return 'en';
}
