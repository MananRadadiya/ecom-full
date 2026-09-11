'use client';

// Cute doodle icons for the navbar matching the user's design reference
export function NavShopIcon({ className = "w-[18px] h-[18px]" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {/* Basket container */}
      <path d="M4.5 11.5h15l-1.3 7.8a2 2 0 0 1-1.98 1.7H7.78a2 2 0 0 1-1.98-1.7L4.5 11.5Z" />
      <line x1="4" y1="11.5" x2="20" y2="11.5" />
      <line x1="6" y1="15.5" x2="18" y2="15.5" />
      {/* Little handles */}
      <path d="M9 11.5V7a1.5 1.5 0 0 1 3 0v4.5" />
      <path d="M12 11.5V6a1.5 1.5 0 0 1 3 0v5.5" />
      {/* Veggie & baguette tops poking out */}
      <path d="M7 11.5V8.5a1.2 1.2 0 0 1 2.4 0" />
      <path d="M15 11.5V7.8a1.2 1.2 0 0 1 2.4 0" />
      {/* Cute carrot leaves & leafy accents */}
      <path d="M8 6.5c-.8-.9-1.3-.4-1.8-.2" />
      <path d="M13.5 4.5c-.6-.8-1.1-.3-1.5-.1" />
      <path d="M16 6c.7-.9 1.2-.4 1.7-.2" />
    </svg>
  );
}

export function NavCategoriesIcon({ className = "w-[17px] h-[17px]" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
    </svg>
  );
}

export function NavOffersIcon({ className = "w-[17px] h-[17px]" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12.5 2.5a2 2 0 0 0-1.41.59L3.09 11.09a2 2 0 0 0 0 2.82l7 7a2 2 0 0 0 2.82 0l8-8A2 2 0 0 0 21.5 11.5V4.5a2 2 0 0 0-2-2h-7Z" />
      <circle cx="16.5" cy="7.5" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function NavListIcon({ className = "w-[17px] h-[17px]" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {/* Board */}
      <rect x="4.5" y="4" width="15" height="17" rx="2.5" />
      {/* Clip */}
      <path d="M9 2.5h6a1 1 0 0 1 1 1V5H8V3.5a1 1 0 0 1 1-1Z" />
      {/* Checklist items */}
      <path d="M8 9.5h1.5" />
      <path d="M12 9.5h4" />
      <path d="M8 13.5h1.5" />
      <path d="M12 13.5h4" />
      <path d="M8 17.5h1.5" />
      <path d="M12 17.5h4" />
    </svg>
  );
}

export function NavTrackOrderIcon({ className = "w-[19px] h-[19px]" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {/* Wheels */}
      <circle cx="5.5" cy="18" r="2.5" />
      <circle cx="18.5" cy="18" r="2.5" />
      {/* Scooter frame */}
      <path d="M8 18h5l2.2-6h3.3" />
      <path d="M17 12l1.8 6" />
      <path d="M18 12h1.5" />
      <path d="M16 9l1.5 3" />
      {/* Rider with helmet */}
      <circle cx="12" cy="7" r="2.2" />
      <path d="M13 6.5h1.2" />
      <path d="M9.5 13.5l2-4 3 1.5" />
      <path d="M14.5 10.5l2.5 1.5" />
      {/* Delivery box */}
      <rect x="6.5" y="11" width="3.5" height="4.5" rx="0.5" />
    </svg>
  );
}

// Cute paper airplane with looping contrail for navbar
export function NavPaperPlaneDoodle({ className = "h-7 w-auto" }) {
  return (
    <svg className={className} viewBox="0 0 128 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Dashed flight loop contrail */}
      <path
        d="M4 27 C18 27, 24 24, 28 17 C32 9, 39 9, 41 16 C43 24, 34 29, 29 24 C24 18, 38 15, 72 20 C82 22, 92 18, 101 13"
        stroke="#211e1b"
        strokeWidth="1.3"
        strokeDasharray="3.2 3.2"
        strokeLinecap="round"
        opacity="0.4"
      />
      {/* Paper airplane */}
      <g transform="translate(100, 3) rotate(8)">
        <polygon points="0,15 25,0 14,17" fill="#FAF8F5" stroke="#211e1b" strokeWidth="1.35" strokeLinejoin="round" />
        <polygon points="25,0 9,20 14,17" fill="#F0ECE4" stroke="#211e1b" strokeWidth="1.35" strokeLinejoin="round" />
        <line x1="25" y1="0" x2="14" y2="17" stroke="#211e1b" strokeWidth="1.35" strokeLinecap="round" />
      </g>
    </svg>
  );
}

