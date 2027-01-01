import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Shield,
  Sunrise,
  Sunset,
  Users,
} from 'lucide-react';
import {
  CLUBHOUSE_FLOORS,
  DEMO_BOOKINGS,
  getDemoDateOffset,
} from '../data/communityData';
import { SPORTS_HISTORY } from '../data/communityContent';
import type { Facility } from '../types/clubhouse';
import {
  formatOperatingHoursSummary,
  formatTime12h,
  generateTimeSlots,
  getFacilitySessions,
  getMiddayClosureLabel,
  getRelatedFacilities,
  validateLocalBookingProposal,
} from '../utils/facilityLogic';
import { AmenityVisual } from './AmenityVisual';
import { OperatingHoursBlock } from './OperatingHoursBlock';
import { PhaseNotice } from './PhaseNotice';

interface AmenityDetailPageProps {
  facility: Facility;
  facilities: Facility[];
  onBack: () => void;
  onSelectFacility: (facilityId: string) => void;
}

export function AmenityDetailPage({
  facility,
  facilities,
  onBack,
  onSelectFacility,
}: AmenityDetailPageProps) {
  const today = getDemoDateOffset(0);
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [customStartTime, setCustomStartTime] = useState<string>('');
  const [partySize, setPartySize] = useState<number>(Math.min(2, facility.capacity));
  const [validationMessage, setValidationMessage] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const floorMeta = CLUBHOUSE_FLOORS.find((f) => f.floor === facility.floor)!;
  const sportHistory = SPORTS_HISTORY.find((s) => s.facilityId === facility.id);
  const related = useMemo(
    () => getRelatedFacilities(facilities, facility, 3),
    [facilities, facility],
  );
  const sessions = useMemo(() => getFacilitySessions(facility), [facility]);
  const middayClosed = useMemo(() => getMiddayClosureLabel(facility), [facility]);
  const timeSlots = useMemo(
    () => generateTimeSlots(facility, selectedDate, DEMO_BOOKINGS),
    [facility, selectedDate],
  );

  const handleDateChange = (newDate: string) => {
    setSelectedDate(newDate);
    setSelectedSlot('');
    setValidationMessage(null);
  };

  const handlePreviewCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const candidateTime = customStartTime.trim() || selectedSlot;
    if (!candidateTime) {
      setValidationMessage({
        type: 'error',
        text: 'Select a time slot or enter a custom start time before running a validation preview.',
      });
      return;
    }
    const result = validateLocalBookingProposal(
      facility,
      selectedDate,
      candidateTime,
      partySize,
      DEMO_BOOKINGS,
    );
    if (!result.valid) {
      setValidationMessage({
        type: 'error',
        text: result.reason ?? 'Selected slot cannot be reserved.',
      });
    } else {
      setValidationMessage({
        type: 'ok',
        text: facility.requiresApproval
          ? `Local preview passed (${selectedDate}, ${formatTime12h(candidateTime)}–${formatTime12h(result.endTime!)} for ${partySize} guests). In Phase 3/5 this request routes to Manager Cabin approval — no database record was written.`
          : `Local preview passed (${selectedDate}, ${formatTime12h(candidateTime)}–${formatTime12h(result.endTime!)} for ${partySize} guests). No conflict found in sample data; atomic Firestore slot locking arrives in Phase 3.`,
      });
    }
  };

  return (
    <div className="space-y-8">
      {/* Back navigation */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#475569] hover:text-[#091220] transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Facility Explorer</span>
      </button>

      {/* Main Split Header & Visual */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#0F1D32]">
          <AmenityVisual facility={facility} aspectClass="aspect-[4/3] lg:h-full lg:aspect-auto" />
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#64748B]">
              <span className="text-[#1D4ED8] font-medium">Floor {facility.floor}</span>
              <span aria-hidden="true">·</span>
              <span>{facility.category}</span>
              <span aria-hidden="true">·</span>
              <span>{facility.statusDemo} (demo)</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#091220]">
              {facility.name}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              {facility.longDescription}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-[#E2E8F0] space-y-4">
            <OperatingHoursBlock facility={facility} variant="detail" showMiddayNote />

            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-xs">
              <div>
                <dt className="text-[#64748B] flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
                  <span>Location</span>
                </dt>
                <dd className="mt-1 font-medium text-[#091220]">{facility.wing}</dd>
              </div>
              <div>
                <dt className="text-[#64748B] flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
                  <span>Capacity (unverified)</span>
                </dt>
                <dd className="mt-1 font-mono font-medium text-[#091220] tabular-nums">
                  Up to {facility.capacity} people
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#64748B] flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
                  <span>Booking Policy</span>
                </dt>
                <dd className="mt-1 font-medium text-[#091220]">
                  {!facility.isBookable
                    ? 'Shared / Desk Access'
                    : facility.requiresApproval
                      ? 'Manager Approval'
                      : 'Direct Reservation'}
                </dd>
              </div>
              <div className="col-span-2 pt-3 border-t border-[#E2E8F0] flex flex-wrap justify-between gap-2 text-[#475569]">
                <span>Dimensions: {facility.dimensionsLabel}</span>
                <span className="font-mono tabular-nums">{facility.areaSqFt.toLocaleString()} sq ft</span>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Rules, Equipment & Local Booking Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {sportHistory ? (
            <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
              <div>
                <p className="font-mono text-[11px] text-[#1D4ED8]">History & Benefits</p>
                <h2 className="mt-1 font-display text-base font-semibold text-[#091220]">
                  About {sportHistory.name}
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-[#334155]">
                {sportHistory.historicalBackground} {sportHistory.originsAndDevelopment}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#E2E8F0] text-xs leading-relaxed text-[#475569]">
                <div>
                  <p className="font-semibold text-[#091220] mb-1">Key benefits</p>
                  <p>{sportHistory.benefits}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#091220] mb-1">Skills developed</p>
                  <p>{sportHistory.skillsDeveloped.join(' · ')}</p>
                </div>
              </div>
            </section>
          ) : null}

          <section className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <h2 className="font-display text-base font-semibold text-[#091220]">
              Operating rules
            </h2>
            <ul className="mt-4 divide-y divide-[#E2E8F0] text-sm text-[#334155]">
              {facility.rules.map((rule, index) => (
                <li key={rule} className="py-3 first:pt-0 last:pb-0 flex gap-3">
                  <span className="font-mono text-xs text-[#94A3B8] pt-0.5 tabular-nums">
                    0{index + 1}
                  </span>
                  <span className="leading-relaxed">{rule}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <h2 className="font-display text-base font-semibold text-[#091220]">
              Equipment & fixtures
            </h2>
            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#334155]">
              {facility.equipment.map((item) => (
                <li
                  key={item}
                  className="rounded-md bg-[#F6F8FB] px-3.5 py-2.5"
                >
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-[#64748B]">
              Typical demand note: {facility.peakHoursNote}. Floor level: {floorMeta.elevationLabel}.
            </p>
          </section>
        </div>

        {/* Interactive Local Availability Preview */}
        <section className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
          <div>
            <p className="text-[11px] font-mono text-[#1D4ED8]">
              Local Conflict Check Preview · Phase 1
            </p>
            <h2 className="mt-1 font-display text-base font-semibold text-[#091220]">
              Availability preview
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Evaluates selected slots locally against demonstration bookings. Persistent
              Firestore transactions are scheduled for Phase 3.
            </p>
          </div>

          {!facility.isBookable ? (
            <PhaseNotice
              title="No reservation required"
              description={`${facility.name} operates as a shared or administrative space (${formatOperatingHoursSummary(facility)}) rather than a slot-booked facility.`}
            />
          ) : (
            <form onSubmit={handlePreviewCheck} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="preview-date"
                    className="block text-xs font-medium text-[#334155] mb-1.5"
                  >
                    Date
                  </label>
                  <input
                    id="preview-date"
                    type="date"
                    value={selectedDate}
                    min={today}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="preview-party"
                    className="block text-xs font-medium text-[#334155] mb-1.5"
                  >
                    Attendees (max {facility.capacity})
                  </label>
                  <input
                    id="preview-party"
                    type="number"
                    min={1}
                    max={facility.capacity + 2}
                    value={partySize}
                    onChange={(e) => setPartySize(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#334155]">
                    Select slot ({facility.slotDurationMinutes} min)
                  </p>
                  {sessions.length > 1 ? (
                    <span className="text-[11px] font-mono text-[#64748B]">
                      Split daily schedule
                    </span>
                  ) : null}
                </div>

                {sessions.map((session, sIdx) => {
                  const sessionSlots = timeSlots.filter(
                    (slot) => slot.sessionLabel === session.label,
                  );
                  return (
                    <div key={`${session.label}-${session.startTime}`} className="space-y-2">
                      {sIdx > 0 && middayClosed ? (
                        <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-[11px] text-[#64748B] flex items-center justify-between gap-2">
                          <span>Midday Break (Bookings Closed)</span>
                          <span className="font-mono tabular-nums">{middayClosed}</span>
                        </div>
                      ) : null}

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#091220]">
                          {session.label === 'Morning' ? (
                            <Sunrise className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
                          ) : session.label === 'Evening' ? (
                            <Sunset className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                          ) : null}
                          <span>{session.label} Session</span>
                        </span>
                        <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                          {formatTime12h(session.startTime)} – {formatTime12h(session.endTime)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {sessionSlots.map((slot) => {
                          const isSelected = !customStartTime.trim() && selectedSlot === slot.startTime;
                          const isBooked = slot.status === 'booked';
                          return (
                            <button
                              key={slot.startTime}
                              type="button"
                              onClick={() => {
                                setSelectedSlot(slot.startTime);
                                setCustomStartTime('');
                                setValidationMessage(null);
                              }}
                              aria-pressed={isSelected}
                              className={`rounded-lg border px-2.5 py-2 text-left text-[11px] font-mono transition-colors ${
                                isSelected && isBooked
                                  ? 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] font-medium ring-1 ring-[#DC2626]/30'
                                  : isSelected
                                    ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8] font-medium'
                                    : isBooked
                                      ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                                      : 'border-[#E2E8F0] bg-white text-[#334155] hover:border-[#94A3B8]'
                              }`}
                            >
                              <div className="tabular-nums">
                                {slot.startTime}–{slot.endTime}
                              </div>
                              <div className="font-sans text-[10px] mt-0.5 opacity-80">
                                {isBooked
                                  ? 'Sample booked'
                                  : slot.status === 'approval-required'
                                    ? 'Needs approval'
                                    : slot.status === 'closed'
                                      ? 'Closed'
                                      : 'Open (demo)'}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                <div className="pt-3 border-t border-[#E2E8F0]">
                  <label
                    htmlFor="preview-custom-time"
                    className="block text-[11px] font-medium text-[#475569] mb-1"
                  >
                    Or test a specific start time (24h, e.g. 12:00 midday or 09:30 boundary)
                  </label>
                  <input
                    id="preview-custom-time"
                    type="time"
                    value={customStartTime}
                    onChange={(e) => {
                      setCustomStartTime(e.target.value);
                      setValidationMessage(null);
                    }}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-[#091220] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#162944] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
              >
                Run Local Validation Preview
              </button>

              {validationMessage ? (
                <div
                  role="status"
                  className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs leading-relaxed ${
                    validationMessage.type === 'ok'
                      ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                      : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                  }`}
                >
                  {validationMessage.type === 'ok' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{validationMessage.text}</span>
                </div>
              ) : null}
            </form>
          )}
        </section>
      </div>

      {/* Related Facilities */}
      <section className="pt-4 border-t border-[#E2E8F0]">
        <h2 className="font-display text-base font-semibold text-[#091220] mb-4">
          Nearby or similar spaces
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {related.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectFacility(item.id)}
              className="group text-left rounded-xl border border-[#E2E8F0] bg-white overflow-hidden hover:border-[#94A3B8] transition-colors"
            >
              <AmenityVisual facility={item} aspectClass="aspect-[16/10]" />
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-[#64748B]">
                    Floor {item.floor} · {item.category}
                  </p>
                  <p className="mt-0.5 font-display text-sm font-semibold text-[#091220] group-hover:text-[#1D4ED8] truncate">
                    {item.name}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-[#94A3B8] shrink-0" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
