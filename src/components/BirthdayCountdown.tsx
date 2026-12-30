import { useEffect, useMemo, useState } from 'react';
import { CalendarHeart } from 'lucide-react';
import type { CountdownConfig } from '../types';
import { useLanguage } from '../lib/i18n';

interface BirthdayCountdownProps {
  countdown?: CountdownConfig;
  targetDateRaw?: string;
  celebrationDateLabel: string;
  recipientName: string;
  age: number;
}

const ID_MONTHS: Record<string, number> = {
  januari: 0,
  februari: 1,
  maret: 2,
  april: 3,
  mei: 4,
  juni: 5,
  juli: 6,
  agustus: 7,
  september: 8,
  oktober: 9,
  november: 10,
  desember: 11,
};

function parseCelebrationTimestamp(label: string): number {
  const trimmed = (label || '').trim();
  // ISO format YYYY-MM-DD or YYYY-MM-DDTHH:mm
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s](\d{1,2}):(\d{2}))?/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const hour = isoMatch[4] ? Number(isoMatch[4]) : 0;
    const minute = isoMatch[5] ? Number(isoMatch[5]) : 0;
    return new Date(year, month, day, hour, minute, 0, 0).getTime();
  }
  // Indonesian date format: "1 Januari 2027"
  const idMatch = trimmed.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
  if (idMatch) {
    const day = Number(idMatch[1]);
    const monthIdx = ID_MONTHS[idMatch[2]];
    const year = Number(idMatch[3]);
    if (monthIdx !== undefined) {
      return new Date(year, monthIdx, day, 0, 0, 0, 0).getTime();
    }
  }
  // Fallback: 1 Januari 2027 midnight local time
  return new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
}

interface RemainingTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  arrived: boolean;
}

function getRemaining(targetMs: number): RemainingTime {
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, arrived: true };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds, arrived: false };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function BirthdayCountdown({
  countdown,
  targetDateRaw,
  celebrationDateLabel,
  recipientName,
  age,
}: BirthdayCountdownProps) {
  const { lang, t } = useLanguage();
  const effectiveTarget = countdown?.targetIso || targetDateRaw || celebrationDateLabel;
  const effectiveDateLabel =
    lang === 'id' && countdown?.dateLabel ? countdown.dateLabel : celebrationDateLabel;

  const targetMs = useMemo(
    () => parseCelebrationTimestamp(effectiveTarget),
    [effectiveTarget],
  );
  const [time, setTime] = useState<RemainingTime>(() => getRemaining(targetMs));

  useEffect(() => {
    setTime(getRemaining(targetMs));
    const id = window.setInterval(() => {
      setTime(getRemaining(targetMs));
    }, 1000);
    return () => window.clearInterval(id);
  }, [targetMs]);

  const units = [
    { label: t.countdown.days, value: String(time.days) },
    { label: t.countdown.hours, value: pad2(time.hours) },
    { label: t.countdown.minutes, value: pad2(time.minutes) },
    { label: t.countdown.seconds, value: pad2(time.seconds) },
  ];

  return (
    <div className="pressed-frame animate-fade-up relative mx-auto mt-8 max-w-3xl overflow-hidden rounded-[24px] border border-[#EED9D6] bg-gradient-to-b from-[#FFFFFF]/98 via-[#FFF9FA]/96 to-[#FCF0F3]/96 px-3.5 py-6 text-center sm:mt-10 sm:rounded-[28px] sm:px-9 sm:py-9">
      {/* Subtle sweeping champagne-gold shimmer across card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="animate-shimmer-sweep h-full w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
      </div>
      {/* Top gold hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#DFBE82]/85 to-transparent"
      />
      {/* Soft blush ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 left-1/2 h-36 w-80 -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(245,198,212,0.34)_0%,rgba(245,198,212,0)_70%)]"
      />

      <div className="relative">
        {/* Calligraphy section label with delicate gold hairlines */}
        <div className="inline-flex items-center justify-center gap-2 sm:gap-3">
          <span aria-hidden="true" className="flex items-center gap-1.5">
            <span className="h-px w-4 bg-gradient-to-r from-transparent to-[#D9B472] sm:w-10" />
            <span className="h-1.5 w-1.5 rotate-45 bg-[#C8984E]" />
          </span>
          <p className="inline-flex items-center gap-1.5 font-script text-[1.55rem] leading-tight text-[#B84E6F] sm:text-[2.15rem]">
            <CalendarHeart className="h-4 w-4 shrink-0 text-[#C8984E]" />
            <span>{time.arrived ? t.countdown.arrivedBadge : t.countdown.badge}</span>
          </p>
          <span aria-hidden="true" className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rotate-45 bg-[#C8984E]" />
            <span className="h-px w-4 bg-gradient-to-l from-transparent to-[#D9B472] sm:w-10" />
          </span>
        </div>

        {time.arrived ? (
          <div className="mt-4">
            <p className="heading-editorial pb-1 text-2xl font-semibold leading-[1.2] sm:text-4xl">
              {t.countdown.arrivedTitle(age, recipientName)}
            </p>
            <p className="mx-auto mt-2.5 max-w-md font-serif text-base italic leading-relaxed text-[#6E5652] sm:text-lg">
              {t.countdown.arrivedSub}
            </p>
          </div>
        ) : (
          <>
            <p className="mt-2 font-serif text-sm italic tracking-[0.01em] text-[#6E5652] sm:text-lg">
              {t.countdown.subtitle(age, recipientName, effectiveDateLabel)}
            </p>
            <div className="mt-5 grid grid-cols-4 gap-1.5 sm:mt-6 sm:gap-4">
              {units.map((unit) => (
                <div
                  key={unit.label}
                  className="group relative flex flex-col items-center overflow-hidden rounded-[16px] border border-[#EED9DC] bg-gradient-to-b from-white via-[#FFF7F8] to-[#FCECEF] px-1 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_10px_22px_-16px_rgba(178,88,110,0.34)] transition duration-300 hover:-translate-y-0.5 hover:border-[#DFBE82] hover:shadow-[inset_0_1px_0_rgba(255,255,255,1),0_14px_26px_-16px_rgba(178,88,110,0.42)] sm:rounded-[20px] sm:px-4 sm:py-5"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-[#E5C892]/70 to-transparent"
                  />
                  <p
                    key={unit.value}
                    className="animate-digit-tick heading-editorial pb-0.5 text-[1.4rem] font-semibold leading-none tabular-nums sm:text-[2.75rem]"
                  >
                    {unit.value}
                  </p>
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-0.5 w-3.5 rounded-full bg-gradient-to-r from-transparent via-[#DFBE82] to-transparent sm:mt-2 sm:w-4"
                  />
                  <p className="mt-1 text-[8.5px] font-medium uppercase tracking-[0.08em] text-[#846B67] sm:mt-1.5 sm:text-[11px] sm:tracking-[0.16em]">
                    {unit.label}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
