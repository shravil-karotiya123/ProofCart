import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { BackgroundFrameScroll } from '@/components/background/BackgroundFrameScroll';
import { Header, type ActiveRoute } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { BuyhatkeHero } from '@/components/home/BuyhatkeHero';
import { LiveGenreFeed } from '@/components/home/LiveGenreFeed';
import { AnalysisProgress } from '@/components/progress/AnalysisProgress';
import { ProductReportView } from '@/components/report/ProductReportView';
import { ComparisonView } from '@/components/compare/ComparisonView';
import { HistoryView } from '@/components/history/HistoryView';
import { ComparePickerModal } from '@/components/modals/ComparePickerModal';
import { FeatureActionModal } from '@/components/modals/FeatureActionModal';
import { DisambiguationModal } from '@/components/modals/DisambiguationModal';
import { BarcodeScannerModal } from '@/components/modals/BarcodeScannerModal';
import { ConnectionDrawer } from '@/components/modals/ConnectionDrawer';
import { EDITORIAL_EASE } from '@/components/ui/Primitives';
import { SHOWCASE_PRODUCTS } from '@/data/showcaseCatalog';
import { localizeProduct } from '@/data/sampleReports';
import { createAnySampleResponse, runComparisonCheck, runFeatureCheck, runProductCheck } from '@/lib/api';
import { UI_COPY } from '@/lib/i18n';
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
import { prepareProductImage, type PreparedProductImage } from '@/lib/image';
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

interface NavSnapshot {
  route: ActiveRoute;
  report: ProductReportRecord | null;
  comparison: CheckProductResponse | null;
}

interface PendingProductAction {
  kind: 'draft' | 'sample';
  draft?: CheckRequestDraft;
  sampleId?: string;
  label: string;
  image?: string | null;
  modeLabel?: string;
}

