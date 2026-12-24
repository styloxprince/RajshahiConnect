import {
  RAJSHAHI_CITY_BOUNDS,
  RC_AREAS,
  RC_GEO_CELL_SCALE,
  RC_ONLINE_THRESHOLD_MS,
  RC_RECENTLY_JOINED_DAYS,
  type RcAreaOption,
} from '../constants';
import type { RcLocationSource } from '../types';

export function makePairId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}_${uidB}` : `${uidB}_${uidA}`;
}

export function makeBlockId(blockerUid: string, blockedUid: string): string {
  return `${blockerUid}_${blockedUid}`;
}

export function getOtherParticipant(
  participants: readonly [string, string],
  myUid: string,
): string {
  return participants[0] === myUid ? participants[1] : participants[0];
}

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase().replace(/^@+/, '');
}

/** Round any coordinate to a ~2.2 km integer grid cell so exact GPS is never stored. */
export function toGeoCell(coord: number): number {
  return Math.round(coord * RC_GEO_CELL_SCALE);
}

export function fromGeoCell(cell: number): number {
  return cell / RC_GEO_CELL_SCALE;
}

export function isValidRajshahiArea(areaName: string): boolean {
  const clean = areaName.trim();
  if (!clean) return false;
  return RC_AREAS.some((a) => a.name === clean);
}

export function isWithinRajshahiCity(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return (
    lat >= RAJSHAHI_CITY_BOUNDS.minLat &&
    lat <= RAJSHAHI_CITY_BOUNDS.maxLat &&
    lng >= RAJSHAHI_CITY_BOUNDS.minLng &&
    lng <= RAJSHAHI_CITY_BOUNDS.maxLng
  );
}

export function isCellWithinRajshahiCity(cell: {
  latCell: number;
  lngCell: number;
}): boolean {
  const minLatCell = toGeoCell(RAJSHAHI_CITY_BOUNDS.minLat);
  const maxLatCell = toGeoCell(RAJSHAHI_CITY_BOUNDS.maxLat);
  const minLngCell = toGeoCell(RAJSHAHI_CITY_BOUNDS.minLng);
  const maxLngCell = toGeoCell(RAJSHAHI_CITY_BOUNDS.maxLng);
  return (
    Number.isInteger(cell.latCell) &&
    Number.isInteger(cell.lngCell) &&
    cell.latCell >= minLatCell &&
    cell.latCell <= maxLatCell &&
    cell.lngCell >= minLngCell &&
    cell.lngCell <= maxLngCell
  );
}

/** Returns the nearest verified Rajshahi City area ONLY when coordinates are inside Rajshahi City bounds. */
export function findNearestRajshahiArea(
  lat: number,
  lng: number,
): RcAreaOption | null {
  if (!isWithinRajshahiCity(lat, lng)) return null;
  let nearest: RcAreaOption = RC_AREAS[0];
  let bestDistSq = Number.POSITIVE_INFINITY;
  for (const area of RC_AREAS) {
    const dLat = lat - area.approxLat;
    const dLng = lng - area.approxLng;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      nearest = area;
    }
  }
  return nearest;
}

export function getAreaCentroid(areaName: string): { lat: number; lng: number } {
  const match = RC_AREAS.find((a) => a.name === areaName.trim());
  const fallback = RC_AREAS[0];
  return {
    lat: match?.approxLat ?? fallback.approxLat,
    lng: match?.approxLng ?? fallback.approxLng,
  };
}

/** Great-circle Haversine distance in km between two grid-cell centroids. */
export function approxDistanceKmFromCells(
  cellA: { latCell: number; lngCell: number },
  cellB: { latCell: number; lngCell: number },
): number {
  const lat1 = fromGeoCell(cellA.latCell);
  const lng1 = fromGeoCell(cellA.lngCell);
  const lat2 = fromGeoCell(cellB.latCell);
  const lng2 = fromGeoCell(cellB.lngCell);
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const a =
    sinLat * sinLat +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      sinLng *
      sinLng;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/** Human-friendly approximate distance — never claims exact distance when only area centroid is used. */
export function formatApproximateDistance(
  distanceKm: number | null,
  otherSource: RcLocationSource,
  mySource: RcLocationSource,
  otherArea: string,
): string {
  if (distanceKm === null) return otherArea || 'অবস্থান গোপন';
  if (otherSource !== 'gps_approx' || mySource !== 'gps_approx') {
    return `${otherArea} (আনুমানিক এলাকা)`;
  }
  if (distanceKm < 3) return '~৩ কিমির মধ্যে';
  const rounded = Math.max(3, Math.round(distanceKm));
  return `প্রায় ${rounded} কিমি দূরে`;
}

export function calculateAgeFromDob(dob: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const [y, m, d] = dob.split('-').map(Number);
  const now = new Date();
  let age = now.getFullYear() - y;
  const monthDiff = now.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < d)) {
    age -= 1;
  }
  if (!Number.isFinite(age) || age < 13 || age > 120) return null;
  return age;
}

export function isRecentlyActive(online: boolean, lastActiveAtMs: number): boolean {
  if (!online) return false;
  if (!lastActiveAtMs) return false;
  return Date.now() - lastActiveAtMs <= RC_ONLINE_THRESHOLD_MS;
}

export function isRecentlyJoined(createdAtMs: number): boolean {
  if (!createdAtMs) return false;
  return Date.now() - createdAtMs <= RC_RECENTLY_JOINED_DAYS * 24 * 60 * 60 * 1000;
}

export function formatRelativeTimeBn(timestampMs: number): string {
  if (!timestampMs) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return 'এইমাত্র';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} মি. আগে`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ঘ. আগে`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} দিন আগে`;
  return new Date(timestampMs).toLocaleDateString('bn-BD', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatChatClock(timestampMs: number): string {
  if (!timestampMs) return '';
  return new Date(timestampMs).toLocaleTimeString('bn-BD', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function safeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function safePhotoUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^rc-avatar:(male|female)-[1-4]$/.test(trimmed)) {
    return trimmed;
  }
  return safeImageUrl(trimmed);
}

export function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return 'RC';
  const parts = clean.split(/\s+/).slice(0, 2);
  return parts.map((p) => Array.from(p)[0] || '').join('').toUpperCase();
}
