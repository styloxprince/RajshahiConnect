import { ArrowRight, Calendar, Eye, MapPin, Newspaper } from 'lucide-react';
import {
  NEWS_ITEMS,
  UPCOMING_EVENTS,
  type EventItem,
  type NewsItem,
} from '../data/rajshahiData';
import { SafeImage } from './SafeImage';

interface NewsEventsSectionProps {
  onSelectNews: (item: NewsItem) => void;
  onSelectEvent: (event: EventItem) => void;
  onViewAllNews: () => void;
  onViewAllEvents: () => void;
}

export function NewsEventsSection({
  onSelectNews,
  onSelectEvent,
  onViewAllNews,
  onViewAllEvents,
}: NewsEventsSectionProps) {
  const [featuredNews, ...secondaryNews] = NEWS_ITEMS;
  const [featuredEvent, ...nextEvents] = UPCOMING_EVENTS;

  return (
    <section
      id="news"
      className="bg-[#FAF9F7] py-4 sm:py-6"
      aria-label="সংবাদ ও ইভেন্ট"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
          {/* LEFT: Rajshahi Local News (1 featured + compact list) */}
          <div className="flex flex-col rounded-2xl border border-[#E7E4DF] bg-white p-4 sm:p-5 lg:col-span-8">
            <div className="flex items-center justify-between gap-3 border-b border-[#EFECE8] pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDF2F3] text-[#C90016]">
                  <Newspaper className="h-4 w-4" strokeWidth={2} />
                </span>
                <h2 className="text-[18px] leading-tight font-bold text-[#18181B] sm:text-[20px]">
                  রাজশাহী নিউজ পোর্টাল
                </h2>
              </div>

              <button
                type="button"
                onClick={onViewAllNews}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-[13px] font-semibold whitespace-nowrap text-[#C90016] transition-colors hover:text-[#A80012]"
              >
                সব খবর
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
            </div>

            <div className="mt-4 grid flex-1 grid-cols-1 gap-5 sm:grid-cols-12">
              {/* Featured Story */}
              <article className="sm:col-span-6">
                <button
                  type="button"
                  onClick={() => onSelectNews(featuredNews)}
                  className="group flex h-full flex-col text-left"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#F4F2EF]">
                    <SafeImage
                      src={featuredNews.image}
                      alt={featuredNews.title}
                      fallbackLabel={featuredNews.location}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <h3 className="mt-3 text-[16.5px] leading-[1.38] font-bold text-[#18181B] transition-colors group-hover:text-[#C90016]">
                    {featuredNews.title}
                  </h3>
                  <div className="mt-2 flex items-center gap-3 text-[12px] text-[#71717A] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {featuredNews.date}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {featuredNews.readTime}
                    </span>
                  </div>
                </button>
              </article>

              {/* Compact Secondary List */}
              <div className="flex flex-col divide-y divide-[#EFECE8] sm:col-span-6">
                {secondaryNews.map((item) => (
                  <article key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onSelectNews(item)}
                      className="group flex w-full items-start gap-3 text-left"
                    >
                      <div className="h-[64px] w-[84px] shrink-0 overflow-hidden rounded-lg bg-[#F4F2EF]">
                        <SafeImage
                          src={item.image}
                          alt={item.title}
                          fallbackLabel={item.category}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-2 text-[14px] leading-[1.38] font-semibold text-[#18181B] transition-colors group-hover:text-[#C90016]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-[11.5px] text-[#71717A]">
                          {item.date} · {item.category}
                        </p>
                      </div>
                    </button>
                  </article>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Upcoming Events Card */}
          <div
            id="events"
            className="flex flex-col rounded-2xl border border-[#E7E4DF] bg-white p-4 sm:p-5 lg:col-span-4"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#EFECE8] pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDF2F3] text-[#C90016]">
                  <Calendar className="h-4 w-4" strokeWidth={2} />
                </span>
                <h2 className="text-[18px] leading-tight font-bold text-[#18181B] sm:text-[20px]">
                  আসন্ন ইভেন্ট ও অনুষ্ঠান
                </h2>
              </div>

              <button
                type="button"
                onClick={onViewAllEvents}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-[13px] font-semibold whitespace-nowrap text-[#C90016] transition-colors hover:text-[#A80012]"
              >
                সব ইভেন্ট
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
            </div>

            {/* Featured Event Poster Card */}
            <button
              type="button"
              onClick={() => onSelectEvent(featuredEvent)}
              className="group relative mt-4 aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#18181B] text-left"
            >
              <SafeImage
                src={featuredEvent.image || ''}
                alt={featuredEvent.title}
                fallbackLabel={featuredEvent.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <p className="text-[12px] font-medium text-white/90">
                  {featuredEvent.dateRange}
                </p>
                <h3 className="mt-0.5 text-[18px] leading-[1.28] font-bold">
                  {featuredEvent.title}
                </h3>
                <p className="mt-1 inline-flex items-center gap-1 text-[12px] text-white/85">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {featuredEvent.venue}
                </p>
              </div>
            </button>

            {/* Next 2 Compact Event Rows */}
            <div className="mt-3 divide-y divide-[#EFECE8]">
              {nextEvents.slice(0, 2).map((event) => (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => onSelectEvent(event)}
                  className="group flex w-full items-center gap-3 py-2.5 text-left last:pb-0"
                >
                  <div className="flex w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-[#FDF2F3] py-1.5 text-center tabular-nums">
                    <span className="text-[14px] leading-none font-bold text-[#C90016]">
                      {event.day}
                    </span>
                    <span className="mt-0.5 text-[10.5px] font-semibold text-[#A80012]">
                      {event.month}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[13.5px] font-semibold text-[#18181B] transition-colors group-hover:text-[#C90016]">
                      {event.title}
                    </h3>
                    <p className="truncate text-[12px] text-[#71717A]">
                      {event.venue}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
