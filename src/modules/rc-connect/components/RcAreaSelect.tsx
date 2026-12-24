import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { RC_AREAS } from '../constants';
import { isValidRajshahiArea } from '../utils/rcHelpers';

interface RcAreaSelectProps {
  id?: string;
  value: string;
  onChange: (areaName: string) => void;
  placeholder?: string;
  disabled?: boolean;
  compact?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function RcAreaSelect({
  id,
  value,
  onChange,
  placeholder = 'এলাকা নির্বাচন করুন',
  disabled = false,
  compact = false,
  ariaLabel,
  className = '',
}: RcAreaSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selectedArea = isValidRajshahiArea(value) ? value.trim() : '';

  const filteredAreas = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return RC_AREAS;
    return RC_AREAS.filter(
      (area) =>
        area.name.toLowerCase().includes(q) ||
        (area.searchTerms || '').toLowerCase().includes(q),
    );
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setQuery('');
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [open]);

  const handleSelect = (areaName: string) => {
    onChange(areaName);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      setQuery('');
      return;
    }
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) =>
        filteredAreas.length > 0 ? (prev + 1) % filteredAreas.length : 0,
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) =>
        filteredAreas.length > 0
          ? (prev - 1 + filteredAreas.length) % filteredAreas.length
          : 0,
      );
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = filteredAreas[activeIndex];
      if (target) {
        handleSelect(target.name);
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-left transition-colors focus:border-[#C90016] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
          open ? 'border-[#C90016]' : 'border-[#DFDBD5] hover:border-[#C9C4BC]'
        } ${compact ? 'h-[38px] text-[13.5px]' : 'h-[42px] text-[14px]'}`}
      >
        <span
          className={`truncate ${
            selectedArea ? 'text-[#18181B]' : 'text-[#71717A]'
          }`}
        >
          {selectedArea || placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#71717A] transition-transform ${
            open ? 'rotate-180 text-[#C90016]' : ''
          }`}
        />
      </button>

      {open && (
        <div
          className="absolute right-0 left-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-[#DFDBD5] bg-white shadow-[0_12px_32px_rgba(24,24,27,0.12)] sm:min-w-[240px]"
          role="dialog"
          aria-label="রাজশাহী শহরের এলাকা খুঁজুন"
        >
          <div className="relative border-b border-[#EFECE8] p-2">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="এলাকা খুঁজুন..."
              autoComplete="off"
              className="h-[36px] w-full rounded-lg border border-[#E7E4DF] bg-[#FAF9F7] pr-8 pl-8 text-[13.5px] text-[#18181B] placeholder:text-[#71717A] focus:border-[#C90016] focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="সার্চ মুছুন"
                className="absolute top-1/2 right-3 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[#71717A] hover:bg-[#EFECE8] hover:text-[#18181B]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <ul
            role="listbox"
            aria-label="রাজশাহী শহরের এলাকা তালিকা"
            className="max-h-60 overflow-y-auto py-1"
          >
            {filteredAreas.length === 0 ? (
              <li className="px-3.5 py-4 text-center text-[13px] text-[#71717A]">
                রাজশাহী শহরের তালিকায় কোনো এলাকা পাওয়া যায়নি।
              </li>
            ) : (
              filteredAreas.map((area, index) => {
                const isSelected = area.name === selectedArea;
                const isHighlighted = index === activeIndex;
                return (
                  <li key={area.name} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => handleSelect(area.name)}
                      className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-[13.5px] transition-colors ${
                        isSelected
                          ? 'bg-[#FDF2F3] font-semibold text-[#C90016]'
                          : isHighlighted
                            ? 'bg-[#FAF9F7] text-[#18181B]'
                            : 'text-[#18181B] hover:bg-[#FAF9F7]'
                      }`}
                    >
                      <span className="truncate">{area.name}</span>
                      {isSelected && (
                        <Check className="h-4 w-4 shrink-0 text-[#C90016]" />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
