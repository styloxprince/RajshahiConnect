import { useCallback, useEffect, useState } from 'react';
import { Lock, MapPin, Phone, RefreshCw } from 'lucide-react';
import {
  searchPublicDonors,
  type PublicDonorRecord,
} from '../services/bloodService';
import { BLOOD_GROUPS, RAJSHAHI_DONOR_AREAS } from '../utils/bloodValidation';

export function BloodDonorSearchList() {
  const [bloodGroup, setBloodGroup] = useState('');
  const [area, setArea] = useState('');
  const [donors, setDonors] = useState<PublicDonorRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDonors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await searchPublicDonors({
        bloodGroup: bloodGroup || undefined,
        area: area || undefined,
      });
      setDonors(results);
    } catch {
      setError('রক্তদাতার তালিকা লোড করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  }, [bloodGroup, area]);

  useEffect(() => {
    void loadDonors();
  }, [loadDonors]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <select
          aria-label="রক্তের গ্রুপ ফিল্টার"
          value={bloodGroup}
          onChange={(e) => setBloodGroup(e.target.value)}
          className="h-[38px] rounded-lg border border-[#DFDBD5] bg-white px-2.5 text-[13.5px] text-[#18181B] focus:border-[#C90016] focus:outline-none"
        >
          <option value="">সব গ্রুপ</option>
          {BLOOD_GROUPS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          aria-label="এলাকা ফিল্টার"
          value={area}
          onChange={(e) => setArea(e.target.value)}
          className="h-[38px] rounded-lg border border-[#DFDBD5] bg-white px-2.5 text-[13.5px] text-[#18181B] focus:border-[#C90016] focus:outline-none"
        >
          <option value="">সব এলাকা</option>
          {RAJSHAHI_DONOR_AREAS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="py-8 text-center text-[13.5px] text-[#71717A]">
          রক্তদাতা খোঁজা হচ্ছে...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-[#F2CDD1] bg-[#FDF2F3] p-4 text-center">
          <p className="text-[13.5px] text-[#C90016]">{error}</p>
          <button
            type="button"
            onClick={() => void loadDonors()}
            className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#C90016]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            আবার চেষ্টা করুন
          </button>
        </div>
      ) : donors.length === 0 ? (
        <div className="rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-4 py-8 text-center text-[13.5px] text-[#52525B]">
          এই ফিল্টারে এখনো কোনো সক্রিয় রক্তদাতা পাওয়া যায়নি।
        </div>
      ) : (
        <ul className="divide-y divide-[#EFECE8] rounded-xl border border-[#E7E4DF] bg-white">
          {donors.map((donor) => (
            <li key={donor.id} className="flex items-center justify-between gap-3 px-3.5 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F3] text-[14px] font-bold text-[#C90016]">
                  {donor.bloodGroup}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-[#18181B]">
                    {donor.displayName}
                  </p>
                  <p className="flex items-center gap-1 truncate text-[12px] text-[#71717A]">
                    <MapPin className="h-3 w-3 shrink-0" />
                    {donor.area}
                    {donor.lastDonationDate && ` · শেষ দান: ${donor.lastDonationDate}`}
                  </p>
                </div>
              </div>

              {donor.publicPhoneVisible && donor.publicPhone ? (
                <a
                  href={`tel:${donor.publicPhone}`}
                  className="inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-lg bg-[#C90016] px-2.5 text-[12.5px] font-semibold whitespace-nowrap text-white tabular-nums hover:bg-[#A80012]"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {donor.publicPhone}
                </a>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 text-[11.5px] text-[#71717A]">
                  <Lock className="h-3.5 w-3.5" />
                  নম্বর গোপন
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
