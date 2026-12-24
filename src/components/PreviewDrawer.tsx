import { useEffect } from 'react';
import { Calendar, Check, Clock, LogOut, MapPin, MessageCircle, Shield, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type {
  CommunityUpdate,
  EventItem,
  NewsItem,
  ServiceItem,
} from '../data/rajshahiData';
import { SafeImage } from './SafeImage';
import { ServiceIcon } from './ServiceIcon';

export type DrawerContent =
  | { type: 'service'; data: ServiceItem }
  | { type: 'news'; data: NewsItem }
  | { type: 'event'; data: EventItem }
  | { type: 'community'; data: CommunityUpdate }
  | { type: 'account' }
  | { type: 'business' }
  | { type: 'all-news' }
  | { type: 'all-events' }
  | null;

interface PreviewDrawerProps {
  content: DrawerContent;
  onClose: () => void;
  onOpenModeratorPanel?: () => void;
}

export function PreviewDrawer({
  content,
  onClose,
  onOpenModeratorPanel,
}: PreviewDrawerProps) {
  const { user, role, isModerator, authError, signInWithGoogle, signOut } = useAuth();
  useEffect(() => {
    if (!content) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [content, onClose]);

  if (!content) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full overflow-y-auto rounded-t-3xl bg-white md:max-w-lg md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle Affordance */}
        <div className="flex justify-center pt-3 md:hidden" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full bg-[#DEDAD4]" />
        </div>

        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EFECE8] bg-white px-5 py-3.5 md:px-6 md:py-4">
          <span className="text-[13px] font-semibold text-[#C90016]">
            {content.type === 'service' && 'সেবা পরিচিতি'}
            {content.type === 'news' && content.data.category}
            {content.type === 'event' && content.data.category}
            {content.type === 'community' && content.data.type}
            {content.type === 'account' && 'অ্যাকাউন্ট'}
            {content.type === 'business' && 'ব্যবসা ও বিজ্ঞাপন'}
            {content.type === 'all-news' && 'রাজশাহীর সংবাদ'}
            {content.type === 'all-events' && 'আসন্ন ইভেন্ট'}
          </span>

          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#52525B] transition-colors hover:bg-[#F4F2EF] hover:text-[#18181B]"
            aria-label="বন্ধ করুন"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <div className="p-5 pb-8 md:p-6">
          {content.type === 'service' && (
            <div>
              <div className="flex items-center gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F3] text-[#C90016]">
                  <ServiceIcon name={content.data.icon} className="h-6 w-6" strokeWidth={1.8} />
                </span>
                <div>
                  <h3 className="text-[22px] leading-tight font-bold text-[#18181B]">
                    {content.data.titleBn}
                  </h3>
                  <p className="text-[13px] text-[#71717A]">{content.data.titleEn}</p>
                </div>
              </div>

              <p className="mt-4 text-[15px] leading-[1.65] text-[#52525B]">
                {content.data.description}
              </p>

              <div className="mt-5 rounded-xl bg-[#FAF9F7] p-4">
                <p className="text-[13px] font-semibold text-[#18181B]">পরিকল্পিত সুবিধাসমূহ</p>
                <ul className="mt-2.5 space-y-2">
                  {content.data.highlights.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-[14px] leading-[1.5] text-[#52525B]"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#C90016]" strokeWidth={2.2} />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] text-[#52525B]">
                <MapPin className="h-4 w-4 shrink-0 text-[#71717A]" strokeWidth={1.8} />
                কাভারেজ এলাকা: {content.data.areas}
              </p>

              <div className="mt-6 border-t border-[#EFECE8] pt-4">
                <p className="text-[13px] text-[#71717A]">
                  এটি Rajshahi Connect-এর হোমপেজ ডিজাইন প্রিভিউ। পূর্ণাঙ্গ লাইভ সেবা ও বুকিং পরবর্তী ধাপে যুক্ত হবে।
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#C90016] px-4 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#A80012]"
                >
                  ঠিক আছে
                </button>
              </div>
            </div>
          )}

          {content.type === 'news' && (
            <div>
              <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#F4F2EF]">
                <SafeImage
                  src={content.data.image}
                  alt={content.data.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="mt-4 text-[13px] text-[#71717A]">
                {content.data.location} · {content.data.date} · {content.data.readTime}
              </p>
              <h3 className="mt-2 text-[21px] leading-[1.32] font-bold text-[#18181B]">
                {content.data.title}
              </h3>
              <p className="mt-3 text-[15px] leading-[1.7] text-[#52525B]">
                {content.data.excerpt}
              </p>
              <p className="mt-4 rounded-xl bg-[#FAF9F7] p-3.5 text-[13px] text-[#71717A]">
                নোট: এটি হোমপেজ প্রিভিউয়ের জন্য নমুনা স্থানীয় প্রতিবেদন। পূর্ণাঙ্গ নিউজ পোর্টাল পরবর্তী পর্যায়ে চালু হবে।
              </p>
            </div>
          )}

          {content.type === 'event' && (
            <div>
              {content.data.image && (
                <div className="mb-4 aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#F4F2EF]">
                  <SafeImage
                    src={content.data.image}
                    alt={content.data.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <h3 className="text-[21px] leading-[1.32] font-bold text-[#18181B]">
                {content.data.title}
              </h3>
              <p className="mt-2.5 text-[15px] leading-[1.65] text-[#52525B]">
                {content.data.description}
              </p>
              <div className="mt-5 space-y-2.5 rounded-xl bg-[#FAF9F7] p-4 text-[14px] text-[#18181B]">
                <p className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 shrink-0 text-[#C90016]" />
                  <span>{content.data.dateRange}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-[#C90016]" />
                  <span>{content.data.time}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 shrink-0 text-[#C90016]" />
                  <span>{content.data.venue}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#C90016] px-4 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#A80012]"
              >
                বন্ধ করুন
              </button>
            </div>
          )}

          {content.type === 'community' && (
            <div>
              <p className="text-[13px] text-[#71717A]">
                {content.data.area} · {content.data.date}
              </p>
              <h3 className="mt-1.5 text-[20px] leading-[1.35] font-bold text-[#18181B]">
                {content.data.title}
              </h3>
              <p className="mt-3 text-[15px] leading-[1.65] text-[#52525B]">
                {content.data.summary}
              </p>
              <p className="mt-4 text-[14px] font-medium text-[#18181B]">
                আয়োজক: <span className="font-normal text-[#52525B]">{content.data.group}</span>
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#18181B] px-4 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#27272A]"
              >
                ঠিক আছে
              </button>
            </div>
          )}

          {content.type === 'account' && (
            <div>
              <h3 className="text-[21px] font-bold text-[#18181B]">
                Rajshahi Connect অ্যাকাউন্ট
              </h3>

              {user ? (
                <div className="mt-4 space-y-4">
                  <div className="rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] p-4">
                    <p className="text-[15px] font-bold text-[#18181B]">
                      {user.displayName || 'ব্যবহারকারী'}
                    </p>
                    <p className="mt-0.5 text-[13px] text-[#52525B]">{user.email}</p>
                    <p className="mt-2 text-[12.5px] font-semibold text-[#C90016]">
                      ভূমিকা: {role === 'admin' ? 'অ্যাডমিন' : role === 'moderator' ? 'মডারেটর' : 'সাধারণ সদস্য'}
                    </p>
                  </div>

                  {isModerator && onOpenModeratorPanel && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenModeratorPanel();
                      }}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#C90016] px-4 py-2.5 text-[14.5px] font-semibold text-white transition-colors hover:bg-[#A80012]"
                    >
                      <Shield className="h-4 w-4" />
                      মডারেটর প্যানেল খুলুন
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#DFDBD5] bg-white px-4 py-2.5 text-[14.5px] font-semibold text-[#18181B] transition-colors hover:bg-[#FAF9F7]"
                  >
                    <LogOut className="h-4 w-4" />
                    সাইন আউট করুন
                  </button>
                </div>
              ) : (
                <div className="mt-3 space-y-4">
                  <p className="text-[14.5px] leading-[1.6] text-[#52525B]">
                    রক্তদাতা নিবন্ধন ও রক্তের অনুরোধের জন্য লগইন প্রয়োজন নেই। মডারেটর বা অ্যাডমিন ব্যবস্থাপনার জন্য Google দিয়ে সাইন ইন করুন।
                  </p>
                  {authError && (
                    <p role="alert" className="rounded-lg bg-[#FDF2F3] px-3 py-2 text-[13px] text-[#C90016]">
                      {authError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#C90016] px-4 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#A80012]"
                  >
                    Google দিয়ে সাইন ইন করুন
                  </button>
                </div>
              )}

              <div className="mt-4 border-t border-[#EFECE8] pt-4">
                <Link
                  to="/connect"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#EBCAD0] bg-[#FFF7F7] px-4 py-2.5 text-[14.5px] font-semibold text-[#C90016] transition-colors hover:bg-[#FDEBED]"
                >
                  <MessageCircle className="h-4 w-4" />
                  RC Connect খুলুন
                </Link>
              </div>
            </div>
          )}

          {content.type === 'business' && (
            <div>
              <h3 className="text-[21px] font-bold text-[#18181B]">
                রাজশাহী কানেক্টে আপনার ব্যবসা যুক্ত করুন
              </h3>
              <p className="mt-2 text-[15px] leading-[1.65] text-[#52525B]">
                স্থানীয় দোকান, ক্লিনিক, রেস্টুরেন্ট, কোচিং সেন্টার ও উদ্যোক্তাদের জন্য বিশেষ বিজনেস প্রোফাইল ও প্রচারণা সেবা শীঘ্রই চালু হচ্ছে।
              </p>
              <div className="mt-4 rounded-xl bg-[#FAF9F7] p-4 text-[14px] text-[#52525B]">
                <p className="font-semibold text-[#18181B]">যা যা থাকছে</p>
                <ul className="mt-2 space-y-1.5">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-[#C90016]" />
                    যাচাইকৃত বিজনেস ডিরেক্টরি লিস্টিং
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-[#C90016]" />
                    এলাকাভিত্তিক প্রচারণা ও ব্যানার স্লট
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-[#C90016]" />
                    মৌসুমি মেলা ও ইভেন্ট স্পনসরশিপ
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#C90016] px-4 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#A80012]"
              >
                ঠিক আছে
              </button>
            </div>
          )}

          {(content.type === 'all-news' || content.type === 'all-events') && (
            <div>
              <h3 className="text-[20px] font-bold text-[#18181B]">
                {content.type === 'all-news'
                  ? 'রাজশাহী নিউজ পোর্টাল'
                  : 'রাজশাহী ইভেন্ট ক্যালেন্ডার'}
              </h3>
              <p className="mt-2 text-[15px] leading-[1.65] text-[#52525B]">
                এটি হোমপেজ ডিজাইন প্রিভিউ। পূর্ণাঙ্গ আর্কাইভ ও ক্যাটাগরি পেজ পরবর্তী ধাপে তৈরি করা হবে।
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#C90016] px-4 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#A80012]"
              >
                বন্ধ করুন
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
