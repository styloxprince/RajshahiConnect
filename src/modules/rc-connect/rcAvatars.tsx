export interface RcBuiltInAvatar {
  id: string;
  label: string;
  bg: string;
  accent: string;
  skin: string;
  hair: string;
  style: 'male' | 'female';
  variant: 1 | 2 | 3 | 4;
}

export const RC_BUILT_IN_AVATARS: readonly RcBuiltInAvatar[] = [
  { id: 'rc-avatar:male-1', label: 'অ্যাভাটার ১', bg: '#FDF2F3', accent: '#C90016', skin: '#E6B998', hair: '#27201E', style: 'male', variant: 1 },
  { id: 'rc-avatar:male-2', label: 'অ্যাভাটার ২', bg: '#EEF2FF', accent: '#334155', skin: '#D4A07A', hair: '#1E1B18', style: 'male', variant: 2 },
  { id: 'rc-avatar:male-3', label: 'অ্যাভাটার ৩', bg: '#ECFDF5', accent: '#0F766E', skin: '#C68F68', hair: '#231F20', style: 'male', variant: 3 },
  { id: 'rc-avatar:male-4', label: 'অ্যাভাটার ৪', bg: '#FFF7ED', accent: '#9A3412', skin: '#EBC2A4', hair: '#3B2F2F', style: 'male', variant: 4 },
  { id: 'rc-avatar:female-1', label: 'অ্যাভাটার ৫', bg: '#FDF2F8', accent: '#BE185D', skin: '#EAC1A3', hair: '#261C1A', style: 'female', variant: 1 },
  { id: 'rc-avatar:female-2', label: 'অ্যাভাটার ৬', bg: '#F5F3FF', accent: '#6D28D9', skin: '#DDA985', hair: '#1C1917', style: 'female', variant: 2 },
  { id: 'rc-avatar:female-3', label: 'অ্যাভাটার ৭', bg: '#F0FDF4', accent: '#15803D', skin: '#F0C9AC', hair: '#2C221E', style: 'female', variant: 3 },
  { id: 'rc-avatar:female-4', label: 'অ্যাভাটার ৮', bg: '#EFF6FF', accent: '#1D4ED8', skin: '#CF9972', hair: '#1F1A17', style: 'female', variant: 4 },
];

const BUILT_IN_AVATAR_REGEX = /^rc-avatar:(male|female)-[1-4]$/;

export function isBuiltInAvatarId(value: string): boolean {
  return BUILT_IN_AVATAR_REGEX.test(value.trim());
}

export function getBuiltInAvatar(value: string): RcBuiltInAvatar | null {
  const clean = value.trim();
  return RC_BUILT_IN_AVATARS.find((item) => item.id === clean) || null;
}

