import { ArrowRight, Search, X } from 'lucide-react';
import {
  ALL_SERVICES,
  HERO_SHORTCUTS,
  type ServiceItem,
} from '../data/rajshahiData';
import { ServiceIcon } from './ServiceIcon';

interface HeroSectionProps {
  onExploreServices: () => void;
  onFocusSearch: () => void;
  onSelectService: (service: ServiceItem) => void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

export function HeroSection({
  onExploreServices,
  onFocusSearch,
  onSelectService,
  searchQuery = '',
  onSearchChange,
}: HeroSectionProps) {
  const handleShortcut = (serviceId: string) => {
    const found = ALL_SERVICES.find((item) => item.id === serviceId);
    if (found) onSelectService(found);
  };

  return (
    <section
      id="top"
      className="border-b border-[#F2E4E6] bg-[linear-gradient(135deg,#FFFFFF_0%,#FFF7F7_52%,#FDEBED_100%)]"
      aria-label="রাজশাহী কানেক্ট হিরো সেকশন"
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:py-12 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-10 lg:gap-12">
          {/* LEFT: Eyebrow, Bengali Headline, Subtitle & CTAs */}
          <div className="md:col-span-6">
            <p className="text-[13px] font-semibold text-[#C90016] sm:text-[14px]">
              রাজশাহীর জন্য একটি স্মার্ট প্ল্যাটফর্ম
            </p>

            <h1 className="mt-2.5 text-[28px] leading-[1.16] font-bold tracking-tight text-[#18181B] sm:text-[36px] lg:mt-3 lg:text-[48px]">
              রাজশাহী এখন{' '}
              <span className="text-[#C90016] md:block">আপনার হাতেই!</span>
            </h1>

            <p className="mt-2.5 max-w-[42ch] text-[14.5px] leading-[1.6] text-[#52525B] sm:text-[16px] lg:mt-4">
              সেবা, ব্যবসা, সংবাদ ও কমিউনিটির সবকিছু এক প্ল্যাটফর্মে।
            </p>

            <div className="mt-5 flex items-center gap-2.5 sm:gap-3 lg:mt-7">
              <button
                type="button"
                onClick={onExploreServices}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#C90016] px-4 py-2.5 text-[14px] font-semibold whitespace-nowrap text-white transition-colors duration-150 hover:bg-[#A80012] sm:flex-initial sm:px-6 sm:text-[15px]"
              >
                এখনই ব্যবহার করুন
                <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} />
              </button>

              <button
                type="button"
                onClick={onFocusSearch}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#EBCAD0] bg-white px-4 py-2.5 text-[14px] font-semibold whitespace-nowrap text-[#C90016] transition-colors duration-150 hover:border-[#C90016] hover:bg-[#FFF7F7] sm:flex-initial sm:px-5 sm:text-[15px]"
              >
                <Search className="h-4 w-4 shrink-0" strokeWidth={1.9} />
                সার্ভিস খুঁজুন
              </button>
            </div>
          </div>

          {/* RIGHT: 2x2 Quick Service Cards */}
          <div className="md:col-span-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {HERO_SHORTCUTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleShortcut(item.serviceId)}
                  className="group flex min-h-[96px] flex-col items-start justify-between rounded-2xl border border-[#EFE3E5] bg-white p-4 text-left shadow-[0_6px_24px_rgba(24,24,27,0.04)] transition-colors duration-150 hover:border-[#C90016]/45 sm:min-h-[124px] sm:p-5 lg:min-h-[132px]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F3DCE0] bg-[#FFF7F7] text-[#C90016] transition-colors duration-150 group-hover:bg-[#C90016] group-hover:text-white sm:h-11 sm:w-11">
                    <ServiceIcon
                      name={item.icon}
                      className="h-5 w-5"
                      strokeWidth={1.7}
                    />
                  </span>

                  <div className="mt-3 sm:mt-4">
                    <h2 className="text-[14.5px] leading-[1.3] font-bold text-[#18181B] transition-colors group-hover:text-[#C90016] sm:text-[16px]">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 text-[12px] leading-[1.35] text-[#71717A] sm:text-[13px]">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile immediate search bar right after the hero */}
      {onSearchChange && (
        <div className="border-t border-[#F2E4E6] bg-white px-4 py-3 md:hidden">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onExploreServices();
            }}
            className="relative"
          >
            <label htmlFor="mobile-hero-search" className="sr-only">
              সার্ভিস খুঁজুন
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]"
              strokeWidth={1.9}
            />
            <input
              id="mobile-hero-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="সেবা খুঁজুন (রক্তদান, রাইড, ফুড, চাকরি...)"
              autoComplete="off"
              className="h-[44px] w-full rounded-xl border border-[#DFDBD5] bg-[#FAF9F7] pr-10 pl-10 text-[14px] text-[#18181B] placeholder:text-[#71717A] transition-colors focus:border-[#C90016] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute top-1/2 right-1 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#EFECE8] hover:text-[#18181B]"
                aria-label="সার্চ মুছে ফেলুন"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </form>
        </div>
      )}
    </section>
  );
}
