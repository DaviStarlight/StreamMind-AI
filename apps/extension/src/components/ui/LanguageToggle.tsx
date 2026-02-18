import { Globe } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';
import { SUPPORTED_LOCALES } from '../../lib/i18n';

/**
 * Compact language toggle for the header.
 * Cycles between supported locales on click.
 */
export function LanguageToggle() {
  const { locale, setLocale } = useI18n();

  const current = SUPPORTED_LOCALES.find((l) => l.code === locale);

  const handleToggle = () => {
    const currentIndex = SUPPORTED_LOCALES.findIndex((l) => l.code === locale);
    const nextIndex = (currentIndex + 1) % SUPPORTED_LOCALES.length;
    const next = SUPPORTED_LOCALES[nextIndex];
    if (next) setLocale(next.code);
  };

  return (
    <button
      onClick={handleToggle}
      className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      title={current?.label}
      aria-label={`Language: ${current?.label}`}
    >
      <Globe className="h-3.5 w-3.5" />
      <span className="font-medium uppercase">{locale}</span>
    </button>
  );
}
