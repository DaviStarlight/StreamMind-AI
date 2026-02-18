import { useState } from 'react';
import { KeyRound, Eye, EyeOff, Plug } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader } from '../components/ui/Card';

interface SetupViewProps {
  onSave: (apiKey: string, provider: string, model: string) => void;
}

/**
 * BYOK setup view — where users connect their LLM API key.
 *
 * Security:
 * - Key is stored locally only (chrome.storage.local).
 * - Key is masked by default.
 * - No external transmission except to the user's chosen LLM provider.
 */
export function SetupView({ onSave }: SetupViewProps) {
  const [apiKey, setApiKey] = useState('');
  const [provider, setProvider] = useState('openai');
  const [model, setModel] = useState('gpt-4o-mini');
  const [showKey, setShowKey] = useState(false);

  const isValid = apiKey.trim().length > 10;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isValid) {
      onSave(apiKey.trim(), provider, model);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-4 animate-fade-in">
      {/* Hero */}
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <KeyRound className="h-6 w-6 text-primary" />
        </div>
        <h2 className="text-lg font-semibold">Connect Your AI</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Bring your own API key. It's stored locally and never sent to our servers.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {/* Provider Selection */}
        <Card>
          <CardHeader>
            <label className="text-xs font-medium text-muted-foreground">Provider</label>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2">
              {(['openai'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProvider(p)}
                  className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                    provider === p
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-muted-foreground hover:border-primary/30'
                  }`}
                >
                  {p === 'openai' ? 'OpenAI' : p}
                </button>
              ))}
              {/* Future providers — visible but disabled */}
              {(['anthropic', 'google'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled
                  className="rounded-md border border-border px-3 py-2 text-xs text-muted-foreground/50 cursor-not-allowed"
                >
                  {p === 'anthropic' ? 'Anthropic' : 'Google'}
                  <span className="ml-0.5 text-[9px]">soon</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* API Key */}
        <Card>
          <CardHeader>
            <label className="text-xs font-medium text-muted-foreground">API Key</label>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <Input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-..."
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Model */}
        <Card>
          <CardHeader>
            <label className="text-xs font-medium text-muted-foreground">Model</label>
          </CardHeader>
          <CardContent>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="gpt-4o-mini">GPT-4o Mini (Fast & Affordable)</option>
              <option value="gpt-4o">GPT-4o (Best Quality)</option>
              <option value="gpt-4-turbo">GPT-4 Turbo</option>
              <option value="gpt-3.5-turbo">GPT-3.5 Turbo (Cheapest)</option>
            </select>
          </CardContent>
        </Card>

        {/* Submit */}
        <Button type="submit" disabled={!isValid} className="w-full">
          <Plug className="mr-2 h-4 w-4" />
          Connect
        </Button>

        {/* Security note */}
        <p className="text-center text-[10px] text-muted-foreground/60">
          🔒 Your key is encrypted and stored locally. Never sent to StreamMind servers.
        </p>
      </form>
    </div>
  );
}
