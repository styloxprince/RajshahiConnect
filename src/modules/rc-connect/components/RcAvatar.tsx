import { useEffect, useState } from 'react';
import { getBuiltInAvatar, RcBuiltInAvatarSvg } from '../rcAvatars';
import { getInitials, safeImageUrl } from '../utils/rcHelpers';

interface RcAvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<RcAvatarProps['size']>, string> = {
  sm: 'h-9 w-9 text-[12px]',
  md: 'h-11 w-11 text-[13.5px]',
  lg: 'h-14 w-14 text-[16px]',
  xl: 'h-20 w-20 text-[22px]',
};

export function RcAvatar({
  name,
  src,
  size = 'md',
  online = false,
  className = '',
}: RcAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const builtInAvatar = src ? getBuiltInAvatar(src) : null;
  const isBlobPreview = Boolean(src && src.startsWith('blob:'));
  const validImageSrc =
    src && !failed && !builtInAvatar
      ? isBlobPreview
        ? src
        : safeImageUrl(src)
      : '';

  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      {builtInAvatar ? (
        <RcBuiltInAvatarSvg
          avatar={builtInAvatar}
          className={`${SIZE_CLASSES[size]} rounded-full border border-[#E7E4DF]`}
        />
      ) : validImageSrc ? (
        <img
          src={validImageSrc}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`${SIZE_CLASSES[size]} rounded-full border border-[#E7E4DF] bg-[#F4F2EF] object-cover`}
        />
      ) : (
        <span
          className={`${SIZE_CLASSES[size]} inline-flex items-center justify-center rounded-full border border-[#F0D5D8] bg-[#FDF2F3] font-bold text-[#C90016]`}
          aria-hidden="true"
        >
          {getInitials(name)}
        </span>
      )}
      {online && (
        <span
          className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white bg-[#16A34A]"
          aria-label="অনলাইন"
        />
      )}
    </span>
  );
}
