import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { BackgroundFrameScroll } from '@/components/background/BackgroundFrameScroll';
import { Header, type ActiveRoute } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { BuyhatkeHero } from '@/components/home/BuyhatkeHero';
import { ShowcaseGrid } from '@/components/home/ShowcaseGrid';
import { FormulaBand } from '@/components/home/FormulaBand';
import { AnalysisProgress } from '@/components/progress/AnalysisProgress';
import { ProductReportView } from '@/components/report/ProductReportView';
import { ComparisonView } from '@/components/compare/ComparisonView';
import { HistoryView } from '@/components/history/HistoryView';
import { ComparePickerModal } from '@/components/modals/ComparePickerModal';
import { DisambiguationModal } from '@/components/modals/DisambiguationModal';
import { ConnectionDrawer } from '@/components/modals/ConnectionDrawer';
import { EDITORIAL_EASE } from '@/components/ui/Primitives';
import { localizeProduct } from '@/data/sampleReports';
import { createAnySampleResponse, runComparisonCheck, runFeatureCheck, runProductCheck } from '@/lib/api';
import {
  clearHistory,
  loadHistory,
  loadSettings,
  removeHistoryEntry,
  saveHistoryEntry,
  saveSettings,
} from '@/lib/storage';
import { FEATURE_META } from '@/lib/catalog';
import { isValidBarcode, isValidHttpUrl, isValidWebhookUrl } from '@/lib/format';
import type {
  CheckProductResponse,
  CheckRequestDraft,
  DisambiguationOption,
  HistoryEntry,
  ProductReportRecord,
  ProofCartFeature,
  ProofCartSettings,
  RequestedCategory,
  SupportedLanguage,
} from '@/types/report';

function detectMode(raw: string): CheckRequestDraft['mode'] {
  const trimmed = raw.trim();
  if (isValidHttpUrl(trimmed)) return 'url';
  if (isValidBarcode(trimmed)) return 'barcode';
  return 'product';
}

