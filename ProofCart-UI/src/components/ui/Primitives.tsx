import React, { useId, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  MinusCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import type { ClaimVerdict, FlagSeverity } from '@/types/report';

export const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      {/* Buyhatke-inspired rounded purple icon mark tailored to ProofCart */}
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#5A57E9] to-[#4440C4] shadow-sm">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 9.5L7 4H17L20 9.5V19C20 20.1 19.1 21 18 21H6C4.9 21 4 20.1 4 19V9.5Z"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M8.7 14.2L11 16.5L15.6 11.7"
            stroke="#FFFFFF"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#5250E4] leading-none">
          proofcart
        </span>
      )}
    </span>
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
  size?: 'default' | 'compact';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'default', className, type = 'button', ...props }, ref) => {
    const base =
      'inline-flex items-center justify-center gap-2 font-sans font-semibold whitespace-nowrap rounded-xl transition-all duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-45 active:scale-[0.99]';

    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-primary text-primary-foreground border border-transparent shadow-sm hover:bg-primary-hover active:bg-primary-pressed',
      soft:
        'bg-primary-soft text-[#4A47D5] border border-primary-border hover:bg-[#E2E5FE]',
      secondary:
        'bg-white text-ink border border-border hover:border-primary/50 hover:bg-primary-soft/40',
      ghost:
        'bg-transparent text-primary border border-transparent hover:bg-primary-soft/60',
      danger:
        'bg-contradicted-bg text-contradicted border border-contradicted-border hover:border-contradicted',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      default: 'min-h-[44px] px-5 text-[15px] leading-[1.35]',
      compact: 'min-h-[38px] px-3.5 text-[13.5px] leading-[1.3] rounded-lg',
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export const TextInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={cn(
        'w-full min-h-[46px] rounded-xl bg-white px-4 text-[15px] text-ink placeholder:text-ink-subtle border border-border-strong transition-all duration-150 hover:border-primary/60 focus-visible:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus aria-[invalid=true]:border-contradicted disabled:bg-surface disabled:text-muted disabled:cursor-not-allowed',
        className
      )}
      {...props}
    />
  );
});
TextInput.displayName = 'TextInput';

export function Panel({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-2xl border border-border/90 glass-panel shadow-soft', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function VerdictBadge({
  verdict,
  labelOverride,
  className,
}: {
  verdict: ClaimVerdict;
  labelOverride?: string;
  className?: string;
}) {
  const config: Record<
    ClaimVerdict,
    { styles: string; icon: React.ReactNode; description: string }
  > = {
    Supported: {
      styles: 'bg-supported-bg text-supported border-supported-border',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      description: 'Claim status: supported by retrieved evidence',
    },
    Unsupported: {
      styles: 'bg-warning-bg text-warning border-warning-border',
      icon: <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      description: 'Claim status: insufficient evidence, could not verify',
    },
    Contradicted: {
      styles: 'bg-contradicted-bg text-contradicted border-contradicted-border',
      icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      description: 'Claim status: contradicted by retrieved evidence',
    },
    Vague: {
      styles: 'bg-neutral-badge-bg text-neutral-badge border-neutral-badge-border',
      icon: <MinusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      description: 'Claim status: vague or untestable wording',
    },
  };

  const c = config[verdict];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold leading-none whitespace-nowrap',
        c.styles,
        className
      )}
      aria-label={c.description}
    >
      {c.icon}
      <span>{labelOverride || verdict}</span>
    </span>
  );
}

export function SeverityBadge({
  severity,
  className,
}: {
  severity: FlagSeverity;
  className?: string;
}) {
  const styles: Record<FlagSeverity, string> = {
    critical: 'bg-contradicted text-white border-contradicted',
    high: 'bg-contradicted-bg text-contradicted border-contradicted-border',
    medium: 'bg-warning-bg text-warning border-warning-border',
    low: 'bg-neutral-badge-bg text-ink-muted border-border',
  };

  const labels: Record<FlagSeverity, string> = {
    critical: 'Critical severity',
    high: 'High severity',
    medium: 'Medium severity',
    low: 'Low severity',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold leading-tight whitespace-nowrap',
        styles[severity],
        className
      )}
    >
      {severity === 'critical' && <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span>{labels[severity]}</span>
    </span>
  );
}

const FEATURE_LABELS: Record<string, string> = {
  conflict_alerts: 'Conflict Alerts',
  evidence_compare: 'Evidence Compare',
  claim_verifier: 'Claim Verifier',
  source_fact_sheet: 'Source Fact Sheet',
};

export function SampleDataNotice({
  onConfigureLive,
  executionSource,
  requestId,
  featureExecuted,
  className,
}: {
  onConfigureLive?: () => void;
  executionSource?: 'live_pipeline' | 'n8n_static_data';
  requestId?: string;
  featureExecuted?: string | null;
  className?: string;
}) {
  const viaN8n = executionSource === 'n8n_static_data';
  const featureLabel = featureExecuted ? FEATURE_LABELS[featureExecuted] || featureExecuted : null;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-[13.5px] text-ink backdrop-blur-md',
        viaN8n
          ? 'border-[#BCE5D1] bg-[#E8F8F0]/95'
          : 'border-primary-border bg-primary-soft/90',
        className
      )}
      role="note"
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span
          className={cn('inline-block h-2 w-2 rounded-full shrink-0', viaN8n ? 'bg-[#157A4B]' : 'bg-primary')}
          aria-hidden="true"
        />
        <span className="font-semibold">
          {viaN8n
            ? `Processed by live n8n${featureLabel ? ` · ${featureLabel}` : ''}`
            : 'Sample report data'}
        </span>
        <span className="text-ink-muted">
          {viaN8n
            ? `— Static website dataset executed via production webhook${requestId ? ` (Run #${requestId})` : ''}, not live web scraping.`
            : '— Built-in demonstration snapshots, not live web verification.'}
        </span>
      </div>
      {onConfigureLive && (
        <button
          type="button"
          onClick={onConfigureLive}
          className="text-[13.5px] font-semibold text-[#4A47D5] underline underline-offset-4 hover:text-primary shrink-0"
        >
          {viaN8n ? 'Pipeline settings' : 'Connect live n8n webhook'}
        </button>
      )}
    </div>
  );
}

export function Disclosure({
  summary,
  meta,
  defaultOpen = false,
  children,
  className,
}: {
  summary: React.ReactNode;
  meta?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <div className={cn('border-t border-border', className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-4 py-3 text-left text-[14.5px] font-semibold text-ink transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus"
      >
        <span className="min-w-0 flex-1">{summary}</span>
        <span className="flex items-center gap-3 shrink-0">
          {meta && <span className="text-[12.5px] font-normal text-muted">{meta}</span>}
          <ChevronDown
            className={cn(
              'h-4 w-4 text-muted transition-transform duration-200',
              open && 'rotate-180 text-primary'
            )}
            aria-hidden="true"
          />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={contentId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className="overflow-hidden"
          >
            <div className="pb-4 pt-1">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
