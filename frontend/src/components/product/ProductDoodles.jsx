'use client';

// Handcrafted SVG doodles and organic background curves matching the reference design

/**
 * Organic wavy pastel peach/orange background curve that frames the bottom-left of the hero area
 */
export function ProductWavyBackground({ className = "" }) {
  return (
    <div
      className={`absolute bottom-0 left-0 w-[650px] sm:w-[850px] lg:w-[1100px] h-[360px] pointer-events-none overflow-hidden select-none z-0 ${className}`}
    >
      <svg
        viewBox="0 0 950 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-fill"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="peachHeroGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FBDBC3" stopOpacity="0.9" />
            <stop offset="45%" stopColor="#FCEBDD" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#FFF7F0" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="peachHeroGrad2" x1="0%" y1="100%" x2="80%" y2="0%">
            <stop offset="0%" stopColor="#F8C7A5" stopOpacity="0.6" />
            <stop offset="60%" stopColor="#FBDBC3" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#FAF8F5" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Secondary deeper accent wave */}
        <path
          d="M 0 160 C 140 100, 280 230, 460 170 C 600 120, 700 240, 800 220 L 800 340 L 0 340 Z"
          fill="url(#peachHeroGrad2)"
        />

        {/* Primary soft organic wave */}
        <path
          d="M 0 90 C 130 30, 260 160, 430 130 C 600 100, 680 220, 800 200 L 800 340 L 0 340 Z"
          fill="url(#peachHeroGrad1)"
        />

        {/* Playful dashed accent curve */}
        <path
          d="M 10 95 C 140 35, 270 162, 435 132 C 580 106, 670 205, 780 196"
          stroke="#EE7E32"
          strokeWidth="1.8"
          strokeDasharray="4 6"
          strokeLinecap="round"
          opacity="0.5"
        />

        {/* Playful tiny dots matching doodle energy */}
        <circle cx="80" cy="70" r="3" fill="#EE7E32" opacity="0.45" />
        <circle cx="250" cy="145" r="2.5" fill="#EE7E32" opacity="0.35" />
        <circle cx="430" cy="125" r="3" fill="#EE7E32" opacity="0.4" />
        <circle cx="630" cy="160" r="2.5" fill="#EE7E32" opacity="0.35" />
      </svg>
    </div>
  );
}

/**
 * "Good Food Brighter Days" hand-drawn doodle text with orange heart & curlicue
 */
export function GoodFoodDoodle({ className = "" }) {
  return (
    <div className={`relative select-none pointer-events-none flex flex-col items-start ${className}`}>
      <svg
        viewBox="0 0 120 150"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-24 sm:w-28 h-auto overflow-visible"
      >
        <g transform="rotate(-6 60 70)">
          {/* Hand-drawn style text matching reference */}
          <text
            x="10"
            y="26"
            fontFamily="'Caveat', 'Comic Sans MS', cursive, sans-serif"
            fontSize="26"
            fontWeight="bold"
            fill="#1E1B18"
            letterSpacing="-0.5px"
          >
            Good
          </text>
          <text
            x="16"
            y="52"
            fontFamily="'Caveat', 'Comic Sans MS', cursive, sans-serif"
            fontSize="26"
            fontWeight="bold"
            fill="#1E1B18"
            letterSpacing="-0.5px"
          >
            Food
          </text>
          <text
            x="8"
            y="79"
            fontFamily="'Caveat', 'Comic Sans MS', cursive, sans-serif"
            fontSize="25"
            fontWeight="bold"
            fill="#1E1B18"
            letterSpacing="-0.5px"
          >
            Brighter
          </text>
          <text
            x="18"
            y="105"
            fontFamily="'Caveat', 'Comic Sans MS', cursive, sans-serif"
            fontSize="26"
            fontWeight="bold"
            fill="#1E1B18"
            letterSpacing="-0.5px"
          >
            Days
          </text>

          {/* Hand-drawn orange heart */}
          <path
            d="M 50 114 C 47 109, 40 109, 38 114 C 36 119, 42 125, 50 131 C 58 125, 64 119, 62 114 C 60 109, 53 109, 50 114 Z"
            fill="#F26E2D"
            stroke="#EA580C"
            strokeWidth="1.2"
            strokeLinejoin="round"
            transform="rotate(12 50 120)"
          />

          {/* Cute curlicue stroke underneath */}
          <path
            d="M 64 124 C 72 132, 69 143, 61 139 C 58 137, 60 133, 63 134 C 67 136, 65 141, 62 141"
            stroke="#1E1B18"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </svg>
    </div>
  );
}

/**
 * "Cook Good Feel Good" hand-drawn doodle text with 3 orange spark rays & heart
 */
export function CookGoodDoodle({ className = "" }) {
  return (
    <div className={`relative select-none pointer-events-none flex flex-col items-center ${className}`}>
      <svg
        viewBox="0 0 130 110"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-24 sm:w-28 h-auto overflow-visible"
      >
        <g transform="rotate(6 65 55)">
          {/* 3 Playful Orange Spark Rays */}
          <g stroke="#EE7E32" strokeWidth="2.8" strokeLinecap="round">
            <line x1="76" y1="12" x2="82" y2="4" />
            <line x1="86" y1="18" x2="96" y2="13" />
            <line x1="82" y1="26" x2="92" y2="28" />
          </g>

          {/* Hand-drawn style text */}
          <text
            x="14"
            y="30"
            fontFamily="'Caveat', 'Comic Sans MS', cursive, sans-serif"
            fontSize="24"
            fontWeight="bold"
            fill="#1E1B18"
            letterSpacing="-0.3px"
          >
            Cook
          </text>
          <text
            x="26"
            y="54"
            fontFamily="'Caveat', 'Comic Sans MS', cursive, sans-serif"
            fontSize="24"
            fontWeight="bold"
            fill="#1E1B18"
            letterSpacing="-0.3px"
          >
            Good
          </text>
          <text
            x="10"
            y="78"
            fontFamily="'Caveat', 'Comic Sans MS', cursive, sans-serif"
            fontSize="23"
            fontWeight="bold"
            fill="#1E1B18"
            letterSpacing="-0.3px"
          >
            Feel Good
          </text>

          {/* Cute Orange Heart */}
          <path
            d="M 68 84 C 66 80, 60 80, 58 84 C 56 88, 60 93, 68 99 C 76 93, 80 88, 78 84 C 76 80, 70 80, 68 84 Z"
            fill="#F26E2D"
            stroke="#EA580C"
            strokeWidth="1.2"
            strokeLinejoin="round"
            transform="rotate(-8 68 90)"
          />
        </g>
      </svg>
    </div>
  );
}

/**
 * Reusable Orange Spark Rays doodle component
 */
export function SparkRays({ className = "w-6 h-6 text-[#EE7E32]" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="4" x2="12" y2="1" />
      <line x1="6" y1="6" x2="4" y2="4" />
      <line x1="18" y1="6" x2="20" y2="4" />
    </svg>
  );
}