export function RcBuiltInAvatarSvg({
  avatar,
  className = '',
}: {
  avatar: RcBuiltInAvatar;
  className?: string;
}) {
  const { bg, accent, skin, hair, style, variant } = avatar;

  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="96" height="96" rx="48" fill={bg} />

      {/* Back hair for female avatars */}
      {style === 'female' && (
        variant === 2 ? (
          <path
            d="M24 44C24 27 34 18 48 18C62 18 72 27 72 44V66C72 72 64 76 48 76C32 76 24 72 24 66V44Z"
            fill={accent}
            opacity="0.92"
          />
        ) : variant === 4 ? (
          <path
            d="M25 46C25 29 35 19 48 19C61 19 71 29 71 46V64C71 70 62 72 48 72C34 72 25 70 25 64V46Z"
            fill={hair}
          />
        ) : (
          <path
            d="M26 42C26 26 35 18 48 18C61 18 70 26 70 42V58C70 64 62 67 48 67C34 67 26 64 26 58V42Z"
            fill={hair}
          />
        )
      )}

      {/* Shoulders / outfit */}
      <path
        d="M17 92C19 75 31 67 48 67C65 67 77 75 79 92H17Z"
        fill={accent}
      />

      {/* Collar accent */}
      {style === 'male' ? (
        <path d="M39 67L48 77L57 67H39Z" fill="#FFFFFF" opacity="0.9" />
      ) : (
        <path d="M38 68C41 73 44.5 75 48 75C51.5 75 55 73 58 68" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      )}

      {/* Neck */}
      <rect x="42" y="55" width="12" height="14" rx="6" fill={skin} />

      {/* Ears */}
      {!(style === 'female' && variant === 2) && (
        <>
          <circle cx="30" cy="44" r="4.2" fill={skin} />
          <circle cx="66" cy="44" r="4.2" fill={skin} />
        </>
      )}

      {/* Head */}
      <ellipse cx="48" cy="43" rx="18" ry="20.5" fill={skin} />

      {/* Hair / headwear */}
      {style === 'male' ? (
        variant === 1 ? (
          <path
            d="M29.5 40C29.5 27.5 37.5 20.5 48 20.5C58.5 20.5 66.5 27.5 66.5 40C63 34 56 30 48 30C40 30 33 34 29.5 40Z"
            fill={hair}
          />
        ) : variant === 2 ? (
          <path
            d="M29 41C28 28 36 19 48.5 19.5C61 20 67.5 28.5 66.5 41C61 33.5 55 29.5 47 31C39 32.5 33 35.5 29 41Z"
            fill={hair}
          />
        ) : variant === 3 ? (
          <path
            d="M30 40C30 27 37 20 48 20C59 20 66 27 66 40C62 31.5 55 28.5 48 28.5C41 28.5 34 31.5 30 40Z"
            fill={hair}
          />
        ) : (
          <path
            d="M29 42C28 28 37 19.5 48 20C60 20.5 67 28 66.5 42C63 33 56 27.5 45.5 29C37 30.2 32.5 35 29 42Z"
            fill={hair}
          />
        )
      ) : variant === 2 ? (
        <path
          d="M28 45C28 27 36.5 20 48 20C59.5 20 68 27 68 45C68 39 65 34 61.5 32C58 29.5 53 28 48 28C43 28 38 29.5 34.5 32C31 34 28 39 28 45Z"
          fill={accent}
        />
      ) : (
        <path
          d="M29 41C29 27.5 37 20 48 20C59 20 67 27.5 67 41C62 33 56 29.5 48 31C40 29.5 34 33 29 41Z"
          fill={hair}
        />
      )}

      {/* Subtle facial features */}
      <circle cx="41.5" cy="43.5" r="2.1" fill="#27201E" />
      <circle cx="54.5" cy="43.5" r="2.1" fill="#27201E" />
      <path
        d="M38 38.5C39.8 37 42.6 37 44.5 38.2"
        stroke="#27201E"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M51.5 38.2C53.4 37 56.2 37 58 38.5"
        stroke="#27201E"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M42.5 52C44.5 54.4 51.5 54.4 53.5 52"
        stroke="#8B4A3D"
        strokeWidth="2.1"
        strokeLinecap="round"
      />

      {/* Optional subtle glasses for male-3 & female-3 */}
      {variant === 3 && (
        <g stroke="#3F3F46" strokeWidth="1.6" fill="none" opacity="0.75">
          <rect x="36.2" y="40" width="10" height="7" rx="2.5" />
          <rect x="49.8" y="40" width="10" height="7" rx="2.5" />
          <path d="M46.2 43.2H49.8" />
        </g>
      )}

      {/* Subtle beard for male-2 & male-4 */}
      {style === 'male' && variant === 2 && (
        <path
          d="M35 49C36.5 58 41.5 62.5 48 62.5C54.5 62.5 59.5 58 61 49C57.5 55.5 53.5 57.5 48 57.5C42.5 57.5 38.5 55.5 35 49Z"
          fill={hair}
          opacity="0.3"
        />
      )}

      {/* Subtle bindi dot for female-1 */}
      {style === 'female' && variant === 1 && (
        <circle cx="48" cy="37.5" r="1.3" fill="#C90016" opacity="0.85" />
      )}
    </svg>
  );
}
