import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, MapPin, Plus, Settings, Trash2, X, XCircle } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { RC_GENDER_OPTIONS } from '../constants';
import { isUsernameAvailable } from '../services/rcProfileService';
import { uploadRcProfilePhoto } from '../services/rcPhotoUploadService';
import type { RcGender, RcPrivacySettings, RcProfileFormInput } from '../types';
import {
  findNearestRajshahiArea,
  isValidRajshahiArea,
  isWithinRajshahiCity,
  normalizeUsername,
  safeImageUrl,
} from '../utils/rcHelpers';
import { validateRcProfileForm, isValidRcUsername } from '../utils/rcValidation';
import { RcAreaSelect } from './RcAreaSelect';
import { RcProfilePictureField } from './RcProfilePictureField';

interface RcProfileFormProps {
  initialValues: RcProfileFormInput;
  submitLabel: string;
  mode: 'onboarding' | 'edit';
  legacyOutOfCityArea?: string;
  onSubmit: (
    values: RcProfileFormInput,
    gpsCoords: { lat: number; lng: number } | null,
  ) => Promise<void>;
}

export function RcProfileForm({
  initialValues,
  submitLabel,
  mode,
  legacyOutOfCityArea,
  onSubmit,
}: RcProfileFormProps) {
  const { user } = useAuth();
  const [form, setForm] = useState<RcProfileFormInput>(initialValues);
  const [galleryInput, setGalleryInput] = useState('');
  const [pendingPhotoFile, setPendingPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<{
    type: 'info' | 'ok' | 'err';
    text: string;
  } | null>(null);
  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'available' | 'taken' | 'error'
  >('idle');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  useEffect(() => {
    if (!privacyOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPrivacyOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [privacyOpen]);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    };
  }, [photoPreviewUrl]);

  const clearPendingPhoto = () => {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoPreviewUrl(null);
    setPendingPhotoFile(null);
  };

  const normalizedCurrentUsername = normalizeUsername(form.username);
  const normalizedInitialUsername = normalizeUsername(initialValues.username);

  useEffect(() => {
    if (!normalizedCurrentUsername || !isValidRcUsername(normalizedCurrentUsername)) {
      setUsernameStatus('idle');
      return;
    }
    if (mode === 'edit' && normalizedCurrentUsername === normalizedInitialUsername) {
      setUsernameStatus('available');
      return;
    }
    let active = true;
    setUsernameStatus('checking');
    const timer = window.setTimeout(() => {
      void isUsernameAvailable(normalizedCurrentUsername, user?.uid)
        .then((ok) => {
          if (active) setUsernameStatus(ok ? 'available' : 'taken');
        })
        .catch(() => {
          if (active) setUsernameStatus('error');
        });
    }, 400);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [normalizedCurrentUsername, normalizedInitialUsername, mode, user?.uid]);

  const updateField = <K extends keyof RcProfileFormInput>(
    key: K,
    value: RcProfileFormInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSubmitError(null);
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const updatePrivacy = (key: keyof RcPrivacySettings, value: boolean) => {
    setForm((prev) => ({
      ...prev,
      privacy: { ...prev.privacy, [key]: value },
    }));
  };

  const handleAddGalleryUrl = () => {
    const clean = safeImageUrl(galleryInput);
    if (!clean) {
      setErrors((prev) => ({
        ...prev,
        gallery: 'সঠিক https:// ছবির লিংক দিন।',
      }));
      return;
    }
    if (form.gallery.length >= 6) {
      setErrors((prev) => ({
        ...prev,
        gallery: 'সর্বোচ্চ ৬টি ছবি যোগ করা যাবে।',
      }));
      return;
    }
    updateField('gallery', [...form.gallery, clean]);
    setGalleryInput('');
  };

  const handleRequestGps = () => {
    if (!navigator.geolocation) {
      setGpsCoords(null);
      setGpsStatus({
        type: 'err',
        text: 'আপনার ব্রাউজারে GPS সমর্থিত নয়। ম্যানুয়ালি রাজশাহী শহরের এলাকা নির্বাচন করুন।',
      });
      return;
    }
    setGpsStatus({ type: 'info', text: 'অবস্থান নেওয়া হচ্ছে...' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (!isWithinRajshahiCity(lat, lng)) {
          setGpsCoords(null);
          setGpsStatus({
            type: 'err',
            text: 'আপনার বর্তমান অবস্থান রাজশাহী শহরের সীমার বাইরে। কোনো এলাকা স্বয়ংক্রিয়ভাবে নির্বাচন করা হয়নি—অনুগ্রহ করে তালিকা থেকে রাজশাহী শহরের একটি এলাকা ম্যানুয়ালি নির্বাচন করুন।',
          });
          return;
        }
        setGpsCoords({ lat, lng });
        if (!isValidRajshahiArea(form.cityArea)) {
          const nearest = findNearestRajshahiArea(lat, lng);
          if (nearest) {
            updateField('cityArea', nearest.name);
          }
        }
        setGpsStatus({
          type: 'ok',
          text: 'রাজশাহী শহরের ভেতরে আনুমানিক GPS এলাকা সংরক্ষিত হবে (সঠিক লোকেশন কখনোই প্রকাশ হবে না)।',
        });
      },
      () => {
        setGpsCoords(null);
        setGpsStatus({
          type: 'info',
          text: 'GPS অনুমতি দেওয়া হয়নি। ম্যানুয়ালি রাজশাহী শহরের এলাকা নির্বাচন করুন।',
        });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateRcProfileForm(form);
    if (usernameStatus === 'taken') {
      validation.username = 'এই ইউজারনেমটি আগেই নেওয়া হয়েছে। অন্যটি চেষ্টা করুন।';
    }
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    setSubmitError(null);
    setSubmitting(true);
    try {
      let nextPhotoUrl = form.photoUrl;
      if (pendingPhotoFile) {
        nextPhotoUrl = await uploadRcProfilePhoto(pendingPhotoFile);
      }
      await onSubmit(
        {
          ...form,
          photoUrl: nextPhotoUrl,
          username: normalizeUsername(form.username),
          cityArea: form.cityArea.trim(),
        },
        gpsCoords && isWithinRajshahiCity(gpsCoords.lat, gpsCoords.lng)
          ? gpsCoords
          : null,
      );
      clearPendingPhoto();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'প্রোফাইল সংরক্ষণ করা যায়নি।',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Basic Identity Card */}
      <section className="rounded-2xl border border-[#E7E4DF] bg-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-bold text-[#18181B]">মৌলিক পরিচয়</h2>
            <p className="mt-1 text-[13px] text-[#71717A]">
              সহজ কয়েকটি তথ্য দিয়ে আপনার প্রোফাইল তৈরি করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            aria-label="প্রাইভেসি সেটিংস"
            title="প্রাইভেসি সেটিংস"
            aria-haspopup="dialog"
            aria-expanded={privacyOpen}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DFDBD5] bg-[#FAF9F7] text-[#18181B] transition-colors hover:border-[#C90016]/50 hover:bg-[#FFF7F7] hover:text-[#C90016]"
          >
            <Settings className="h-[19px] w-[19px]" strokeWidth={1.9} />
          </button>
        </div>

        {/* Profile Picture: Built-in Avatar Selection OR Device Photo Upload */}
        <RcProfilePictureField
          displayName={form.displayName}
          photoUrl={form.photoUrl}
          pendingFile={pendingPhotoFile}
          previewUrl={photoPreviewUrl}
          error={errors.photoUrl}
          onSelectAvatar={(avatarId) => {
            clearPendingPhoto();
            updateField('photoUrl', avatarId);
          }}
          onSelectFile={(file) => {
            if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
            setPendingPhotoFile(file);
            setPhotoPreviewUrl(URL.createObjectURL(file));
            setSubmitError(null);
            setErrors((prev) => {
              if (!prev.photoUrl) return prev;
              const next = { ...prev };
              delete next.photoUrl;
              return next;
            });
          }}
          onRemovePhoto={() => {
            clearPendingPhoto();
            updateField('photoUrl', '');
          }}
        />

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="rc-display-name" className="mb-1 block text-[13px] font-semibold">
              প্রদর্শিত নাম <span className="text-[#C90016]">*</span>
            </label>
            <input
              id="rc-display-name"
              type="text"
              value={form.displayName}
              onChange={(e) => updateField('displayName', e.target.value)}
              placeholder="আপনার নাম বা ডাকনাম"
              className="h-[42px] w-full rounded-lg border border-[#DFDBD5] px-3 text-[14px] focus:border-[#C90016] focus:outline-none"
            />
            {errors.displayName && (
              <p className="mt-1 text-[12px] text-[#C90016]">{errors.displayName}</p>
            )}
          </div>

          <div>
            <label htmlFor="rc-username" className="mb-1 block text-[13px] font-semibold">
              ইউজারনেম <span className="text-[#C90016]">*</span>
            </label>
            <input
              id="rc-username"
              type="text"
              value={form.username}
              onChange={(e) => updateField('username', e.target.value.toLowerCase())}
              placeholder="যেমন: rashed_rajshahi"
              className="font-brand h-[42px] w-full rounded-lg border border-[#DFDBD5] px-3 text-[14px] focus:border-[#C90016] focus:outline-none"
            />
            {errors.username && (
              <p className="mt-1 text-[12px] text-[#C90016]">{errors.username}</p>
            )}
            {!errors.username && usernameStatus === 'checking' && (
              <p className="mt-1 inline-flex items-center gap-1 text-[12px] text-[#71717A]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                যাচাই করা হচ্ছে...
              </p>
            )}
            {!errors.username && usernameStatus === 'available' && (
              <p className="mt-1 inline-flex items-center gap-1 text-[12px] text-[#15803D]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                ইউজারনেমটি ব্যবহার করা যাবে
              </p>
            )}
            {!errors.username && usernameStatus === 'taken' && (
              <p className="mt-1 inline-flex items-center gap-1 text-[12px] text-[#C90016]">
                <XCircle className="h-3.5 w-3.5" />
                ইউজারনেমটি আগেই ব্যবহৃত হয়েছে
              </p>
            )}
          </div>

          <div>
            <label htmlFor="rc-dob" className="mb-1 block text-[13px] font-semibold">
              জন্ম তারিখ <span className="text-[#C90016]">*</span>
              <span className="ml-1 font-normal text-[#71717A]">(গোপন থাকবে)</span>
            </label>
            <input
              id="rc-dob"
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => updateField('dateOfBirth', e.target.value)}
              className="h-[42px] w-full rounded-lg border border-[#DFDBD5] px-3 text-[14px] focus:border-[#C90016] focus:outline-none"
            />
            {errors.dateOfBirth && (
              <p className="mt-1 text-[12px] text-[#C90016]">{errors.dateOfBirth}</p>
            )}
          </div>

          <div>
            <label htmlFor="rc-gender" className="mb-1 block text-[13px] font-semibold">
              লিঙ্গ <span className="text-[#C90016]">*</span>
            </label>
            <select
              id="rc-gender"
              value={form.gender === 'male' || form.gender === 'female' ? form.gender : ''}
              onChange={(e) => updateField('gender', e.target.value as RcGender)}
              className="h-[42px] w-full rounded-lg border border-[#DFDBD5] bg-white px-3 text-[14px] focus:border-[#C90016] focus:outline-none"
            >
              <option value="">নির্বাচন করুন</option>
              {RC_GENDER_OPTIONS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
            {errors.gender && (
              <p className="mt-1 text-[12px] text-[#C90016]">{errors.gender}</p>
            )}
          </div>
          <div>
            <label htmlFor="rc-phone" className="mb-1 block text-[13px] font-semibold">
              ফোন নম্বর <span className="font-normal text-[#71717A]">(ঐচ্ছিক)</span>
            </label>
            <input
              id="rc-phone"
              type="tel"
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              placeholder="017XXXXXXXX"
              className="h-[42px] w-full rounded-lg border border-[#DFDBD5] px-3 text-[14px] tabular-nums focus:border-[#C90016] focus:outline-none"
            />
            {errors.phone && (
              <p className="mt-1 text-[12px] text-[#C90016]">{errors.phone}</p>
            )}
          </div>
        </div>

        {/* Location (Area only — strictly restricted to Rajshahi City) */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
          <div>
            <label htmlFor="rc-area" className="mb-1 block text-[13px] font-semibold">
              এলাকা <span className="text-[#C90016]">*</span>
            </label>
            <RcAreaSelect
              id="rc-area"
              value={form.cityArea}
              onChange={(areaName) => {
                updateField('cityArea', areaName);
                setGpsCoords(null);
              }}
              ariaLabel="এলাকা নির্বাচন করুন"
            />
            {errors.cityArea && (
              <p className="mt-1 text-[12px] text-[#C90016]">{errors.cityArea}</p>
            )}
            {legacyOutOfCityArea && !isValidRajshahiArea(form.cityArea) && (
              <p className="mt-1 text-[12px] text-[#92400E]">
                আপনার আগের এলাকা ({legacyOutOfCityArea}) বর্তমান রাজশাহী শহরের তালিকায় নেই। সংরক্ষণ করতে একটি এলাকা নির্বাচন করুন।
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleRequestGps}
            className="inline-flex h-[42px] items-center justify-center gap-2 rounded-lg border border-[#DFDBD5] bg-[#FAF9F7] px-4 text-[13.5px] font-semibold text-[#18181B] transition-colors hover:border-[#C90016]/50 hover:bg-[#FFF7F7]"
          >
            <MapPin className="h-4 w-4 text-[#C90016]" />
            ঐচ্ছিক GPS অবস্থান নিন
          </button>
        </div>
        {gpsStatus && (
          <p
            role={gpsStatus.type === 'err' ? 'alert' : 'status'}
            className={`mt-2 text-[12px] ${
              gpsStatus.type === 'err'
                ? 'text-[#C90016]'
                : gpsStatus.type === 'ok'
                  ? 'text-[#15803D]'
                  : 'text-[#52525B]'
            }`}
          >
            {gpsStatus.text}
          </p>
        )}
      </section>

      {/* Cover & Gallery (Edit mode) */}
      {mode === 'edit' && (
        <section className="rounded-2xl border border-[#E7E4DF] bg-white p-5 sm:p-6">
          <h2 className="text-[17px] font-bold text-[#18181B]">কভার ও ফটো গ্যালারি</h2>

          <div className="mt-3">
            <label htmlFor="rc-cover-url" className="mb-1 block text-[13px] font-semibold">
              কভার ছবির লিংক
            </label>
            <input
              id="rc-cover-url"
              type="url"
              value={form.coverUrl}
              onChange={(e) => updateField('coverUrl', e.target.value)}
              placeholder="https://example.com/cover.jpg"
              className="h-[42px] w-full rounded-lg border border-[#DFDBD5] px-3 text-[13.5px] focus:border-[#C90016] focus:outline-none"
            />
            {errors.coverUrl && (
              <p className="mt-1 text-[12px] text-[#C90016]">{errors.coverUrl}</p>
            )}
          </div>

          <div className="mt-4">
            <label htmlFor="rc-gallery-add" className="mb-1 block text-[13px] font-semibold">
              গ্যালারি ছবি যোগ করুন <span className="font-normal text-[#71717A]">(সর্বোচ্চ ৬টি)</span>
            </label>
            <div className="flex gap-2">
              <input
                id="rc-gallery-add"
                type="url"
                value={galleryInput}
                onChange={(e) => setGalleryInput(e.target.value)}
                placeholder="https://example.com/moment.jpg"
                className="h-[40px] flex-1 rounded-lg border border-[#DFDBD5] px-3 text-[13.5px] focus:border-[#C90016] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddGalleryUrl}
                className="inline-flex h-[40px] items-center gap-1 rounded-lg border border-[#DFDBD5] px-3 text-[13px] font-semibold text-[#18181B] hover:bg-[#FAF9F7]"
              >
                <Plus className="h-4 w-4" />
                যোগ
              </button>
            </div>
            {errors.gallery && (
              <p className="mt-1 text-[12px] text-[#C90016]">{errors.gallery}</p>
            )}

            {form.gallery.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                {form.gallery.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-[#E7E4DF] bg-[#F4F2EF]"
                  >
                    <img
                      src={url}
                      alt={`গ্যালারি ছবি ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'gallery',
                          form.gallery.filter((_, i) => i !== idx),
                        )
                      }
                      aria-label="ছবি মুছে ফেলুন"
                      className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Privacy Settings Popup (Modal on desktop, bottom sheet on mobile) */}
      {privacyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rc-privacy-modal-title"
          onClick={() => setPrivacyOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-2xl border border-[#E7E4DF] bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EFECE8] pb-3">
              <h2
                id="rc-privacy-modal-title"
                className="text-[17px] font-bold text-[#18181B]"
              >
                প্রাইভেসি সেটিংস
              </h2>
              <button
                type="button"
                onClick={() => setPrivacyOpen(false)}
                aria-label="প্রাইভেসি সেটিংস বন্ধ করুন"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#F4F2EF] hover:text-[#18181B]"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="mt-1 divide-y divide-[#EFECE8]">
              {[
                { key: 'profileVisible', label: 'Nearby ডিসকভারিতে আমার প্রোফাইল দেখান' },
                { key: 'showAge', label: 'আমার বয়স দেখান (জন্ম তারিখ নয়)' },
                { key: 'showLocation', label: 'আনুমানিক এলাকা ও দূরত্ব দেখান' },
                { key: 'showOnlineStatus', label: 'অনলাইন স্ট্যাটাস দেখান' },
                { key: 'showLastActive', label: 'সর্বশেষ সক্রিয় থাকার সময় দেখান' },
                { key: 'allowRequests', label: 'নতুন কানেকশন অনুরোধ গ্রহণ করুন' },
              ].map((item) => {
                const k = item.key as keyof RcPrivacySettings;
                return (
                  <label
                    key={k}
                    className="flex cursor-pointer items-center justify-between gap-3 py-3 text-[14px] text-[#18181B]"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={form.privacy[k]}
                      onChange={(e) => updatePrivacy(k, e.target.checked)}
                      className="h-4 w-4 shrink-0 accent-[#C90016]"
                    />
                  </label>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setPrivacyOpen(false)}
              className="mt-4 inline-flex h-[42px] w-full items-center justify-center rounded-xl bg-[#C90016] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#A80012]"
            >
              সম্পন্ন
            </button>
          </div>
        </div>
      )}

      {submitError && (
        <p role="alert" className="rounded-xl bg-[#FDF2F3] px-4 py-3 text-[13.5px] font-medium text-[#C90016]">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex h-[48px] w-full items-center justify-center rounded-xl bg-[#C90016] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[#A80012] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {submitting ? 'সংরক্ষণ হচ্ছে...' : submitLabel}
      </button>
    </form>
  );
}
