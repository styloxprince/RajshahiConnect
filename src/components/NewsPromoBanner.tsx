import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { MEDIA_ASSETS } from '../data/rajshahiData';
import { SafeImage } from './SafeImage';

interface NewsPromoBannerProps {
  onExploreNews: () => void;
}

const HIGHLIGHTS = [
  'রাজশাহীর খবর',
  'দেশ-বিদেশের খবর',
  'খেলাধুলা ও বিনোদন',
  'বিশেষ প্রতিবেদন',
];

export function NewsPromoBanner({ onExploreNews }: NewsPromoBannerProps) {
  return (
    <section
      className="bg-[#FAF9F7] py-4 sm:py-6"
      aria-label="রাজশাহী নিউজ পোর্টাল পরিচিতি"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-[#E7E4DF] bg-white shadow-[0_1px_3px_rgba(24,24,27,0.04)]">
          <div className="grid grid-cols-1 items-stretch md:grid-cols-12">
            {/* Left Deep Red Intro Block */}
            <div className="relative z-10 flex flex-col justify-center bg-[#C90016] px-5 py-6 text-white sm:px-7 md:col-span-5 md:py-7 lg:col-span-4">
              <h2 className="text-[22px] leading-[1.2] font-bold tracking-tight sm:text-[25px]">
                রাজশাহী নিউজ পোর্টাল
              </h2>
              <p className="mt-1.5 text-[14px] text-white/90 sm:text-[15px]">
                সর্বশেষ খবর, সবার আগে — নির্ভরযোগ্য স্থানীয় সংবাদ।
              </p>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={onExploreNews}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-[13.5px] font-semibold whitespace-nowrap text-[#C90016] transition-colors duration-150 hover:bg-[#FDF2F3]"
                >
                  খবর দেখুন
                  <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} />
                </button>
              </div>
            </div>

            {/* Middle City Photography */}
            <div className="relative h-36 sm:h-44 md:col-span-4 md:h-auto lg:col-span-5">
              <SafeImage
                src={MEDIA_ASSETS.padmaSunset}
                alt="পদ্মা নদী ও রাজশাহী শহরের দৃশ্য"
                fallbackLabel="রাজশাহী নিউজ পোর্টাল"
                className="h-full w-full object-cover object-center"
              />
              <div className="hidden md:block absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#C90016] to-transparent" />
              <div className="hidden md:block absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-white to-transparent" />
            </div>

            {/* Right Compact Coverage Highlights */}
            <div className="flex items-center bg-white px-5 py-4 sm:px-6 md:col-span-3 md:py-5 lg:col-span-3">
              <ul className="grid w-full grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-1 md:gap-y-2.5">
                {HIGHLIGHTS.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 text-[13.5px] font-medium text-[#18181B]"
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#C90016]"
                      strokeWidth={2}
                    />
                    <span className="truncate">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
