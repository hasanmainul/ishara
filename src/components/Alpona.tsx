interface AlponaProps {
  className?: string;
}

/** A hand-drawn style floral alpona motif used as a decorative background. */
export function Alpona({ className }: AlponaProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 400 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="200" cy="200" r="190" strokeDasharray="1 13" />
        <circle cx="200" cy="200" r="172" />
        <circle cx="200" cy="200" r="152" strokeDasharray="10 9" />
        <circle cx="200" cy="200" r="102" />
        <circle cx="200" cy="200" r="50" />
        {Array.from({ length: 16 }).map((_, index) => (
          <g key={`outer-${index}`} transform={`rotate(${index * 22.5} 200 200)`}>
            <path d="M200 62 C 224 92, 224 124, 200 146 C 176 124, 176 92, 200 62 Z" />
            <path d="M200 40 L 200 52" />
            <circle cx="200" cy="30" r="4.5" fill="currentColor" stroke="none" />
          </g>
        ))}
        {Array.from({ length: 8 }).map((_, index) => (
          <path
            key={`inner-${index}`}
            d="M200 112 C 214 128, 214 146, 200 157 C 186 146, 186 128, 200 112 Z"
            fill="currentColor"
            fillOpacity="0.28"
            transform={`rotate(${index * 45 + 22.5} 200 200)`}
          />
        ))}
        <circle cx="200" cy="200" r="13" fill="currentColor" stroke="none" />
        <circle cx="200" cy="200" r="5" fill="var(--alpona-hole, transparent)" stroke="none" />
      </g>
    </svg>
  );
}
