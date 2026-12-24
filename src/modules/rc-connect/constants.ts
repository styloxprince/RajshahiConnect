import type { RcGender, RcPrivacySettings } from './types';

export const RC_BRAND = {
  name: 'RC Connect',
  taglineBn: 'অচেনা থেকে আপন।',
  subtitleEn: 'Meet People. Share Moments. Build Connections.',
} as const;

export const RC_DEFAULT_PRIVACY: RcPrivacySettings = {
  profileVisible: true,
  showAge: true,
  showLocation: true,
  showOnlineStatus: true,
  showLastActive: true,
  allowRequests: true,
};

export interface RcAreaOption {
  name: string;
  city: string;
  /** Search keywords for Bengali & English lookup inside the searchable Area dropdown. */
  searchTerms?: string;
  /** Coarse public area centroid (NOT any user's home address or exact GPS). */
  approxLat: number;
  approxLng: number;
}

/** Geographic envelope for Rajshahi City Corporation (RCC) including Sopura BSCIC. */
export const RAJSHAHI_CITY_BOUNDS = {
  minLat: 24.333, // 24°20' N
  maxLat: 24.410, // covers north up to Sopura (24.401° N)
  minLng: 88.533, // 88°32' E
  maxLng: 88.667, // 88°40' E
} as const;

/** Verified areas strictly within Rajshahi City Corporation (no external cities, districts, or upazilas). */
export const RC_AREAS: RcAreaOption[] = [
  { name: 'সাহেব বাজার', city: 'রাজশাহী', searchTerms: 'shaheb bazar zero point boro masjid', approxLat: 24.365, approxLng: 88.600 },
  { name: 'লক্ষ্মীপুর', city: 'রাজশাহী', searchTerms: 'laxmipur lakshmipur medical rmc', approxLat: 24.377, approxLng: 88.582 },
  { name: 'বোয়ালিয়া', city: 'রাজশাহী', searchTerms: 'boalia', approxLat: 24.368, approxLng: 88.600 },
  { name: 'তালাইমারী', city: 'রাজশাহী', searchTerms: 'talaimari ruet', approxLat: 24.362, approxLng: 88.627 },
  { name: 'কাজলা', city: 'রাজশাহী', searchTerms: 'kazla ru university', approxLat: 24.364, approxLng: 88.633 },
  { name: 'মতিহার', city: 'রাজশাহী', searchTerms: 'motihar ru rajshahi university', approxLat: 24.363, approxLng: 88.630 },
  { name: 'উপশহর', city: 'রাজশাহী', searchTerms: 'uposhohor upashahar uposhahar', approxLat: 24.380, approxLng: 88.599 },
  { name: 'পদ্মা আবাসিক', city: 'রাজশাহী', searchTerms: 'padma residential area', approxLat: 24.378, approxLng: 88.623 },
  { name: 'রাজপাড়া', city: 'রাজশাহী', searchTerms: 'rajpara', approxLat: 24.370, approxLng: 88.575 },
  { name: 'শিরোইল', city: 'রাজশাহী', searchTerms: 'shiroil seroil bus terminal', approxLat: 24.370, approxLng: 88.611 },
  { name: 'সপুরা', city: 'রাজশাহী', searchTerms: 'sopura bscic silk', approxLat: 24.401, approxLng: 88.638 },
  { name: 'কাদিরগঞ্জ', city: 'রাজশাহী', searchTerms: 'kadirganj', approxLat: 24.372, approxLng: 88.600 },
  { name: 'ঘোড়ামারা', city: 'রাজশাহী', searchTerms: 'ghoramara', approxLat: 24.366, approxLng: 88.605 },
  { name: 'কাজীহাটা', city: 'রাজশাহী', searchTerms: 'kazihata', approxLat: 24.369, approxLng: 88.576 },
  { name: 'ভদ্রা', city: 'রাজশাহী', searchTerms: 'bhadra vodra', approxLat: 24.383, approxLng: 88.617 },
  { name: 'রানী বাজার', city: 'রাজশাহী', searchTerms: 'rani bazar ranibazar', approxLat: 24.367, approxLng: 88.602 },
  { name: 'হেতেমখাঁ', city: 'রাজশাহী', searchTerms: 'hatemkhan', approxLat: 24.368, approxLng: 88.599 },
  { name: 'কাশিয়াডাঙ্গা', city: 'রাজশাহী', searchTerms: 'kashiadanga kashiyadanga', approxLat: 24.381, approxLng: 88.553 },
  { name: 'বিনোদপুর', city: 'রাজশাহী', searchTerms: 'binodpur', approxLat: 24.368, approxLng: 88.635 },
  { name: 'তেরখাদিয়া', city: 'রাজশাহী', searchTerms: 'terokhadia stadium', approxLat: 24.385, approxLng: 88.591 },
];

export const RC_GENDER_OPTIONS: { value: RcGender; label: string }[] = [
  { value: 'male', label: 'পুরুষ' },
  { value: 'female', label: 'নারী' },
];

export const RC_INTEREST_OPTIONS = [
  'ভ্রমণ',
  'বই পড়া',
  'ফটোগ্রাফি',
  'সংগীত',
  'সিনেমা',
  'প্রযুক্তি',
  'খেলাধুলা',
  'রান্না',
  'শিল্প ও নকশা',
  'উদ্যোক্তা',
  'কফি ও আড্ডা',
  'ফিটনেস',
  'প্রকৃতি',
  'স্বেচ্ছাসেবা',
  'লেখালেখি',
  'গেমিং',
] as const;

export const RC_RADIUS_OPTIONS = [2, 5, 10, 15, 25] as const;

export const RC_QUICK_EMOJIS = [
  '😊', '👋', '❤️', '🙏', '😄', '👍', '🎉', '✨',
  '🤝', '☕', '🌟', '🔥', '😂', '🥰', '👌', '🌸',
] as const;

export const RC_REPORT_CATEGORIES: { value: string; label: string }[] = [
  { value: 'spam', label: 'স্প্যাম বা প্রতারণা' },
  { value: 'harassment', label: 'হয়রানি বা অশালীন আচরণ' },
  { value: 'fake_profile', label: 'ভুয়া প্রোফাইল' },
  { value: 'inappropriate', label: 'অনুপযুক্ত কনটেন্ট' },
  { value: 'other', label: 'অন্যান্য' },
];

/** Grid resolution: 0.02° ≈ 2.2 km cells — exact GPS is never stored in rc_location_index. */
export const RC_GEO_CELL_SCALE = 50;
export const RC_RECENTLY_JOINED_DAYS = 14;
export const RC_ONLINE_THRESHOLD_MS = 5 * 60 * 1000;
