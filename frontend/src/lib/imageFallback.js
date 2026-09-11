/**
 * Global Image Fallback System (Frontend Storefront)
 * Prevents default browser broken-image icons anywhere in the customer store.
 */

// SVG placeholder data URI matching the storefront's warm aesthetic
export const FALLBACK_PRODUCT_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' width='100' height='100' fill='none'%3E%3Crect width='100' height='100' rx='14' fill='%23F5EBDD'/%3E%3Cpath d='M35 36c0-8.284 6.716-15 15-15s15 6.716 15 15v5H35v-5z' stroke='%239E8F82' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3Crect x='25' y='40' width='50' height='42' rx='6' stroke='%239E8F82' stroke-width='3' fill='%23FAF7F2' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M50 51c-4 0-7.5 3.5-7.5 7.5 0 4 7.5 10 7.5 10s7.5-6 7.5-10c0-4-3.5-7.5-7.5-7.5z' fill='%23C46B2C' fill-opacity='0.75'/%3E%3C/svg%3E";

export const FALLBACK_BANNER_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 300' width='800' height='300' fill='none'%3E%3Crect width='800' height='300' fill='%23F5EBDD'/%3E%3Cpath d='M380 130c0-11 9-20 20-20s20 9 20 20v8h-40v-8z' stroke='%239E8F82' stroke-width='3'/%3E%3Crect x='365' y='138' width='70' height='58' rx='8' stroke='%239E8F82' stroke-width='3' fill='%23FAF7F2'/%3E%3Cpath d='M400 155c-5 0-9 4.5-9 9.5 0 5 9 12.5 9 12.5s9-7.5 9-12.5c0-5-4-9.5-9-9.5z' fill='%23C46B2C' fill-opacity='0.7'/%3E%3Ctext x='400' y='225' font-family='sans-serif' font-size='14' font-weight='600' fill='%23766A61' text-anchor='middle' letter-spacing='0.05em'%3EIMAGE UNAVAILABLE%3C/text%3E%3C/svg%3E";

/**
 * Explicit onError handler for img elements
 */
export function handleImageError(e, fallback = FALLBACK_PRODUCT_IMAGE) {
  const target = e.currentTarget || e.target;
  if (target && !target.dataset.fallbackApplied) {
    target.dataset.fallbackApplied = 'true';
    target.src = fallback;
    target.classList.add('img-fallback-applied');
  }
}

/**
 * Sets up a window-level capture event listener for broken images.
 * Since image error events do not bubble, the capture phase intercepts
 * all image failures across Next.js <Image> and standard <img> tags.
 */
export function setupGlobalImageFallback() {
  if (typeof window === 'undefined') return;

  // Run once
  if (window.__groceryhub_image_fallback_installed) return;
  window.__groceryhub_image_fallback_installed = true;

  window.addEventListener(
    'error',
    (event) => {
      const el = event.target;
      if (el && el.tagName === 'IMG') {
        if (!el.dataset.fallbackApplied) {
          el.dataset.fallbackApplied = 'true';
          const isBanner = el.classList.contains('banner-img') || el.clientHeight > 220 || el.clientWidth > 400;
          el.src = isBanner ? FALLBACK_BANNER_IMAGE : FALLBACK_PRODUCT_IMAGE;
          el.classList.add('img-fallback-applied');
        }
      }
    },
    true // Capture phase: intercepts ALL <img> load failures
  );
}
