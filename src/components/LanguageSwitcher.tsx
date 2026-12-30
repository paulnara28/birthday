import { useEffect, useRef, useState } from 'react';
import { Check, Globe } from 'lucide-react';
import { LANG_OPTIONS, useLanguage } from '../lib/i18n';

interface LanguageSwitcherProps {
  highlight?: boolean;
  onInteract?: () => void;
}

export function LanguageSwitcher({ highlight = false, onInteract }: LanguageSwitcherProps = {}) {
  const { lang, setLang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const current = LANG_OPTIONS.find((opt) => opt.code === lang) || LANG_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          onInteract?.();
          setOpen((o) => !o);
        }}
        aria-label={t.common.languageAria}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border bg-white/90 px-3 text-xs font-medium tracking-[0.02em] text-[#3B2A27] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_6px_16px_-12px_rgba(143,61,87,0.3)] backdrop-blur-md transition duration-200 hover:border-[#D5AC69] hover:bg-white hover:text-[#AE3E60] ${
          highlight
            ? 'border-[#C8984E] ring-3 ring-[#DFBE82]/35'
            : 'border-[#EAD5D1]/90'
        }`}
      >
        <Globe className="h-3.5 w-3.5 text-[#C8984E]" />
        <span>{current.short}</span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t.common.languageAria}
          className="animate-fade-up absolute right-0 z-50 mt-2.5 w-44 overflow-hidden rounded-[20px] border border-[#EEDAD6]/90 bg-[#FFFCFB]/95 pb-1.5 shadow-[0_18px_40px_-14px_rgba(116,42,66,0.28),0_4px_12px_-6px_rgba(200,152,78,0.16)] backdrop-blur-xl"
        >
          <div className="mb-1 h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#DFBE82]/80 to-transparent" />
          <div className="space-y-0.5 px-1.5">
            {LANG_OPTIONS.map((opt) => {
              const active = opt.code === lang;
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    setLang(opt.code);
                    setOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition duration-150 ${
                    active
                      ? 'bg-gradient-to-r from-[#FDF0F3] to-[#FCE9EF]/80 text-[#AE3E60]'
                      : 'text-[#4F3E3B] hover:bg-[#FDF6F5] hover:text-[#2D1F1D]'
                  }`}
                >
                  <span>{opt.label}</span>
                  {active && <Check className="h-3.5 w-3.5 text-[#C8984E]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
