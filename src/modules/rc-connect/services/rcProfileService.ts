import {
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  collection,
  limit,
} from 'firebase/firestore';
import { auth, db } from '../../../lib/firebase';
import { RC_DEFAULT_PRIVACY } from '../constants';
import {
  tsToMillis,
  type RcGender,
  type RcLocationIndex,
  type RcLocationSource,
  type RcPrivateProfile,
  type RcProfileFormInput,
  type RcPublicProfile,
} from '../types';
import {
  calculateAgeFromDob,
  getAreaCentroid,
  isCellWithinRajshahiCity,
  isValidRajshahiArea,
  isWithinRajshahiCity,
  normalizeUsername,
  safeImageUrl,
  safePhotoUrl,
  toGeoCell,
} from '../utils/rcHelpers';

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');
  return uid;
}

export function mapPublicProfile(data: Record<string, unknown>, id: string): RcPublicProfile {
  const rawPrivacy = (data.privacy || {}) as Record<string, unknown>;
  return {
    uid: id,
    username: String(data.username || ''),
    displayName: String(data.displayName || ''),
    photoUrl: safePhotoUrl(String(data.photoUrl || '')),
    coverUrl: safeImageUrl(String(data.coverUrl || '')),
    gender: (data.gender || 'prefer_not_to_say') as RcGender,
    age: typeof data.age === 'number' ? data.age : null,
    cityArea: String(data.cityArea || ''),
    about: String(data.about || ''),
    interests: Array.isArray(data.interests) ? data.interests.map(String) : [],
    education: String(data.education || ''),
    profession: String(data.profession || ''),
    languages: Array.isArray(data.languages) ? data.languages.map(String) : [],
    gallery: Array.isArray(data.gallery)
      ? data.gallery.map((u) => safeImageUrl(String(u))).filter(Boolean)
      : [],
    privacy: {
      profileVisible: rawPrivacy.profileVisible !== false,
      showAge: rawPrivacy.showAge !== false,
      showLocation: rawPrivacy.showLocation !== false,
      showOnlineStatus: rawPrivacy.showOnlineStatus !== false,
      showLastActive: rawPrivacy.showLastActive !== false,
      allowRequests: rawPrivacy.allowRequests !== false,
    },
    online: data.online === true,
    lastActiveAtMs: tsToMillis(data.lastActiveAt),
    createdAtMs: tsToMillis(data.createdAt),
    updatedAtMs: tsToMillis(data.updatedAt),
  };
}

export function mapPrivateProfile(data: Record<string, unknown>, id: string): RcPrivateProfile {
  return {
    uid: id,
    dateOfBirth: String(data.dateOfBirth || ''),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    homeAddress: String(data.homeAddress || ''),
    cityArea: data.cityArea ? String(data.cityArea) : '',
    locationSource: (data.locationSource || 'area_centroid') as RcLocationSource,
    gpsSaved: data.gpsSaved === true,
    updatedAtMs: tsToMillis(data.updatedAt),
  };
}

export function mapLocationIndex(data: Record<string, unknown>, id: string): RcLocationIndex {
  return {
    uid: id,
    cityArea: String(data.cityArea || ''),
    locationSource: (data.locationSource || 'area_centroid') as RcLocationSource,
    latCell: typeof data.latCell === 'number' ? data.latCell : toGeoCell(24.374),
    lngCell: typeof data.lngCell === 'number' ? data.lngCell : toGeoCell(88.604),
    discoverable: data.discoverable !== false,
    updatedAtMs: tsToMillis(data.updatedAt),
  };
}

export async function getPublicProfile(uid: string): Promise<RcPublicProfile | null> {
  const snap = await getDoc(doc(db, 'rc_public_profiles', uid));
  if (!snap.exists()) return null;
  return mapPublicProfile(snap.data(), snap.id);
}

