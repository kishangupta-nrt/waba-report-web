/**
 * Decorative hero illustration: an abstract "messaging → billing" orbital
 * composition. Pure SVG + CSS transforms, so it costs no JavaScript and scales
 * crisply on every screen.
 */
export function HeroIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 540 420"
      role="img"
      aria-label="Illustration of WhatsApp message streams flowing into revenue charts"
      className={className}
    >
      <defs>
        <linearGradient id="hero-core" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="50%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="hero-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: "var(--card)", stopOpacity: 0.9 }} />
          <stop offset="100%" style={{ stopColor: "var(--card)", stopOpacity: 0.62 }} />
        </linearGradient>
        <linearGradient id="hero-bar-1" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
        <linearGradient id="hero-bar-2" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
        <linearGradient id="hero-bar-3" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="hero-coin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <radialGradient id="hero-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="300" cy="200" r="180" fill="url(#hero-glow)" />

      {/* Orbital rings */}
      <g className="animate-spin-slow" style={{ transformOrigin: "300px 200px" }}>
        <ellipse
          cx="300"
          cy="200"
          rx="205"
          ry="108"
          fill="none"
          stroke="url(#hero-core)"
          strokeOpacity="0.3"
          strokeWidth="1.5"
          strokeDasharray="4 10"
        />
        <circle cx="105" cy="200" r="5" fill="#10b981" />
        <circle cx="495" cy="200" r="4" fill="#8b5cf6" />
      </g>
      <ellipse
        cx="300"
        cy="200"
        rx="160"
        ry="160"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.08"
        strokeWidth="1.5"
      />
      <ellipse
        cx="300"
        cy="200"
        rx="238"
        ry="168"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.06"
        strokeWidth="1.5"
      />

      {/* Main dashboard glass card */}
      <g className="animate-float-slow" style={{ transformOrigin: "300px 210px" }}>
        <rect
          x="138"
          y="126"
          width="304"
          height="196"
          rx="26"
          fill="url(#hero-glass)"
          stroke="currentColor"
          strokeOpacity="0.12"
          strokeWidth="1.5"
        />
        <rect x="160" y="150" width="70" height="9" rx="4.5" fill="currentColor" fillOpacity="0.2" />
        <rect x="160" y="168" width="108" height="14" rx="7" fill="currentColor" fillOpacity="0.6" />
        <circle cx="404" cy="160" r="14" fill="#10b981" fillOpacity="0.16" />
        <path
          d="M398 160.5l4 4 8-8.5"
          fill="none"
          stroke="#10b981"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Mini bars */}
        <rect x="164" y="264" width="24" height="34" rx="7" fill="url(#hero-bar-1)" />
        <rect x="198" y="246" width="24" height="52" rx="7" fill="url(#hero-bar-2)" />
        <rect x="232" y="252" width="24" height="46" rx="7" fill="url(#hero-bar-1)" />
        <rect x="266" y="226" width="24" height="72" rx="7" fill="url(#hero-bar-3)" />
        <rect x="300" y="214" width="24" height="84" rx="7" fill="url(#hero-bar-2)" />
        <rect x="334" y="196" width="24" height="102" rx="7" fill="url(#hero-bar-1)" />
        <rect x="368" y="232" width="24" height="66" rx="7" fill="url(#hero-bar-3)" />

        {/* Trend line */}
        <path
          d="M162 246c34-6 44-28 74-22s38 14 66-18 52-34 88-58"
          fill="none"
          stroke="url(#hero-core)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray="6 8"
          className="animate-dash"
        />
        <circle cx="390" cy="148" r="7" fill="url(#hero-core)" />
      </g>

      {/* Floating message bubbles */}
      <g className="animate-float" style={{ transformOrigin: "92px 110px" }}>
        <rect
          x="42"
          y="82"
          width="112"
          height="58"
          rx="18"
          fill="url(#hero-glass)"
          stroke="currentColor"
          strokeOpacity="0.12"
        />
        <path d="M60 130l-6 14 16-7z" fill="url(#hero-glass)" />
        <circle cx="66" cy="111" r="11" fill="#10b981" fillOpacity="0.18" />
        <path
          d="M61 111.5l3.5 3.5 7-7.5"
          fill="none"
          stroke="#10b981"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="84" y="101" width="52" height="7" rx="3.5" fill="currentColor" fillOpacity="0.55" />
        <rect x="84" y="115" width="34" height="6" rx="3" fill="currentColor" fillOpacity="0.22" />
      </g>

      <g className="animate-float-rev" style={{ transformOrigin: "462px 304px" }}>
        <rect
          x="392"
          y="278"
          width="124"
          height="54"
          rx="18"
          fill="url(#hero-glass)"
          stroke="currentColor"
          strokeOpacity="0.12"
        />
        <path d="M496 325l8 13-16-6z" fill="url(#hero-glass)" />
        <circle cx="418" cy="305" r="12" fill="#8b5cf6" fillOpacity="0.18" />
        <path
          d="M418 299v12M413.5 302.5c0-1.6 2-2.5 4.5-2.5s4.5.9 4.5 2.5-2 2.1-4.5 2.5-4.5.9-4.5 2.5 2 2.5 4.5 2.5 4.5-.9 4.5-2.5"
          fill="none"
          stroke="#8b5cf6"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <rect x="440" y="296" width="58" height="7" rx="3.5" fill="currentColor" fillOpacity="0.55" />
        <rect x="440" y="310" width="38" height="6" rx="3" fill="currentColor" fillOpacity="0.22" />
      </g>

      {/* Floating coin */}
      <g className="animate-float" style={{ transformOrigin: "454px 72px" }}>
        <circle cx="452" cy="72" r="28" fill="url(#hero-coin)" />
        <circle cx="452" cy="72" r="21" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.5" />
        <text
          x="452"
          y="81"
          textAnchor="middle"
          fontSize="26"
          fontWeight="700"
          fill="#78350f"
          fontFamily="system-ui, sans-serif"
        >
          ₹
        </text>
      </g>

      {/* Small scattered dots */}
      <circle cx="116" cy="300" r="6" fill="#0ea5e9" fillOpacity="0.65" className="animate-float-rev" />
      <circle cx="152" cy="54" r="4" fill="#8b5cf6" fillOpacity="0.6" className="animate-float" />
      <circle cx="500" cy="196" r="3.5" fill="#f59e0b" fillOpacity="0.8" />
      <circle cx="64" cy="222" r="3" fill="#10b981" fillOpacity="0.7" />
      <path
        d="M46 348c34-18 62 14 96-10s52-6 82-24"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.12"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
