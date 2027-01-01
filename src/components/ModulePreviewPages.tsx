import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Bell, Check, CheckCircle2, Loader2 } from 'lucide-react';
import { collection, doc, getDocs, limit, query, updateDoc, where } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import {
  AGENT_BLUEPRINTS,
  DEMO_ANNOUNCEMENTS,
  DEMO_BOOKINGS,
  DEMO_EVENTS,
  DEMO_MAINTENANCE_TICKETS,
  DEMO_WORKERS,
  RESIDENTIAL_BLOCKS,
  getDemoDateOffset,
} from '../data/communityData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AppRoute,
  UserRole,
  type Facility,
  type NotificationRecord,
  type OperatingSession,
  type ResidentBlockOption,
  type ScheduleAuditEntry,
  type ValidationResult,
} from '../types/clubhouse';
import { formatRoleLabel } from '../utils/authValidation';
import {
  formatTime12h,
  getComplexTotals,
  getFacilitySessions,
  getMiddayClosureLabel,
  getRouteMeta,
  hasSplitOperatingSessions,
  validateLocalBookingProposal,
} from '../utils/facilityLogic';
import { AdminApprovalQueue } from './AdminApprovalQueue';
import { AdminUserManagement } from './AdminUserManagement';
import { OperatingHoursBlock } from './OperatingHoursBlock';
import { PhaseNotice } from './PhaseNotice';

