interface SectionLabelProps {
  children: string;
}

export function SectionLabel({ children }: SectionLabelProps) {
  return (
    <div className="inline-flex items-center justify-center gap-3">
      <span aria-hidden="true" className="flex items-center gap-1.5">
        <span className="h-px w-6 bg-gradient-to-r from-transparent to-[#D9B472] sm:w-9" />
        <span className="h-1.5 w-1.5 rotate-45 bg-[#C8984E]" />
      </span>
      <p className="font-script text-[1.75rem] leading-tight tracking-[0.015em] text-[#B84E6F] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] sm:text-[2.1rem]">
        {children}
      </p>
      <span aria-hidden="true" className="flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rotate-45 bg-[#C8984E]" />
        <span className="h-px w-6 bg-gradient-to-l from-transparent to-[#D9B472] sm:w-9" />
      </span>
    </div>
  );
}