function getBackLabel(prevRoute: ActiveRoute | null, language: SupportedLanguage): string {
  const copy = UI_COPY[language];
  switch (prevRoute) {
    case 'compare':
      return copy.backToCompare;
    case 'history':
      return copy.backToHistory;
    case 'report':
      return copy.backToReport;
    default:
      return copy.backToHome;
  }
}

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
  const [selectedImage, setSelectedImage] = useState<PreparedProductImage | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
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
  const [barcodeScannerOpen, setBarcodeScannerOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingProductAction | null>(null);
  const [pickerCustomQuery, setPickerCustomQuery] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const navStackRef = useRef<NavSnapshot[]>([{ route: 'home', report: null, comparison: null }]);
  const navIndexRef = useRef<number>(0);
  const [prevRoute, setPrevRoute] = useState<ActiveRoute | null>(null);
  const activeRouteRef = useRef<ActiveRoute>('home');
  const activeReportRef = useRef<ProductReportRecord | null>(null);
  const activeComparisonRef = useRef<CheckProductResponse | null>(null);
  const lastActionRef = useRef<
    | { kind: 'search'; draft: CheckRequestDraft }
    | { kind: 'feature'; feature: Exclude<ProofCartFeature, 'evidence_compare'>; sampleId: string }
    | { kind: 'compare'; ids: string[] }
    | null
  >(null);

  useEffect(() => {
    activeRouteRef.current = activeRoute;
  }, [activeRoute]);
  useEffect(() => {
    activeReportRef.current = activeReport;
  }, [activeReport]);
  useEffect(() => {
    activeComparisonRef.current = activeComparison;
  }, [activeComparison]);

  const applySnapshot = useCallback((snap: NavSnapshot, idx: number) => {
    navIndexRef.current = idx;
    setActiveRoute(snap.route);
    setActiveReport(snap.report);
    setActiveComparison(snap.comparison);
    setFormError(null);
    setProgressError(null);
    setPrevRoute(idx > 0 ? navStackRef.current[idx - 1]?.route ?? null : null);
  }, []);

  const navigateTo = useCallback(
    (snap: NavSnapshot, options?: { replace?: boolean; skipScroll?: boolean }) => {
      const currentIdx = navIndexRef.current;
      const currentSnap = navStackRef.current[currentIdx];

      // Avoid stacking duplicate identical home entries
      if (
        !options?.replace &&
        snap.route === 'home' &&
        currentSnap?.route === 'home'
      ) {
        if (!options?.skipScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (options?.replace) {
        navStackRef.current[currentIdx] = snap;
        try {
          window.history.replaceState({ proofcartIdx: currentIdx, route: snap.route }, '');
        } catch {
          // Ignore restricted history contexts
        }
        applySnapshot(snap, currentIdx);
      } else {
        const nextStack = navStackRef.current.slice(0, currentIdx + 1);
        nextStack.push(snap);
        navStackRef.current = nextStack;
        const nextIdx = nextStack.length - 1;
        try {
          window.history.pushState({ proofcartIdx: nextIdx, route: snap.route }, '');
        } catch {
          // Ignore restricted history contexts
        }
        applySnapshot(snap, nextIdx);
      }

      if (!options?.skipScroll) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [applySnapshot]
  );

  const handleBack = useCallback(() => {
    abortRef.current?.abort();
    setFormError(null);
    setProgressError(null);
    if (navIndexRef.current > 0) {
      try {
        window.history.back();
        return;
      } catch {
        const prevIdx = navIndexRef.current - 1;
        const prevSnap = navStackRef.current[prevIdx] || {
          route: 'home' as ActiveRoute,
          report: null,
          comparison: null,
        };
        applySnapshot(prevSnap, prevIdx);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }
    if (activeRouteRef.current !== 'home') {
      navigateTo(
        { route: 'home', report: activeReportRef.current, comparison: activeComparisonRef.current },
        { replace: true }
      );
    }
  }, [applySnapshot, navigateTo]);

  useEffect(() => {
    try {
      if (typeof window.history.state?.proofcartIdx !== 'number') {
        window.history.replaceState({ proofcartIdx: 0, route: 'home' }, '');
      }
    } catch {
      // Ignore restricted history contexts
    }

    const onPopState = (e: PopStateEvent) => {
      abortRef.current?.abort();
      const idx = e.state?.proofcartIdx;
      if (typeof idx === 'number' && navStackRef.current[idx]) {
        applySnapshot(navStackRef.current[idx], idx);
      } else {
        applySnapshot(
          { route: 'home', report: activeReportRef.current, comparison: activeComparisonRef.current },
          0
        );
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [applySnapshot]);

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
        input_type: localizedBase.input_type ?? resp.input_type ?? null,
        vision_summary: localizedBase.vision_summary || resp.vision_summary || '',
        price_comparison:
          Array.isArray(localizedBase.price_comparison) && localizedBase.price_comparison.length > 0
            ? localizedBase.price_comparison
            : Array.isArray(resp.price_comparison)
              ? resp.price_comparison
              : localizedBase.price_comparison,
        review_snippets:
          Array.isArray(localizedBase.review_snippets) && localizedBase.review_snippets.length > 0
            ? localizedBase.review_snippets
            : Array.isArray(resp.review_snippets)
              ? resp.review_snippets
              : localizedBase.review_snippets,
        review_summary: localizedBase.review_summary ?? resp.review_summary ?? null,
      };
      navigateTo(
        {
          route: 'report',
          report: localized,
          comparison: activeComparisonRef.current,
        },
        {
          replace: activeRouteRef.current === 'progress',
          skipScroll: Boolean(scrollTargetId),
        }
      );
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
      }
    },
    [language, navigateTo, recordHistory]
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
        navigateTo(
          {
            route: 'progress',
            report: activeReportRef.current,
            comparison: activeComparisonRef.current,
          },
          { replace: activeRouteRef.current === 'progress' }
        );
      }

      try {
        const result = await runProductCheck(
          { ...reqDraft, language },
          settings,
          controller.signal
        );

        if (result.kind === 'not_found') {
          if (activeRouteRef.current === 'progress') {
            navigateTo(
              {
                route: 'home',
                report: activeReportRef.current,
                comparison: activeComparisonRef.current,
              },
              { replace: true }
            );
          }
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
            navigateTo({
              route: 'progress',
              report: activeReportRef.current,
              comparison: activeComparisonRef.current,
            });
            setProgressIndeterminate(false);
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
        navigateTo(
          {
            route: 'progress',
            report: activeReportRef.current,
            comparison: activeComparisonRef.current,
          },
          { replace: activeRouteRef.current === 'progress' }
        );
      }
    },
    [handleBack, language, navigateTo, openReport, settings]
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
        navigateTo(
          {
            route: 'progress',
            report: activeReportRef.current,
            comparison: activeComparisonRef.current,
          },
          { replace: activeRouteRef.current === 'progress' }
        );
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
        navigateTo(
          {
            route: 'progress',
            report: activeReportRef.current,
            comparison: activeComparisonRef.current,
          },
          { replace: activeRouteRef.current === 'progress' }
        );
      }
    },
    [language, navigateTo, openReport, settings]
  );

  const openSampleById = useCallback(
    (sampleId: string) => {
      const showcase = SHOWCASE_PRODUCTS.find((item) => item.id === sampleId);
      const fallbackResp = showcase ? null : createAnySampleResponse(sampleId, language);
      const label = showcase?.fullTitle || showcase?.shortTitle || fallbackResp?.products[0]?.canonical_name || sampleId;
      setPendingAction({
        kind: 'sample',
        sampleId,
        label,
        image: showcase?.image || null,
        modeLabel: showcase?.storeLabel || undefined,
      });
    },
    [language]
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
        navigateTo(
          {
            route: 'progress',
            report: activeReportRef.current,
            comparison: activeComparisonRef.current,
          },
          { replace: activeRouteRef.current === 'progress' }
        );
      }

      try {
        const resp = await runComparisonCheck(
          ids.map((sample_id) => ({ sample_id })),
          language,
          settings,
          controller.signal
        );
        if (controller.signal.aborted) return;
        navigateTo(
          {
            route: 'compare',
            report: activeReportRef.current,
            comparison: resp,
          },
          { replace: activeRouteRef.current === 'progress' }
        );
      } catch (err) {
        if (controller.signal.aborted) return;
        setProgressError(
          err instanceof Error ? err.message : 'Comparison could not be generated via n8n. Please retry.'
        );
        navigateTo(
          {
            route: 'progress',
            report: activeReportRef.current,
            comparison: activeComparisonRef.current,
          },
          { replace: activeRouteRef.current === 'progress' }
        );
      }
    },
    [language, navigateTo, settings]
  );

  const handleOpenFeaturePicker = useCallback(
    (feature: ProofCartFeature, initialIds?: string[]) => {
      setPickerCustomQuery(null);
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

  const handleSelectPendingFeature = useCallback(
    (feature: ProofCartFeature) => {
      const pending = pendingAction;
      setPendingAction(null);
      if (!pending) return;

      if (pending.kind === 'sample' && pending.sampleId) {
        if (feature === 'evidence_compare') {
          setPickerCustomQuery(null);
          setPickerFeature('evidence_compare');
          setPickerInitialIds([pending.sampleId]);
          setComparePickerOpen(true);
        } else {
          executeFeatureCheck(feature, pending.sampleId);
        }
        return;
      }

      if (pending.kind === 'draft' && pending.draft) {
        if (feature === 'evidence_compare') {
          setPickerCustomQuery(pending.draft.value);
          setPickerFeature('evidence_compare');
          setPickerInitialIds([]);
          setComparePickerOpen(true);
        } else {
          executeCheck(pending.draft, FEATURE_META[feature].sectionId);
        }
      }
    },
    [executeCheck, executeFeatureCheck, pendingAction]
  );

  const handleConfirmCustomLive = useCallback(
    async (feature: ProofCartFeature, queries: string[], category: RequestedCategory) => {
      setComparePickerOpen(false);
      setPickerCustomQuery(null);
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
        navigateTo(
          {
            route: 'progress',
            report: activeReportRef.current,
            comparison: activeComparisonRef.current,
          },
          { replace: activeRouteRef.current === 'progress' }
        );
        try {
          const resp = await runComparisonCheck(
            queries.map((product) => ({ product, category })),
            language,
            settings,
            controller.signal
          );
          if (controller.signal.aborted) return;
          navigateTo(
            {
              route: 'compare',
              report: activeReportRef.current,
              comparison: resp,
            },
            { replace: activeRouteRef.current === 'progress' }
          );
        } catch (err) {
          if (controller.signal.aborted) return;
          setProgressError(
            err instanceof Error ? err.message : 'Live comparison could not be generated via n8n. Please retry.'
          );
          navigateTo(
            {
              route: 'progress',
              report: activeReportRef.current,
              comparison: activeComparisonRef.current,
            },
            { replace: activeRouteRef.current === 'progress' }
          );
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
    [executeCheck, language, navigateTo, settings]
  );

  const handleAddToCompare = (productId: string) => {
    setPickerCustomQuery(null);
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
              navigateTo({
                route,
                report: activeReportRef.current,
                comparison: activeComparisonRef.current,
              });
            }}
            language={language}
            onLanguageChange={handleLanguageChange}
            settings={settings}
            onOpenSettings={() => setSettingsOpen(true)}
            historyCount={history.length}
            quickQuery={quickQuery}
            onQuickQueryChange={setQuickQuery}
            onQuickSearchSubmit={(val) => {
              const mode = detectMode(val);
              const nextDraft: CheckRequestDraft = {
                mode,
                value: val,
                category: 'auto',
                language,
              };
              setQuickQuery('');
              setSelectedImage(null);
              setImageError(null);
              setPendingAction({
                kind: 'draft',
                draft: nextDraft,
                label: val,
                modeLabel: mode === 'url' ? 'URL' : mode === 'barcode' ? 'Barcode' : 'Text',
              });
            }}
            onBarcodeClick={() => {
              setSelectedImage(null);
              setImageError(null);
              setBarcodeScannerOpen(true);
            }}
            selectedImage={selectedImage}
            imageError={imageError}
            onImageSelect={async (file) => {
              setImageError(null);
              setFormError(null);
              try {
                const prepared = await prepareProductImage(file);
                setSelectedImage(prepared);
                document.getElementById('global-search-input')?.focus();
              } catch (err) {
                setSelectedImage(null);
                setImageError(err instanceof Error ? err.message : 'Could not load that image.');
              }
            }}
            onImageClear={() => {
              setSelectedImage(null);
              setImageError(null);
            }}
            onImageSubmit={() => {
              if (!selectedImage) return;
              const hint = quickQuery.trim();
              const label = hint || selectedImage.fileName;
              const nextDraft: CheckRequestDraft = {
                mode: 'image',
                value: label,
                category: 'auto',
                language,
                imageBase64: selectedImage.base64,
                imageMime: selectedImage.mimeType,
                imagePreviewUrl: selectedImage.previewUrl,
                imageFileName: selectedImage.fileName,
              };
              setQuickQuery('');
              setSelectedImage(null);
              setImageError(null);
              setPendingAction({
                kind: 'draft',
                draft: nextDraft,
                label,
                image: selectedImage.previewUrl,
                modeLabel: 'Image',
              });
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

                  <LiveGenreFeed
                    language={language}
                    onCheckProduct={(query, category, image) => {
                      setPendingAction({
                        kind: 'draft',
                        draft: {
                          mode: 'product',
                          value: query,
                          category,
                          language,
                        },
                        label: query,
                        image: image || null,
                      });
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
                    onBack={handleBack}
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
                    backLabel={getBackLabel(prevRoute, language)}
                    onBack={handleBack}
                    onCompareProduct={() => handleAddToCompare(activeReport.sample_id || 'pink-tws-earbuds')}
                    onCheckAnother={() => {
                      navigateTo({
                        route: 'home',
                        report: activeReportRef.current,
                        comparison: activeComparisonRef.current,
                      });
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
                    backLabel={getBackLabel(prevRoute, language)}
                    onBack={handleBack}
                    onOpenPicker={() => handleOpenFeaturePicker('evidence_compare', compareSelectedIds)}
                    onOpenProduct={(product) => {
                      const nextReport = product.is_sample ? localizeProduct(product, language) : product;
                      navigateTo({
                        route: 'report',
                        report: nextReport,
                        comparison: activeComparisonRef.current,
                      });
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
                    backLabel={getBackLabel(prevRoute, language)}
                    onBack={handleBack}
                    onOpenEntry={(entry) => openReport(entry.response)}
                    onDeleteEntry={(id) => setHistory(removeHistoryEntry(id))}
                    onClearAll={() => {
                      clearHistory();
                      setHistory([]);
                    }}
                    onStartNewCheck={() => {
                      navigateTo({
                        route: 'home',
                        report: activeReportRef.current,
                        comparison: activeComparisonRef.current,
                      });
                    }}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          <Footer language={language} onOpenSettings={() => setSettingsOpen(true)} />
        </div>

        {/* Modals & Drawers */}
        <FeatureActionModal
          open={pendingAction !== null}
          productLabel={pendingAction?.label || ''}
          productImage={pendingAction?.image || null}
          modeLabel={pendingAction?.modeLabel}
          language={language}
          onClose={() => setPendingAction(null)}
          onSelectFeature={handleSelectPendingFeature}
        />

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
          initialCustomQuery={pickerCustomQuery}
          history={history}
          onClose={() => {
            setComparePickerOpen(false);
            setPickerCustomQuery(null);
          }}
          onFeatureChange={setPickerFeature}
          onConfirmCompare={handleOpenCompareSample}
          onConfirmSingle={(feat, sampleId) => {
            setComparePickerOpen(false);
            setPickerCustomQuery(null);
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

        <BarcodeScannerModal
          open={barcodeScannerOpen}
          onClose={() => setBarcodeScannerOpen(false)}
          onDetected={(barcode) => {
            setBarcodeScannerOpen(false);
            setQuickQuery('');
            setPendingAction({
              kind: 'draft',
              draft: {
                mode: 'barcode',
                value: barcode,
                category: 'auto',
                language,
              },
              label: barcode,
              modeLabel: 'Barcode',
            });
          }}
        />
      </div>
    </MotionConfig>
  );
}
