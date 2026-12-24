import { isValidCalendarDate } from '../../../utils/bloodValidation';
import type { RcProfileFormInput } from '../types';
import {
  calculateAgeFromDob,
  isValidRajshahiArea,
  normalizeUsername,
  safeImageUrl,
  safePhotoUrl,
} from './rcHelpers';

const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;

export function isValidRcUsername(raw: string): boolean {
  return USERNAME_REGEX.test(normalizeUsername(raw));
}

export function validateRcProfileForm(
  input: RcProfileFormInput,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const cleanName = input.displayName.trim();
  const cleanUsername = normalizeUsername(input.username);

  if (cleanName.length < 2 || cleanName.length > 60) {
    errors.displayName = 'প্রদর্শিত নাম ২ থেকে ৬০ অক্ষরের মধ্যে হতে হবে।';
  }

  if (!USERNAME_REGEX.test(cleanUsername)) {
    errors.username =
      'ইউজারনেমে ৩–২৪টি ছোট ইংরেজি অক্ষর, সংখ্যা বা _ ব্যবহার করুন।';
  }

  if (!input.dateOfBirth || !isValidCalendarDate(input.dateOfBirth)) {
    errors.dateOfBirth = 'সঠিক জন্ম তারিখ নির্বাচন করুন।';
  } else {
    const age = calculateAgeFromDob(input.dateOfBirth);
    if (age === null || age < 16) {
      errors.dateOfBirth = 'RC Connect ব্যবহারের জন্য ন্যূনতম বয়স ১৬ বছর।';
    }
  }

  if (input.gender !== 'male' && input.gender !== 'female') {
    errors.gender = 'লিঙ্গ নির্বাচন করুন (পুরুষ বা নারী)।';
  }

  if (!input.cityArea.trim()) {
    errors.cityArea = 'আপনার এলাকা নির্বাচন করুন।';
  } else if (!isValidRajshahiArea(input.cityArea)) {
    errors.cityArea = 'রাজশাহী শহরের তালিকাভুক্ত একটি এলাকা নির্বাচন করুন।';
  }

  if (input.photoUrl.trim() && !safePhotoUrl(input.photoUrl)) {
    errors.photoUrl = 'সঠিক প্রোফাইল ছবি বা অ্যাভাটার নির্বাচন করুন।';
  }

  if (input.coverUrl.trim() && !safeImageUrl(input.coverUrl)) {
    errors.coverUrl = 'সঠিক https:// কভার ছবির লিংক দিন।';
  }

  const badGallery = input.gallery.filter((u) => u.trim() && !safeImageUrl(u));
  if (badGallery.length > 0 || input.gallery.length > 6) {
    errors.gallery = 'সর্বোচ্চ ৬টি সঠিক https:// ছবির লিংক দেওয়া যাবে।';
  }

  if (input.phone.trim().length > 20) {
    errors.phone = 'ফোন নম্বর ২০ অক্ষরের মধ্যে রাখুন।';
  }

  return errors;
}

export function validateRcMessage(text: string): string | null {
  const clean = text.trim();
  if (!clean) return 'বার্তা লিখুন।';
  if (clean.length > 2000) return 'বার্তা সর্বোচ্চ ২০০০ অক্ষরের মধ্যে হতে হবে।';
  return null;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateRcEmail(email: string): string | null {
  const clean = email.trim();
  if (!clean) return 'আপনার ইমেইল ঠিকানা লিখুন।';
  if (clean.length > 160 || !EMAIL_REGEX.test(clean)) {
    return 'সঠিক ইমেইল ঠিকানা লিখুন।';
  }
  return null;
}

export function validateRcNewPassword(password: string): string | null {
  if (!password) return 'পাসওয়ার্ড লিখুন।';
  if (password.length < 8) return 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।';
  if (password.length > 128) return 'পাসওয়ার্ড সর্বোচ্চ ১২৮ অক্ষরের হতে পারবে।';
  return null;
}

export function validateRcConfirmPassword(
  password: string,
  confirmPassword: string,
): string | null {
  if (!confirmPassword) return 'পাসওয়ার্ড নিশ্চিত করুন।';
  if (password !== confirmPassword) return 'দুইটি পাসওয়ার্ড এক হয়নি।';
  return null;
}

