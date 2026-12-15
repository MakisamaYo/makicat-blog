interface BilibiliTvIconProps {
  className?: string;
}

/**
 * Iconic Bilibili Little TV (小电视) SVG mark
 */
export function BilibiliTvIcon({ className = "h-4 w-4" }: BilibiliTvIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Cute V-shaped antennas */}
      <path
        d="M8 4.2 10.7 6.9M16 4.2 13.3 6.9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Rounded little TV body */}
      <rect
        x="3.2"
        y="7.1"
        width="17.6"
        height="12.4"
        rx="3.4"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      {/* Cute angled TV eyes */}
      <path
        d="M8.4 11.7v2.4M15.6 11.7v2.4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Little smile */}
      <path
        d="M10.4 15.6c.45.45 1.05.65 1.6.65s1.15-.2 1.6-.65"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
