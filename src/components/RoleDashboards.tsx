import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Loader2,
  LogIn,
  LogOut,
  Users,
  Wrench,
} from 'lucide-react';
import {
  addDoc,
  collection,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  DEMO_EVENTS,
  DEMO_MAINTENANCE_TICKETS,
  DEMO_WORKERS,
} from '../data/communityData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AppRoute,
  type AttendanceLog,
  type Facility,
  type NotificationRecord,
  type UserProfile,
} from '../types/clubhouse';
import { hasSplitOperatingSessions } from '../utils/facilityLogic';
import { OperatingHoursBlock } from './OperatingHoursBlock';
import { PhaseNotice } from './PhaseNotice';

interface RoleDashboardProps {
  profile: UserProfile | null;
  facilities: Facility[];
  onNavigate: (route: AppRoute) => void;
  onSelectFacility: (facilityId: string) => void;
}

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatLogTime(ts: unknown): string {
  if (ts && typeof ts === 'object' && 'seconds' in ts && typeof (ts as { seconds: unknown }).seconds === 'number') {
    return new Date((ts as { seconds: number }).seconds * 1000).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }
  return 'Just now';
}

function parseAttendanceDoc(id: string, data: Record<string, unknown>): AttendanceLog {
  return {
    id,
    workerUid: String(data.workerUid ?? ''),
    workerName: String(data.workerName ?? 'Staff Member'),
    department: String(data.department ?? 'General maintenance'),
    action: data.action === 'CHECK_OUT' ? 'CHECK_OUT' : 'CHECK_IN',
    dateKey: String(data.dateKey ?? getTodayDateKey()),
    timestamp: data.timestamp,
  };
}

