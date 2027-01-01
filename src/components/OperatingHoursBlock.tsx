import { Clock, Sunrise, Sunset } from 'lucide-react';
import type { Facility } from '../types/clubhouse';
import {
  formatTime12h,
  getFacilitySessions,
  getMiddayClosureLabel,
} from '../utils/facilityLogic';

interface OperatingHoursBlockProps {
  facility: Facility;
  variant?: 'detail' | 'card' | 'table';
  showMiddayNote?: boolean;
}

export function OperatingHoursBlock({
  facility,
  variant = 'detail',
  showMiddayNote = false,
}: OperatingHoursBlockProps) {
  const sessions = getFacilitySessions(facility);
  const isSplit = sessions.length > 1;
  const middayClosed = getMiddayClosureLabel(facility);

  const renderSessionIcon = (label: string, className: string) => {
    if (label === 'Morning') {
      return <Sunrise className={className} aria-hidden="true" />;
    }
    if (label === 'Evening') {
      return <Sunset className={className} aria-hidden="true" />;
    }
    return <Clock className={className} aria-hidden="true" />;
  };

  if (variant === 'table') {
    if (!isSplit) {
      return (
        <span className="inline-flex items-center gap-1.5 font-mono text-[#334155] tabular-nums whitespace-nowrap">
          <Clock className="h-3.5 w-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
          <span>
            {formatTime12h(sessions[0].startTime)} – {formatTime12h(sessions[0].endTime)}
          </span>
        </span>
      );
    }

    return (
      <div className="space-y-1 font-mono text-[11px] text-[#334155] tabular-nums">
        {sessions.map((session) => (
          <div key={`${session.label}-${session.startTime}`} className="flex items-center gap-1.5 whitespace-nowrap">
            {renderSessionIcon(
              session.label,
              session.label === 'Morning'
                ? 'h-3.5 w-3.5 text-[#B45309] shrink-0'
                : 'h-3.5 w-3.5 text-[#1D4ED8] shrink-0',
            )}
            <span className="font-sans text-[#64748B]">{session.label}:</span>
            <span>
              {formatTime12h(session.startTime)} – {formatTime12h(session.endTime)}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'card') {
    if (!isSplit) {
      return (
        <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#475569] tabular-nums">
          <Clock className="h-3.5 w-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
          <span>
            {formatTime12h(sessions[0].startTime)} – {formatTime12h(sessions[0].endTime)}
          </span>
        </div>
      );
    }

    return (
      <div className="space-y-1 font-mono text-[11px] text-[#334155] tabular-nums">
        {sessions.map((session) => (
          <div key={`${session.label}-${session.startTime}`} className="flex items-center gap-1.5">
            {renderSessionIcon(
              session.label,
              session.label === 'Morning'
                ? 'h-3.5 w-3.5 text-[#B45309] shrink-0'
                : 'h-3.5 w-3.5 text-[#1D4ED8] shrink-0',
            )}
            <span className="font-sans font-medium text-[#475569]">{session.label}:</span>
            <span>
              {formatTime12h(session.startTime)} – {formatTime12h(session.endTime)}
            </span>
          </div>
        ))}
      </div>
    );
  }

  // Detail variant: displays exact structured layout requested
  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-[#F6F8FB] p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#091220]">Operating Hours</p>
        {!isSplit ? (
          <span className="text-[10px] font-mono text-[#64748B]">Separate schedule</span>
        ) : null}
      </div>

      {isSplit ? (
        <div className="space-y-1.5">
          {sessions.map((session) => (
            <div
              key={`${session.label}-${session.startTime}`}
              className="flex items-center gap-2 text-xs text-[#0F172A]"
            >
              {renderSessionIcon(
                session.label,
                session.label === 'Morning'
                  ? 'h-4 w-4 text-[#B45309] shrink-0'
                  : 'h-4 w-4 text-[#1D4ED8] shrink-0',
              )}
              <span className="font-medium text-[#334155]">{session.label}:</span>
              <span className="font-mono font-medium text-[#091220] tabular-nums">
                {formatTime12h(session.startTime)} – {formatTime12h(session.endTime)}
              </span>
            </div>
          ))}
          {showMiddayNote && middayClosed ? (
            <p className="pt-1.5 border-t border-[#E2E8F0] text-[11px] text-[#64748B]">
              Closed midday: <span className="font-mono tabular-nums">{middayClosed}</span>
            </p>
          ) : null}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-[#0F172A]">
          <Clock className="h-4 w-4 text-[#64748B] shrink-0" aria-hidden="true" />
          <span className="font-mono font-medium text-[#091220] tabular-nums">
            {formatTime12h(sessions[0].startTime)} – {formatTime12h(sessions[0].endTime)}
          </span>
        </div>
      )}
    </div>
  );
}
