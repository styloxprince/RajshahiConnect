import {
  collection,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { auth, db } from '../../../lib/firebase';
import { RAJSHAHI_CITY_BOUNDS } from '../constants';
import type {
  RcLocationIndex,
  RcNearbyFilters,
  RcNearbyResult,
} from '../types';
import {
  approxDistanceKmFromCells,
  formatApproximateDistance,
  isCellWithinRajshahiCity,
  isRecentlyActive,
  isRecentlyJoined,
  toGeoCell,
} from '../utils/rcHelpers';
import { getPublicProfilesByIds, mapLocationIndex } from './rcProfileService';

export async function discoverNearbyProfiles(params: {
  myLocation: RcLocationIndex;
  filters: RcNearbyFilters;
  blockedUids: Set<string>;
}): Promise<RcNearbyResult[]> {
  const myUid = auth.currentUser?.uid;
  if (!myUid) return [];

  const { filters, myLocation } = params;
  // Strictly enforce Rajshahi City boundary for Nearby discovery
  if (!isCellWithinRajshahiCity(myLocation)) return [];

  const maxRadius = filters.radiusKm > 0 ? filters.radiusKm : 0;
  const cityMinLatCell = toGeoCell(RAJSHAHI_CITY_BOUNDS.minLat);
  const cityMaxLatCell = toGeoCell(RAJSHAHI_CITY_BOUNDS.maxLat);

  const minLatCell =
    maxRadius > 0
      ? Math.max(cityMinLatCell, myLocation.latCell - Math.max(1, Math.ceil((maxRadius / 111) * 50) + 1))
      : cityMinLatCell;
  const maxLatCell =
    maxRadius > 0
      ? Math.min(cityMaxLatCell, myLocation.latCell + Math.max(1, Math.ceil((maxRadius / 111) * 50) + 1))
      : cityMaxLatCell;

  let locSnap;
  try {
    locSnap = await getDocs(
      query(
        collection(db, 'rc_location_index'),
        where('discoverable', '==', true),
        where('latCell', '>=', minLatCell),
        where('latCell', '<=', maxLatCell),
        limit(120),
      ),
    );
  } catch {
    // Fallback if composite index (discoverable + latCell) has not yet been built in Console
    locSnap = await getDocs(
      query(
        collection(db, 'rc_location_index'),
        where('discoverable', '==', true),
        limit(120),
      ),
    );
  }

  const candidates = locSnap.docs
    .map((d) => mapLocationIndex(d.data(), d.id))
    .filter(
      (loc) =>
        loc.uid !== myUid &&
        !params.blockedUids.has(loc.uid) &&
        isCellWithinRajshahiCity(loc),
    )
    .filter((loc) => {
      if (maxRadius <= 0) return true;
      return approxDistanceKmFromCells(myLocation, loc) <= maxRadius + 3;
    });

  if (candidates.length === 0) return [];

  // getPublicProfilesByIds uses individual getDoc calls enforced by server-side rules
  // (hides profileVisible=false and excludes reverse-blocked users automatically)
  const profileMap = await getPublicProfilesByIds(candidates.map((c) => c.uid));

  const results: RcNearbyResult[] = [];
  for (const loc of candidates) {
    const profile = profileMap[loc.uid];
    if (!profile || !profile.privacy.profileVisible) continue;

    // Gender filter
    if (filters.gender !== 'all' && profile.gender !== filters.gender) continue;

    // Age range filter (only exclude if profile has visible age outside range)
    if (profile.age !== null) {
      if (profile.age < filters.minAge || profile.age > filters.maxAge) continue;
    }

    // Interest filter
    if (
      filters.interest &&
      !profile.interests.includes(filters.interest)
    ) {
      continue;
    }

    // Online status filter (respects showOnlineStatus privacy)
    if (
      filters.onlineOnly &&
      !(profile.privacy.showOnlineStatus && isRecentlyActive(profile.online, profile.lastActiveAtMs))
    ) {
      continue;
    }

    // Recently joined filter
    if (filters.recentlyJoinedOnly && !isRecentlyJoined(profile.createdAtMs)) {
      continue;
    }

    const distanceKm = profile.privacy.showLocation
      ? approxDistanceKmFromCells(myLocation, loc)
      : null;

    if (
      distanceKm !== null &&
      filters.radiusKm > 0 &&
      distanceKm > filters.radiusKm
    ) {
      continue;
    }

    results.push({
      profile,
      locationSource: loc.locationSource,
      approxDistanceKm: distanceKm,
      distanceLabel: formatApproximateDistance(
        distanceKm,
        loc.locationSource,
        myLocation.locationSource,
        loc.cityArea,
      ),
    });
  }

  return results.sort((a, b) => {
    const distA = a.approxDistanceKm ?? Number.POSITIVE_INFINITY;
    const distB = b.approxDistanceKm ?? Number.POSITIVE_INFINITY;
    if (Math.abs(distA - distB) > 0.5) return distA - distB;
    return b.profile.lastActiveAtMs - a.profile.lastActiveAtMs;
  });
}