export async function getPublicProfilesByIds(
  uids: string[],
): Promise<Record<string, RcPublicProfile>> {
  const unique = Array.from(new Set(uids.filter(Boolean)));
  if (unique.length === 0) return {};
  const result: Record<string, RcPublicProfile> = {};
  // Individual getDoc respects server-side allow get rules (rcNotBlocked + connected-partner visibility)
  await Promise.all(
    unique.map(async (uid) => {
      try {
        const snap = await getDoc(doc(db, 'rc_public_profiles', uid));
        if (snap.exists()) {
          result[snap.id] = mapPublicProfile(snap.data(), snap.id);
        }
      } catch {
        // Blocked or hidden profiles are rejected server-side and excluded cleanly
      }
    }),
  );
  return result;
}

export async function getMyPrivateProfile(): Promise<RcPrivateProfile | null> {
  const uid = requireUid();
  const snap = await getDoc(doc(db, 'rc_private_profiles', uid));
  if (!snap.exists()) return null;
  return mapPrivateProfile(snap.data(), snap.id);
}

export async function getMyLocationIndex(): Promise<RcLocationIndex | null> {
  const uid = requireUid();
  const snap = await getDoc(doc(db, 'rc_location_index', uid));
  if (!snap.exists()) return null;
  return mapLocationIndex(snap.data(), snap.id);
}

export async function isUsernameAvailable(username: string, myUid?: string): Promise<boolean> {
  const clean = normalizeUsername(username);
  if (!/^[a-z0-9_]{3,24}$/.test(clean)) return false;
  const snap = await getDoc(doc(db, 'rc_usernames', clean));
  if (!snap.exists()) return true;
  return Boolean(myUid && snap.data().uid === myUid);
}

