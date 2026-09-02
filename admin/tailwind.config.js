/** @type {import('tailwindcss').Config} */
// admin/tailwind.config.js
// Mirrors the storefront's warm premium palette — NOT a generic dashboard.
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        paper:        'var(--paper)',
        'surface-2':  'var(--surface-2)',
        'surface-3':  'var(--surface-3)',
        ink:          'var(--ink)',
        'ink-2':      'var(--ink-2)',
        muted:        'var(--muted)',
        line:         'var(--line)',
        'line-strong':'var(--line-strong)',
        accent: {
          DEFAULT: 'var(--accent)',
          hover:   'var(--accent-hover)',
          wash:    'var(--accent-wash)',
        },
        ok:   'var(--ok)',
        warn: 'var(--warn)',
        bad:  'var(--bad)',
        // Sidebar
        'sidebar-bg':      'var(--sidebar-bg)',
        'sidebar-surface': 'var(--sidebar-surface)',
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans:    ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        eyebrow: ['0.6875rem', { lineHeight: '1', letterSpacing: '0.12em' }],
        meta:    ['0.8125rem', { lineHeight: '1.4' }],
      },
      borderRadius: { sm: '4px', md: '8px', lg: '12px', xl: '16px' },
      boxShadow: {
        subtle: '0 1px 2px rgba(36,27,22,0.04), 0 4px 16px -6px rgba(36,27,22,0.08)',
        elevated: '0 2px 8px -2px rgba(36,27,22,0.08), 0 8px 24px -6px rgba(36,27,22,0.12)',
        'nav-active': '0 1px 3px rgba(36,27,22,0.06), 0 2px 8px -2px rgba(36,27,22,0.10)',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.22,1,0.36,1)',
        premium: 'cubic-bezier(0.16,1,0.3,1)',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        riseIn: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        slideInRight: { from: { transform: 'translateX(100%)', opacity: '0' }, to: { transform: 'translateX(0)', opacity: '1' } },
        slideOutRight: { from: { transform: 'translateX(0)', opacity: '1' }, to: { transform: 'translateX(100%)', opacity: '0' } },
        scaleIn: { from: { transform: 'scale(0.95)', opacity: '0' }, to: { transform: 'scale(1)', opacity: '1' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        pulseRing: { '0%, 100%': { boxShadow: '0 0 0 0 rgba(196,107,44,0.3)' }, '50%': { boxShadow: '0 0 0 6px rgba(196,107,44,0)' } },
      },
      animation: {
        'fade-in': 'fadeIn 0.3s cubic-bezier(0.22,1,0.36,1) both',
        'rise-in': 'riseIn 0.35s cubic-bezier(0.22,1,0.36,1) both',
        'slide-in-right': 'slideInRight 0.35s cubic-bezier(0.16,1,0.3,1) both',
        'slide-out-right': 'slideOutRight 0.25s cubic-bezier(0.22,1,0.36,1) both',
        'scale-in': 'scaleIn 0.2s cubic-bezier(0.22,1,0.36,1) both',
        'shimmer': 'shimmer 1.5s infinite',
        'pulse-ring': 'pulseRing 2s infinite',
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
};