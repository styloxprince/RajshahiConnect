import { getApp } from 'firebase/app';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import { auth } from '../../../lib/firebase';

export const RC_ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const RC_MAX_PHOTO_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB

const EXT_BY_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export function validateRcProfilePhotoFile(file: File): string | null {
  if (!RC_ALLOWED_IMAGE_TYPES.includes(file.type as (typeof RC_ALLOWED_IMAGE_TYPES)[number])) {
    return 'শুধুমাত্র JPG, PNG, WebP বা GIF ছবি আপলোড করা যাবে।';
  }
  if (file.size <= 0) {
    return 'নির্বাচিত ছবিটি সঠিক নয়। অন্য একটি ছবি চেষ্টা করুন।';
  }
  if (file.size > RC_MAX_PHOTO_SIZE_BYTES) {
    return 'ছবির আকার সর্বোচ্চ ৩ MB হতে পারবে।';
  }
  return null;
}

export async function uploadRcProfilePhoto(file: File): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('ছবি আপলোড করতে প্রথমে লগইন করুন।');
  }
  const validationError = validateRcProfilePhotoFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const ext = EXT_BY_TYPE[file.type] || 'jpg';
  const filePath = `rc_profile_photos/${uid}/avatar_${Date.now()}.${ext}`;

  try {
    const storage = getStorage(getApp());
    const storageRef = ref(storage, filePath);
    const snapshot = await uploadBytes(storageRef, file, {
      contentType: file.type,
      cacheControl: 'public, max-age=31536000',
    });
    return await getDownloadURL(snapshot.ref);
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'storage/unauthorized' ||
      code === 'storage/bucket-not-found' ||
      code === 'storage/project-not-found'
    ) {
      throw new Error(
        'ছবি আপলোড সেবা (Firebase Storage) এই মুহূর্তে কনফিগার বা অনুমোদিত নয়। আপাতত নিচের অ্যাভাটার তালিকা থেকে একটি অ্যাভাটার বেছে নিন।',
      );
    }
    if (code === 'storage/quota-exceeded') {
      throw new Error('স্টোরেজ সীমা পূর্ণ হয়েছে। আপাতত অ্যাভাটার নির্বাচন করুন।');
    }
    throw new Error(
      'ছবি আপলোড করা যায়নি। Firebase Storage চালু না থাকলে অনুগ্রহ করে একটি অ্যাভাটার নির্বাচন করুন।',
    );
  }
}
