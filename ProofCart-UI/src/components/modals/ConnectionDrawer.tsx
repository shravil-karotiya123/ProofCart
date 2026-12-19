import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button, EDITORIAL_EASE, TextInput } from '@/components/ui/Primitives';
import { isValidWebhookUrl } from '@/lib/format';
import type { ProofCartSettings } from '@/types/report';

interface ConnectionDrawerProps {
  open: boolean;
  settings: ProofCartSettings;
  onClose: () => void;
  onSave: (next: ProofCartSettings) => void;
}

export function ConnectionDrawer({
  open,
  settings,
  onClose,
  onSave,
}: ConnectionDrawerProps) {
  const [webhookUrl, setWebhookUrl] = useState(settings.webhookUrl);
  const [preferSampleMode, setPreferSampleMode] = useState(settings.preferSampleMode);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setWebhookUrl(settings.webhookUrl);
      setPreferSampleMode(settings.preferSampleMode);
      setError(null);
    }
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSave = () => {
    if (!preferSampleMode && !isValidWebhookUrl(webhookUrl)) {
      setError('Enter a valid http:// or https:// webhook URL (or /api/check-product), or switch back to Sample mode.');
      return;
    }
    setError(null);
    onSave({
      ...settings,
      webhookUrl: webhookUrl.trim(),
      preferSampleMode,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="connection-drawer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-sm"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
            className="relative z-10 flex h-full max-h-[100dvh] w-full max-w-[460px] flex-col rounded-l-[24px] sm:rounded-l-[28px] border-l border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2
                id="connection-drawer-title"
                className="font-display text-[20px] font-bold text-ink"
              >
                Pipeline connection
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close connection settings"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center text-muted hover:text-primary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-6">
              <div className="rounded-2xl border border-primary-border bg-primary-soft/60 p-4 text-[13.5px] leading-relaxed text-ink">
                ProofCart connects to the 8-stage n8n workflow (<code className="font-sans font-bold">POST /check-product</code>). Keep Sample mode enabled while exploring offline so no verification is ever simulated as live.
              </div>

              <fieldset className="flex flex-col gap-2.5">
                <legend className="text-[14px] font-bold text-primary mb-1">Data source mode</legend>
                <label className="flex items-start gap-3 rounded-2xl border border-slate-200 p-3.5 cursor-pointer hover:border-[#525CEB]">
                  <input
                    type="radio"
                    name="data-mode"
                    checked={preferSampleMode}
                    onChange={() => {
                      setPreferSampleMode(true);
                      setError(null);
                    }}
                    className="mt-1 accent-[#525CEB]"
                  />
                  <span>
                    <span className="block text-[14px] font-bold text-primary">
                      Sample report library
                    </span>
                    <span className="block text-[13px] text-muted">
                      Zero setup. Demonstrates earbuds, sunscreen, and packaged food reports clearly labeled as sample data.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-3 rounded-2xl border border-slate-200 p-3.5 cursor-pointer hover:border-[#525CEB]">
                  <input
                    type="radio"
                    name="data-mode"
                    checked={!preferSampleMode}
                    onChange={() => setPreferSampleMode(false)}
                    className="mt-1 accent-[#525CEB]"
                  />
                  <span>
                    <span className="block text-[14px] font-bold text-primary">
                      Live n8n webhook
                    </span>
                    <span className="block text-[13px] text-muted">
                      Sends requests directly to your active n8n workflow endpoint with Google Gemini, SerpAPI, and Firecrawl credentials configured on the server.
                    </span>
                  </span>
                </label>
              </fieldset>

              <div className="flex flex-col gap-2">
                <label htmlFor="webhook-url-input" className="text-[14px] font-bold text-primary">
                  Webhook URL
                </label>
                <TextInput
                  id="webhook-url-input"
                  type="text"
                  inputMode="url"
                  value={webhookUrl}
                  onChange={(e) => {
                    setWebhookUrl(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="/api/check-product or https://shravil.app.n8n.cloud/webhook/check-product"
                  disabled={preferSampleMode}
                />
                <p className="text-[12px] text-muted leading-relaxed">
                  Only include the active field (<code className="font-sans font-medium">product</code>, <code className="font-sans font-medium">url</code>, or <code className="font-sans font-medium">barcode</code>) — ProofCart automatically omits empty keys to pass strict n8n validation.
                </p>
                {error && (
                  <div className="flex items-start gap-2 border border-contradicted-border bg-contradicted-bg px-3 py-2 text-[13px] text-contradicted" role="alert">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-border pt-4">
                <p className="text-[13px] font-bold text-primary mb-2">Expected workflow credentials</p>
                <ul className="flex flex-col gap-1.5 text-[13px] text-muted">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span>Google Gemini (models/gemini-3.1-flash-lite)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span>SerpAPI Key (marketplace, manufacturer, reviews)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span>Firecrawl Bearer Auth (canonical page scrape)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-supported shrink-0" aria-hidden="true" />
                    <span>Open Food Facts & Open Beauty Facts (free, no key)</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-border px-6 py-4">
              <Button variant="secondary" size="compact" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={handleSave}>Save settings</Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
