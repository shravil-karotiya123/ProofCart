import type { HistoryEntry, ProofCartSettings } from '@/types/report';

const HISTORY_KEY = 'proofcart.history.v1';
const SETTINGS_KEY = 'proofcart.settings.v1';
const MAX_HISTORY = 24;

const DEFAULT_SETTINGS: ProofCartSettings = {
  webhookUrl: import.meta.env.VITE_N8N_WEBHOOK_URL || '',
  preferSampleMode: !(import.meta.env.VITE_N8N_WEBHOOK_URL || '').trim(),
  defaultLanguage: 'en',
};

export function loadSettings(): ProofCartSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ProofCartSettings>;
    return {
      webhookUrl: typeof parsed.webhookUrl === 'string' ? parsed.webhookUrl : DEFAULT_SETTINGS.webhookUrl,
      preferSampleMode:
        typeof parsed.preferSampleMode === 'boolean'
          ? parsed.preferSampleMode
          : DEFAULT_SETTINGS.preferSampleMode,
      defaultLanguage:
        parsed.defaultLanguage === 'hi' || parsed.defaultLanguage === 'gu'
          ? parsed.defaultLanguage
          : 'en',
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
