import { useCallback, useEffect, useState } from 'react';
import { Calendar, Lock, MapPin, RefreshCw } from 'lucide-react';
import {
  listPublicBloodRequests,
  type PublicBloodRequestRecord,
} from '../services/bloodService';
import { BLOOD_GROUPS } from '../utils/bloodValidation';

export function BloodRequestsList() {
  const [bloodGroup, setBloodGroup] = useState('');
  const [requests, setRequests] = useState<PublicBloodRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await listPublicBloodRequests({
        bloodGroup: bloodGroup || undefined,
      });
      setRequests(results);
    } catch {
      setError('রক্তের অনুরোধগুলো লোড করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  }, [bloodGroup]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <select
          aria-label="রক্তের গ্রুপ ফিল্টার"
          value={bloodGroup}
          onChange={(e) => setBloodGroup(e.target.value)}
          className="h-[38px] flex-1 rounded-lg border border-[#DFDBD5] bg-white px-2.5 text-[13.5px] text-[#18181B] focus:border-[#C90016] focus:outline-none"
        >
          <option value="">সব গ্রুপের অনুরোধ</option>
          {BLOOD_GROUPS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => void loadRequests()}
          className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-[#DFDBD5] bg-white text-[#52525B] hover:bg-[#FAF9F7]"
          aria-label="রিফ্রেশ করুন"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {loading ? (
        <div className="py-8 text-center text-[13.5px] text-[#71717A]">
          অনুরোধ লোড হচ্ছে...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-[#F2CDD1] bg-[#FDF2F3] p-4 text-center text-[13.5px] text-[#C90016]">
          {error}
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-4 py-8 text-center text-[13.5px] text-[#52525B]">
          এখনো কোনো সক্রিয় রক্তের অনুরোধ নেই।
        </div>
      ) : (
        <ul className="space-y-2.5">
          {requests.map((req) => (
            <li
              key={req.id}
              className={`rounded-xl border p-3.5 ${
                req.isEmergency && req.status === 'active'
                  ? 'border-[#C90016] bg-[#FDF2F3]/70'
                  : 'border-[#E7E4DF] bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[14px] font-bold ${
                      req.isEmergency && req.status === 'active'
                        ? 'bg-[#C90016] text-white'
                        : 'bg-[#FDF2F3] text-[#C90016]'
                    }`}
                  >
                    {req.bloodGroup}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-[12px]">
                      {req.isEmergency && req.status === 'active' && (
                        <span className="font-bold text-[#C90016]">জরুরি</span>
                      )}
                      <span
                        className={`font-medium ${
                          req.status === 'fulfilled' ? 'text-[#15803D]' : 'text-[#52525B]'
                        }`}
                      >
                        {req.status === 'fulfilled' ? 'সম্পন্ন' : 'সক্রিয়'}
                      </span>
                      <span aria-hidden="true" className="text-[#D4D0CA]">·</span>
                      <span className="tabular-nums text-[#52525B]">{req.bags} ব্যাগ</span>
                    </div>
                    <p className="mt-0.5 truncate text-[14.5px] font-semibold text-[#18181B]">
                      {req.patientName}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[12.5px] text-[#52525B]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                      {req.hospitalLocation}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between border-t border-[#EFECE8] pt-2 text-[12px] text-[#71717A]">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="h-3.5 w-3.5" />
                  {req.requiredDate}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3 w-3" />
                  নম্বর মডারেটর দ্বারা সংরক্ষিত
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
