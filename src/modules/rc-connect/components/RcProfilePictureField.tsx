import { useRef, useState, type ChangeEvent } from 'react';
import { Check, Trash2, Upload } from 'lucide-react';
import { RC_BUILT_IN_AVATARS, RcBuiltInAvatarSvg } from '../rcAvatars';
import {
  RC_ALLOWED_IMAGE_TYPES,
  validateRcProfilePhotoFile,
} from '../services/rcPhotoUploadService';
import { RcAvatar } from './RcAvatar';

interface RcProfilePictureFieldProps {
  displayName: string;
  photoUrl: string;
  pendingFile: File | null;
  previewUrl: string | null;
  error?: string;
  onSelectAvatar: (avatarId: string) => void;
  onSelectFile: (file: File) => void;
  onRemovePhoto: () => void;
}

export function RcProfilePictureField({
  displayName,
  photoUrl,
  pendingFile,
  previewUrl,
  error,
  onSelectAvatar,
  onSelectFile,
  onRemovePhoto,
}: RcProfilePictureFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const activeSrc = previewUrl || photoUrl;
  const hasPicture = Boolean(activeSrc);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset input value so selecting the same file again triggers onChange
    event.target.value = '';
    if (!file) return;

    const validationMsg = validateRcProfilePhotoFile(file);
    if (validationMsg) {
      setFileError(validationMsg);
      return;
    }
    setFileError(null);
    onSelectFile(file);
  };

  return (
    <div className="mt-4 space-y-4">
      {/* Active Preview & Upload Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <RcAvatar name={displayName || 'RC'} src={activeSrc} size="xl" />

        <div className="min-w-0 flex-1 space-y-2.5">
          <div>
            <span className="block text-[13px] font-semibold text-[#18181B]">
              প্রোফাইল ছবি <span className="font-normal text-[#71717A]">(ঐচ্ছিক)</span>
            </span>
            <p className="mt-0.5 text-[12px] text-[#71717A]">
              নিচের অ্যাভাটার থেকে একটি বেছে নিন অথবা ডিভাইস থেকে ছবি আপলোড করুন (JPG, PNG, WebP, GIF · সর্বোচ্চ ৩ MB)।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept={RC_ALLOWED_IMAGE_TYPES.join(',')}
              onChange={handleFileChange}
              className="hidden"
              aria-label="প্রোফাইল ছবি আপলোড করুন"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#DFDBD5] bg-white px-3.5 text-[13px] font-semibold text-[#18181B] transition-colors hover:border-[#C90016] hover:text-[#C90016]"
            >
              <Upload className="h-4 w-4" />
              {pendingFile || (photoUrl && !photoUrl.startsWith('rc-avatar:'))
                ? 'ছবি পরিবর্তন করুন'
                : 'ছবি আপলোড করুন'}
            </button>

            {hasPicture && (
              <button
                type="button"
                onClick={() => {
                  setFileError(null);
                  onRemovePhoto();
                }}
                className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#E7E4DF] bg-[#FAF9F7] px-3 text-[13px] font-medium text-[#52525B] transition-colors hover:border-[#F0D5D8] hover:bg-[#FDF2F3] hover:text-[#C90016]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                সরান
              </button>
            )}
          </div>

          {pendingFile && (
            <p className="text-[12px] font-medium text-[#15803D]">
              নতুন ছবির প্রিভিউ দেখানো হচ্ছে। সংরক্ষণ বাটনে ক্লিক করলে আপলোড সম্পন্ন হবে।
            </p>
          )}
          {(fileError || error) && (
            <p role="alert" className="text-[12px] text-[#C90016]">
              {fileError || error}
            </p>
          )}
        </div>
      </div>

      {/* Built-in Avatar Selector */}
      <div>
        <span className="mb-2 block text-[12.5px] font-semibold text-[#52525B]">
          অ্যাভাটার বেছে নিন
        </span>
        <div
          className="grid grid-cols-4 gap-2.5 sm:grid-cols-8"
          role="radiogroup"
          aria-label="অ্যাভাটার নির্বাচন করুন"
        >
          {RC_BUILT_IN_AVATARS.map((avatar) => {
            const selected = !pendingFile && photoUrl === avatar.id;
            return (
              <button
                key={avatar.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={avatar.label}
                onClick={() => {
                  setFileError(null);
                  onSelectAvatar(avatar.id);
                }}
                className={`relative flex aspect-square items-center justify-center rounded-2xl border p-1.5 transition-colors focus:outline-none ${
                  selected
                    ? 'border-[#C90016] bg-[#FDF2F3] ring-2 ring-[#C90016]/25'
                    : 'border-[#E7E4DF] bg-[#FAF9F7] hover:border-[#C90016]/45 hover:bg-white'
                }`}
              >
                <RcBuiltInAvatarSvg
                  avatar={avatar}
                  className="h-full w-full rounded-full"
                />
                {selected && (
                  <span
                    className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#C90016] text-white"
                    aria-hidden="true"
                  >
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