export function ManagerDashboard({
  profile,
  facilities,
  onNavigate,
  onSelectFacility,
}: RoleDashboardProps) {
  const splitVenues = facilities.filter((f) => hasSplitOperatingSessions(f));
  const pendingEvents = DEMO_EVENTS.filter((e) => e.status !== 'Approved');
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [logsError, setLogsError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadAttendance = async () => {
      setLoadingLogs(true);
      setLogsError(null);
      try {
        const snap = await getDocs(query(collection(db, 'attendanceLogs'), limit(30)));
        if (cancelled) return;
        const rows = snap.docs.map((d) =>
          parseAttendanceDoc(d.id, d.data() as Record<string, unknown>),
        );
        rows.sort((a, b) => {
          const aSec = (a.timestamp as { seconds?: number } | undefined)?.seconds ?? 0;
          const bSec = (b.timestamp as { seconds?: number } | undefined)?.seconds ?? 0;
          return bSec - aSec;
        });
        setAttendanceLogs(rows);
      } catch (err) {
        if (!cancelled) {
          setLogsError('Live worker attendance logs could not be loaded.');
          try {
            handleFirestoreError(err, OperationType.LIST, 'attendanceLogs');
          } catch {
            // logged cleanly
          }
        }
      } finally {
        if (!cancelled) setLoadingLogs(false);
      }
    };
    void loadAttendance();
    return () => {
      cancelled = true;
    };
  }, []);

  const todayKey = getTodayDateKey();
  const todayLogs = attendanceLogs.filter((l) => l.dateKey === todayKey);
  const latestByWorker = new Map<string, AttendanceLog>();
  for (const log of todayLogs) {
    if (!latestByWorker.has(log.workerUid)) {
      latestByWorker.set(log.workerUid, log);
    }
  }
  const checkedInCount = Array.from(latestByWorker.values()).filter(
    (l) => l.action === 'CHECK_IN',
  ).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#64748B]">
            {profile?.department || 'Clubhouse Operations'} · {profile?.fullName ?? 'Manager Workspace'}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#091220]">
            Manager Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate(AppRoute.Workers)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#EFF3F8] transition-colors whitespace-nowrap shrink-0"
          >
            <Users className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
            <span>Staff Roster</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate(AppRoute.Events)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
          >
            <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Review Events</span>
          </button>
        </div>
      </div>

      <PhaseNotice
        title="Manager operations workspace"
        phaseLabel="Authenticated Role: MANAGER"
        description="Worker check-in/check-out records load live from Firestore. Event proposals, maintenance tickets, and roster assignments below preview upcoming workflows. Administrative settings remain restricted to Administrators."
      />

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#E2E8F0] rounded-xl border border-[#E2E8F0] overflow-hidden">
        <div className="bg-white p-5">
          <p className="text-xs text-[#64748B]">Staff Checked In Today</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#091220] tabular-nums">
            {checkedInCount}
          </p>
          <p className="mt-1 text-xs text-[#475569] tabular-nums">
            {todayLogs.length} Firestore logs today
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-[#64748B]">Events Awaiting Review</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#091220] tabular-nums">
            {pendingEvents.length}
          </p>
          <p className="mt-1 text-xs text-[#475569]">Sample event proposals</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-[#64748B]">Maintenance Requests</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#091220] tabular-nums">
            {DEMO_MAINTENANCE_TICKETS.length}
          </p>
          <p className="mt-1 text-xs text-[#475569]">Sample open work orders</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-[#64748B]">Split-Session Venues</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#091220] tabular-nums">
            {splitVenues.length} / {facilities.length}
          </p>
          <p className="mt-1 text-xs text-[#475569]">Morning & evening hours</p>
        </div>
      </section>

      {/* Live Worker Attendance Overview */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#091220]">
              Worker attendance overview (live Firestore)
            </h2>
          </div>
          <span className="font-mono text-xs text-[#64748B]">{todayKey}</span>
        </div>

        {loadingLogs ? (
          <div className="px-5 py-6 flex items-center gap-2 text-xs text-[#64748B]">
            <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <span>Loading attendance logs...</span>
          </div>
        ) : logsError ? (
          <div className="px-5 py-4 text-xs text-[#991B1B] bg-[#FEF2F2]">{logsError}</div>
        ) : attendanceLogs.length === 0 ? (
          <div className="px-5 py-6 text-xs text-[#64748B]">
            No worker check-in or check-out logs recorded yet. Approved staff can clock in from the Worker Dashboard.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F6F8FB] text-[#64748B]">
                  <th className="py-2.5 px-5 font-medium">Worker</th>
                  <th className="py-2.5 px-4 font-medium">Department</th>
                  <th className="py-2.5 px-4 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Action</th>
                  <th className="py-2.5 px-5 font-medium text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {attendanceLogs.slice(0, 10).map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-5 font-medium text-[#091220]">{log.workerName}</td>
                    <td className="py-3 px-4 text-[#475569]">{log.department}</td>
                    <td className="py-3 px-4 font-mono text-[#64748B]">{log.dateKey}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-mono font-semibold ${
                          log.action === 'CHECK_IN' ? 'text-[#166534]' : 'text-[#475569]'
                        }`}
                      >
                        {log.action === 'CHECK_IN' ? 'Checked In' : 'Checked Out'}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right font-mono text-[#334155]">
                      {formatLogTime(log.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
              <h2 className="font-display text-base font-semibold text-[#091220]">
                Event approval requests (sample)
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
              {DEMO_EVENTS.map((ev) => (
                <div key={ev.id} className="px-5 py-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#091220]">{ev.title}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {ev.venueName} · {ev.date} · {ev.timeRange}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectFacility(ev.venueId)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
                  >
                    <span>{ev.status}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
              <h2 className="font-display text-base font-semibold text-[#091220]">
                Maintenance requests (sample)
              </h2>
              <button
                type="button"
                onClick={() => onNavigate(AppRoute.Maintenance)}
                className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                Open queue
              </button>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {DEMO_MAINTENANCE_TICKETS.map((t) => (
                <div key={t.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-[#091220]">{t.title}</p>
                    <p className="text-xs text-[#64748B]">
                      {t.location} · Assigned: {t.assignedWorker ?? 'Unassigned'}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#091220] shrink-0">
                    {t.priority} · {t.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="border-b border-[#E2E8F0] px-5 py-4">
              <h2 className="font-display text-base font-semibold text-[#091220]">
                Staff assignments (sample)
              </h2>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {DEMO_WORKERS.map((w) => (
                <div key={w.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#091220]">{w.name}</p>
                    <p className="text-xs text-[#64748B]">
                      {w.specialty} · {w.shift}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#334155] shrink-0">
                    {w.assignedCount} tasks
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="border-b border-[#E2E8F0] px-5 py-4">
              <h2 className="font-display text-base font-semibold text-[#091220]">
                Facility availability summary
              </h2>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {splitVenues.slice(0, 4).map((fac) => (
                <button
                  key={fac.id}
                  type="button"
                  onClick={() => onSelectFacility(fac.id)}
                  className="w-full px-5 py-3.5 text-left hover:bg-[#F6F8FB] transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#091220]">{fac.name}</span>
                    <span className="font-mono text-[11px] text-[#64748B]">F{fac.floor}</span>
                  </div>
                  <OperatingHoursBlock facility={fac} variant="card" />
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-2">
            <h2 className="font-display text-base font-semibold text-[#091220]">
              Operational reports summary
            </h2>
            <p className="text-xs text-[#475569] leading-relaxed">
              {facilities.length} clubhouse facilities monitored across 5 floors. {checkedInCount} staff actively checked in today, {DEMO_MAINTENANCE_TICKETS.length} sample maintenance work orders active, and {pendingEvents.length} sample event proposals queued for review.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

export function WorkerDashboard({
  profile,
  facilities,
  onNavigate,
  onSelectFacility,
}: RoleDashboardProps) {
  const sportsReference = facilities.filter((f) => hasSplitOperatingSessions(f)).slice(0, 3);
  const [history, setHistory] = useState<AttendanceLog[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const employeeId = profile?.uid ? `EMP-${profile.uid.slice(0, 6).toUpperCase()}` : 'EMP-PENDING';
  const department = profile?.department || 'General maintenance';
  const todayKey = getTodayDateKey();

  const loadWorkerData = useCallback(async () => {
    if (!profile?.uid) return;
    setLoading(true);
    try {
      const [attSnap, notifSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'attendanceLogs'),
            where('workerUid', '==', profile.uid),
            limit(20),
          ),
        ),
        getDocs(
          query(
            collection(db, 'notifications'),
            where('recipientUid', '==', profile.uid),
            limit(5),
          ),
        ),
      ]);

      const attRows = attSnap.docs.map((d) =>
        parseAttendanceDoc(d.id, d.data() as Record<string, unknown>),
      );
      attRows.sort((a, b) => {
        const aSec = (a.timestamp as { seconds?: number } | undefined)?.seconds ?? 0;
        const bSec = (b.timestamp as { seconds?: number } | undefined)?.seconds ?? 0;
        return bSec - aSec;
      });
      setHistory(attRows);

      const notifRows: NotificationRecord[] = notifSnap.docs.map((d) => {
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
      setNotifications(notifRows);
    } catch (err) {
      setFeedback({ type: 'error', text: 'Unable to load attendance history right now.' });
      try {
        handleFirestoreError(err, OperationType.LIST, 'attendanceLogs');
      } catch {
        // logged cleanly
      }
    } finally {
      setLoading(false);
    }
  }, [profile?.uid]);

  useEffect(() => {
    void loadWorkerData();
  }, [loadWorkerData]);

  const latestToday = history.find((item) => item.dateKey === todayKey);
  const currentStatus = latestToday?.action === 'CHECK_IN' ? 'CHECKED IN' : 'OFF SHIFT';

  const handleClockAction = async (action: 'CHECK_IN' | 'CHECK_OUT') => {
    if (!profile?.uid) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'attendanceLogs'), {
        workerUid: profile.uid,
        workerName: (profile.fullName || 'Staff Member').slice(0, 80),
        department: department.slice(0, 64),
        action,
        dateKey: todayKey,
        timestamp: serverTimestamp(),
      });
      setFeedback({
        type: 'ok',
        text:
          action === 'CHECK_IN'
            ? 'Check-in recorded in Firestore.'
            : 'Check-out recorded in Firestore.',
      });
      await loadWorkerData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: 'Could not save attendance log. Confirm your worker status is approved.',
      });
      try {
        handleFirestoreError(err, OperationType.CREATE, 'attendanceLogs');
      } catch {
        // logged cleanly
      }
    } finally {
      setSubmitting(false);
    }
  };

  const assignedTasks = DEMO_MAINTENANCE_TICKETS.filter((t) => t.status !== 'Resolved');
  const completedTasks = DEMO_MAINTENANCE_TICKETS.filter((t) => t.status === 'Resolved');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#64748B]">
            {employeeId} · {department}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#091220]">
            Worker Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate(AppRoute.Maintenance)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#091220] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#162944] transition-colors whitespace-nowrap shrink-0"
        >
          <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Open Maintenance Queue</span>
        </button>
      </div>

      {/* Mobile-friendly Profile & Shift Attendance Controls */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <p className="text-[#64748B]">Staff Name</p>
            <p className="mt-1 text-sm font-semibold text-[#091220]">
              {profile?.fullName ?? 'Staff Member'}
            </p>
          </div>
          <div>
            <p className="text-[#64748B]">Employee ID</p>
            <p className="mt-1 font-mono text-sm font-semibold text-[#091220]">{employeeId}</p>
          </div>
          <div>
            <p className="text-[#64748B]">Assigned Manager</p>
            <p className="mt-1 text-sm font-medium text-[#091220]">Clubhouse Manager Cabin (F4)</p>
          </div>
          <div>
            <p className="text-[#64748B]">Current Status</p>
            <p
              className={`mt-1 font-mono text-sm font-bold ${
                currentStatus === 'CHECKED IN' ? 'text-[#166534]' : 'text-[#475569]'
              }`}
            >
              {currentStatus}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            disabled={submitting || currentStatus === 'CHECKED IN'}
            onClick={() => void handleClockAction('CHECK_IN')}
            className="flex-1 h-12 inline-flex items-center justify-center gap-2 rounded-lg bg-[#166534] px-5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50 transition-colors"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogIn className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Check In</span>
          </button>

          <button
            type="button"
            disabled={submitting || currentStatus === 'OFF SHIFT'}
            onClick={() => void handleClockAction('CHECK_OUT')}
            className="flex-1 h-12 inline-flex items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#EFF3F8] disabled:opacity-50 transition-colors"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Check Out</span>
          </button>
        </div>

        <p className="text-[11px] text-[#64748B]">
          Standard shift windows follow clubhouse daily sessions: Morning 05:00 AM – 10:00 AM and Evening 04:00 PM – 10:00 PM.
        </p>

        {feedback ? (
          <div
            role="status"
            className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
              feedback.type === 'ok'
                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        ) : null}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[#091220]">
                  Assigned maintenance tasks (sample)
                </h2>
              </div>
              <span className="font-mono text-xs text-[#64748B] tabular-nums">
                {assignedTasks.length} open
              </span>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {assignedTasks.map((ticket) => (
                <div
                  key={ticket.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#091220]">{ticket.title}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {ticket.ticketCode} · {ticket.location} · {ticket.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs shrink-0">
                    <span className="text-[#475569]">{ticket.priority}</span>
                    <span className="font-mono font-medium text-[#091220]">{ticket.status}</span>
                  </div>
                </div>
              ))}
            </div>
            {completedTasks.length > 0 ? (
              <div className="border-t border-[#E2E8F0] bg-[#F6F8FB] px-5 py-3 text-xs text-[#475569]">
                Completed tasks (sample): {completedTasks.map((t) => t.title).join(', ')}
              </div>
            ) : (
              <div className="border-t border-[#E2E8F0] bg-[#F6F8FB] px-5 py-3 text-xs text-[#64748B]">
                No completed tasks logged yet. Live task status updates roll out with maintenance persistence.
              </div>
            )}
          </section>

          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[#091220]">
                  Attendance history (live Firestore)
                </h2>
              </div>
              <span className="font-mono text-xs text-[#64748B] tabular-nums">
                {history.length} records
              </span>
            </div>

            {loading ? (
              <div className="px-5 py-6 flex items-center gap-2 text-xs text-[#64748B]">
                <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
                <span>Loading your attendance history...</span>
              </div>
            ) : history.length === 0 ? (
              <div className="px-5 py-6 text-xs text-[#64748B]">
                No attendance entries recorded yet. Tap Check In above when starting your shift.
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {history.map((log) => (
                  <div key={log.id} className="px-5 py-3.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p
                        className={`font-mono font-semibold ${
                          log.action === 'CHECK_IN' ? 'text-[#166534]' : 'text-[#334155]'
                        }`}
                      >
                        {log.action === 'CHECK_IN' ? 'Checked In' : 'Checked Out'}
                      </p>
                      <p className="text-[#64748B]">{log.department}</p>
                    </div>
                    <div className="text-right font-mono text-[#334155]">
                      <p>{log.dateKey}</p>
                      <p className="text-[#64748B]">{formatLogTime(log.timestamp)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-4">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[#091220]">
                  Notifications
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
                <p className="px-5 py-4 text-xs text-[#64748B]">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="px-5 py-3.5 space-y-1">
                    <p className="text-xs font-semibold text-[#091220]">{n.title}</p>
                    <p className="text-xs text-[#475569]">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="border-b border-[#E2E8F0] px-5 py-4">
              <h2 className="font-display text-base font-semibold text-[#091220]">
                Clubhouse shift windows
              </h2>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {sportsReference.map((fac) => (
                <button
                  key={fac.id}
                  type="button"
                  onClick={() => onSelectFacility(fac.id)}
                  className="w-full px-5 py-3.5 text-left hover:bg-[#F6F8FB] transition-colors space-y-1.5"
                >
                  <p className="text-xs font-semibold text-[#091220]">
                    F{fac.floor} · {fac.name}
                  </p>
                  <OperatingHoursBlock facility={fac} variant="card" />
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
