import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'var(--color-primary)',
          hover: 'var(--color-primary-hover)',
          pressed: 'var(--color-primary-pressed)',
          foreground: 'var(--color-on-primary)',
          soft: 'var(--color-primary-soft)',
          border: 'var(--color-primary-border)',
        },
        brand: {
          DEFAULT: '#525CEB',
          deep: '#4844C7',
          hover: '#4340C8',
          soft: '#EEF0FF',
          border: '#D7DAFE',
        },
        ink: {
          DEFAULT: '#0F172A',
          muted: '#475569',
          subtle: '#64748B',
        },
        surface: {
          DEFAULT: 'var(--color-surface)',
          foreground: 'var(--color-on-surface)',
          subtle: 'var(--color-surface-subtle)',
        },
        panel: {
          DEFAULT: 'var(--color-panel)',
          hover: 'var(--color-panel-hover)',
        },
        muted: 'var(--color-muted)',
        border: {
          DEFAULT: 'var(--color-border)',
          strong: 'var(--color-border-strong)',
        },
        supported: {
          DEFAULT: 'var(--color-supported)',
          bg: 'var(--color-supported-bg)',
          border: 'var(--color-supported-border)',
        },
        warning: {
          DEFAULT: 'var(--color-warning)',
          bg: 'var(--color-warning-bg)',
          border: 'var(--color-warning-border)',
        },
        contradicted: {
          DEFAULT: 'var(--color-contradicted)',
          bg: 'var(--color-contradicted-bg)',
          border: 'var(--color-contradicted-border)',
        },
        neutral: {
          badge: 'var(--color-neutral-fg)',
          'badge-bg': 'var(--color-neutral-bg)',
          'badge-border': 'var(--color-neutral-border)',
        },
        pastel: {
          lavender: '#EEEDFE',
          sky: '#EBF5FF',
          mint: '#EAFBF1',
          yellow: '#FFF9E6',
          rose: '#FFF0F3',
          highlight: '#FDF0B5',
        },
        focus: 'var(--color-focus)',
      },
      fontFamily: {
        display: [
          '"Plus Jakarta Sans"',
          'Inter',
          '"Noto Sans Devanagari"',
          '"Noto Sans Gujarati"',
          'sans-serif',
        ],
        sans: [
          'Inter',
          '"Plus Jakarta Sans"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Gujarati"',
          'sans-serif',
        ],
      },
      boxShadow: {
        soft: '0 2px 10px -2px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04)',
        popout: '0 22px 44px -12px rgba(15, 23, 42, 0.24), 0 6px 16px -4px rgba(82, 92, 235, 0.14)',
      },
      maxWidth: {
        page: '1380px',
        prose: '70ch',
      },
    },
  },
  plugins: [],
};

export default config;
