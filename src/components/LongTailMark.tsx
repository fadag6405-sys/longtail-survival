interface Props {
  size?: number;
  className?: string;
}

/**
 * Geometric 4x4 LongTail Survival brand mark.
 * Encodes the survival cliff: emerald surviving launch column, amber zombie curve,
 * and muted dark decay space. Zero external image dependencies.
 */
export function LongTailMark({ size = 30, className = '' }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="8" fill="#0E1622" stroke="#223149" strokeWidth="1.5" />
      {/* Surviving emerald column (left stem + top alive crest) */}
      <rect x="6" y="6" width="4.4" height="4.4" rx="1.1" fill="#00C896" />
      <rect x="11.6" y="6" width="4.4" height="4.4" rx="1.1" fill="#00C896" />
      <rect x="6" y="11.6" width="4.4" height="4.4" rx="1.1" fill="#00C896" />
      <rect x="6" y="17.2" width="4.4" height="4.4" rx="1.1" fill="#00C896" opacity="0.82" />
      {/* Zombie amber shelf (virtual reserve illusion) */}
      <rect x="11.6" y="11.6" width="4.4" height="4.4" rx="1.1" fill="#FFB224" />
      <rect x="17.2" y="11.6" width="4.4" height="4.4" rx="1.1" fill="#FFB224" />
      <rect x="22.8" y="11.6" width="3.2" height="4.4" rx="1.1" fill="#FFB224" opacity="0.75" />
      {/* Cliff decay cells */}
      <rect x="11.6" y="17.2" width="4.4" height="4.4" rx="1.1" fill="#F6465D" opacity="0.55" />
      <rect x="17.2" y="17.2" width="4.4" height="4.4" rx="1.1" fill="#223149" />
      <rect x="22.8" y="17.2" width="3.2" height="4.4" rx="1.1" fill="#223149" opacity="0.6" />
      {/* Base L-rail (long tail) */}
      <rect x="6" y="22.8" width="4.4" height="3.2" rx="1.1" fill="#00C896" />
      <rect x="11.6" y="22.8" width="4.4" height="3.2" rx="1.1" fill="#FFD21F" />
      <rect x="17.2" y="22.8" width="4.4" height="3.2" rx="1.1" fill="#FFB224" opacity="0.5" />
      <rect x="22.8" y="22.8" width="3.2" height="3.2" rx="1.1" fill="#131E2E" />
    </svg>
  );
}
