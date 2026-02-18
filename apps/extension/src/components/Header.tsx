import { Settings, Sparkles, Unplug } from 'lucide-react';
import { Button } from './ui/Button';

interface HeaderProps {
  isConfigured: boolean;
  onSettingsClick: () => void;
}

/**
 * Extension header with logo and settings toggle.
 */
export function Header({ isConfigured, onSettingsClick }: HeaderProps) {
  return (
    <header className="flex items-center justify-between border-b border-border px-4 py-3">
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" />
        <h1 className="text-base font-semibold tracking-tight">StreamMind</h1>
        <span className="rounded-full bg-primary/20 px-1.5 py-0.5 text-[10px] font-medium text-primary">
          AI
        </span>
      </div>

      <div className="flex items-center gap-1">
        {isConfigured && (
          <div className="mr-1 flex items-center gap-1">
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="text-[10px] text-muted-foreground">Connected</span>
          </div>
        )}
        <Button variant="ghost" size="icon" onClick={onSettingsClick} aria-label="Settings">
          {isConfigured ? (
            <Settings className="h-4 w-4 text-muted-foreground" />
          ) : (
            <Unplug className="h-4 w-4 text-muted-foreground" />
          )}
        </Button>
      </div>
    </header>
  );
}