interface ModulePreviewProps {
  route: AppRoute;
  facilities: Facility[];
  scheduleAuditLogs: ScheduleAuditEntry[];
  onUpdateFacilitySchedule: (
    facilityId: string,
    nextSessions: OperatingSession[],
    note?: string,
  ) => ValidationResult;
  onSelectFacility: (facilityId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export function ModulePreviewPages({
  route,
  facilities,
  scheduleAuditLogs,
  onUpdateFacilitySchedule,
  onSelectFacility,
  onNavigate,
}: ModulePreviewProps) {
  const meta = getRouteMeta(route);
  const totals = getComplexTotals(RESIDENTIAL_BLOCKS, facilities);
  const { user, profile, updateOwnProfile } = useAuth();
  const [selectedRolePreview, setSelectedRolePreview] = useState<UserRole>(UserRole.Resident);

  // Profile editor state
  const [profName, setProfName] = useState(profile?.fullName ?? '');
  const [profPhone, setProfPhone] = useState(profile?.phoneNumber ?? '');
  const [profImage, setProfImage] = useState(profile?.profileImage ?? '');
  const [profBlock, setProfBlock] = useState<ResidentBlockOption>(profile?.block ?? 'Block A');
  const [profFlat, setProfFlat] = useState(profile?.flatNumber ?? '');
  const [profSaving, setProfSaving] = useState(false);
  const [profFeedback, setProfFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Live Firestore notifications state
  const [liveNotifications, setLiveNotifications] = useState<NotificationRecord[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifError, setNotifError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setProfName(profile.fullName ?? '');
    setProfPhone(profile.phoneNumber ?? '');
    setProfImage(profile.profileImage ?? '');
    setProfBlock(profile.block ?? 'Block A');
    setProfFlat(profile.flatNumber ?? '');
  }, [profile]);

  useEffect(() => {
    if (route !== AppRoute.Notifications || !user) return;
    let cancelled = false;
    const loadNotifications = async () => {
      setNotifLoading(true);
      setNotifError(null);
      try {
        const snap = await getDocs(
          query(
            collection(db, 'notifications'),
            where('recipientUid', '==', user.uid),
            limit(30),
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
        setLiveNotifications(rows);
      } catch (err) {
        if (!cancelled) {
          setNotifError('Unable to load account notifications right now.');
          try {
            handleFirestoreError(err, OperationType.LIST, 'notifications');
          } catch {
            // logged cleanly
          }
        }
      } finally {
        if (!cancelled) setNotifLoading(false);
      }
    };
    void loadNotifications();
    return () => {
      cancelled = true;
    };
  }, [route, user]);

  // Booking Calendar validation preview state
  const today = getDemoDateOffset(0);
  const bookableFacilities = facilities.filter((f) => f.isBookable);
  const [checkFacilityId, setCheckFacilityId] = useState<string>(
    bookableFacilities[0]?.id ?? 'badminton-court',
  );
  const [checkDate, setCheckDate] = useState<string>(today);
  const [checkStartTime, setCheckStartTime] = useState<string>('06:00');
  const [checkPartySize, setCheckPartySize] = useState<number>(2);
  const [checkFeedback, setCheckFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  // Admin schedule editor state
  const [editingFacilityId, setEditingFacilityId] = useState<string | null>(null);
  const [editorMode, setEditorMode] = useState<'split' | 'single'>('split');
  const [mStart, setMStart] = useState('05:00');
  const [mEnd, setMEnd] = useState('10:00');
  const [eStart, setEStart] = useState('16:00');
  const [eEnd, setEEnd] = useState('22:00');
  const [sStart, setSStart] = useState('09:00');
  const [sEnd, setSEnd] = useState('22:00');
  const [changeNote, setChangeNote] = useState('');
  const [adminFeedback, setAdminFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const openScheduleEditor = (facility: Facility) => {
    const currentSessions = getFacilitySessions(facility);
    setEditingFacilityId(facility.id);
    setChangeNote('');
    setAdminFeedback(null);
    if (currentSessions.length >= 2) {
      setEditorMode('split');
      setMStart(currentSessions[0].startTime);
      setMEnd(currentSessions[0].endTime);
      setEStart(currentSessions[1].startTime);
      setEEnd(currentSessions[1].endTime);
      setSStart(currentSessions[0].startTime);
      setSEnd(currentSessions[currentSessions.length - 1].endTime);
    } else {
      setEditorMode('single');
      setSStart(currentSessions[0].startTime);
      setSEnd(currentSessions[0].endTime);
      setMStart('05:00');
      setMEnd('10:00');
      setEStart('16:00');
      setEEnd('22:00');
    }
  };

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFacilityId) return;
    const nextSessions: OperatingSession[] =
      editorMode === 'split'
        ? [
            { label: 'Morning', startTime: mStart, endTime: mEnd },
            { label: 'Evening', startTime: eStart, endTime: eEnd },
          ]
        : [{ label: 'Full Day', startTime: sStart, endTime: sEnd }];

    const result = onUpdateFacilitySchedule(editingFacilityId, nextSessions, changeNote);
    if (!result.valid) {
      setAdminFeedback({
        type: 'error',
        text: result.reason ?? 'Unable to update schedule.',
      });
      return;
    }

    const updatedFacility = facilities.find((f) => f.id === editingFacilityId);
    setAdminFeedback({
      type: 'ok',
      text: `Updated schedule for ${updatedFacility?.name ?? editingFacilityId} and recorded an audit entry in this local session.`,
    });
    setEditingFacilityId(null);
    setChangeNote('');
  };

  const handleBookingRuleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const target = facilities.find((f) => f.id === checkFacilityId);
    if (!target) return;
    const result = validateLocalBookingProposal(
      target,
      checkDate,
      checkStartTime,
      checkPartySize,
      DEMO_BOOKINGS,
    );
    if (!result.valid) {
      setCheckFeedback({
        type: 'error',
        text: result.reason ?? 'Reservation request rejected.',
      });
      return;
    }
    setCheckFeedback({
      type: 'ok',
      text: `Valid slot (${formatTime12h(checkStartTime)} – ${formatTime12h(result.endTime!)} on ${checkDate}). No operating-hour or overlap conflicts detected in sample data.`,
    });
  };

  if (route === AppRoute.BookingCalendar || route === AppRoute.BookingHistory) {
    const selectedFacility = facilities.find((f) => f.id === checkFacilityId);
    const middayClosed = selectedFacility ? getMiddayClosureLabel(selectedFacility) : null;
    const splitFacilities = facilities.filter((f) => hasSplitOperatingSessions(f));
    const separateFacilities = facilities.filter((f) => !hasSplitOperatingSessions(f));

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-mono text-[#64748B]">{meta.phase}</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#091220]">
            {meta.label}
          </h1>
        </div>

        <PhaseNotice
          title="Transactional slot locking not yet enabled"
          phaseLabel="Planned for Phase 3"
          description="Entries below are local sample bookings validated against the active facility operating schedules. Atomic Firestore slot-lock transactions, concurrent booking conflict protection, and persistent cancellations require Firebase backend integration."
        />

        {route === AppRoute.BookingCalendar ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Session Policy Overview */}
            <section className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
              <div>
                <h2 className="font-display text-base font-semibold text-[#091220]">
                  Active daily operating sessions
                </h2>
                <p className="mt-1 text-xs text-[#64748B]">
                  {splitFacilities.length} sports, indoor games, gym, and pool venues use split daily sessions;{' '}
                  {separateFacilities.length} event, hospitality, wellness studio, and admin spaces keep independent schedules.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {splitFacilities.slice(0, 4).map((fac) => (
                  <button
                    key={fac.id}
                    type="button"
                    onClick={() => onSelectFacility(fac.id)}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F6F8FB] p-3.5 text-left hover:border-[#94A3B8] transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-semibold text-[#091220]">
                        {fac.name}
                      </span>
                      <span className="font-mono text-[10px] text-[#64748B]">F{fac.floor}</span>
                    </div>
                    <OperatingHoursBlock facility={fac} variant="card" />
                  </button>
                ))}
              </div>
              <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                <span>
                  Also on split schedule: Squash Court, Foosball, Carrom, Chess, Billiards
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate(AppRoute.Facilities)}
                  className="font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
                >
                  Inspect all {facilities.length} spaces
                </button>
              </div>
            </section>

            {/* Quick Validation Form */}
            <section className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#091220]">
                  Booking validation check
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Test morning, evening, midday-closed, boundary, or overlapping times against active schedules.
                </p>
              </div>

              <form onSubmit={handleBookingRuleCheck} className="space-y-3.5">
                <div>
                  <label htmlFor="cal-facility" className="block text-xs font-medium text-[#334155] mb-1">
                    Facility
                  </label>
                  <select
                    id="cal-facility"
                    value={checkFacilityId}
                    onChange={(e) => {
                      setCheckFacilityId(e.target.value);
                      setCheckFeedback(null);
                    }}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  >
                    {bookableFacilities.map((f) => (
                      <option key={f.id} value={f.id}>
                        F{f.floor} · {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedFacility ? (
                  <OperatingHoursBlock facility={selectedFacility} variant="detail" showMiddayNote />
                ) : null}

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="cal-date" className="block text-xs font-medium text-[#334155] mb-1">
                      Date
                    </label>
                    <input
                      id="cal-date"
                      type="date"
                      value={checkDate}
                      onChange={(e) => {
                        setCheckDate(e.target.value);
                        setCheckFeedback(null);
                      }}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs font-mono text-[#0F172A]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cal-time" className="block text-xs font-medium text-[#334155] mb-1">
                      Start Time
                    </label>
                    <input
                      id="cal-time"
                      type="time"
                      value={checkStartTime}
                      onChange={(e) => {
                        setCheckStartTime(e.target.value);
                        setCheckFeedback(null);
                      }}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs font-mono text-[#0F172A]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cal-party" className="block text-xs font-medium text-[#334155] mb-1">
                      Guests
                    </label>
                    <input
                      id="cal-party"
                      type="number"
                      min={1}
                      max={selectedFacility ? selectedFacility.capacity + 2 : 10}
                      value={checkPartySize}
                      onChange={(e) => {
                        setCheckPartySize(Number(e.target.value));
                        setCheckFeedback(null);
                      }}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs font-mono text-[#0F172A]"
                    />
                  </div>
                </div>

                {middayClosed ? (
                  <p className="text-[11px] text-[#64748B]">
                    Midday closed window ({middayClosed}) and cross-break bookings are automatically rejected.
                  </p>
                ) : null}

                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#091220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162944] transition-colors"
                >
                  Validate Proposed Slot
                </button>

                {checkFeedback ? (
                  <div
                    role="status"
                    className={`flex items-start gap-2 rounded-lg border p-3 text-xs leading-relaxed ${
                      checkFeedback.type === 'ok'
                        ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                        : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                    }`}
                  >
                    {checkFeedback.type === 'ok' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <span>{checkFeedback.text}</span>
                  </div>
                ) : null}
              </form>
            </section>
          </div>
        ) : null}

        <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
            <h2 className="font-display text-base font-semibold text-[#091220]">
              Sample reservation ledger ({DEMO_BOOKINGS.length} records)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.Facilities)}
              className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
            >
              Open Facility Explorer
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F6F8FB] text-[#64748B]">
                  <th className="py-2.5 px-5 font-medium">Reference</th>
                  <th className="py-2.5 px-4 font-medium">Facility</th>
                  <th className="py-2.5 px-4 font-medium">Date & Time</th>
                  <th className="py-2.5 px-4 font-medium">Resident (Demo)</th>
                  <th className="py-2.5 px-5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {DEMO_BOOKINGS.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-5 font-mono text-[#64748B] whitespace-nowrap">
                      {b.referenceCode}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onSelectFacility(b.facilityId)}
                        className="font-medium text-[#091220] hover:text-[#1D4ED8] text-left"
                      >
                        {b.facilityName}
                      </button>
                      <span className="ml-1.5 text-[11px] text-[#64748B]">F{b.floor}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[#334155] whitespace-nowrap tabular-nums">
                      {b.date} · {formatTime12h(b.startTime)}–{formatTime12h(b.endTime)}
                    </td>
                    <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                      {b.residentName} · {b.unitLabel}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap text-[#091220]">
                      {b.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (route === AppRoute.Events) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-mono text-[#64748B]">{meta.phase}</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#091220]">
            Event Management
          </h1>
        </div>

        <PhaseNotice
          title="Event workflow & Calendar boundary preview"
          phaseLabel="Planned for Phases 5 & 6"
          description="Sample community events are shown below. Manager approval workflows persist in Phase 5, and the Google Calendar OAuth sync boundary lands in Phase 6 (no live calendar synchronization is active yet)."
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {DEMO_EVENTS.map((ev) => (
            <article
              key={ev.id}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 text-[11px] font-mono text-[#64748B]">
                  <span>Floor {ev.floor}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ev.date}</span>
                </div>
                <h2 className="mt-2 font-display text-base font-semibold text-[#091220]">
                  {ev.title}
                </h2>
                <p className="mt-1 text-xs text-[#475569]">
                  {ev.venueName} · {ev.timeRange}
                </p>
                <p className="mt-2 text-xs text-[#64748B] tabular-nums">
                  {ev.expectedAttendance} expected guests · {ev.organizerUnit}
                </p>
              </div>
              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                <span className="font-medium text-[#0F172A]">{ev.status}</span>
                <button
                  type="button"
                  onClick={() => onSelectFacility(ev.venueId)}
                  className="inline-flex items-center gap-1 text-[#1D4ED8] hover:text-[#1E40AF]"
                >
                  <span>Inspect venue</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  if (route === AppRoute.Maintenance) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-mono text-[#64748B]">{meta.phase}</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#091220]">
            Maintenance Portal
          </h1>
        </div>

        <PhaseNotice
          title="Complaint intake preview"
          phaseLabel="Planned for Phase 5"
          description="Ticket submission, image uploads, worker assignment enforcement, and AI triage recommendations are scheduled for Phases 4–5. Below is the static sample ticket schema."
        />

        <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F6F8FB] text-[#64748B]">
                  <th className="py-2.5 px-5 font-medium">Ticket</th>
                  <th className="py-2.5 px-4 font-medium">Location</th>
                  <th className="py-2.5 px-4 font-medium">Category</th>
                  <th className="py-2.5 px-4 font-medium">Priority</th>
                  <th className="py-2.5 px-4 font-medium">Assigned (Demo)</th>
                  <th className="py-2.5 px-5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {DEMO_MAINTENANCE_TICKETS.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-5">
                      <p className="font-medium text-[#091220]">{t.title}</p>
                      <p className="text-[11px] font-mono text-[#64748B]">{t.ticketCode}</p>
                    </td>
                    <td className="py-3 px-4 text-[#475569]">{t.location}</td>
                    <td className="py-3 px-4 text-[#475569]">{t.category}</td>
                    <td className="py-3 px-4 text-[#334155] font-medium">{t.priority}</td>
                    <td className="py-3 px-4 text-[#475569]">{t.assignedWorker ?? 'Unassigned'}</td>
                    <td className="py-3 px-5 text-right font-mono text-[#091220]">{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (route === AppRoute.AiCommand || route === AppRoute.AuditHistory) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-mono text-[#64748B]">{meta.phase}</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#091220]">
            {route === AppRoute.AiCommand ? 'AI Command Centre Blueprint' : 'Audit & Agent Logs'}
          </h1>
        </div>

        <PhaseNotice
          title="Gemini multi-agent orchestration not yet wired"
          phaseLabel="Planned for Phase 4"
          description="Server-side Gemini API calls and persistent workflow blackboard records are intentionally disabled in Phase 1. Schedule edits made in the Admin preview appear below in session memory only until Firebase Firestore is enabled."
        />

        {route === AppRoute.AuditHistory ? (
          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="border-b border-[#E2E8F0] px-5 py-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#091220]">
                  Operating schedule audit log (local session)
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Records administrator changes validated during this session. Persistent Firestore audit storage arrives with Firebase setup.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(AppRoute.Admin)}
                className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
              >
                Manage schedules
              </button>
            </div>
            {scheduleAuditLogs.length === 0 ? (
              <div className="px-5 py-8 text-xs text-[#64748B]">
                No operating schedule edits recorded in this session yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F6F8FB] text-[#64748B]">
                      <th className="py-2.5 px-5 font-medium">Timestamp</th>
                      <th className="py-2.5 px-4 font-medium">Facility</th>
                      <th className="py-2.5 px-4 font-medium">Previous Schedule</th>
                      <th className="py-2.5 px-4 font-medium">New Schedule</th>
                      <th className="py-2.5 px-5 font-medium">Actor / Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {scheduleAuditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-5 font-mono text-[#64748B] whitespace-nowrap">
                          {log.timestamp}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#091220] whitespace-nowrap">
                          {log.facilityName}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#475569] text-[11px]">
                          {log.previousSummary}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#091220] text-[11px]">
                          {log.nextSummary}
                        </td>
                        <td className="py-3 px-5 text-[#475569]">
                          <span className="font-medium text-[#091220]">{log.changedBy}</span>
                          {log.note ? <p className="text-[11px] text-[#64748B] mt-0.5">{log.note}</p> : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : null}

        <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-[#091220]">
              Shared workflow blackboard schema
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Planned persistent state fields shared across agents during workflow execution.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 font-mono text-xs">
            {[
              'workflowId',
              'requestId',
              'workflowStatus',
              'agentObservations[]',
              'signals[]',
              'unresolvedQuestions[]',
              'proposedActions[]',
              'verificationResult',
              'humanApprovalStatus',
              'executionResult',
              'idempotencyKey',
              'errorRecoveryTrace',
            ].map((field) => (
              <div
                key={field}
                className="rounded-lg border border-[#E2E8F0] bg-[#F6F8FB] px-3 py-2 text-[#0F172A]"
              >
                {field}
              </div>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {AGENT_BLUEPRINTS.map((agent) => (
            <article
              key={agent.id}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[#1D4ED8] font-medium">{agent.code}</span>
                <span className="text-[#64748B]">Planned</span>
              </div>
              <h3 className="font-display text-base font-semibold text-[#091220]">
                {agent.name}
              </h3>
              <p className="text-xs leading-relaxed text-[#475569]">{agent.responsibility}</p>
              <p className="pt-3 border-t border-[#E2E8F0] text-[11px] text-[#64748B]">
                Guardrail: {agent.guardrails}
              </p>
            </article>
          ))}
        </section>
      </div>
    );
  }

  if (route === AppRoute.Admin || route === AppRoute.Workers) {
    const editingFacility = editingFacilityId
      ? facilities.find((f) => f.id === editingFacilityId)
      : undefined;

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-mono text-[#64748B]">{meta.phase}</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#091220]">
            {route === AppRoute.Admin ? 'Admin Dashboard Preview' : 'Staff & Workers Roster Preview'}
          </h1>
        </div>

        <PhaseNotice
          title="Administrator workspace with live RBAC"
          phaseLabel="Authenticated Role: ADMINISTRATOR"
          description="Role assignments and administrator privileges are enforced via Firebase Authentication and Firestore Security Rules. Operating schedule changes below are logged to Firestore when saved by an Administrator."
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs text-[#64748B]">Sample Occupied Units</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#091220] tabular-nums">
              {totals.occupiedUnitsDemo} / {totals.totalUnits}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs text-[#64748B]">Split-Session Venues</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#091220] tabular-nums">
              {facilities.filter((f) => hasSplitOperatingSessions(f)).length} / {facilities.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs text-[#64748B]">Sample Staff Roster</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#091220] tabular-nums">
              {DEMO_WORKERS.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs text-[#64748B]">Session Audit Entries</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#091220] tabular-nums">
              {scheduleAuditLogs.length}
            </p>
          </div>
        </div>

        {/* Facility Operating Schedule Configuration */}
        {route === AppRoute.Admin ? (
          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="border-b border-[#E2E8F0] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-[#091220]">
                  Facility operating schedules configuration
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Sports, indoor games, gym, and pool use official split morning/evening sessions. Banquet halls, party lawn, yoga room, changing rooms, and manager cabin remain separate.
                </p>
              </div>
              <span className="font-mono text-xs text-[#64748B] whitespace-nowrap shrink-0">
                Local preview
              </span>
            </div>

            {adminFeedback ? (
              <div
                role="status"
                className={`mx-5 mt-4 flex items-start gap-2 rounded-lg border p-3 text-xs ${
                  adminFeedback.type === 'ok'
                    ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                    : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                }`}
              >
                {adminFeedback.type === 'ok' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{adminFeedback.text}</span>
              </div>
            ) : null}

            {editingFacility ? (
              <form
                onSubmit={handleSaveSchedule}
                className="mx-5 my-4 rounded-xl border border-[#CBD5E1] bg-[#F6F8FB] p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] text-[#1D4ED8]">
                      Editing Floor {editingFacility.floor} Schedule
                    </p>
                    <h3 className="font-display text-sm font-semibold text-[#091220]">
                      {editingFacility.name}
                    </h3>
                  </div>
                  <div className="inline-flex rounded-lg border border-[#CBD5E1] bg-white p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setEditorMode('split')}
                      aria-pressed={editorMode === 'split'}
                      className={`rounded-md px-3 py-1 font-medium transition-colors ${
                        editorMode === 'split'
                          ? 'bg-[#091220] text-white'
                          : 'text-[#475569] hover:text-[#091220]'
                      }`}
                    >
                      Split Sessions
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorMode('single')}
                      aria-pressed={editorMode === 'single'}
                      className={`rounded-md px-3 py-1 font-medium transition-colors ${
                        editorMode === 'single'
                          ? 'bg-[#091220] text-white'
                          : 'text-[#475569] hover:text-[#091220]'
                      }`}
                    >
                      Single Session
                    </button>
                  </div>
                </div>

                {editorMode === 'split' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 space-y-2">
                      <p className="text-xs font-semibold text-[#091220]">Morning Session</p>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label htmlFor="sched-m-start" className="block text-[11px] text-[#64748B] mb-1">
                            Start
                          </label>
                          <input
                            id="sched-m-start"
                            type="time"
                            value={mStart}
                            onChange={(e) => setMStart(e.target.value)}
                            className="w-full rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label htmlFor="sched-m-end" className="block text-[11px] text-[#64748B] mb-1">
                            End
                          </label>
                          <input
                            id="sched-m-end"
                            type="time"
                            value={mEnd}
                            onChange={(e) => setMEnd(e.target.value)}
                            className="w-full rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 space-y-2">
                      <p className="text-xs font-semibold text-[#091220]">Evening Session</p>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label htmlFor="sched-e-start" className="block text-[11px] text-[#64748B] mb-1">
                            Start
                          </label>
                          <input
                            id="sched-e-start"
                            type="time"
                            value={eStart}
                            onChange={(e) => setEStart(e.target.value)}
                            className="w-full rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label htmlFor="sched-e-end" className="block text-[11px] text-[#64748B] mb-1">
                            End
                          </label>
                          <input
                            id="sched-e-end"
                            type="time"
                            value={eEnd}
                            onChange={(e) => setEEnd(e.target.value)}
                            className="w-full rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:max-w-xs gap-3">
                    <div>
                      <label htmlFor="sched-s-start" className="block text-[11px] text-[#64748B] mb-1">
                        Opening Time
                      </label>
                      <input
                        id="sched-s-start"
                        type="time"
                        value={sStart}
                        onChange={(e) => setSStart(e.target.value)}
                        className="w-full rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="sched-s-end" className="block text-[11px] text-[#64748B] mb-1">
                        Closing Time
                      </label>
                      <input
                        id="sched-s-end"
                        type="time"
                        value={sEnd}
                        onChange={(e) => setSEnd(e.target.value)}
                        className="w-full rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="sched-note" className="block text-xs font-medium text-[#334155] mb-1">
                    Audit note (optional)
                  </label>
                  <input
                    id="sched-note"
                    type="text"
                    value={changeNote}
                    onChange={(e) => setChangeNote(e.target.value)}
                    placeholder="Reason for operating hours adjustment..."
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="rounded-lg bg-[#091220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162944] transition-colors"
                  >
                    Validate & Save Schedule
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFacilityId(null);
                      setAdminFeedback(null);
                    }}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#334155] hover:bg-[#EFF3F8] transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : null}

            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F6F8FB] text-[#64748B]">
                    <th className="py-2.5 px-5 font-medium">Facility</th>
                    <th className="py-2.5 px-4 font-medium">Schedule Type</th>
                    <th className="py-2.5 px-4 font-medium">Operating Hours</th>
                    <th className="py-2.5 px-5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {facilities.map((facility) => {
                    const isSplit = hasSplitOperatingSessions(facility);
                    return (
                      <tr key={facility.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-5">
                          <button
                            type="button"
                            onClick={() => onSelectFacility(facility.id)}
                            className="font-medium text-[#091220] hover:text-[#1D4ED8] text-left"
                          >
                            {facility.name}
                          </button>
                          <p className="text-[11px] font-mono text-[#64748B]">
                            Floor {facility.floor} · {facility.category}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                          {isSplit ? 'Morning / Evening Split' : 'Separate Schedule'}
                        </td>
                        <td className="py-3 px-4">
                          <OperatingHoursBlock facility={facility} variant="table" />
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openScheduleEditor(facility)}
                            className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
                          >
                            Edit hours
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {/* Schedule Change Audit Log inside Admin view */}
        {route === AppRoute.Admin ? (
          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="border-b border-[#E2E8F0] px-5 py-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#091220]">
                  Schedule change audit log ({scheduleAuditLogs.length})
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Operating hours edits made during this session (appended to Firestore `scheduleAuditLogs` for Administrators).
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(AppRoute.AuditHistory)}
                className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
              >
                Full audit view
              </button>
            </div>
            {scheduleAuditLogs.length === 0 ? (
              <div className="px-5 py-6 text-xs text-[#64748B]">
                No schedule edits recorded yet. Click &ldquo;Edit hours&rdquo; above to test validation and audit logging.
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {scheduleAuditLogs.map((entry) => (
                  <div key={entry.id} className="px-5 py-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="font-medium text-[#091220]">
                        {entry.facilityName}{' '}
                        <span className="font-normal text-[#64748B]">· {entry.changedBy}</span>
                      </p>
                      <p className="font-mono text-[11px] text-[#475569]">
                        {entry.previousSummary} → {entry.nextSummary}
                      </p>
                      {entry.note ? <p className="text-[11px] text-[#64748B]">{entry.note}</p> : null}
                    </div>
                    <span className="font-mono text-[11px] text-[#64748B] whitespace-nowrap shrink-0">
                      {entry.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : null}

        {route === AppRoute.Admin ? <AdminApprovalQueue /> : null}

        {route === AppRoute.Admin ? <AdminUserManagement /> : null}

        <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="border-b border-[#E2E8F0] px-5 py-4">
            <h2 className="font-display text-base font-semibold text-[#091220]">
              Sample staff & maintenance roster
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F6F8FB] text-[#64748B]">
                  <th className="py-2.5 px-5 font-medium">Name</th>
                  <th className="py-2.5 px-4 font-medium">Specialty</th>
                  <th className="py-2.5 px-4 font-medium">Shift Window</th>
                  <th className="py-2.5 px-4 font-medium text-right">Assigned</th>
                  <th className="py-2.5 px-5 font-medium text-right">Availability (Demo)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {DEMO_WORKERS.map((w) => (
                  <tr key={w.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-5 font-medium text-[#091220]">{w.name}</td>
                    <td className="py-3 px-4 text-[#475569]">{w.specialty}</td>
                    <td className="py-3 px-4 font-mono text-[#334155] tabular-nums">{w.shift}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{w.assignedCount}</td>
                    <td className="py-3 px-5 text-right text-[#0F172A]">{w.availability}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Notifications, Profile, or Auth Preview
  if (route === AppRoute.Notifications) {
    const handleMarkRead = async (notifId: string) => {
      try {
        await updateDoc(doc(db, 'notifications', notifId), { isRead: true });
        setLiveNotifications((prev) =>
          prev.map((item) => (item.id === notifId ? { ...item, isRead: true } : item)),
        );
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, `notifications/${notifId}`);
        } catch {
          setNotifError('Unable to update notification status.');
        }
      }
    };

    const unreadCount = liveNotifications.filter((n) => !n.isRead).length;

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-mono text-[#64748B]">Account & Community Feed</p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#091220]">
              Notifications
            </h1>
          </div>
          {unreadCount > 0 ? (
            <p className="text-xs font-medium text-[#1D4ED8] tabular-nums">
              {unreadCount} unread {unreadCount === 1 ? 'update' : 'updates'}
            </p>
          ) : null}
        </div>

        <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="border-b border-[#E2E8F0] px-5 py-4 flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#091220]">
              Your account notifications
            </h2>
          </div>

          {notifLoading ? (
            <div className="px-5 py-6 flex items-center gap-2 text-xs text-[#64748B]">
              <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
              <span>Loading notifications...</span>
            </div>
          ) : notifError ? (
            <div className="px-5 py-4 text-xs text-[#991B1B] bg-[#FEF2F2]">{notifError}</div>
          ) : liveNotifications.length === 0 ? (
            <div className="px-5 py-6 text-xs text-[#64748B]">
              No account-specific notifications yet. Approvals, role updates, and status messages will appear here automatically.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {liveNotifications.map((n) => (
                <div
                  key={n.id}
                  className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    n.isRead ? 'bg-white' : 'bg-[#F8FAFC]'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-mono text-[#64748B]">
                      <span>{n.type}</span>
                      {!n.isRead ? (
                        <span className="font-semibold text-[#1D4ED8]">Unread</span>
                      ) : null}
                    </div>
                    <h3 className="text-sm font-semibold text-[#091220]">{n.title}</h3>
                    <p className="text-xs text-[#475569] leading-relaxed">{n.message}</p>
                  </div>
                  {!n.isRead ? (
                    <button
                      type="button"
                      onClick={() => void handleMarkRead(n.id)}
                      className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] hover:bg-[#EFF3F8] shrink-0"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark read</span>
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="border-b border-[#E2E8F0] px-5 py-4">
            <h2 className="font-display text-base font-semibold text-[#091220]">
              Community advisories (sample)
            </h2>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {DEMO_ANNOUNCEMENTS.map((a) => (
              <div key={a.id} className="p-5 space-y-1">
                <p className="text-xs text-[#64748B]">
                  {a.category} · {a.author} · {a.dateLabel}
                </p>
                <h3 className="font-display text-sm font-semibold text-[#091220]">{a.title}</h3>
                <p className="text-xs text-[#475569] leading-relaxed">{a.summary}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (route === AppRoute.Profile) {
    const handleSaveProfile = async (e: React.FormEvent) => {
      e.preventDefault();
      setProfFeedback(null);
      if (profName.trim().length < 2) {
        setProfFeedback({ type: 'error', text: 'Full name must be at least 2 characters.' });
        return;
      }
      setProfSaving(true);
      try {
        await updateOwnProfile({
          fullName: profName,
          phoneNumber: profPhone,
          profileImage: profImage,
          block: profBlock,
          flatNumber: profFlat,
        });
        setProfFeedback({ type: 'ok', text: 'Profile updated in Firestore.' });
      } catch (err) {
        setProfFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Unable to save profile changes.',
        });
      } finally {
        setProfSaving(false);
      }
    };

    return (
      <div className="space-y-6 max-w-2xl">
        <div>
          <p className="text-xs font-mono text-[#64748B]">Account</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#091220]">
            User Profile
          </h1>
        </div>

        <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
            <div>
              <p className="text-xs text-[#64748B]">Email address</p>
              <p className="font-mono text-sm text-[#091220]">{profile?.email ?? '—'}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#64748B]">Verified role</p>
              <p className="text-sm font-semibold text-[#1D4ED8]">
                {formatRoleLabel(profile?.role)}
              </p>
            </div>
          </div>

          {profFeedback ? (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                profFeedback.type === 'ok'
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                  : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
              }`}
            >
              {profFeedback.type === 'ok' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{profFeedback.text}</span>
            </div>
          ) : null}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-[#334155] mb-1">
                Full name
              </label>
              <input
                id="prof-name"
                type="text"
                value={profName}
                onChange={(e) => setProfName(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-phone" className="block text-xs font-medium text-[#334155] mb-1">
                Phone number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={profPhone}
                onChange={(e) => setProfPhone(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-image" className="block text-xs font-medium text-[#334155] mb-1">
                Profile photo URL (optional HTTPS link)
              </label>
              <input
                id="prof-image"
                type="url"
                value={profImage}
                onChange={(e) => setProfImage(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-block" className="block text-xs font-medium text-[#334155] mb-1">
                  Block
                </label>
                <select
                  id="prof-block"
                  value={profBlock}
                  onChange={(e) => setProfBlock(e.target.value as ResidentBlockOption)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="Block A">Block A</option>
                  <option value="Block B">Block B</option>
                  <option value="Block C">Block C</option>
                  <option value="Staff">Staff</option>
                  <option value="N/A">Not Applicable</option>
                </select>
              </div>
              <div>
                <label htmlFor="prof-flat" className="block text-xs font-medium text-[#334155] mb-1">
                  Flat / Unit
                </label>
                <input
                  id="prof-flat"
                  type="text"
                  value={profFlat}
                  onChange={(e) => setProfFlat(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </div>

            <p className="text-[11px] text-[#64748B]">
              Role assignments and account status can only be modified by an authorized Administrator.
            </p>

            <button
              type="submit"
              disabled={profSaving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#091220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162944] disabled:opacity-60"
            >
              {profSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
              <span>{profSaving ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </form>
        </section>
      </div>
    );
  }

  // Administration -> Access Control (moved out of public Sign In path)
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono text-[#64748B]">Administration · RBAC</p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#091220]">
          Access Control & Role Management
        </h1>
      </div>

      <PhaseNotice
        title="Firebase Authentication & Firestore RBAC active"
        phaseLabel="Protected Admin Area"
        description="New users complete multi-step onboarding and enter PENDING status until approved by an Administrator. Privileges are read from protected Firestore `users/{uid}` records and enforced by Firestore Security Rules."
      />

      <AdminApprovalQueue />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#091220]">
            Active role definitions
          </h2>
          <div className="space-y-2">
            {Object.values(UserRole).map((roleItem) => (
              <button
                key={roleItem}
                type="button"
                onClick={() => setSelectedRolePreview(roleItem)}
                aria-pressed={selectedRolePreview === roleItem}
                className={`w-full text-left rounded-lg border px-4 py-3 text-xs font-medium transition-colors ${
                  selectedRolePreview === roleItem
                    ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F6F8FB]'
                }`}
              >
                {roleItem}
              </button>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
          <p className="text-xs font-mono text-[#1D4ED8]">Role Permission Scope</p>
          <h2 className="font-display text-lg font-bold text-[#091220]">
            {selectedRolePreview}
          </h2>
          <p className="text-sm text-[#475569] leading-relaxed">
            {selectedRolePreview === UserRole.Resident &&
              'Browse clubhouse facilities, reserve courts and studios with conflict protection, submit maintenance complaints, view community announcements, and manage personal profile details.'}
            {selectedRolePreview === UserRole.Manager &&
              'Oversee operating hours and venue rules, review Banquet Hall and Party Lawn event proposals, triage maintenance tickets, and coordinate worker shifts.'}
            {selectedRolePreview === UserRole.Administrator &&
              'Full operational oversight across resident records, staff role provisioning, operating schedule configuration, audit logs, and community access control.'}
            {selectedRolePreview === UserRole.Worker &&
              'View assigned maintenance tickets, follow floor-specific work instructions, record progress updates, and close completed tasks.'}
          </p>
          <div className="pt-4 border-t border-[#E2E8F0] text-xs text-[#64748B]">
            Redirect mapping: Resident → /resident/dashboard · Manager → /manager/dashboard · Worker → /worker/dashboard · Administrator → /admin/dashboard
          </div>
        </section>
      </div>

      <AdminUserManagement />
    </div>
  );
}
