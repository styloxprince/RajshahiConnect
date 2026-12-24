import type { Timestamp } from 'firebase/firestore';

export type RcGender = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export type RcLocationSource = 'gps_approx' | 'area_centroid';

export type RcRequestStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';

export type RcMessageType = 'text' | 'image' | 'voice' | 'game';

export type RcMessageStatus = 'sent' | 'delivered' | 'read';

export type RcReportCategory =
  | 'spam'
  | 'harassment'
  | 'fake_profile'
  | 'inappropriate'
  | 'other';

export interface RcPrivacySettings {
  profileVisible: boolean;
  showAge: boolean;
  showLocation: boolean;
  showOnlineStatus: boolean;
  showLastActive: boolean;
  allowRequests: boolean;
}

export interface RcPublicProfile {
  uid: string;
  username: string;
  displayName: string;
  photoUrl: string;
  coverUrl: string;
  gender: RcGender;
  age: number | null;
  cityArea: string;
  about: string;
  interests: string[];
  education: string;
  profession: string;
  languages: string[];
  gallery: string[];
  privacy: RcPrivacySettings;
  online: boolean;
  lastActiveAtMs: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface RcPrivateProfile {
  uid: string;
  dateOfBirth: string;
  email: string;
  phone: string;
  homeAddress: string;
  cityArea?: string;
  locationSource: RcLocationSource;
  gpsSaved: boolean;
  updatedAtMs: number;
}

export interface RcLocationIndex {
  uid: string;
  cityArea: string;
  locationSource: RcLocationSource;
  latCell: number;
  lngCell: number;
  discoverable: boolean;
  updatedAtMs: number;
}

export interface RcNearbyResult {
  profile: RcPublicProfile;
  locationSource: RcLocationSource;
  approxDistanceKm: number | null;
  distanceLabel: string;
}

export interface RcConnectionRequest {
  id: string;
  fromUid: string;
  toUid: string;
  status: RcRequestStatus;
  note: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface RcConnection {
  id: string;
  participants: [string, string];
  acceptedBy: string;
  createdAtMs: number;
}

export interface RcConversation {
  id: string;
  participants: [string, string];
  active: boolean;
  lastMessageId?: string;
  lastMessageText: string;
  lastMessageSenderId: string;
  lastMessageAtMs: number;
  unreadCount: Record<string, number>;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface RcMessage {
  id: string;
  senderId: string;
  type: RcMessageType;
  text: string;
  status: RcMessageStatus;
  reactions: Record<string, string>;
  mediaUrl?: string;
  createdAtMs: number;
}

export interface RcNotification {
  id: string;
  recipientUid: string;
  actorUid: string;
  type: 'connection_request' | 'connection_accepted' | 'message';
  refId: string;
  text: string;
  read: boolean;
  createdAtMs: number;
}

export interface RcBlockRecord {
  id: string;
  blockerUid: string;
  blockedUid: string;
  createdAtMs: number;
}

export interface RcProfileFormInput {
  displayName: string;
  username: string;
  dateOfBirth: string;
  gender: RcGender;
  cityArea: string;
  photoUrl: string;
  coverUrl: string;
  gallery: string[];
  phone: string;
  privacy: RcPrivacySettings;
}

export interface RcNearbyFilters {
  radiusKm: number;
  minAge: number;
  maxAge: number;
  gender: RcGender | 'all';
  interest: string;
  onlineOnly: boolean;
  recentlyJoinedOnly: boolean;
}

export function tsToMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  return 0;
}
