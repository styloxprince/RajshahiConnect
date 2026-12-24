import { forwardRef } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  SERVICE_CATEGORIES,
  type ServiceCategory,
  type ServiceItem,
} from '../data/rajshahiData';
import { ServiceIcon } from './ServiceIcon';

interface AllServicesSectionProps {
  services: ServiceItem[];
  allCount: number;
  activeCategory: ServiceCategory;
  onCategoryChange: (category: ServiceCategory) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  onSelectService: (service: ServiceItem) => void;
}

export const AllServicesSection = forwardRef<HTMLInputElement, AllServicesSectionProps>(
  (
    {
      services,
      allCount,
      activeCategory,
      onCategoryChange,
      searchQuery,
      onSearchChange,
      onClearSearch,
      onSelectService,
    },
    searchInputRef,
  ) => {
    const hasFilter = searchQuery.trim().length > 0 || activeCategory !== 'all';

    return (
      <section
        id="services"
        className="bg-white py-6 sm:py-8 lg:py-10 border-y border-[#EFECE8]"
        aria-labelledby="all-services-heading"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Dominant Section Heading + View All Action */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="all-services-heading"
                className="text-[22px] leading-[1.2] font-bold tracking-tight text-[#18181B] sm:text-[28px]"
              >
                সকল সার্ভিস সমূহ
              </h2>
              <p className="mt-1 text-[13.5px] text-[#52525B] sm:text-[15px]">
                রাজশাহীর প্রয়োজনীয় সকল সেবা এখন এক জায়গায়
              </p>
            </div>

            <button
              type="button"
              onClick={onClearSearch}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full border border-[#F0C8CD] bg-white px-3.5 py-1.5 text-[12.5px] font-semibold whitespace-nowrap text-[#C90016] transition-colors hover:bg-[#FDF2F3] sm:min-h-[40px] sm:px-4 sm:text-[13.5px]"
            >
              {hasFilter ? 'সব দেখুন' : 'সব সার্ভিস দেখুন'}
              <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
            </button>
          </div>

          {/* Easy-to-Access Inline Search + Category Filters */}
          <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* Compact accessible service search */}
            <div className="relative w-full md:max-w-sm">
              <label htmlFor="portal-service-search" className="sr-only">
                সার্ভিস খুঁজুন
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                strokeWidth={2}
              />
              <input
                ref={searchInputRef}
                id="portal-service-search"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="সেবা খুঁজুন (রক্তদান, রাইড, ফুড, চাকরি...)"
                autoComplete="off"
                className="h-[42px] w-full rounded-xl border border-[#DFDBD5] bg-[#FAF9F7] pr-9 pl-10 text-[14px] text-[#18181B] placeholder:text-[#71717A] transition-colors focus:border-[#C90016] focus:bg-white focus:outline-none"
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
            </div>

            {/* Category Filter Tabs */}
            <div
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-xl bg-[#F4F2EF] p-1"
              role="tablist"
              aria-label="সেবার বিভাগ"
            >
              {SERVICE_CATEGORIES.map((category) => {
                const isActive = activeCategory === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onCategoryChange(category.id)}
                    className={`min-h-[34px] shrink-0 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors duration-150 sm:px-3.5 sm:text-[13px] ${
                      isActive
                        ? 'bg-white text-[#C90016] shadow-[0_1px_2px_rgba(24,24,27,0.06)]'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    {category.label}
                  </button>
                );
              })}
            </div>
          </div>

          {searchQuery.trim() && (
            <p className="mt-2.5 text-[12.5px] font-medium text-[#52525B] tabular-nums">
              মোট {allCount}টির মধ্যে {services.length}টি সেবা পাওয়া গেছে
            </p>
          )}

          {/* MAIN SERVICE GRID: 3 cols on 390px mobile, 6 cols on desktop */}
          {services.length > 0 ? (
            <div className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3.5 md:grid-cols-5 lg:grid-cols-6 lg:gap-4">
              {services.map((service) => {
                const isPriority = Boolean(service.priority);
                const cardClassName = `group flex min-h-[108px] flex-col items-center justify-center rounded-xl border bg-[#FAF9F7]/75 px-2 py-3 text-center transition-colors duration-150 hover:bg-white sm:min-h-[128px] sm:px-3 sm:py-4 lg:min-h-[138px] ${
                  isPriority
                    ? 'border-[#F2CDD1] bg-[#FDF2F3]/55 hover:border-[#C90016]'
                    : 'border-[#E7E4DF] hover:border-[#C90016]/60'
                }`;

                const cardInner = (
                  <>
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-150 sm:h-12 sm:w-12 ${
                        isPriority
                          ? 'bg-[#FDF2F3] text-[#C90016] group-hover:bg-[#C90016] group-hover:text-white'
                          : 'bg-white text-[#18181B] shadow-[0_1px_2px_rgba(24,24,27,0.06)] group-hover:bg-[#FDF2F3] group-hover:text-[#C90016]'
                      }`}
                    >
                      <ServiceIcon
                        name={service.icon}
                        className="h-[21px] w-[21px] sm:h-[23px] sm:w-[23px]"
                        strokeWidth={1.8}
                      />
                    </span>

                    <h3 className="mt-2.5 text-[12.5px] leading-[1.3] font-semibold text-[#18181B] transition-colors group-hover:text-[#C90016] sm:text-[14px] lg:text-[14.5px]">
                      {service.titleBn}
                    </h3>

                    <span
                      className={`mt-1 text-[10.5px] leading-[1.25] font-medium sm:text-[11.5px] ${
                        isPriority ? 'text-[#C90016]' : 'text-[#71717A]'
                      }`}
                    >
                      {service.tagline || service.availability}
                    </span>
                  </>
                );

                if (service.href) {
                  return (
                    <Link
                      key={service.id}
                      to={service.href}
                      className={cardClassName}
                    >
                      {cardInner}
                    </Link>
                  );
                }

                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => onSelectService(service)}
                    className={cardClassName}
                  >
                    {cardInner}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-6 py-10 text-center">
              <p className="text-[15.5px] font-semibold text-[#18181B]">
                “{searchQuery}” এর জন্য কোনো সেবা পাওয়া যায়নি
              </p>
              <button
                type="button"
                onClick={onClearSearch}
                className="mt-3 inline-flex min-h-[38px] items-center rounded-full bg-[#C90016] px-4 py-1.5 text-[13.5px] font-semibold text-white hover:bg-[#A80012]"
              >
                সকল সেবা দেখুন
              </button>
            </div>
          )}
        </div>
      </section>
    );
  },
);

AllServicesSection.displayName = 'AllServicesSection';
