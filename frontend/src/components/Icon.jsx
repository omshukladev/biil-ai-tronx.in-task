const PATHS = {
  ledger: (
    <>
      <path d="M6 3.5h8.5L18.5 7.5v13H6V3.5Z" />
      <path d="M14.5 3.5v4h4M9 12h6M9 15.5h6" />
    </>
  ),
  briefing: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="1.5" />
      <path d="M3.5 9.5h17M8 3v3.5M16 3v3.5" />
    </>
  ),
  ask: (
    <path d="M4.5 4.5h15a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H11l-4.5 3.5v-3.5h-2a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1Z" />
  ),
  chevronDown: <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />,
  arrowRight: <path d="M4 12h15M13 6l6 6-6 6" />,
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-8-8c2.2 0 4.3.9 5.9 2.4L20 8.5" />
      <path d="M20 4v4.5h-4.5" />
    </>
  ),
  trendUp: <path d="M12 19V5M6.5 10.5 12 5l5.5 5.5" />,
  trendDown: <path d="M12 5v14M6.5 13.5 12 19l5.5-5.5" />,
  trendFlat: <path d="M5.5 12h13" />,
  alert: (
    <>
      <path d="M12 3.5 2.8 19.5h18.4L12 3.5Z" />
      <path d="M12 9.5v4M12 16.5v.2" />
    </>
  )
};

export default function Icon({ name, size = 18 }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}
