interface BrandLogoProps {
  variant?: 'default' | 'inverted';
  compact?: boolean;
}

const BRAND_LOGO_SRC = '/assets/aistudio/logo_6f55ad36.png';

export function BrandLogo({ variant = 'default', compact = false }: BrandLogoProps) {
  const isInverted = variant === 'inverted';

  const img = (
    <img
      src={BRAND_LOGO_SRC}
      alt="Rajshahi Connect — Together for a Better Rajshahi"
      width={1774}
      height={887}
      loading="eager"
      decoding="async"
      className={`w-auto shrink-0 object-contain ${
        isInverted
          ? 'h-10 sm:h-11'
          : compact
            ? 'h-10'
            : 'h-[46px] lg:h-[52px]'
      }`}
    />
  );

  if (isInverted) {
    return (
      <span className="inline-flex shrink-0 items-center rounded-xl bg-white px-3 py-1.5 shadow-sm">
        {img}
      </span>
    );
  }

  return (
    <span className="inline-flex shrink-0 items-center whitespace-nowrap">
      {img}
    </span>
  );
}
