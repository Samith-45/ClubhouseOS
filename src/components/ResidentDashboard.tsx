import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Compass,
  HeartPulse,
  History,
  Layers,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import {
  CLUBHOUSE_FLOORS,
  DEMO_ANNOUNCEMENTS,
  DEMO_BOOKINGS,
  DEMO_EVENTS,
  DEMO_MAINTENANCE_TICKETS,
  RESIDENTIAL_BLOCKS,
} from '../data/communityData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AppRoute,
  type Facility,
  type NotificationRecord,
  type UserProfile,
} from '../types/clubhouse';
import { getComplexTotals, getFloorSummaries, hasSplitOperatingSessions } from '../utils/facilityLogic';
import { AmenityVisual } from './AmenityVisual';
import { OperatingHoursBlock } from './OperatingHoursBlock';
import { PhaseNotice } from './PhaseNotice';

interface ResidentDashboardProps {
  facilities: Facility[];
  profile?: UserProfile | null;
  onNavigate: (route: AppRoute) => void;
  onSelectFacility: (facilityId: string) => void;
  onFilterByFloor: (floor: number) => void;
}

export function ResidentDashboard({
  facilities,
  profile,
  onNavigate,
  onSelectFacility,
  onFilterByFloor,
}: ResidentDashboardProps) {
  const totals = getComplexTotals(RESIDENTIAL_BLOCKS, facilities);
  const floorSummaries = getFloorSummaries(facilities, CLUBHOUSE_FLOORS);
  const featuredIds = ['badminton-court', 'swimming-pool', 'gym'];
  const featuredFacilities = featuredIds
    .map((id) => facilities.find((f) => f.id === id))
    .filter((f): f is NonNullable<typeof f> => Boolean(f));
  const wellnessFacilities = ['gym', 'yoga-room', 'swimming-pool']
    .map((id) => facilities.find((f) => f.id === id))
    .filter((f): f is NonNullable<typeof f> => Boolean(f));

  const activeDemoBookings = DEMO_BOOKINGS.filter((b) => b.status !== 'Cancelled');
  const historyDemoBookings = DEMO_BOOKINGS.slice(0, 3);
  const splitAvailabilityCount = facilities.filter((f) => hasSplitOperatingSessions(f)).length;

  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  useEffect(() => {
    if (!profile?.uid) return;
    let cancelled = false;
    const load = async () => {
      try {
        const snap = await getDocs(
          query(
            collection(db, 'notifications'),
            where('recipientUid', '==', profile.uid),
            limit(5),
          ),
        );
        if (cancelled) return;
        const rows: NotificationRecord[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            recipientUid: String(data.recipientUid ?? ''),
            title: String(data.title ?? ''),
            message: String(data.message ?? ''),
            type: (data.type as NotificationRecord['type']) ?? 'COMMUNITY',
            isRead: Boolean(data.isRead),
            createdAt: data.createdAt,
          };
        });
        rows.sort((a, b) => {
          const aSec = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const bSec = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return bSec - aSec;
        });
        setNotifications(rows);
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.LIST, 'notifications');
        } catch {
          // non-fatal preview fallback
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [profile?.uid]);

  const residenceLabel = profile
    ? `${profile.block}${profile.flatNumber ? `, Flat ${profile.flatNumber}` : ''}`
    : 'Subhishi Polam Residence';
  const greetingName = profile?.fullName?.split(' ')[0] || 'Resident';

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#64748B]">{residenceLabel}</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#091220]">
            Welcome back, {greetingName}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate(AppRoute.FloorGuide)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#EFF3F8] transition-colors whitespace-nowrap shrink-0"
          >
            <Layers className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
            <span>Floor Directory</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate(AppRoute.Facilities)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Explore Facilities</span>
          </button>
        </div>
      </div>

      {/* Honest Auth / Preview Notice */}
      <PhaseNotice
        title="Approved resident workspace"
        phaseLabel="Firebase Auth & RBAC Active"
        description="Your account notifications load live from Firestore. Facility directories reflect the full 3-block complex and 5-floor clubhouse; sample reservations, events, and maintenance tickets below preview upcoming transactional modules."
      />

      {/* KPI Summary Strip */}
      <section
        aria-label="Community overview metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#E2E8F0] rounded-xl border border-[#E2E8F0] overflow-hidden"
      >
        <div className="bg-white p-5">
          <p className="text-xs text-[#64748B]">Clubhouse Spaces</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#091220] tabular-nums">
            {totals.facilityCount}
          </p>
          <p className="mt-1 text-xs text-[#475569] tabular-nums">
            {splitAvailabilityCount} on split daily hours
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-[#64748B]">Upcoming Bookings</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#091220] tabular-nums">
            {activeDemoBookings.length}
          </p>
          <p className="mt-1 text-xs text-[#475569]">Sample schedule entries</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-[#64748B]">Community Events</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#091220] tabular-nums">
            {DEMO_EVENTS.length}
          </p>
          <p className="mt-1 text-xs text-[#475569]">Upcoming sample calendar</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-[#64748B]">Open Maintenance</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#091220] tabular-nums">
            {DEMO_MAINTENANCE_TICKETS.length}
          </p>
          <p className="mt-1 text-xs text-[#475569]">Active advisories (sample)</p>
        </div>
      </section>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          {/* Upcoming Bookings + History Preview */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#091220]">
                  Upcoming reservations (sample)
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Morning 05:00–10:00 AM and Evening 04:00–10:00 PM slot validation active
                </p>
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate(AppRoute.BookingHistory)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#091220] whitespace-nowrap shrink-0"
                >
                  <History className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>History</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(AppRoute.BookingCalendar)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
                >
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Book & validate</span>
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F6F8FB] text-[#64748B]">
                    <th className="py-2.5 px-5 font-medium">Facility</th>
                    <th className="py-2.5 px-4 font-medium">Date & Window</th>
                    <th className="py-2.5 px-4 font-medium">Unit</th>
                    <th className="py-2.5 px-5 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {activeDemoBookings.slice(0, 4).map((booking) => (
                    <tr key={booking.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3 px-5">
                        <button
                          type="button"
                          onClick={() => onSelectFacility(booking.facilityId)}
                          className="font-medium text-[#091220] hover:text-[#1D4ED8] transition-colors text-left"
                        >
                          {booking.facilityName}
                        </button>
                        <p className="text-[11px] text-[#64748B] font-mono">
                          Floor {booking.floor} · {booking.referenceCode}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#334155] whitespace-nowrap tabular-nums">
                        {booking.date} · {booking.startTime}–{booking.endTime}
                      </td>
                      <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                        {booking.unitLabel}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <span
                          className={
                            booking.status === 'Confirmed'
                              ? 'text-[#166534] font-medium'
                              : 'text-[#B45309] font-medium'
                          }
                        >
                          {booking.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-[#E2E8F0] bg-[#F6F8FB] px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
              <span>
                Recent history preview: {historyDemoBookings.map((b) => b.facilityName).join(', ')}
              </span>
              <button
                type="button"
                onClick={() => onNavigate(AppRoute.BookingHistory)}
                className="font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                Open full history
              </button>
            </div>
          </section>

          {/* Upcoming Events & Wellness Activities */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
                <h2 className="font-display text-base font-semibold text-[#091220]">
                  Upcoming events (sample)
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate(AppRoute.Events)}
                  className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
                >
                  View all
                </button>
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {DEMO_EVENTS.slice(0, 3).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onSelectFacility(ev.venueId)}
                    className="w-full px-5 py-3.5 text-left hover:bg-[#F6F8FB] transition-colors space-y-1"
                  >
                    <p className="text-[11px] font-mono text-[#64748B]">
                      {ev.date} · {ev.timeRange}
                    </p>
                    <p className="text-sm font-semibold text-[#091220]">{ev.title}</p>
                    <p className="text-xs text-[#475569]">
                      {ev.venueName} · {ev.status}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
                <div className="flex items-center gap-2">
                  <HeartPulse className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                  <h2 className="font-display text-base font-semibold text-[#091220]">
                    Wellness activities
                  </h2>
                </div>
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {wellnessFacilities.map((fac) => (
                  <button
                    key={fac.id}
                    type="button"
                    onClick={() => onSelectFacility(fac.id)}
                    className="w-full px-5 py-3.5 text-left hover:bg-[#F6F8FB] transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#091220]">{fac.name}</span>
                      <span className="font-mono text-[11px] text-[#64748B]">F{fac.floor}</span>
                    </div>
                    <OperatingHoursBlock facility={fac} variant="card" />
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Five-Floor Quick Directory */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
              <h2 className="font-display text-base font-semibold text-[#091220]">
                Facility availability by floor
              </h2>
              <button
                type="button"
                onClick={() => onNavigate(AppRoute.Facilities)}
                className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
              >
                View all {totals.facilityCount} spaces
              </button>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {floorSummaries.map(({ floor, totalSpaces, bookableSpaces }) => (
                <button
                  key={floor.floor}
                  type="button"
                  onClick={() => onFilterByFloor(floor.floor)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F6F8FB] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium text-[#1D4ED8] tabular-nums">
                        F{floor.floor}
                      </span>
                      <span className="text-sm font-medium text-[#091220] truncate">
                        {floor.theme}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#64748B] truncate">
                      {floor.accessHours} · {totalSpaces} {totalSpaces === 1 ? 'space' : 'spaces'} ({bookableSpaces} reservable)
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#94A3B8] shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>

          {/* Maintenance Snapshot */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
              <h2 className="font-display text-base font-semibold text-[#091220]">
                Maintenance complaints (sample)
              </h2>
              <button
                type="button"
                onClick={() => onNavigate(AppRoute.Maintenance)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
              >
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Maintenance portal</span>
              </button>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {DEMO_MAINTENANCE_TICKETS.map((ticket) => (
                <div
                  key={ticket.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#091220]">{ticket.title}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {ticket.location} · {ticket.category} · {ticket.reportedDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs shrink-0">
                    <span className="text-[#475569]">{ticket.priority} priority</span>
                    <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                    <span className="font-mono text-[#091220]">{ticket.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: AI Assistant Entry + Live Notifications + Featured Venues + Announcements */}
        <div className="lg:col-span-4 space-y-6">
          <section className="rounded-xl border border-[#1E3A5F] bg-[#091220] p-5 text-white space-y-3">
            <div className="flex items-center gap-2 text-[#93C5FD]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span className="text-xs font-mono">AI Assistant Blueprint</span>
            </div>
            <h2 className="font-display text-base font-semibold">
              ClubhouseOS Concierge Preview
            </h2>
            <p className="text-xs leading-relaxed text-[#CBD5E1]">
              Inspect the planned multi-agent workflow for slot recommendations, event coordination, and maintenance triage. Live Gemini responses are not yet connected.
            </p>
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.AiCommand)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#091220] hover:bg-[#EFF3F8] transition-colors"
            >
              <span>Open AI Assistant Preview</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </section>

          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-4">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[#091220]">
                  Your notifications
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(AppRoute.Notifications)}
                className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                All
              </button>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {notifications.length === 0 ? (
                <p className="px-5 py-4 text-xs text-[#64748B]">
                  No personal notifications yet. Approval and status alerts appear here.
                </p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="px-5 py-3.5 space-y-1">
                    <p className="text-[11px] font-mono text-[#64748B]">
                      {n.type} {!n.isRead ? '· Unread' : ''}
                    </p>
                    <p className="text-xs font-semibold text-[#091220]">{n.title}</p>
                    <p className="text-xs text-[#475569] leading-relaxed">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="border-b border-[#E2E8F0] px-5 py-4">
              <h2 className="font-display text-base font-semibold text-[#091220]">
                Featured venues
              </h2>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {featuredFacilities.map((facility) => (
                <button
                  key={facility.id}
                  type="button"
                  onClick={() => onSelectFacility(facility.id)}
                  className="group w-full text-left block hover:bg-[#F8FAFC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
                >
                  <AmenityVisual facility={facility} aspectClass="aspect-[16/9]" />
                  <div className="px-5 py-3.5 space-y-2">
                    <p className="text-[11px] font-mono text-[#64748B]">
                      Floor {facility.floor} · {facility.category}
                    </p>
                    <p className="font-display text-sm font-semibold text-[#091220] group-hover:text-[#1D4ED8] transition-colors">
                      {facility.name}
                    </p>
                    <OperatingHoursBlock facility={facility} variant="card" />
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="border-b border-[#E2E8F0] px-5 py-4">
              <h2 className="font-display text-base font-semibold text-[#091220]">
                Community announcements
              </h2>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {DEMO_ANNOUNCEMENTS.map((item) => (
                <article key={item.id} className="px-5 py-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.dateLabel}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#091220]">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-[#475569]">{item.summary}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
