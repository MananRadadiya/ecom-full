'use client';

import { useRef, useEffect, useState } from 'react';

/**
 * useDragScroll Hook
 *
 * Desktop (mouse): click-and-drag to scroll horizontally, with click suppression.
 * Mobile (touch):  does NOTHING — lets the browser's native overflow-x scroll
 *                  handle everything (smooth, momentum, rubber-band, etc.).
 *
 * This avoids fighting the browser's touch gesture system, which is the #1 cause
 * of "hand scroll not working on mobile".
 */
export function useDragScroll(options = {}) {
  const { onDragStart, onDragEnd, disabled = false } = options;

  const scrollRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  // Refs for mouse-only drag state
  const isDownRef = useRef(false);
  const startXRef = useRef(0);
  const startScrollLeftRef = useRef(0);
  const movedRef = useRef(false);
  const onDragStartRef = useRef(onDragStart);
  const onDragEndRef = useRef(onDragEnd);

  useEffect(() => {
    onDragStartRef.current = onDragStart;
    onDragEndRef.current = onDragEnd;
  }, [onDragStart, onDragEnd]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || disabled) return;

    // ── Prevent HTML5 ghost-image drag on images/links ──
    const handleDragStart = (e) => e.preventDefault();

    // ── Mouse-only handlers (desktop click-and-drag) ──
    const handleMouseDown = (e) => {
      // Skip buttons, inputs, etc.
      if (e.target && e.target.closest('input, select, textarea, button')) return;
      if (e.button !== 0) return; // left-click only

      isDownRef.current = true;
      movedRef.current = false;
      startXRef.current = e.pageX;
      startScrollLeftRef.current = el.scrollLeft;

      el.style.scrollBehavior = 'auto';
      el.style.scrollSnapType = 'none';
      el.style.cursor = 'grabbing';

      if (onDragStartRef.current) onDragStartRef.current();
    };

    const handleMouseMove = (e) => {
      if (!isDownRef.current) return;

      const walk = e.pageX - startXRef.current;

      if (Math.abs(walk) > 4) {
        if (!movedRef.current) {
          movedRef.current = true;
          setIsDragging(true);
          el.classList.add('is-hand-dragging');
        }
        e.preventDefault();
        el.scrollLeft = startScrollLeftRef.current - walk;
      }
    };

    const handleMouseUp = () => {
      if (!isDownRef.current) return;
      isDownRef.current = false;

      el.style.scrollBehavior = '';
      el.style.scrollSnapType = '';
      el.style.cursor = '';
      el.classList.remove('is-hand-dragging');

      if (movedRef.current) {
        // Swallow the click that fires after mouseup so cards don't navigate
        const swallow = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
        };
        window.addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(() => {
          window.removeEventListener('click', swallow, { capture: true });
          movedRef.current = false;
          setIsDragging(false);
        }, 80);
      } else {
        setIsDragging(false);
      }

      if (onDragEndRef.current) onDragEndRef.current();
    };

    // ── Touch handlers: only fire callbacks (e.g. pause auto-scroll) ──
    // We do NOT move scrollLeft ourselves — the browser does it natively.
    const handleTouchStart = () => {
      if (onDragStartRef.current) onDragStartRef.current();
    };

    const handleTouchEnd = () => {
      if (onDragEndRef.current) onDragEndRef.current();
    };

    // Mouse listeners (desktop drag-to-scroll)
    el.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    // Touch listeners (only for callbacks like pausing auto-scroll)
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });

    // Prevent ghost drag on images
    el.addEventListener('dragstart', handleDragStart);

    return () => {
      el.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('dragstart', handleDragStart);
    };
  }, [disabled]);

  return { scrollRef, isDragging };
}

export default useDragScroll;
