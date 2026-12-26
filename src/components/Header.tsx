import { Bell, Search, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  onFocusSearch: () => void;
  onOpenAccount?: () => void;
  onNavigate: (sectionId: string) => void;
  notificationBell?: {
    unreadCount: number;
    active?: boolean;
    onClick: () => void;
  };
}

const NAV_LINKS = [
  { id: 'top', label: 'হোম' },
  { id: 'services', label: 'সার্ভিসসমূহ' },
  { id: 'news', label: 'খবর' },
  { id: 'events', label: 'ইভেন্ট' },
  { id: 'contact', label: 'যোগাযোগ' },
];

export function Header({
  onFocusSearch,
  onOpenAccount,
  onNavigate,
  notificationBell,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E4DF] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 md:h-[68px] lg:gap-8 lg:px-8">
        {/* Zone 1: Brand Identity */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('top');
          }}
          className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap"
          aria-label="Rajshahi Connect হোম"
        >
          <span className="md:hidden">
            <BrandLogo compact />
          </span>
          <span className="hidden md:inline-flex">
            <BrandLogo />
          </span>
        </a>

        {/* Zone 2: Clean Single-Line Navigation (Desktop) */}
        <nav
          className="hidden items-center gap-6 md:flex lg:gap-7"
          aria-label="প্রধান নেভিগেশন"
        >
          {NAV_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => onNavigate(link.id)}
              className="group relative py-2 text-[14.5px] font-medium whitespace-nowrap shrink-0 text-[#52525B] transition-colors duration-150 hover:text-[#18181B]"
            >
              {link.label}
              <span className="absolute right-0 bottom-1 left-0 h-[1.5px] origin-center scale-x-0 bg-[#C90016] transition-transform duration-150 group-hover:scale-x-100" />
            </button>
          ))}
          <Link
            to="/connect"
            className="group relative py-2 text-[14.5px] font-medium whitespace-nowrap shrink-0 text-[#52525B] transition-colors duration-150 hover:text-[#C90016]"
          >
            Connect People
            <span className="absolute right-0 bottom-1 left-0 h-[1.5px] origin-center scale-x-0 bg-[#C90016] transition-transform duration-150 group-hover:scale-x-100" />
          </Link>
        </nav>

        {/* Zone 3: Install, Search Icon, Optional Notification Bell & Login/Account Button */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <PWAInstallButton />

          <button
            type="button"
            onClick={onFocusSearch}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#52525B] transition-colors duration-150 hover:bg-[#F4F2EF] hover:text-[#18181B]"
            aria-label="সেবা খুঁজুন"
          >
            <Search className="h-[19px] w-[19px]" strokeWidth={1.9} />
          </button>

          {notificationBell && (
            <button
              type="button"
              onClick={notificationBell.onClick}
              aria-label="নোটিফিকেশন সেন্টার খুলুন"
              aria-expanded={notificationBell.active}
              className={`relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition-colors duration-150 ${
                notificationBell.active
                  ? 'bg-[#FDF2F3] text-[#C90016]'
                  : 'text-[#52525B] hover:bg-[#F4F2EF] hover:text-[#18181B]'
              }`}
            >
              <Bell className="h-[19px] w-[19px]" strokeWidth={1.9} />
              {notificationBell.unreadCount > 0 && (
                <span className="absolute top-1.5 right-1 inline-flex min-w-[17px] items-center justify-center rounded-full bg-[#C90016] px-1 text-[9.5px] leading-[17px] font-bold text-white tabular-nums">
                  {notificationBell.unreadCount > 99
                    ? '99+'
                    : notificationBell.unreadCount}
                </span>
              )}
            </button>
          )}

          {onOpenAccount && (
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full bg-[#C90016] px-3.5 py-2 text-[13.5px] font-semibold whitespace-nowrap text-white transition-colors duration-150 hover:bg-[#A80012] sm:px-4"
            >
              <User className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span className="hidden sm:inline">লগইন / অ্যাকাউন্ট</span>
              <span className="sm:hidden">লগইন</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
