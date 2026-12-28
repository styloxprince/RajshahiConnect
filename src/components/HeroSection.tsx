import { ALL_SERVICES, type ServiceItem } from '../data/rajshahiData';
import { ServiceIcon } from './ServiceIcon';

interface HeroSectionProps {
  onExploreServices: () => void;
  onFocusSearch: () => void;
  onSelectService: (service: ServiceItem) => void;
  onOpenFindDonors?: () => void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

const HERO_FEATURED_SERVICES = [
  {
    id: 'hero-blood',
    serviceId: 'blood-donation',
    title: 'রক্তদাতা খুঁজুন',
    subtitle: 'জরুরী রক্তের প্রয়োজনে',
    icon: 'droplets' as const,
  },
  {
    id: 'hero-connect',
    serviceId: 'rc-connect',
    title: 'Connect People',
    subtitle: 'অচেনা থেকে আপন।',
    icon: 'heart-handshake' as const,
  },
];

export function HeroSection({ onSelectService, onOpenFindDonors }: HeroSectionProps) {
  const handleSelect = (serviceId: string) => {
    if (serviceId === 'blood-donation' && onOpenFindDonors) {
      onOpenFindDonors();
      return;
    }
    const found = ALL_SERVICES.find((item) => item.id === serviceId);
    if (found) onSelectService(found);
  };

  return (
    <section
      id="top"
      className="flex min-h-[calc(100svh-116px-env(safe-area-inset-bottom,0px))] flex-col overflow-hidden border-b border-[#F2E4E6] bg-[linear-gradient(135deg,#FFFFFF_0%,#FFF7F7_52%,#FDEBED_100%)] md:min-h-[calc(100svh-68px)]"
      aria-label="রাজশাহী কানেক্ট হিরো সেকশন"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-start px-4 pt-1 pb-0 sm:px-6 md:justify-end md:pt-2 lg:px-8">
        <div className="flex flex-1 flex-col gap-2.5 md:grid md:flex-none md:grid-cols-12 md:items-end md:gap-6 lg:gap-8">
          {/* LEFT on desktop / BOTTOM on mobile: Eyebrow, Headline, Subtitle & 2 Square Service Cards */}
          <div className="order-2 flex flex-1 flex-col justify-between pb-5 text-center md:order-1 md:col-span-5 md:block md:self-start md:pt-8 md:pb-10 md:text-left lg:pt-12 lg:pb-12">
            <div>
              <p className="text-[13px] font-semibold text-[#C90016] sm:text-[15px]">
                রাজশাহীর জন্য একটি স্মার্ট প্ল্যাটফর্ম
              </p>

              <h1 className="mt-1.5 text-[32px] leading-[1.12] font-bold tracking-tight text-[#18181B] sm:text-[42px] md:mt-2 md:text-[46px] lg:mt-2.5 lg:text-[56px] xl:text-[62px]">
                রাজশাহী এখন{' '}
                <span className="block text-[#C90016]">আপনার হাতেই!</span>
              </h1>

              <p className="mx-auto mt-2 max-w-[38ch] text-[14.5px] leading-[1.55] text-[#52525B] sm:text-[16.5px] md:mx-0 md:mt-2.5 lg:mt-3.5">
                রাজশাহীর প্রয়োজনীয় সকল সেবা এখন এক জায়গায়
              </p>
            </div>

            {/* 2 Square Service Cards: রক্তদাতা খুঁজুন & Connect People */}
            <div className="mx-auto mt-5 grid w-full max-w-[296px] grid-cols-2 gap-3 sm:mt-7 sm:max-w-[330px] sm:gap-3.5 md:mx-0 md:mt-16 lg:mt-20 xl:mt-24">
              {HERO_FEATURED_SERVICES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.serviceId)}
                  className="group flex aspect-square flex-col items-center justify-center rounded-2xl border border-[#EFE3E5] bg-white p-3 text-center shadow-[0_8px_24px_rgba(24,24,27,0.05)] transition-colors duration-150 hover:border-[#C90016]/50 hover:bg-[#FFFBFB] sm:p-4"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F3DCE0] bg-[#FFF7F7] text-[#C90016] transition-colors duration-150 group-hover:bg-[#C90016] group-hover:text-white sm:h-12 sm:w-12">
                    <ServiceIcon
                      name={item.icon}
                      className="h-5 w-5 sm:h-6 sm:w-6"
                      strokeWidth={1.8}
                    />
                  </span>

                  <h2 className="mt-2.5 text-[13px] leading-[1.25] font-bold text-[#18181B] transition-colors group-hover:text-[#C90016] sm:mt-3 sm:text-[14.5px]">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-[10.5px] leading-[1.25] text-[#71717A] sm:text-[12px]">
                    {item.subtitle}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* RIGHT on desktop / TOP on mobile: Larger Uploaded Promotional Character Artwork */}
          <div className="order-1 flex justify-center md:order-2 md:col-span-7 md:justify-end">
            <img
              src="/assets/aistudio/____________7cd8f36f.png"
              alt="রাজশাহী কানেক্ট অ্যাপ ও সেবাসমূহ — Blood Donor, Book a Rider, Connect People, Rajshahi Shop"
              width={1080}
              height={1080}
              loading="eager"
              decoding="async"
              className="-mt-4 h-auto max-h-[34svh] w-auto max-w-full object-contain object-bottom sm:max-h-[42svh] md:-mt-8 md:max-h-[86vh] lg:-mt-12 lg:max-h-[94vh] xl:max-h-[98vh]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
