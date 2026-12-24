interface BrandLogoProps {
  variant?: 'default' | 'inverted';
  compact?: boolean;
}

export function BrandLogo({ variant = 'default', compact = false }: BrandLogoProps) {
  const isInverted = variant === 'inverted';

  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap">
      <svg
        width={compact ? 30 : 34}
        height={compact ? 30 : 34}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle
          cx="18"
          cy="18"
          r="17"
          fill={isInverted ? '#FFFFFF' : '#C90016'}
        />
        {/* Minimalist Rajshahi heritage arch + Padma river curve */}
        <path
          d="M11 23V16.5C11 12.91 14.13 10 18 10C21.87 10 25 12.91 25 16.5V23"
          stroke={isInverted ? '#C90016' : '#FFFFFF'}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M15 23V18C15 16.34 16.34 15 18 15C19.66 15 21 16.34 21 18V23"
          stroke={isInverted ? '#C90016' : '#FFFFFF'}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M9.5 23.2C12.2 21.8 15.1 24.4 18 23C20.9 21.6 23.8 24.2 26.5 22.8"
          stroke={isInverted ? '#C90016' : '#FFFFFF'}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-brand font-bold tracking-tight whitespace-nowrap ${
          compact ? 'text-[16px]' : 'text-[18px]'
        } ${isInverted ? 'text-white' : 'text-[#18181B]'}`}
      >
        Rajshahi{' '}
        <span className={isInverted ? 'text-white/90 font-semibold' : 'text-[#C90016]'}>
          Connect
        </span>
      </span>
    </span>
  );
}
