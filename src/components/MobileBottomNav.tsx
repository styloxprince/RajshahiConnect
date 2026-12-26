import { Calendar, HeartHandshake, Home, LayoutGrid, Newspaper } from 'lucide-react';

export type MobileTabId = 'home' | 'services' | 'connect' | 'news' | 'events';

interface MobileBottomNavProps {
  activeTab: MobileTabId;
  onSelectTab: (tab: MobileTabId) => void;
}

const TABS: { id: MobileTabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'হোম', icon: Home },
  { id: 'services', label: 'সেবা', icon: LayoutGrid },
  { id: 'connect', label: 'Connect', icon: HeartHandshake },
  { id: 'news', label: 'সংবাদ', icon: Newspaper },
  { id: 'events', label: 'ইভেন্ট', icon: Calendar },
];

export function MobileBottomNav({ activeTab, onSelectTab }: MobileBottomNavProps) {
  return (
    <nav
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#E7E4DF] bg-white/95 backdrop-blur-md pb-safe md:hidden"
      aria-label="মোবাইল নিচের নেভিগেশন"
    >
      <div className="grid h-[60px] grid-cols-5 items-center">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors duration-150 ${
                isActive ? 'text-[#C90016]' : 'text-[#52525B]'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && (
                <span
                  className="absolute top-0 h-[2px] w-8 rounded-full bg-[#C90016]"
                  aria-hidden="true"
                />
              )}
              <Icon className="h-[20px] w-[20px]" strokeWidth={isActive ? 2.2 : 1.75} />
              <span className={`text-[11px] leading-tight ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
