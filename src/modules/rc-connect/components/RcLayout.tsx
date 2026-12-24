import type { ReactNode } from 'react';
import { Compass, Home, MessageCircle, User } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Header } from '../../../components/Header';
import { useAuth } from '../../../contexts/AuthContext';

interface RcLayoutProps {
  children: ReactNode;
  unreadCount?: number;
  pendingRequestCount?: number;
  hideBottomNav?: boolean;
  hideSectionNav?: boolean;
  fullBleed?: boolean;
  notificationBell?: {
    unreadCount: number;
    active?: boolean;
    onClick: () => void;
  };
}

export function RcLayout({
  children,
  unreadCount = 0,
  pendingRequestCount = 0,
  hideBottomNav = false,
  hideSectionNav = false,
  fullBleed = false,
  notificationBell,
}: RcLayoutProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const connectionBadge = unreadCount;

  const navItems = [
    {
      to: '/connect',
      label: 'Home',
      icon: Home,
      badge: 0,
      end: true,
    },
    {
      to: '/connect/connections',
      label: 'Connections',
      icon: MessageCircle,
      badge: connectionBadge,
      end: false,
    },
    {
      to: '/connect/nearby',
      label: 'Nearby',
      icon: Compass,
      badge: 0,
      end: false,
    },
    {
      to: '/connect/profile',
      label: 'My Profile',
      icon: User,
      badge: 0,
      end: false,
    },
  ];

  const handleMainNav = (sectionId: string) => {
    navigate(sectionId === 'top' ? '/' : `/#${sectionId}`);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#18181B]">
      {/* Original Rajshahi Connect Main Navigation Bar */}
      <Header
        onNavigate={handleMainNav}
        onFocusSearch={() => navigate('/#services')}
        onOpenAccount={() => navigate(user ? '/connect/profile' : '/connect/login')}
        notificationBell={notificationBell}
      />

      {/* Desktop 4-section Meet People navigation strip */}
      {!hideSectionNav && (
        <nav
          className="hidden border-b border-[#E7E4DF] bg-white md:block"
          aria-label="Meet People বিভাগসমূহ"
        >
          <div className="mx-auto flex h-12 max-w-5xl items-center gap-1 px-4 sm:px-6">
            {navItems.map(({ to, label, icon: Icon, badge, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative inline-flex h-12 items-center gap-2 border-b-2 px-4 text-[14px] font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'border-[#C90016] text-[#C90016]'
                      : 'border-transparent text-[#52525B] hover:text-[#18181B]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.9} />
                <span className="font-brand">{label}</span>
                {badge > 0 && (
                  <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#C90016] px-1.5 text-[10.5px] leading-[18px] font-bold text-white tabular-nums">
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}

      <main
        className={
          fullBleed
            ? hideBottomNav
              ? ''
              : 'pb-20 md:pb-0'
            : `mx-auto max-w-5xl px-4 py-5 sm:px-6 md:py-7 ${
                hideBottomNav ? 'pb-6' : 'pb-24 md:pb-10'
              }`
        }
      >
        {children}
      </main>

      {/* Mobile bottom navigation — 4 primary sections */}
      {!hideBottomNav && (
        <nav
          className="pb-safe fixed right-0 bottom-0 left-0 z-40 border-t border-[#E7E4DF] bg-white/95 backdrop-blur-md md:hidden"
          aria-label="Meet People মোবাইল নেভিগেশন"
        >
          <div className="grid h-[62px] grid-cols-4">
            {navItems.map(({ to, label, icon: Icon, badge, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    isActive ? 'text-[#C90016]' : 'text-[#52525B]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        className="absolute top-0 h-[2px] w-10 rounded-full bg-[#C90016]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative">
                      <Icon
                        className="h-[20px] w-[20px]"
                        strokeWidth={isActive ? 2.2 : 1.75}
                      />
                      {badge > 0 && (
                        <span className="absolute -top-1.5 -right-2.5 inline-flex min-w-[16px] items-center justify-center rounded-full bg-[#C90016] px-1 text-[9.5px] leading-[16px] font-bold text-white tabular-nums">
                          {badge > 9 ? '9+' : badge}
                        </span>
                      )}
                    </span>
                    <span
                      className={`font-brand text-[11px] leading-tight ${
                        isActive ? 'font-semibold' : 'font-medium'
                      }`}
                    >
                      {label}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
