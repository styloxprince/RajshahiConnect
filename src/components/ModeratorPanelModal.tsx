import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteBloodRequest,
  deleteDonor,
  grantUserRole,
  listAllDonorsForModerator,
  listAllRequestsForModerator,
  listUserRoles,
  revokeUserRole,
  setBloodRequestStatus,
  setDonorStatus,
  toggleBloodRequestEmergency,
  type ModeratorBloodRequestRecord,
  type ModeratorDonorRecord,
  type UserRoleRecord,
} from '../services/bloodService';

interface ModeratorPanelModalProps {
  open: boolean;
  onClose: () => void;
}

type ModTab = 'donors' | 'requests' | 'roles';

export function ModeratorPanelModal({ open, onClose }: ModeratorPanelModalProps) {
  const { isAdmin, isModerator } = useAuth();
  const [tab, setTab] = useState<ModTab>('donors');
  const [donors, setDonors] = useState<ModeratorDonorRecord[]>([]);
  const [requests, setRequests] = useState<ModeratorBloodRequestRecord[]>([]);
  const [roles, setRoles] = useState<UserRoleRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newModUid, setNewModUid] = useState('');
  const [newModEmail, setNewModEmail] = useState('');
  const [newModName, setNewModName] = useState('');
  const [newModRole, setNewModRole] = useState<'moderator' | 'admin'>('moderator');

  const refresh = useCallback(async () => {
    if (!isModerator) return;
    setLoading(true);
    setError(null);
    try {
      const [dRows, rRows] = await Promise.all([
        listAllDonorsForModerator(),
        listAllRequestsForModerator(),
      ]);
      setDonors(dRows);
      setRequests(rRows);
      if (isAdmin) {
        const roleRows = await listUserRoles();
        setRoles(roleRows);
      }
    } catch {
      setError('মডারেটর ডেটা লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [isModerator, isAdmin]);

  useEffect(() => {
    if (open && isModerator) {
      void refresh();
    }
  }, [open, isModerator, refresh]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !isModerator) return null;

  const handleGrantRole = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newModUid.trim() || !newModEmail.trim()) return;
    setError(null);
    try {
      await grantUserRole({
        uid: newModUid,
        email: newModEmail,
        displayName: newModName,
        role: newModRole,
      });
      setNewModUid('');
      setNewModEmail('');
      setNewModName('');
      await refresh();
    } catch {
      setError('ভূমিকা যোগ করা যায়নি। UID ও ইমেইল যাচাই করুন।');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px] md:items-center md:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mod-panel-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white md:max-w-3xl md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 border-b border-[#EFECE8] px-4 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDF2F3] text-[#C90016]">
                <Shield className="h-4 w-4" strokeWidth={2} />
              </span>
              <h2 id="mod-panel-title" className="text-[17px] font-bold text-[#18181B]">
                মডারেটর প্যানেল
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#F4F2EF]"
              aria-label="বন্ধ করুন"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-2.5 flex gap-1 rounded-lg bg-[#F4F2EF] p-0.5">
            <button
              type="button"
              onClick={() => setTab('donors')}
              className={`h-[34px] flex-1 rounded-md text-[13px] font-semibold ${
                tab === 'donors' ? 'bg-white text-[#C90016]' : 'text-[#52525B]'
              }`}
            >
              রক্তদাতা ({donors.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('requests')}
              className={`h-[34px] flex-1 rounded-md text-[13px] font-semibold ${
                tab === 'requests' ? 'bg-white text-[#C90016]' : 'text-[#52525B]'
              }`}
            >
              অনুরোধ ({requests.length})
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setTab('roles')}
                className={`h-[34px] flex-1 rounded-md text-[13px] font-semibold ${
                  tab === 'roles' ? 'bg-white text-[#C90016]' : 'text-[#52525B]'
                }`}
              >
                মডারেটর ({roles.length})
              </button>
            )}
          </div>
        </div>

        <div className="overflow-y-auto px-4 py-4 sm:px-5">
          {error && (
            <p className="mb-3 rounded-lg bg-[#FDF2F3] px-3 py-2 text-[13px] text-[#C90016]">
              {error}
            </p>
          )}

          {loading ? (
            <p className="py-10 text-center text-[14px] text-[#71717A]">লোড হচ্ছে...</p>
          ) : tab === 'donors' ? (
            <ul className="space-y-2.5">
              {donors.length === 0 && (
                <p className="py-8 text-center text-[14px] text-[#71717A]">
                  কোনো রক্তদাতার রেকর্ড নেই।
                </p>
              )}
              {donors.map((d) => (
                <li
                  key={d.id}
                  className="flex flex-col gap-2 rounded-xl border border-[#E7E4DF] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-[#18181B]">
                      {d.fullName}{' '}
                      <span className="text-[#C90016]">({d.bloodGroup})</span>
                    </p>
                    <p className="text-[12.5px] text-[#52525B] tabular-nums">
                      {d.area} · {d.mobile} ·{' '}
                      {d.publicPhoneConsent ? 'ফোন পাবলিক' : 'ফোন গোপন'} ·{' '}
                      {d.status === 'active' ? 'সক্রিয়' : 'স্থগিত'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        setError(null);
                        try {
                          await setDonorStatus(
                            d.id,
                            d.status === 'active' ? 'suspended' : 'active',
                          );
                          await refresh();
                        } catch {
                          setError('রক্তদাতার স্ট্যাটাস পরিবর্তন করা যায়নি।');
                        }
                      }}
                      className="rounded-lg border border-[#DFDBD5] px-2.5 py-1.5 text-[12px] font-semibold text-[#18181B] hover:bg-[#FAF9F7]"
                    >
                      {d.status === 'active' ? 'স্থগিত করুন' : 'সক্রিয় করুন'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setError(null);
                        try {
                          await deleteDonor(d.id, d.dedupeKey);
                          await refresh();
                        } catch {
                          setError('রক্তদাতার রেকর্ড মুছে ফেলা যায়নি।');
                        }
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#F2CDD1] text-[#C90016] hover:bg-[#FDF2F3]"
                      aria-label="মুছে ফেলুন"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : tab === 'requests' ? (
            <ul className="space-y-2.5">
              {requests.length === 0 && (
                <p className="py-8 text-center text-[14px] text-[#71717A]">
                  কোনো রক্তের অনুরোধ নেই।
                </p>
              )}
              {requests.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-col gap-2.5 rounded-xl border border-[#E7E4DF] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-[#18181B]">
                      {r.patientName}{' '}
                      <span className="text-[#C90016]">({r.bloodGroup} · {r.bags} ব্যাগ)</span>
                      {r.isEmergency && (
                        <span className="ml-2 text-[12px] font-bold text-[#C90016]">জরুরি</span>
                      )}
                    </p>
                    <p className="text-[12.5px] text-[#52525B] tabular-nums">
                      {r.hospitalLocation} · {r.requiredDate} · {r.contactMobile} ·{' '}
                      {r.status === 'active'
                        ? 'সক্রিয়'
                        : r.status === 'fulfilled'
                          ? 'সম্পন্ন'
                          : 'মেয়াদোত্তীর্ণ'}
                    </p>
                  </div>
                  <div className="flex flex-wrap shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        setError(null);
                        try {
                          await toggleBloodRequestEmergency(r.id, !r.isEmergency);
                          await refresh();
                        } catch {
                          setError('জরুরি স্ট্যাটাস পরিবর্তন করা যায়নি।');
                        }
                      }}
                      className="rounded-lg border border-[#F2CDD1] px-2.5 py-1.5 text-[12px] font-semibold text-[#C90016] hover:bg-[#FDF2F3]"
                    >
                      {r.isEmergency ? 'সাধারণ' : 'জরুরি'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setError(null);
                        try {
                          await setBloodRequestStatus(
                            r.id,
                            r.status === 'fulfilled' ? 'active' : 'fulfilled',
                          );
                          await refresh();
                        } catch {
                          setError('অনুরোধের স্ট্যাটাস পরিবর্তন করা যায়নি।');
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DFDBD5] px-2.5 py-1.5 text-[12px] font-semibold text-[#18181B] hover:bg-[#FAF9F7]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                      {r.status === 'fulfilled' ? 'পুনরায় চালু' : 'সম্পন্ন'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setError(null);
                        try {
                          await setBloodRequestStatus(r.id, 'expired');
                          await refresh();
                        } catch {
                          setError('অনুরোধের স্ট্যাটাস পরিবর্তন করা যায়নি।');
                        }
                      }}
                      className="rounded-lg border border-[#DFDBD5] px-2.5 py-1.5 text-[12px] font-semibold text-[#52525B] hover:bg-[#FAF9F7]"
                    >
                      মেয়াদোত্তীর্ণ
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setError(null);
                        try {
                          await deleteBloodRequest(r.id, r.dedupeKey);
                          await refresh();
                        } catch {
                          setError('অনুরোধটি মুছে ফেলা যায়নি।');
                        }
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#F2CDD1] text-[#C90016] hover:bg-[#FDF2F3]"
                      aria-label="মুছে ফেলুন"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-4">
              <form
                onSubmit={handleGrantRole}
                className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] p-3.5 sm:grid-cols-2"
              >
                <input
                  type="text"
                  required
                  value={newModUid}
                  onChange={(e) => setNewModUid(e.target.value)}
                  placeholder="Firebase User UID"
                  className="h-[38px] rounded-lg border border-[#DFDBD5] bg-white px-3 text-[13.5px]"
                />
                <input
                  type="email"
                  required
                  value={newModEmail}
                  onChange={(e) => setNewModEmail(e.target.value)}
                  placeholder="Google Email"
                  className="h-[38px] rounded-lg border border-[#DFDBD5] bg-white px-3 text-[13.5px]"
                />
                <input
                  type="text"
                  value={newModName}
                  onChange={(e) => setNewModName(e.target.value)}
                  placeholder="নাম (ঐচ্ছিক)"
                  className="h-[38px] rounded-lg border border-[#DFDBD5] bg-white px-3 text-[13.5px]"
                />
                <div className="flex gap-2">
                  <select
                    value={newModRole}
                    onChange={(e) =>
                      setNewModRole(e.target.value as 'moderator' | 'admin')
                    }
                    className="h-[38px] flex-1 rounded-lg border border-[#DFDBD5] bg-white px-2.5 text-[13.5px]"
                  >
                    <option value="moderator">মডারেটর</option>
                    <option value="admin">অ্যাডমিন</option>
                  </select>
                  <button
                    type="submit"
                    className="h-[38px] shrink-0 rounded-lg bg-[#C90016] px-4 text-[13px] font-semibold text-white hover:bg-[#A80012]"
                  >
                    যুক্ত করুন
                  </button>
                </div>
              </form>

              <ul className="divide-y divide-[#EFECE8] rounded-xl border border-[#E7E4DF]">
                {roles.length === 0 && (
                  <p className="py-6 text-center text-[13.5px] text-[#71717A]">
                    অতিরিক্ত কোনো মডারেটর যুক্ত নেই।
                  </p>
                )}
                {roles.map((r) => (
                  <li
                    key={r.uid}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-[#18181B]">
                        {r.displayName || r.email}{' '}
                        <span className="text-[12px] text-[#C90016]">({r.role})</span>
                      </p>
                      <p className="truncate text-[12px] text-[#71717A]">{r.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await revokeUserRole(r.uid);
                        await refresh();
                      }}
                      className="rounded-lg border border-[#F2CDD1] px-2.5 py-1 text-[12px] font-semibold text-[#C90016] hover:bg-[#FDF2F3]"
                    >
                      বাতিল
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
