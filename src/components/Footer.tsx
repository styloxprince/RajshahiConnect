import { Mail, MapPin, Phone } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onNavigate: (sectionId: string) => void;
  onOpenBusinessModal: () => void;
  onOpenAccount?: () => void;
}

const SOCIAL_LINKS = [
  {
    id: 'facebook',
    label: 'Facebook',
    href: '#contact',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
        <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V22h3.4z" />
      </svg>
    ),
  },
  {
    id: 'youtube',
    label: 'YouTube',
    href: '#contact',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
        <path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.6 2.6 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.6 2.6 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z" />
      </svg>
    ),
  },
  {
    id: 'x',
    label: 'X',
    href: '#contact',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
        <path d="M18.9 3H22l-6.8 7.8L23 21h-6.1l-4.8-6.2L6.6 21H3.5l7.2-8.3L3 3h6.3l4.3 5.7L18.9 3zm-1.1 16.2h1.7L8.4 4.7H6.6l11.2 14.5z" />
      </svg>
    ),
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: '#contact',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
        <path d="M6.9 8.5V20H3.4V8.5h3.5zM5.2 3.8a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM20.6 20h-3.5v-5.8c0-1.4-.5-2.4-1.8-2.4-1 0-1.6.7-1.9 1.4-.1.2-.1.6-.1.9V20H9.8s0-10.5 0-11.5h3.5v1.6c.5-.7 1.3-1.8 3.2-1.8 2.3 0 4.1 1.5 4.1 4.8V20z" />
      </svg>
    ),
  },
];

export function Footer({ onNavigate, onOpenBusinessModal, onOpenAccount }: FooterProps) {
  return (
    <footer
      id="contact"
      className="bg-[#C90016] text-white pb-20 md:pb-0"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-12 lg:gap-8">
          {/* Brand Identity */}
          <div className="md:col-span-4">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('top');
              }}
              className="inline-flex items-center"
            >
              <BrandLogo variant="inverted" />
            </a>
            <p className="mt-3.5 max-w-[34ch] text-[14px] leading-[1.6] text-white/90">
              রাজশাহী শহরের সকল নাগরিক সেবা, ব্যবসা, সংবাদ ও ইভেন্টের জন্য একটি আধুনিক ও নির্ভরযোগ্য ডিজিটাল পোর্টাল।
            </p>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-2">
            <h3 className="text-[15px] font-semibold text-white">দ্রুত লিংক</h3>
            <ul className="mt-3 space-y-2 text-[14px] text-white/85">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('top')}
                  className="transition-colors hover:text-white hover:underline underline-offset-4"
                >
                  হোম
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="transition-colors hover:text-white hover:underline underline-offset-4"
                >
                  সকল সার্ভিস
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('news')}
                  className="transition-colors hover:text-white hover:underline underline-offset-4"
                >
                  স্থানীয় খবর
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('events')}
                  className="transition-colors hover:text-white hover:underline underline-offset-4"
                >
                  ইভেন্ট
                </button>
              </li>
            </ul>
          </div>

          {/* Social Media */}
          <div className="md:col-span-3">
            <h3 className="text-[15px] font-semibold text-white">সোশ্যাল মিডিয়া</h3>
            <p className="mt-2.5 text-[13.5px] text-white/85">
              রাজশাহীর সর্বশেষ আপডেট পেতে আমাদের সাথে যুক্ত থাকুন।
            </p>
            <div className="mt-3.5 flex items-center gap-2.5">
              {SOCIAL_LINKS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => (onOpenAccount ? onOpenAccount() : onNavigate('contact'))}
                  aria-label={item.label}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#C90016] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#FDF2F3]"
                >
                  {item.icon}
                </button>
              ))}
            </div>
          </div>

          {/* Contact Information */}
          <div className="md:col-span-3">
            <h3 className="text-[15px] font-semibold text-white">যোগাযোগ</h3>
            <ul className="mt-3 space-y-2.5 text-[14px] text-white/90">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white/85" />
                <span>সাহেব বাজার, রাজশাহী ৬১০০, বাংলাদেশ</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-white/85" />
                <span>contact@rajshahiconnect.bd</span>
              </li>
              <li className="flex items-center gap-2 tabular-nums">
                <Phone className="h-4 w-4 shrink-0 text-white/85" />
                <span>+880 721-000000 (প্রিভিউ)</span>
              </li>
            </ul>
            <button
              type="button"
              onClick={onOpenBusinessModal}
              className="mt-4 inline-flex min-h-[36px] items-center rounded-full bg-white px-4 py-1.5 text-[13px] font-semibold text-[#C90016] transition-colors hover:bg-[#FDF2F3]"
            >
              বিজ্ঞাপনের জন্য যোগাযোগ
            </button>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-white/20 pt-5 text-[13px] text-white/85 sm:flex-row sm:items-center sm:justify-between">
          <p>© ২০২৬ Rajshahi Connect। সর্বস্বত্ব সংরক্ষিত।</p>
          <p>রাজশাহীর জন্য ভালোবাসায় নির্মিত</p>
        </div>
      </div>
    </footer>
  );
}
