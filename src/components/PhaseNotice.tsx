import { Info } from 'lucide-react';

interface PhaseNoticeProps {
  title: string;
  description: string;
  phaseLabel?: string;
}

export function PhaseNotice({ title, description, phaseLabel }: PhaseNoticeProps) {
  return (
    <div
      role="note"
      className="flex flex-col sm:flex-row sm:items-start gap-3 rounded-lg border border-[#CBD5E1] bg-[#EFF3F8] px-4 py-3.5 text-[#0F172A]"
    >
      <Info className="h-4 w-4 shrink-0 text-[#1D4ED8] mt-0.5" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-semibold">
          <span>{title}</span>
          {phaseLabel ? (
            <>
              <span aria-hidden="true" className="text-[#94A3B8] font-normal">
                ·
              </span>
              <span className="font-mono text-xs font-medium text-[#1D4ED8]">{phaseLabel}</span>
            </>
          ) : null}
        </div>
        <p className="text-xs leading-relaxed text-[#475569]">{description}</p>
      </div>
    </div>
  );
}
