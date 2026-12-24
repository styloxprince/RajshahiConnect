import { useCallback, useEffect, useState } from 'react';
import {
  Compass,
  LocateFixed,
  MapPin,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import {
  RC_GENDER_OPTIONS,
  RC_INTEREST_OPTIONS,
  RC_RADIUS_OPTIONS,
} from '../constants';
import { RcAreaSelect } from '../components/RcAreaSelect';
import { RcProfileCard, type RcCardRelation } from '../components/RcProfileCard';
import { RcReportModal } from '../components/RcReportModal';
import {
  acceptConnectionRequest,
  cancelSentRequest,
  listMyConnections,
  listReceivedRequests,
  listSentRequests,
  sendConnectionRequest,
} from '../services/rcConnectionService';
import { discoverNearbyProfiles } from '../services/rcNearbyService';
import {
  getMyLocationIndex,
  updateMyLocation,
} from '../services/rcProfileService';
import { blockUser, listMyBlocks } from '../services/rcSafetyService';
import type {
  RcConnectionRequest,
  RcLocationIndex,
  RcNearbyFilters,
  RcNearbyResult,
  RcPublicProfile,
} from '../types';
import {
  findNearestRajshahiArea,
  getAreaCentroid,
  getOtherParticipant,
  isValidRajshahiArea,
  isWithinRajshahiCity,
  makePairId,
  toGeoCell,
} from '../utils/rcHelpers';

interface RcNearbyPageProps {
  profile: RcPublicProfile;
  onProfileUpdated: (profile: RcPublicProfile) => void;
  onPendingCountChange: (count: number) => void;
}

const DEFAULT_FILTERS: RcNearbyFilters = {
  radiusKm: 25,
  minAge: 16,
  maxAge: 70,
  gender: 'all',
  interest: '',
  onlineOnly: false,
  recentlyJoinedOnly: false,
};

export function RcNearbyPage({
  profile,
  onProfileUpdated,
  onPendingCountChange,
}: RcNearbyPageProps) {
  const { user } = useAuth();
  const myUid = user?.uid || '';
  const navigate = useNavigate();

  const [myLocation, setMyLocation] = useState<RcLocationIndex | null>(null);
  const [filters, setFilters] = useState<RcNearbyFilters>(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [results, setResults] = useState<RcNearbyResult[]>([]);
  const [sentMap, setSentMap] = useState<Record<string, RcConnectionRequest>>({});
  const [receivedMap, setReceivedMap] = useState<Record<string, RcConnectionRequest>>({});
  const [connectedSet, setConnectedSet] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [areaUpdating, setAreaUpdating] = useState(false);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [reportTarget, setReportTarget] = useState<{ uid: string; name: string } | null>(null);

  const loadDiscovery = useCallback(
    async (locOverride?: RcLocationIndex, filtersOverride?: RcNearbyFilters) => {
      if (!myUid) return;
      setLoading(true);
      setNotice(null);
      try {
        const hasValidProfileArea = isValidRajshahiArea(profile.cityArea);
        const fallbackArea = hasValidProfileArea ? profile.cityArea : '';
        const fallbackCentroid = getAreaCentroid(fallbackArea || 'সাহেব বাজার');
        const activeLoc =
          locOverride ||
          (await getMyLocationIndex()) || {
            uid: myUid,
            cityArea: profile.privacy.showLocation ? fallbackArea : '',
            locationSource: 'area_centroid' as const,
            latCell: hasValidProfileArea ? toGeoCell(fallbackCentroid.lat) : 0,
            lngCell: hasValidProfileArea ? toGeoCell(fallbackCentroid.lng) : 0,
            discoverable:
              hasValidProfileArea &&
              profile.privacy.profileVisible &&
              profile.privacy.showLocation,
            updatedAtMs: Date.now(),
          };
        setMyLocation(activeLoc);

        const [blocks, received, sent, connections] = await Promise.all([
          listMyBlocks(),
          listReceivedRequests(),
          listSentRequests(),
          listMyConnections(),
        ]);

        const blockedUids = new Set(blocks.map((b) => b.blockedUid));
        const rMap: Record<string, RcConnectionRequest> = {};
        received.forEach((r) => {
          rMap[r.fromUid] = r;
        });
        const sMap: Record<string, RcConnectionRequest> = {};
        sent.forEach((r) => {
          sMap[r.toUid] = r;
        });
        const cSet = new Set(
          connections.map((c) => getOtherParticipant(c.participants, myUid)),
        );

        setReceivedMap(rMap);
        setSentMap(sMap);
        setConnectedSet(cSet);
        onPendingCountChange(received.length);

        const list = await discoverNearbyProfiles({
          myLocation: activeLoc,
          filters: filtersOverride || filters,
          blockedUids,
        });
        setResults(list);
      } catch {
        setNotice({
          type: 'err',
          text: 'Nearby তালিকা লোড করা যায়নি। আবার চেষ্টা করুন।',
        });
      } finally {
        setLoading(false);
      }
    },
    [myUid, profile, filters, onPendingCountChange],
  );

  useEffect(() => {
    void loadDiscovery();
  }, [myUid]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setNotice({
        type: 'err',
        text: 'এই ব্রাউজারে লোকেশন সুবিধা নেই। অনুগ্রহ করে এলাকা নির্বাচন করুন।',
      });
      return;
    }
    setGpsLoading(true);
    setNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void (async () => {
          try {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            if (!isWithinRajshahiCity(lat, lng)) {
              setNotice({
                type: 'err',
                text: 'আপনার বর্তমান অবস্থান রাজশাহী শহরের সীমার বাইরে। কোনো এলাকা পরিবর্তন করা হয়নি—অনুগ্রহ করে তালিকা থেকে রাজশাহী শহরের একটি এলাকা নির্বাচন করুন।',
              });
              return;
            }
            const currentArea = myLocation?.cityArea || profile.cityArea;
            const safeArea = isValidRajshahiArea(currentArea)
              ? currentArea
              : findNearestRajshahiArea(lat, lng)?.name || '';
            if (!safeArea) {
              setNotice({
                type: 'err',
                text: 'রাজশাহী শহরের তালিকাভুক্ত একটি এলাকা নির্বাচন করুন।',
              });
              return;
            }
            const updatedLoc = await updateMyLocation({
              cityArea: safeArea,
              locationSource: 'gps_approx',
              coords: { lat, lng },
              discoverable: profile.privacy.profileVisible && profile.privacy.showLocation,
              showLocation: profile.privacy.showLocation,
            });
            setMyLocation(updatedLoc);
            setNotice({
              type: 'ok',
              text: 'রাজশাহী শহরের আনুমানিক GPS এলাকা আপডেট হয়েছে। আপনার সঠিক অবস্থান কখনো প্রকাশ করা হয় না।',
            });
            await loadDiscovery(updatedLoc);
          } catch {
            setNotice({ type: 'err', text: 'লোকেশন আপডেট করা যায়নি।' });
          } finally {
            setGpsLoading(false);
          }
        })();
      },
      () => {
        setGpsLoading(false);
        setNotice({
          type: 'err',
          text: 'GPS অনুমতি পাওয়া যায়নি। ম্যানুয়ালি এলাকা নির্বাচন করে খুঁজুন।',
        });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  const handleAreaChange = async (newArea: string) => {
    if (!isValidRajshahiArea(newArea)) {
      setNotice({
        type: 'err',
        text: 'রাজশাহী শহরের তালিকাভুক্ত একটি এলাকা নির্বাচন করুন।',
      });
      return;
    }
    setAreaUpdating(true);
    setNotice(null);
    try {
      const updatedLoc = await updateMyLocation({
        cityArea: newArea,
        locationSource: 'area_centroid',
        discoverable: profile.privacy.profileVisible && profile.privacy.showLocation,
        showLocation: profile.privacy.showLocation,
      });
      setMyLocation(updatedLoc);
      onProfileUpdated({
        ...profile,
        cityArea: profile.privacy.showLocation ? newArea : '',
      });
      setNotice({
        type: 'ok',
        text: `${newArea} (আনুমানিক এলাকা) অনুযায়ী তালিকা আপডেট করা হয়েছে।`,
      });
      await loadDiscovery(updatedLoc);
    } catch {
      setNotice({ type: 'err', text: 'এলাকা পরিবর্তন করা যায়নি।' });
    } finally {
      setAreaUpdating(false);
    }
  };

  const getRelation = (targetUid: string): RcCardRelation => {
    if (connectedSet.has(targetUid)) return 'connected';
    if (receivedMap[targetUid]) return 'received';
    if (sentMap[targetUid]) return 'sent';
    return 'none';
  };

  const handleConnect = async (target: RcPublicProfile) => {
    setBusyUid(target.uid);
    setNotice(null);
    try {
      await sendConnectionRequest(target.uid);
      setNotice({
        type: 'ok',
        text: `${target.displayName}-কে কানেকশন অনুরোধ পাঠানো হয়েছে।`,
      });
      await loadDiscovery();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'অনুরোধ পাঠানো যায়নি।',
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handleAccept = async (targetUid: string) => {
    const req = receivedMap[targetUid];
    if (!req) return;
    setBusyUid(targetUid);
    setNotice(null);
    try {
      const pairId = await acceptConnectionRequest(req);
      navigate(`/connect/chats/${pairId}`);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'অনুরোধ গ্রহণ করা যায়নি।',
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handleCancel = async (targetUid: string) => {
    const req = sentMap[targetUid];
    if (!req) return;
    setBusyUid(targetUid);
    setNotice(null);
    try {
      await cancelSentRequest(req);
      setSentMap((prev) => {
        const next = { ...prev };
        delete next[targetUid];
        return next;
      });
      setNotice({ type: 'ok', text: 'অনুরোধ বাতিল করা হয়েছে।' });
    } catch {
      setNotice({ type: 'err', text: 'অনুরোধ বাতিল করা যায়নি।' });
    } finally {
      setBusyUid(null);
    }
  };

  const handleBlock = async (target: RcPublicProfile) => {
    setBusyUid(target.uid);
    setNotice(null);
    try {
      await blockUser(target.uid);
      setResults((prev) => prev.filter((item) => item.profile.uid !== target.uid));
      setNotice({ type: 'ok', text: `${target.displayName}-কে ব্লক করা হয়েছে।` });
    } catch {
      setNotice({ type: 'err', text: 'ব্লক করা যায়নি।' });
    } finally {
      setBusyUid(null);
    }
  };

  const applyFilters = () => {
    setFiltersOpen(false);
    void loadDiscovery(myLocation || undefined, filters);
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    void loadDiscovery(myLocation || undefined, DEFAULT_FILTERS);
  };

  const activeFilterCount =
    (filters.radiusKm !== DEFAULT_FILTERS.radiusKm ? 1 : 0) +
    (filters.minAge !== DEFAULT_FILTERS.minAge || filters.maxAge !== DEFAULT_FILTERS.maxAge ? 1 : 0) +
    (filters.gender !== 'all' ? 1 : 0) +
    (filters.interest ? 1 : 0) +
    (filters.onlineOnly ? 1 : 0) +
    (filters.recentlyJoinedOnly ? 1 : 0);

  return (
    <div className="space-y-5">
      {/* Header + Location Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#18181B] sm:text-[26px]">
            Nearby
          </h1>
          <p className="mt-0.5 text-[14px] text-[#52525B]">
            আপনার আশেপাশের মানুষ খুঁজুন। সঠিক GPS অবস্থান কখনো সংরক্ষণ বা দেখানো হয় না।
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className={`inline-flex h-[40px] items-center gap-1.5 rounded-xl border px-3.5 text-[13.5px] font-semibold transition-colors ${
              filtersOpen || activeFilterCount > 0
                ? 'border-[#C90016] bg-[#FDF2F3] text-[#C90016]'
                : 'border-[#DFDBD5] bg-white text-[#18181B] hover:bg-[#FAF9F7]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            ফিল্টার
            {activeFilterCount > 0 && (
              <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#C90016] px-1 text-[10.5px] font-bold text-white tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => void loadDiscovery()}
            className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-xl border border-[#DFDBD5] bg-white text-[#52525B] hover:text-[#18181B]"
            aria-label="তালিকা রিফ্রেশ করুন"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Location bar */}
      <section className="rounded-2xl border border-[#E7E4DF] bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F3] text-[#C90016]">
              <MapPin className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold text-[#18181B]">
                {profile.privacy.showLocation
                  ? myLocation?.cityArea || profile.cityArea
                  : 'এলাকা গোপন রাখা আছে'}
              </p>
              <p className="text-[12px] text-[#71717A]">
                {myLocation?.locationSource === 'gps_approx'
                  ? 'আনুমানিক GPS গ্রিড (~২.২ কিমি)'
                  : 'ম্যানুয়াল এলাকা (আনুমানিক কেন্দ্র)'}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <RcAreaSelect
              compact
              ariaLabel="এলাকা নির্বাচন করুন"
              disabled={areaUpdating}
              value={myLocation?.cityArea || profile.cityArea}
              onChange={(areaName) => void handleAreaChange(areaName)}
              className="sm:w-[210px]"
            />
            <button
              type="button"
              disabled={gpsLoading}
              onClick={handleUseGps}
              className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#DFDBD5] bg-white px-3.5 text-[13px] font-semibold text-[#18181B] hover:border-[#C90016] hover:text-[#C90016] disabled:opacity-60"
            >
              <LocateFixed className="h-4 w-4" />
              {gpsLoading ? 'নিচ্ছে...' : 'ঐচ্ছিক GPS'}
            </button>
          </div>
        </div>
      </section>

      {/* Collapsible Filter Panel */}
      {filtersOpen && (
        <section className="rounded-2xl border border-[#E7E4DF] bg-white p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[#18181B]">
                দূরত্বের পরিসীমা (আনুমানিক)
              </label>
              <select
                value={filters.radiusKm}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, radiusKm: Number(e.target.value) }))
                }
                className="h-[40px] w-full rounded-lg border border-[#DFDBD5] bg-white px-3 text-[13.5px] focus:border-[#C90016] focus:outline-none"
              >
                {RC_RADIUS_OPTIONS.map((km) => (
                  <option key={km} value={km}>
                    {km} কিমির মধ্যে
                  </option>
                ))}
                <option value={0}>সব দূরত্ব</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[#18181B]">
                লিঙ্গ
              </label>
              <select
                value={filters.gender}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    gender: e.target.value as RcNearbyFilters['gender'],
                  }))
                }
                className="h-[40px] w-full rounded-lg border border-[#DFDBD5] bg-white px-3 text-[13.5px] focus:border-[#C90016] focus:outline-none"
              >
                <option value="all">সকল</option>
                {RC_GENDER_OPTIONS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[#18181B]">
                আগ্রহ
              </label>
              <select
                value={filters.interest}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, interest: e.target.value }))
                }
                className="h-[40px] w-full rounded-lg border border-[#DFDBD5] bg-white px-3 text-[13.5px] focus:border-[#C90016] focus:outline-none"
              >
                <option value="">যেকোনো আগ্রহ</option>
                {RC_INTEREST_OPTIONS.map((interest) => (
                  <option key={interest} value={interest}>
                    {interest}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[12.5px] font-semibold text-[#18181B]">
                  সর্বনিম্ন বয়স
                </label>
                <input
                  type="number"
                  min={16}
                  max={99}
                  value={filters.minAge}
                  onChange={(e) =>
                    setFilters((f) => ({
                      ...f,
                      minAge: Math.max(16, Number(e.target.value) || 16),
                    }))
                  }
                  className="h-[40px] w-full rounded-lg border border-[#DFDBD5] px-3 text-[13.5px] focus:border-[#C90016] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12.5px] font-semibold text-[#18181B]">
                  সর্বোচ্চ বয়স
                </label>
                <input
                  type="number"
                  min={16}
                  max={100}
                  value={filters.maxAge}
                  onChange={(e) =>
                    setFilters((f) => ({
                      ...f,
                      maxAge: Math.min(100, Number(e.target.value) || 70),
                    }))
                  }
                  className="h-[40px] w-full rounded-lg border border-[#DFDBD5] px-3 text-[13.5px] focus:border-[#C90016] focus:outline-none"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 self-end rounded-lg border border-[#EFECE8] bg-[#FAF9F7] px-3 py-2.5 text-[13.5px] text-[#18181B]">
              <input
                type="checkbox"
                checked={filters.onlineOnly}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, onlineOnly: e.target.checked }))
                }
                className="h-4 w-4 accent-[#C90016]"
              />
              শুধু অনলাইন সদস্য
            </label>

            <label className="flex items-center gap-2.5 self-end rounded-lg border border-[#EFECE8] bg-[#FAF9F7] px-3 py-2.5 text-[13.5px] text-[#18181B]">
              <input
                type="checkbox"
                checked={filters.recentlyJoinedOnly}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    recentlyJoinedOnly: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#C90016]"
              />
              সাম্প্রতিক যোগদানকৃত
            </label>
          </div>

          <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#EFECE8] pt-3">
            <button
              type="button"
              onClick={resetFilters}
              className="h-[38px] rounded-lg border border-[#DFDBD5] px-4 text-[13px] font-semibold text-[#18181B] hover:bg-[#FAF9F7]"
            >
              রিসেট
            </button>
            <button
              type="button"
              onClick={applyFilters}
              className="h-[38px] rounded-lg bg-[#C90016] px-5 text-[13px] font-semibold text-white hover:bg-[#A80012]"
            >
              প্রয়োগ করুন
            </button>
          </div>
        </section>
      )}

      {notice && (
        <div
          role={notice.type === 'err' ? 'alert' : 'status'}
          className={`rounded-xl px-4 py-2.5 text-[13.5px] font-medium ${
            notice.type === 'err'
              ? 'border border-[#F0D5D8] bg-[#FDF2F3] text-[#C90016]'
              : 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {!profile.privacy.profileVisible && (
        <p className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-[13px] text-[#92400E]">
          আপনার প্রোফাইল বর্তমানে ডিসকভারি থেকে লুকানো আছে। অন্যরা আপনাকে Nearby তালিকায় দেখবে না।
        </p>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-[220px] animate-pulse rounded-2xl border border-[#E7E4DF] bg-white"
            />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E4DF] bg-white p-10 text-center">
          <Compass className="mx-auto h-8 w-8 text-[#C90016]" strokeWidth={1.6} />
          <h2 className="mt-3 text-[17px] font-bold text-[#18181B]">
            এই ফিল্টারে এখনো কোনো সদস্য পাওয়া যায়নি
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-[13.5px] leading-[1.6] text-[#52525B]">
            দূরত্বের পরিসীমা বাড়িয়ে অথবা ফিল্টার রিসেট করে আবার চেষ্টা করুন। RC Connect-এ শুধু প্রকৃত নিবন্ধিত সদস্যদের প্রোফাইল দেখানো হয়।
          </p>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex h-[40px] items-center justify-center rounded-xl border border-[#DFDBD5] bg-white px-5 text-[13.5px] font-semibold text-[#18181B] hover:border-[#C90016] hover:text-[#C90016]"
            >
              সব ফিল্টার রিসেট করুন
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((item) => {
            const target = item.profile;
            const relation = getRelation(target.uid);
            return (
              <RcProfileCard
                key={target.uid}
                profile={target}
                distanceLabel={item.distanceLabel}
                relation={relation}
                busy={busyUid === target.uid}
                onConnect={() => void handleConnect(target)}
                onAccept={() => void handleAccept(target.uid)}
                onCancel={() => void handleCancel(target.uid)}
                onOpenChat={() => navigate(`/connect/chats/${makePairId(myUid, target.uid)}`)}
                onBlock={() => void handleBlock(target)}
                onReport={() => setReportTarget({ uid: target.uid, name: target.displayName })}
              />
            );
          })}
        </div>
      )}

      {reportTarget && (
        <RcReportModal
          open={Boolean(reportTarget)}
          targetUid={reportTarget.uid}
          targetName={reportTarget.name}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
}
