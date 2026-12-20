import type { HistoryEntry, ProofCartSettings, SupportedLanguage } from '@/types/report';

const SUPPORTED_LANG_SET = new Set<SupportedLanguage>([
  'en', 'hi', 'gu', 'mr', 'ta', 'te', 'bn', 'kn', 'ml', 'pa', 'es', 'fr',
]);

const HISTORY_KEY = 'proofcart.history.v1';
const SETTINGS_KEY = 'proofcart.settings.v1';
const MAX_HISTORY = 24;
const CURRENT_SETTINGS_VERSION = 2;

const ENV_WEBHOOK_URL = (import.meta.env.VITE_N8N_WEBHOOK_URL || '').trim();

const DEFAULT_SETTINGS: ProofCartSettings = {
  webhookUrl: ENV_WEBHOOK_URL,
  preferSampleMode: !ENV_WEBHOOK_URL,
  defaultLanguage: 'en',
  settingsVersion: CURRENT_SETTINGS_VERSION,
};

export function loadSettings(): ProofCartSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ProofCartSettings>;
    const rawUrl = typeof parsed.webhookUrl === 'string' ? parsed.webhookUrl.trim() : '';
    const lang: ProofCartSettings['defaultLanguage'] = SUPPORTED_LANG_SET.has(
      parsed.defaultLanguage as SupportedLanguage
    )
      ? (parsed.defaultLanguage as SupportedLanguage)
      : 'en';

    // One-time upgrade for browsers that saved empty v1 settings before .env was wired
    if (!parsed.settingsVersion && !rawUrl && ENV_WEBHOOK_URL) {
      const migrated: ProofCartSettings = {
        webhookUrl: ENV_WEBHOOK_URL,
        preferSampleMode: false,
        defaultLanguage: lang,
        settingsVersion: CURRENT_SETTINGS_VERSION,
      };
      saveSettings(migrated);
      return migrated;
    }

    return {
      webhookUrl: rawUrl || DEFAULT_SETTINGS.webhookUrl,
      preferSampleMode:
        typeof parsed.preferSampleMode === 'boolean'
          ? parsed.preferSampleMode
          : DEFAULT_SETTINGS.preferSampleMode,
      defaultLanguage: lang,
      settingsVersion: CURRENT_SETTINGS_VERSION,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ProofCartSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistoryEntry(entry: HistoryEntry): HistoryEntry[] {
  const existing = loadHistory().filter((item) => item.id !== entry.id);
  const next = [entry, ...existing].slice(0, MAX_HISTORY);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function removeHistoryEntry(id: string): HistoryEntry[] {
  const next = loadHistory().filter((item) => item.id !== id);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore storage quota errors
  }
}
