import { AlertCircle, WifiOff, KeyRound, RefreshCw } from 'lucide-react';
import { Button } from './ui/Button';
import { useI18n } from '../hooks/useI18n';

interface ErrorStateProps {
  error: string;
  onRetry?: () => void;
}

/**
 * Error display with contextual icons and retry action.
 */
export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const { t } = useI18n();
  const isNetwork = error.toLowerCase().includes('network') || error.toLowerCase().includes('backend');
  const isApiKey = error.toLowerCase().includes('api key') || error.toLowerCase().includes('401');

  const Icon = isNetwork ? WifiOff : isApiKey ? KeyRound : AlertCircle;

  return (
    <div className="flex flex-col items-center gap-3 px-6 py-8 text-center animate-fade-in">
      <div className="rounded-full bg-destructive/10 p-3">
        <Icon className="h-6 w-6 text-destructive" />
      </div>

      <div>
        <h3 className="text-sm font-medium">{t('error.title')}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{error}</p>
      </div>

      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="mr-1.5 h-3 w-3" />
          {t('error.retry')}
        </Button>
      )}
    </div>
  );
}
