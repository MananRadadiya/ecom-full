'use client';

import { useEffect, useRef } from 'react';

export default function StickySidebar({ children, topOffset = 104, bottomOffset = 24 }) {
  const sidebarRef = useRef(null);

  useEffect(() => {
    const sidebar = sidebarRef.current;
    if (!sidebar) return;

    let lastScrollY = window.scrollY;

    const onScroll = () => {
      const scrollY = window.scrollY;
      const scrollDelta = scrollY - lastScrollY;
      lastScrollY = scrollY;

      const viewportHeight = window.innerHeight;
      const sidebarHeight = sidebar.offsetHeight;

      // If sidebar is shorter than viewport, just stick to top
      if (sidebarHeight <= viewportHeight - topOffset - bottomOffset) {
        sidebar.style.top = `${topOffset}px`;
        return;
      }

      // Sidebar is taller than viewport.
      // Current top value from style, default to topOffset
      let currentTop = parseFloat(sidebar.style.top);
      if (isNaN(currentTop)) currentTop = topOffset;

      const rect = sidebar.getBoundingClientRect();
      
      // Is the element currently hitting its sticky boundary?
      // Use a 1px threshold for subpixel rendering issues
      const isSticking = rect.top <= currentTop + 1;

      let newTop = currentTop;

      if (isSticking) {
        // Adjust the sticky boundary by the scroll delta
        newTop = currentTop - scrollDelta;
      }

      // Calculate the boundaries for the sticky top offset
      const maxTop = topOffset;
      const minTop = viewportHeight - sidebarHeight - bottomOffset;

      // Clamp newTop
      newTop = Math.max(minTop, Math.min(maxTop, newTop));

      sidebar.style.top = `${newTop}px`;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    
    // Run once to initialize
    onScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [topOffset, bottomOffset]);

  return (
    <div 
      ref={sidebarRef} 
      style={{ position: 'sticky', top: `${topOffset}px` }} 
    >
      {children}
    </div>
  );
}
