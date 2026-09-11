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
        baloo: ["'Baloo 2'", 'sans-serif'],
        poppins: ["'Poppins'", 'sans-serif'],
        caveat: ["'Caveat'", 'cursive'],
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
        headerFloatIn: {
          from: { opacity: '0.6', transform: 'translateY(-8px) scale(0.985)', borderRadius: '6px' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)', borderRadius: '18px' },
        },
        badgePop: {
          from: { transform: 'scale(0)' },
          '50%': { transform: 'scale(1.2)' },
          to: { transform: 'scale(1)' },
        },
        menuDropIn: {
          from: { opacity: '0', transform: 'translateY(-6px) scale(0.96)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        searchDropdownFade: {
          from: { opacity: '0', transform: 'translateY(-6px) scale(0.98)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        drawerFadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        drawerSlideIn: {
          from: { transform: 'translateX(100%)', opacity: '0.6' },
          to: { transform: 'translateX(0)', opacity: '1' },
        },
        drawerItemFadeUp: {
          from: { opacity: '0', transform: 'translateX(20px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        heroPeekerSway: {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '50%': { transform: 'rotate(-1.2deg)' },
        },
        heroCartFloat: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-3px) rotate(0.6deg)' },
        },
        heroGirlFloat: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-3.5px)' },
        },
        heroParticleFloat: {
          '0%': { opacity: '0', transform: 'translateY(20px) scale(0.6)' },
          '25%': { opacity: '0.55' },
          '75%': { opacity: '0.35' },
          '100%': { opacity: '0', transform: 'translateY(-80px) scale(1.2)' },
        },
        heroProgress: {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
        filterSheetFadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        filterSheetSlideUp: {
          from: { opacity: '0', transform: 'translateY(100%)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        catBrowseIn: {
          from: { opacity: '0', transform: 'translateY(16px) scale(0.97)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        offersFriendsSway: {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '25%': { transform: 'rotate(-0.8deg)' },
          '75%': { transform: 'rotate(0.8deg)' },
        },
        offerCardIn: {
          from: { opacity: '0', transform: 'translateY(14px) scale(0.97)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        flashPulse: {
          '0%, 100%': { opacity: '0.7', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.15)' },
        },
        offerModalIn: {
          from: { opacity: '0', transform: 'translateY(24px) scale(0.97)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        offerCelebrate: {
          '0%, 100%': { transform: 'scale(1)' },
          '15%': { transform: 'scale(1.02)' },
          '30%': { transform: 'scale(0.99)' },
          '50%': { transform: 'scale(1.01)' },
        },
        offerSuccessIn: {
          from: { opacity: '0', transform: 'translateY(-8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        offerRemovedIn: {
          from: { opacity: '0', transform: 'translateY(-8px)' },
          '60%': { opacity: '1', transform: 'translateY(2px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        newsletterCharWalk: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-4px) rotate(1deg)' },
        },
        newsletterCharBob: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        },
        shopSitterSway: {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '50%': { transform: 'rotate(1.2deg)' },
        },
        shopBoyStep: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-2.5px) rotate(0.8deg)' },
        },
        shopCartGlide: {
          '0%, 100%': { transform: 'translateX(0)' },
          '50%': { transform: 'translateX(-3px)' },
        },
        loginMascotIdle: {
          '0%, 100%': { transform: 'rotate(0deg) translateY(0)' },
          '30%': { transform: 'rotate(-0.8deg) translateY(-2px)' },
          '70%': { transform: 'rotate(0.8deg) translateY(-1px)' },
        },
        loginPlaneFloat: {
          '0%': { transform: 'translate(0, 0) rotate(0deg)' },
          '50%': { transform: 'translate(3px, -4px) rotate(1.5deg)' },
          '100%': { transform: 'translate(-2px, 3px) rotate(-1deg)' },
        },
        loginSwingSway: {
          '0%': { transform: 'rotate(-3.5deg)' },
          '100%': { transform: 'rotate(3.5deg)' },
        },
        loginSignpostIdle: {
          '0%': { transform: 'rotate(0deg) translateY(0)' },
          '50%': { transform: 'rotate(0.7deg) translateY(-1px)' },
          '100%': { transform: 'rotate(-0.5deg) translateY(0)' },
        },
        headerAirplaneFly: {
          '0%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-2px) rotate(1.2deg)' },
          '100%': { transform: 'translateY(1px) rotate(-0.8deg)' },
        },
        barcodeScannerFadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        barcodeScannerPopIn: {
          from: { opacity: '0', transform: 'scale(0.95) translateY(10px)' },
          to: { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.3s cubic-bezier(0.22,1,0.36,1) both',
        'rise-in': 'riseIn 0.4s cubic-bezier(0.22,1,0.36,1) both',
        'slide-in': 'slideIn 0.35s cubic-bezier(0.22,1,0.36,1) both',
        'scale-in': 'scaleIn 0.2s cubic-bezier(0.22,1,0.36,1) both',
        'heart-pop': 'heartPop 0.35s cubic-bezier(0.22,1,0.36,1) both',
        'header-float-in': 'headerFloatIn 700ms cubic-bezier(0.22,1,0.36,1) both',
        'badge-pop': 'badgePop 350ms cubic-bezier(0.22,1,0.36,1) both',
        'menu-drop-in': 'menuDropIn 250ms cubic-bezier(0.22,1,0.36,1) both',
        'search-dropdown-fade': 'searchDropdownFade 200ms cubic-bezier(0.22,1,0.36,1) both',
        'drawer-fade-in': 'drawerFadeIn 300ms ease both',
        'drawer-slide-in': 'drawerSlideIn 380ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'drawer-item-fade-up': 'drawerItemFadeUp 400ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'hero-peeker-sway': 'heroPeekerSway 6s ease-in-out infinite alternate',
        'hero-cart-float': 'heroCartFloat 6s ease-in-out infinite alternate 0.8s',
        'hero-girl-float': 'heroGirlFloat 7s ease-in-out infinite alternate 0.2s',
        'hero-particle-float': 'heroParticleFloat 12s ease-in-out infinite',
        'hero-progress': 'heroProgress 6s linear both',
        'filter-sheet-fade-in': 'filterSheetFadeIn 0.2s ease forwards',
        'filter-sheet-slide-up': 'filterSheetSlideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'cat-browse-in': 'catBrowseIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'offers-friends-sway': 'offersFriendsSway 5s ease-in-out infinite',
        'offer-card-in': 'offerCardIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'shimmer': 'shimmer 1.5s ease infinite',
        'flash-pulse': 'flashPulse 2s ease-in-out infinite',
        'offer-modal-in': 'offerModalIn 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'offer-celebrate': 'offerCelebrate 0.5s cubic-bezier(0.22, 1, 0.36, 1) both',
        'offer-success-in': 'offerSuccessIn 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'offer-removed-in': 'offerRemovedIn 0.4s cubic-bezier(0.22, 1, 0.36, 1) both',
        'newsletter-char-walk': 'newsletterCharWalk 6s ease-in-out infinite alternate',
        'newsletter-char-bob': 'newsletterCharBob 6s ease-in-out infinite alternate 0.5s',
        'shop-sitter-sway': 'shopSitterSway 6s ease-in-out infinite alternate',
        'shop-boy-step': 'shopBoyStep 5.5s ease-in-out infinite alternate',
        'shop-cart-glide': 'shopCartGlide 5s ease-in-out infinite alternate 0.3s',
        'login-mascot-idle': 'loginMascotIdle 6s ease-in-out infinite',
        'login-plane-float': 'loginPlaneFloat 5s ease-in-out infinite alternate',
        'login-swing-sway': 'loginSwingSway 4.5s ease-in-out infinite alternate',
        'login-signpost-idle': 'loginSignpostIdle 6s ease-in-out infinite alternate',
        'header-airplane-fly': 'headerAirplaneFly 4.5s ease-in-out infinite alternate',
        'barcode-scanner-fade-in': 'barcodeScannerFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'barcode-scanner-pop-in': 'barcodeScannerPopIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards',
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