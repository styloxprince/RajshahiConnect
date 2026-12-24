import { useState } from 'react';
import { Link } from 'react-router-dom';

const HERO_IMAGE_SRC = '/src/assets/images/rc_connect_hero_1798147958179.jpg';

export function RcLandingPage() {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section
      className="border-b border-[#F2E4E6] bg-[linear-gradient(135deg,#FFFFFF_0%,#FFF7F7_52%,#FDEBED_100%)]"
      aria-label="Meet People"
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:py-12 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-10 lg:gap-12">
          {/* LEFT: Exact Headline, Supporting Line & Action Buttons */}
          <div className="md:col-span-6">
            <h1 className="text-[28px] leading-[1.16] font-bold tracking-tight text-[#18181B] sm:text-[36px] lg:text-[48px]">
              অচেনা থেকে আপন।
            </h1>

            <p className="font-brand mt-2.5 max-w-[42ch] text-[14.5px] leading-[1.6] text-[#52525B] sm:text-[16px] lg:mt-4">
              Meet People. Share Moments. Build Connections.
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3 lg:mt-7">
              <Link
                to="/connect/register"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#C90016] px-5 py-2.5 text-[14px] font-semibold whitespace-nowrap text-white transition-colors duration-150 hover:bg-[#A80012] sm:w-auto sm:px-6 sm:text-[15px]"
              >
                নতুন অ্যাকাউন্ট খুলুন
              </Link>

              <Link
                to="/connect/login"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#EBCAD0] bg-white px-5 py-2.5 text-[14px] font-semibold whitespace-nowrap text-[#C90016] transition-colors duration-150 hover:border-[#C90016] hover:bg-[#FFF7F7] sm:w-auto sm:px-6 sm:text-[15px]"
              >
                লগইন করুন
              </Link>
            </div>
          </div>

          {/* RIGHT: Single Lifestyle Photograph */}
          <div className="md:col-span-6">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#EFE3E5] bg-[linear-gradient(135deg,#FFF7F7_0%,#FDEBED_100%)] shadow-[0_6px_24px_rgba(24,24,27,0.04)]">
              {!imageFailed && (
                <img
                  src={HERO_IMAGE_SRC}
                  alt="একটি উজ্জ্বল আধুনিক ক্যাফেতে কফি খেতে খেতে স্বাভাবিকভাবে গল্প ও হাসিমুখে কথা বলছেন তিনজন তরুণ-তরুণী"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="h-full w-full object-cover object-center"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