export default function App() {
  const [settings, setSettings] = useState<ProofCartSettings>(() => loadSettings());
  const [language, setLanguage] = useState<SupportedLanguage>(() => settings.defaultLanguage);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());

  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('home');
  const [draft, setDraft] = useState<CheckRequestDraft>({
    mode: 'product',
    value: '',
    category: 'auto',
    language,
  });
  const [quickQuery, setQuickQuery] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [progressStage, setProgressStage] = useState(0);
  const [progressIndeterminate, setProgressIndeterminate] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);

  const [activeReport, setActiveReport] = useState<ProductReportRecord | null>(null);
  const [activeComparison, setActiveComparison] = useState<CheckProductResponse | null>(null);

  const [disambiguateOptions, setDisambiguateOptions] = useState<DisambiguationOption[]>([]);
  const [disambiguateQuery, setDisambiguateQuery] = useState('');
  const [comparePickerOpen, setComparePickerOpen] = useState(false);
  const [pickerFeature, setPickerFeature] = useState<ProofCartFeature>('evidence_compare');
  const [pickerInitialIds, setPickerInitialIds] = useState<string[]>([
    'pink-tws-earbuds',
    'noise-over-ear-headphones',
  ]);
  const [compareSelectedIds, setCompareSelectedIds] = useState<string[]>([
    'pink-tws-earbuds',
    'noise-over-ear-headphones',
  ]);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const lastActionRef = useRef<
    | { kind: 'search'; draft: CheckRequestDraft }
    | { kind: 'feature'; feature: Exclude<ProofCartFeature, 'evidence_compare'>; sampleId: string }
    | { kind: 'compare'; ids: string[] }
    | null
  >(null);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const recordHistory = useCallback((resp: CheckProductResponse) => {
    const primary = resp.products[0];
    if (!primary) return;
    const entry: HistoryEntry = {
      id: primary.sample_id ? `sample-${primary.sample_id}` : resp.request_id,
      canonical_name: primary.canonical_name,
      brand: primary.fact_sheet.brand,
      variant: primary.fact_sheet.variant,
      category: primary.category,
      checked_at: resp.generated_at,
      overall_score: primary.trust_score.overall_score,
      completeness_present: primary.trust_score.breakdown.completeness_score.present,
      completeness_total: primary.trust_score.breakdown.completeness_score.total,
      safety_flag_count: primary.red_flags.safety_flag_count,
      is_sample: Boolean(resp.is_sample || primary.is_sample),
      response: resp,
    };
    setHistory(saveHistoryEntry(entry));
  }, []);

  const openReport = useCallback(
    (resp: CheckProductResponse, scrollTargetId?: string) => {
      const first = resp.products[0];
      if (!first) return;
      const localizedBase = first.is_sample && resp.execution_source !== 'n8n_static_data'
        ? localizeProduct(first, language)
        : first;
      const localized: ProductReportRecord = {
        ...localizedBase,
        execution_source: resp.execution_source ?? localizedBase.execution_source,
        feature_executed: resp.feature_executed ?? localizedBase.feature_executed,
        n8n_request_id: resp.execution_source ? resp.request_id : localizedBase.n8n_request_id,
      };
      setActiveReport(localized);
      setActiveRoute('report');
      setFormError(null);
      setProgressError(null);
      recordHistory({ ...resp, products: [localized, ...resp.products.slice(1)] });
      if (scrollTargetId) {
        window.setTimeout(() => {
          const el =
            document.getElementById(scrollTargetId) ||
            (scrollTargetId === 'section-safety' ? document.getElementById('section-flags') : null);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, 260);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [language, recordHistory]
  );

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    setDraft((prev) => ({ ...prev, language: nextLang }));
    const nextSettings = { ...settings, defaultLanguage: nextLang };
    setSettings(nextSettings);
    saveSettings(nextSettings);

    if (activeReport?.sample_id) {
      setActiveReport(localizeProduct(activeReport, nextLang));
    }
  };

  const executeCheck = useCallback(
    async (reqDraft: CheckRequestDraft, scrollTargetId?: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const isLive = !settings.preferSampleMode && isValidWebhookUrl(settings.webhookUrl);

      lastActionRef.current = { kind: 'search', draft: reqDraft };
      setDraft(reqDraft);
      setFormError(null);
      setProgressError(null);
      setProgressStage(0);
      setProgressIndeterminate(isLive);

      if (isLive) {
        setActiveRoute('progress');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      try {
        const result = await runProductCheck(
          { ...reqDraft, language },
          settings,
          controller.signal
        );

        if (result.kind === 'not_found') {
          setActiveRoute('home');
          setFormError(result.message || 'No matching product found.');
          return;
        }

        if (result.kind === 'disambiguate' && result.options) {
          setDisambiguateQuery(reqDraft.value);
          setDisambiguateOptions(result.options);
          return;
        }

        if (result.kind === 'report' && result.response) {
          if (!isLive) {
            setActiveRoute('progress');
            setProgressIndeterminate(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            for (let step = 0; step < 5; step += 1) {
              if (controller.signal.aborted) return;
              setProgressStage(step);
              await new Promise((r) => window.setTimeout(r, 150));
            }
          }
          openReport(result.response, scrollTargetId);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setProgressError(
          err instanceof Error ? err.message : 'Report could not be generated. Please retry.'
        );
        setActiveRoute('progress');
      }
    },
    [language, openReport, settings]
  );

  const executeFeatureCheck = useCallback(
    async (feature: Exclude<ProofCartFeature, 'evidence_compare'>, sampleId: string) => {
      const staticResp = createAnySampleResponse(sampleId, language);
      if (!staticResp || !staticResp.products[0]) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      lastActionRef.current = { kind: 'feature', feature, sampleId };

      const featureLabels: Record<Exclude<ProofCartFeature, 'evidence_compare'>, string> = {
        conflict_alerts: 'Conflict Alerts',
        claim_verifier: 'Claim Verifier',
        source_fact_sheet: 'Source Fact Sheet',
      };
      const sectionByFeature: Record<Exclude<ProofCartFeature, 'evidence_compare'>, string> = {
        conflict_alerts: 'section-safety',
        claim_verifier: 'section-claims',
        source_fact_sheet: 'section-facts',
      };

      const isLive = !settings.preferSampleMode && isValidWebhookUrl(settings.webhookUrl);
      setDraft({
        mode: 'product',
        value: `${featureLabels[feature]} — ${staticResp.products[0].canonical_name}`,
        category: staticResp.products[0].category,
        language,
      });
      setFormError(null);
      setProgressError(null);
      setProgressStage(0);
      setProgressIndeterminate(isLive);

      if (isLive) {
        setActiveRoute('progress');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      try {
        const resp = await runFeatureCheck(feature, sampleId, language, settings, controller.signal);
        if (!resp || controller.signal.aborted) return;
        openReport(resp, sectionByFeature[feature]);
      } catch (err) {
        if (controller.signal.aborted) return;
        setProgressError(
          err instanceof Error ? err.message : `${featureLabels[feature]} failed via n8n. Please retry.`
        );
        setActiveRoute('progress');
      }
    },
    [language, openReport, settings]
  );

  const openSampleById = useCallback(
    (sampleId: string) => {
      executeFeatureCheck('source_fact_sheet', sampleId);
    },
    [executeFeatureCheck]
  );

  const handleOpenCompareSample = useCallback(
    async (ids: string[]) => {
      setCompareSelectedIds(ids);
      setComparePickerOpen(false);
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      lastActionRef.current = { kind: 'compare', ids };

      const isLive = !settings.preferSampleMode && isValidWebhookUrl(settings.webhookUrl);
      setDraft({
        mode: 'product',
        value: `Evidence Compare (${ids.length} products)`,
        category: 'auto',
        language,
      });
      setFormError(null);
      setProgressError(null);
      setProgressStage(0);
      setProgressIndeterminate(isLive);

      if (isLive) {
        setActiveRoute('progress');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      try {
        const resp = await runComparisonCheck(
          ids.map((sample_id) => ({ sample_id })),
          language,
          settings,
          controller.signal
        );
        if (controller.signal.aborted) return;
        setActiveComparison(resp);
        setActiveRoute('compare');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        if (controller.signal.aborted) return;
        setProgressError(
          err instanceof Error ? err.message : 'Comparison could not be generated via n8n. Please retry.'
        );
        setActiveRoute('progress');
      }
    },
    [language, settings]
  );

  const handleOpenFeaturePicker = useCallback(
    (feature: ProofCartFeature, initialIds?: string[]) => {
      setPickerFeature(feature);
      setPickerInitialIds(
        initialIds && initialIds.length > 0
          ? initialIds
          : feature === 'evidence_compare'
            ? compareSelectedIds
            : FEATURE_META[feature].defaultIds
      );
      setComparePickerOpen(true);
    },
    [compareSelectedIds]
  );

  const handleConfirmCustomLive = useCallback(
    async (feature: ProofCartFeature, queries: string[], category: RequestedCategory) => {
      setComparePickerOpen(false);
      if (feature === 'evidence_compare') {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        setDraft({
          mode: 'product',
          value: `Live Compare (${queries.join(' vs ')})`,
          category,
          language,
        });
        setFormError(null);
        setProgressError(null);
        setProgressStage(0);
        setProgressIndeterminate(true);
        setActiveRoute('progress');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        try {
          const resp = await runComparisonCheck(
            queries.map((product) => ({ product, category })),
            language,
            settings,
            controller.signal
          );
          if (controller.signal.aborted) return;
          setActiveComparison(resp);
          setActiveRoute('compare');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
          if (controller.signal.aborted) return;
          setProgressError(
            err instanceof Error ? err.message : 'Live comparison could not be generated via n8n. Please retry.'
          );
          setActiveRoute('progress');
        }
        return;
      }

      const value = queries[0];
      const sectionId = FEATURE_META[feature].sectionId;
      executeCheck(
        {
          mode: detectMode(value),
          value,
          category,
          language,
        },
        sectionId
      );
    },
    [executeCheck, language, settings]
  );

  const handleAddToCompare = (productId: string) => {
    setCompareSelectedIds((prev) => {
      const next = prev.includes(productId)
        ? prev
        : prev.length >= 3
          ? [prev[1], prev[2], productId]
          : [...prev, productId];
      setPickerFeature('evidence_compare');
      setPickerInitialIds(next);
      return next;
    });
    setComparePickerOpen(true);
  };

  const handleSaveSettings = (next: ProofCartSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen flex flex-col">
        {/* Static fixed canvas background whose 144 production frames scrub smoothly on vertical scroll */}
        <BackgroundFrameScroll />

        {/* Foreground interactive app sitting cleanly ABOVE the scrolling background */}
        <div className="relative z-10 flex min-h-screen flex-col">
          <a href="#main-content" className="skip-link">
            Skip to main content
          </a>

          <Header
            activeRoute={activeRoute}
            onNavigate={(route) => {
              setFormError(null);
              setProgressError(null);
              setActiveRoute(route);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            language={language}
            onLanguageChange={handleLanguageChange}
            settings={settings}
            onOpenSettings={() => setSettingsOpen(true)}
            historyCount={history.length}
            quickQuery={quickQuery}
            onQuickQueryChange={setQuickQuery}
            onQuickSearchSubmit={(val) => {
              const nextDraft: CheckRequestDraft = {
                mode: detectMode(val),
                value: val,
                category: 'auto',
                language,
              };
              setQuickQuery('');
              executeCheck(nextDraft);
            }}
            onBarcodeClick={() => {
              setQuickQuery('8901030865279');
              document.getElementById('global-search-input')?.focus();
            }}
            compareQueueCount={activeComparison ? activeComparison.products.length : compareSelectedIds.length}
          />

          {formError && activeRoute === 'home' && (
            <div className="mx-auto mt-4 w-full max-w-[820px] px-4">
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-2xl border border-contradicted-border bg-contradicted-bg/95 px-4 py-3 text-[14px] text-contradicted shadow-sm backdrop-blur-sm"
              >
                <span>{formError}</span>
                <button
                  type="button"
                  onClick={() => setFormError(null)}
                  className="text-[12px] font-bold underline shrink-0"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <main id="main-content" className="flex-1">
            <AnimatePresence mode="wait">
              {activeRoute === 'home' && (
                <motion.div
                  key="route-home"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                >
                  <BuyhatkeHero
                    language={language}
                    settings={settings}
                    onOpenSample={openSampleById}
                    onOpenFeature={executeFeatureCheck}
                    onOpenFeaturePicker={handleOpenFeaturePicker}
                    onOpenCompareSample={handleOpenCompareSample}
                    onOpenSettings={() => setSettingsOpen(true)}
                    onFocusSearch={() => document.getElementById('global-search-input')?.focus()}
                  />

                  <ShowcaseGrid
                    onOpenProduct={openSampleById}
                    onAddToCompare={handleAddToCompare}
                  />

                  <FormulaBand
                    onCheckNow={() => {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                      document.getElementById('global-search-input')?.focus();
                    }}
                  />
                </motion.div>
              )}

              {activeRoute === 'progress' && (
                <motion.div
                  key="route-progress"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                >
                  <AnalysisProgress
                    draft={draft}
                    currentStageIndex={progressStage}
                    indeterminate={progressIndeterminate}
                    errorMessage={progressError}
                    language={language}
                    onRetry={() => {
                      const last = lastActionRef.current;
                      if (last?.kind === 'feature') executeFeatureCheck(last.feature, last.sampleId);
                      else if (last?.kind === 'compare') handleOpenCompareSample(last.ids);
                      else executeCheck(last?.draft || draft);
                    }}
                    onBack={() => {
                      abortRef.current?.abort();
                      setProgressError(null);
                      setActiveRoute('home');
                    }}
                  />
                </motion.div>
              )}

              {activeRoute === 'report' && activeReport && (
                <motion.div
                  key={`route-report-${activeReport.canonical_name}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                >
                  <ProductReportView
                    product={activeReport}
                    language={language}
                    onCompareProduct={() => handleAddToCompare(activeReport.sample_id || 'pink-tws-earbuds')}
                    onSwitchProduct={() =>
                      handleOpenFeaturePicker(
                        (activeReport.feature_executed as ProofCartFeature) || 'source_fact_sheet',
                        activeReport.sample_id ? [activeReport.sample_id] : undefined
                      )
                    }
                    onCheckAnother={() => {
                      setFormError(null);
                      setActiveRoute('home');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onOpenSettings={() => setSettingsOpen(true)}
                  />
                </motion.div>
              )}

              {activeRoute === 'compare' && (
                <motion.div
                  key="route-compare"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                >
                  <ComparisonView
                    response={activeComparison}
                    onOpenPicker={() => handleOpenFeaturePicker('evidence_compare', compareSelectedIds)}
                    onOpenProduct={(product) => {
                      setActiveReport(
                        product.is_sample ? localizeProduct(product, language) : product
                      );
                      setActiveRoute('report');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onOpenSettings={() => setSettingsOpen(true)}
                  />
                </motion.div>
              )}

              {activeRoute === 'history' && (
                <motion.div
                  key="route-history"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                >
                  <HistoryView
                    entries={history}
                    onOpenEntry={(entry) => openReport(entry.response)}
                    onDeleteEntry={(id) => setHistory(removeHistoryEntry(id))}
                    onClearAll={() => {
                      clearHistory();
                      setHistory([]);
                    }}
                    onStartNewCheck={() => {
                      setActiveRoute('home');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          <Footer onOpenSettings={() => setSettingsOpen(true)} />
        </div>

        {/* Modals & Drawers */}
        <DisambiguationModal
          query={disambiguateQuery}
          options={disambiguateOptions}
          onClose={() => setDisambiguateOptions([])}
          onSelect={(opt) => {
            setDisambiguateOptions([]);
            openSampleById(opt.sample_id);
          }}
        />

        <ComparePickerModal
          open={comparePickerOpen}
          feature={pickerFeature}
          initialSelectedIds={pickerInitialIds}
          history={history}
          onClose={() => setComparePickerOpen(false)}
          onFeatureChange={setPickerFeature}
          onConfirmCompare={handleOpenCompareSample}
          onConfirmSingle={(feat, sampleId) => {
            setComparePickerOpen(false);
            executeFeatureCheck(feat, sampleId);
          }}
          onConfirmCustomLive={handleConfirmCustomLive}
        />

        <ConnectionDrawer
          open={settingsOpen}
          settings={settings}
          onClose={() => setSettingsOpen(false)}
          onSave={handleSaveSettings}
        />
      </div>
    </MotionConfig>
  );
}
