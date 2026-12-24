import { ArrowRight } from 'lucide-react';
import { MEDIA_ASSETS } from '../data/rajshahiData';
import { SafeImage } from './SafeImage';

interface AdBannerProps {
  variant: 'primary' | 'secondary';
  onAction: () => void;
}

export function AdBanner({ variant, onAction }: AdBannerProps) {
  const isPrimary = variant === 'primary';

  return (
    <section
      className={isPrimary ? 'bg-[#FAF9F7] py-4 sm:py-5' : 'bg-[#FAF9F7] pt-3 pb-8 sm:pt-4 sm:pb-10'}
      aria-label={isPrimary ? 'ব্যবসায়িক প্রচারণা ব্যানার' : 'বিজ্ঞাপন ব্যানার'}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative flex min-h-[76px] items-center justify-between gap-4 overflow-hidden rounded-xl border border-[#E7E4DF] bg-white shadow-[0_1px_3px_rgba(24,24,27,0.04)] sm:min-h-[84px]">
          {/* Left crimson angle accent mirroring reference banner */}
          <div className="relative z-10 flex shrink-0 items-center self-stretch bg-[#C90016] px-3.5 text-white sm:px-5 [clip-path:polygon(0_0,100%_0,86%_100%,0_100%)]">
            <span className="pr-2 text-[11px] font-semibold tracking-wide whitespace-nowrap sm:text-[12px]">
              বিজ্ঞাপন
            </span>
          </div>

          {/* Center text + CTA */}
          <div className="relative z-10 flex min-w-0 flex-1 flex-col items-start gap-2 py-3 pr-4 sm:flex-row sm:items-center sm:justify-center sm:gap-6 sm:pr-0 md:gap-8">
            <div className="min-w-0">
              <p className="truncate text-[14.5px] leading-snug font-bold text-[#18181B] sm:text-[18px]">
                {isPrimary ? (
                  <>
                    আপনার ব্যবসা বাড়ান{' '}
                    <span className="text-[#C90016]">Rajshahi Connect</span>-এর সাথে
                  </>
                ) : (
                  <>
                    আপনার <span className="text-[#C90016]">বিজ্ঞাপন</span> দিন এখানে
                  </>
                )}
              </p>
              <p className="hidden text-[12.5px] text-[#52525B] sm:block">
                {isPrimary
                  ? 'হাজারো স্থানীয় গ্রাহকের কাছে পৌঁছে দিন আপনার পণ্য ও সেবা।'
                  : 'রাজশাহী জুড়ে আপনার ব্র্যান্ড ও প্রতিষ্ঠানের পরিচিতি বাড়ান।'}
              </p>
            </div>

            <button
              type="button"
              onClick={onAction}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-[#C90016] px-4 py-1.5 text-[12.5px] font-semibold whitespace-nowrap text-white transition-colors duration-150 hover:bg-[#A80012] sm:min-h-[40px] sm:px-5 sm:text-[13.5px]"
            >
              {isPrimary ? 'বিজ্ঞাপন দিন' : 'যোগাযোগ করুন'}
              <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
            </button>
          </div>

          {/* Right subtle city photo crop (desktop/tablet) */}
          <div className="relative hidden w-48 shrink-0 self-stretch md:block lg:w-64">
            <SafeImage
              src={isPrimary ? MEDIA_ASSETS.heroHeritage : MEDIA_ASSETS.cityEvening}
              alt={isPrimary ? 'রাজশাহীর ঐতিহ্যবাহী স্থাপনা' : 'রাজশাহী শহর'}
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/35 to-transparent" />
          </div>
        </div>
      </div>
    </section>
  );
}
