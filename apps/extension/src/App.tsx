import { useState } from 'react';
import { Header } from './components/Header';
import { SetupView } from './views/SetupView';
import { SearchView } from './views/SearchView';
import { useApiKey } from './hooks/useApiKey';
import { I18nProvider } from './hooks/useI18n';

/**
 * Root application component.
 *
 * Routing logic:
 * - No API key saved → Show Setup view (BYOK flow)
 * - API key saved → Show Search view (recommendation flow)
 */
export function App() {
  return (
    <I18nProvider>
      <AppContent />
    </I18nProvider>
  );
}

function AppContent() {
  const { apiKey, provider, model, saveConfig, clearConfig, isLoading } = useApiKey();
  const [view, setView] = useState<'setup' | 'search'>('search');

  if (isLoading) {
    return (
      <div className="flex h-[600px] w-[400px] items-center justify-center bg-background">
        <div className="skeleton h-8 w-32" />
      </div>
    );
  }

  const showSetup = !apiKey || view === 'setup';

  return (
    <div className="flex h-[600px] w-[400px] flex-col bg-background">
      <Header
        isConfigured={!!apiKey}
        onSettingsClick={() => setView(showSetup ? 'search' : 'setup')}
      />

      <main className="flex-1 overflow-y-auto">
        {showSetup ? (
          <SetupView onSave={(key, prov, mod) => { saveConfig(key, prov, mod); setView('search'); }} />
        ) : (
          <SearchView
            apiKey={apiKey}
            provider={provider}
            model={model}
            onDisconnect={clearConfig}
          />
        )}
      </main>
    </div>
  );
}
