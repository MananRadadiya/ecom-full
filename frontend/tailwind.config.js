/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    './src/app/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Warm paper neutrals, tinted toward the clay accent hue.
        paper: 'var(--paper)',
        'surface-2': 'var(--surface-2)',
        'surface-3': 'var(--surface-3)',
        ink: 'var(--ink)',
        'ink-2': 'var(--ink-2)',
        muted: 'var(--muted)',
        line: 'var(--line)',
        'line-strong': 'var(--line-strong)',
        // ONE accent. Deliberately not green. Used sparingly.
        accent: {
          DEFAULT: 'var(--accent)',
          hover: 'var(--accent-hover)',
          wash: 'var(--accent-wash)',
        },
        // Surface elevation system — layered backgrounds
        'section-a': 'var(--bg-section-a)',
        'section-b': 'var(--bg-section-b)',
        'section-c': 'var(--bg-section-c)',
        feature: 'var(--bg-feature)',
        surface: 'var(--bg-surface)',
        'dark-section': 'var(--bg-dark)',
        'dark-mid': 'var(--bg-dark-mid)',
        newsletter: 'var(--bg-newsletter)',
        'section-rule': 'var(--section-rule)',
      },
      fontFamily: {
        // Single premium sans-serif system — Plus Jakarta Sans everywhere.
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        eyebrow: ['0.6875rem', { lineHeight: '1', letterSpacing: '0.12em' }],
        meta: ['0.8125rem', { lineHeight: '1.4' }],
      },
      borderRadius: {
        // Radius used intentionally. No 20-30px containers.
        sm: '4px',
        md: '8px',
        lg: '12px',
      },
      boxShadow: {
        // Near-zero elevation. Depth comes from space + alignment.
        subtle: '0 1px 0 var(--line), 0 8px 24px -18px oklch(0.2 0.02 60 / 0.5)',
        // Card system — resting and elevated
        card: '0 0 0 1px var(--line)',
        'card-hover': '0 0 0 1px var(--line-strong), 0 8px 32px -12px oklch(0.2 0.02 60 / 0.15)',
        // Dropdown / overlay
        overlay: '0 8px 40px -8px oklch(0.2 0.02 60 / 0.2), 0 0 0 1px var(--line)',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.22,1,0.36,1)',
        in: 'cubic-bezier(0.7,0,0.84,0)',
      },
      maxWidth: {
        wrap: '1280px',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        riseIn: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        slideIn: { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        scaleIn: { from: { opacity: '0', transform: 'scale(0.95)' }, to: { opacity: '1', transform: 'scale(1)' } },
        heartPop: {
          '0%': { transform: 'scale(1)' },
          '30%': { transform: 'scale(1.25)' },
          '60%': { transform: 'scale(0.95)' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.3s cubic-bezier(0.22,1,0.36,1) both',
        'rise-in': 'riseIn 0.4s cubic-bezier(0.22,1,0.36,1) both',
        'slide-in': 'slideIn 0.35s cubic-bezier(0.22,1,0.36,1) both',
        'scale-in': 'scaleIn 0.2s cubic-bezier(0.22,1,0.36,1) both',
        'heart-pop': 'heartPop 0.35s cubic-bezier(0.22,1,0.36,1) both',
      },
      typography: {
        DEFAULT: {
          css: {
            color: 'var(--ink-2)',
            fontFamily: 'var(--font-sans)',
            a: {
              color: 'var(--accent)',
              '&:hover': {
                color: 'var(--accent-hover)',
              },
            },
            h1: {
              fontFamily: 'var(--font-display)',
              color: 'var(--ink)',
            },
            h2: {
              fontFamily: 'var(--font-display)',
              color: 'var(--ink)',
            },
            h3: {
              fontFamily: 'var(--font-display)',
              color: 'var(--ink)',
            },
            h4: {
              fontFamily: 'var(--font-display)',
              color: 'var(--ink)',
            },
            strong: {
              color: 'var(--ink)',
            },
            blockquote: {
              borderLeftColor: 'var(--accent)',
              color: 'var(--ink-2)',
            },
          },
        },
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
};