export async function saveRcProfile(
  input: RcProfileFormInput,
  options?: {
    existingUsername?: string;
    isNew?: boolean;
    gpsCoords?: { lat: number; lng: number } | null;
  },
): Promise<{ publicProfile: RcPublicProfile; privateProfile: RcPrivateProfile }> {
  const uid = requireUid();
  const userEmail = auth.currentUser?.email || '';
  const cleanUsername = normalizeUsername(input.username);
  const oldUsername = options?.existingUsername
    ? normalizeUsername(options.existingUsername)
    : '';
  const realCityArea = input.cityArea.trim();

  if (!isValidRajshahiArea(realCityArea)) {
    throw new Error('রাজশাহী শহরের তালিকাভুক্ত একটি এলাকা নির্বাচন করুন।');
  }

  if (options?.gpsCoords && !isWithinRajshahiCity(options.gpsCoords.lat, options.gpsCoords.lng)) {
    throw new Error('আপনার GPS অবস্থান রাজশাহী শহরের সীমার বাইরে।');
  }

  const age = input.privacy.showAge ? calculateAgeFromDob(input.dateOfBirth) : null;
  const cleanGallery = input.gallery.map((u) => safeImageUrl(u)).filter(Boolean).slice(0, 6);
  const cleanPhoto = safePhotoUrl(input.photoUrl);
  const cleanCover = safeImageUrl(input.coverUrl);

  const publicRef = doc(db, 'rc_public_profiles', uid);
  const privateRef = doc(db, 'rc_private_profiles', uid);
  const locRef = doc(db, 'rc_location_index', uid);
  const newUsernameRef = doc(db, 'rc_usernames', cleanUsername);

  const [existingPubSnap, existingPrivSnap, existingLocSnap] = await Promise.all([
    getDoc(publicRef),
    getDoc(privateRef),
    getDoc(locRef),
  ]);
  const isCreate = !existingPubSnap.exists();
  const existingPubData = existingPubSnap.exists() ? existingPubSnap.data() : undefined;
  const existingPrivData = existingPrivSnap.exists() ? existingPrivSnap.data() : undefined;

  const privacy = {
    ...RC_DEFAULT_PRIVACY,
    ...input.privacy,
  };

  let locationSource: RcLocationSource = 'area_centroid';
  const centroid = getAreaCentroid(realCityArea);
  let latCell = toGeoCell(centroid.lat);
  let lngCell = toGeoCell(centroid.lng);
  let gpsSaved = false;

  if (options?.gpsCoords) {
    locationSource = 'gps_approx';
    latCell = toGeoCell(options.gpsCoords.lat);
    lngCell = toGeoCell(options.gpsCoords.lng);
    gpsSaved = true;
  } else if (existingLocSnap.exists() && existingLocSnap.data().cityArea === realCityArea) {
    const existingLoc = existingLocSnap.data();
    const candidateLatCell =
      typeof existingLoc.latCell === 'number' ? existingLoc.latCell : latCell;
    const candidateLngCell =
      typeof existingLoc.lngCell === 'number' ? existingLoc.lngCell : lngCell;
    if (isCellWithinRajshahiCity({ latCell: candidateLatCell, lngCell: candidateLngCell })) {
      locationSource = (existingLoc.locationSource || 'area_centroid') as RcLocationSource;
      latCell = candidateLatCell;
      lngCell = candidateLngCell;
      gpsSaved = locationSource === 'gps_approx';
    }
  }

  const batch = writeBatch(db);

  if (isCreate || oldUsername !== cleanUsername) {
    batch.set(newUsernameRef, {
      uid,
      createdAt: serverTimestamp(),
    });
    if (oldUsername && oldUsername !== cleanUsername) {
      batch.delete(doc(db, 'rc_usernames', oldUsername));
    }
  }

  const publicCityArea = privacy.showLocation ? realCityArea : '';
  const shouldUpdateLastActive = isCreate || privacy.showLastActive;

  // Removed profile fields (about, interests, education, profession, languages) are never written.
  // For existing profiles, batch.update preserves any legacy values untouched.
  const basePublicPayload = {
    uid,
    username: cleanUsername,
    displayName: input.displayName.trim(),
    photoUrl: cleanPhoto,
    coverUrl: cleanCover,
    gender: input.gender,
    age: privacy.showAge ? age : null,
    cityArea: publicCityArea,
    gallery: cleanGallery,
    privacy,
    online: privacy.showOnlineStatus,
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    batch.set(publicRef, {
      ...basePublicPayload,
      lastActiveAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
  } else {
    batch.update(
      publicRef,
      shouldUpdateLastActive
        ? { ...basePublicPayload, lastActiveAt: serverTimestamp() }
        : basePublicPayload,
    );
  }

  // Removed homeAddress field is never written.
  // For existing profiles, batch.update preserves any legacy value untouched.
  const privatePayload = {
    uid,
    dateOfBirth: input.dateOfBirth,
    email: userEmail,
    phone: input.phone.trim(),
    cityArea: realCityArea,
    locationSource,
    gpsSaved,
    updatedAt: serverTimestamp(),
  };

  if (existingPrivSnap.exists()) {
    batch.update(privateRef, privatePayload);
  } else {
    batch.set(privateRef, privatePayload);
  }

  // Coarse grid cell ONLY — exact GPS coordinates are never written to rc_location_index.
  const locPayload = {
    uid,
    cityArea: privacy.showLocation ? realCityArea : '',
    locationSource,
    latCell,
    lngCell,
    discoverable: privacy.profileVisible && privacy.showLocation,
    updatedAt: serverTimestamp(),
  };
  batch.set(locRef, locPayload);

  try {
    await batch.commit();
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'permission-denied' || code === 'already-exists') {
      throw new Error('ইউজারনেমটি আগেই ব্যবহৃত হয়েছে অথবা তথ্য যাচাইয়ে ব্যর্থ হয়েছে।');
    }
    throw new Error('প্রোফাইল সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।');
  }

  const nowMs = Date.now();
  return {
    publicProfile: {
      uid,
      username: cleanUsername,
      displayName: input.displayName.trim(),
      photoUrl: cleanPhoto,
      coverUrl: cleanCover,
      gender: input.gender,
      age: privacy.showAge ? age : null,
      cityArea: publicCityArea,
      about: existingPubData ? String(existingPubData.about || '') : '',
      interests: existingPubData && Array.isArray(existingPubData.interests)
        ? existingPubData.interests.map(String)
        : [],
      education: existingPubData ? String(existingPubData.education || '') : '',
      profession: existingPubData ? String(existingPubData.profession || '') : '',
      languages: existingPubData && Array.isArray(existingPubData.languages)
        ? existingPubData.languages.map(String)
        : [],
      gallery: cleanGallery,
      privacy,
      online: privacy.showOnlineStatus,
      lastActiveAtMs: shouldUpdateLastActive
        ? nowMs
        : tsToMillis(existingPubData?.lastActiveAt),
      createdAtMs: isCreate ? nowMs : tsToMillis(existingPubData?.createdAt),
      updatedAtMs: nowMs,
    },
    privateProfile: {
      uid,
      dateOfBirth: input.dateOfBirth,
      email: userEmail,
      phone: input.phone.trim(),
      homeAddress: existingPrivData ? String(existingPrivData.homeAddress || '') : '',
      cityArea: realCityArea,
      locationSource,
      gpsSaved,
      updatedAtMs: nowMs,
    },
  };
}

export async function updateMyLocation(params: {
  cityArea: string;
  locationSource: RcLocationSource;
  coords?: { lat: number; lng: number };
  discoverable: boolean;
  showLocation: boolean;
}): Promise<RcLocationIndex> {
  const uid = requireUid();
  const cleanArea = params.cityArea.trim();

  if (!isValidRajshahiArea(cleanArea)) {
    throw new Error('রাজশাহী শহরের তালিকাভুক্ত একটি এলাকা নির্বাচন করুন।');
  }

  if (params.coords && !isWithinRajshahiCity(params.coords.lat, params.coords.lng)) {
    throw new Error('আপনার GPS অবস্থান রাজশাহী শহরের সীমার বাইরে।');
  }

  const base = params.coords
    ? params.coords
    : getAreaCentroid(cleanArea);
  const latCell = toGeoCell(base.lat);
  const lngCell = toGeoCell(base.lng);
  const publicCityArea = params.showLocation ? cleanArea : '';
  const safeDiscoverable = params.discoverable && params.showLocation;

  const batch = writeBatch(db);
  batch.set(doc(db, 'rc_location_index', uid), {
    uid,
    cityArea: publicCityArea,
    locationSource: params.locationSource,
    latCell,
    lngCell,
    discoverable: safeDiscoverable,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'rc_public_profiles', uid), {
    cityArea: publicCityArea,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'rc_private_profiles', uid), {
    cityArea: cleanArea,
    locationSource: params.locationSource,
    gpsSaved: params.locationSource === 'gps_approx',
    updatedAt: serverTimestamp(),
  });

  await batch.commit();
  return {
    uid,
    cityArea: publicCityArea,
    locationSource: params.locationSource,
    latCell,
    lngCell,
    discoverable: safeDiscoverable,
    updatedAtMs: Date.now(),
  };
}

export async function touchPresence(
  showOnlineStatus: boolean,
  showLastActive: boolean,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  // Respect presence privacy: do not write lastActiveAt when showLastActive is false
  if (!showOnlineStatus && !showLastActive) return;
  try {
    if (showLastActive) {
      await updateDoc(doc(db, 'rc_public_profiles', uid), {
        online: showOnlineStatus,
        lastActiveAt: serverTimestamp(),
      });
    } else if (showOnlineStatus) {
      await updateDoc(doc(db, 'rc_public_profiles', uid), {
        online: true,
      });
    }
  } catch {
    // Presence update is non-blocking
  }
}
