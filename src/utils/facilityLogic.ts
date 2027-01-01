import {
  AppRoute,
  type ClubhouseFloor,
  type DemoBooking,
  type Facility,
  type FacilityFilters,
  ImplementationPhase,
  type OperatingSession,
  type OperatingSessionLabel,
  type ResidentialBlock,
  type RouteMeta,
  type TimeSlotPreview,
  type ValidationResult,
} from '../types/clubhouse';

const TIME_HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidTimeFormat(timeStr: string): boolean {
  return TIME_HHMM_RE.test(timeStr);
}

function parseMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

function formatMinutes(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(timeStr: string): string {
  if (!isValidTimeFormat(timeStr)) return timeStr;
  const [hRaw, mRaw] = timeStr.split(':').map(Number);
  const suffix = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${String(h12).padStart(2, '0')}:${String(mRaw).padStart(2, '0')} ${suffix}`;
}

export function getFacilitySessions(facility: Facility): OperatingSession[] {
  if (facility.operatingSessions && facility.operatingSessions.length > 0) {
    return [...facility.operatingSessions].sort(
      (a, b) => parseMinutes(a.startTime) - parseMinutes(b.startTime),
    );
  }
  return [
    {
      label: 'Full Day' as OperatingSessionLabel,
      startTime: facility.openTime,
      endTime: facility.closeTime,
    },
  ];
}

export function hasSplitOperatingSessions(facility: Facility): boolean {
  return getFacilitySessions(facility).length > 1;
}

export function getMiddayClosureLabel(facility: Facility): string | null {
  const sessions = getFacilitySessions(facility);
  if (sessions.length < 2) return null;
  const firstEnd = parseMinutes(sessions[0].endTime);
  const secondStart = parseMinutes(sessions[1].startTime);
  if (secondStart <= firstEnd) return null;
  return `${formatTime12h(sessions[0].endTime)} – ${formatTime12h(sessions[1].startTime)}`;
}

export function formatOperatingHoursSummary(facility: Facility): string {
  const sessions = getFacilitySessions(facility);
  if (sessions.length === 1) {
    return `${formatTime12h(sessions[0].startTime)} – ${formatTime12h(sessions[0].endTime)}`;
  }
  return sessions
    .map((s) => `${s.label}: ${formatTime12h(s.startTime)} – ${formatTime12h(s.endTime)}`)
    .join(' · ');
}

export function formatSessionsSummary(sessions: OperatingSession[]): string {
  const sorted = [...sessions].sort(
    (a, b) => parseMinutes(a.startTime) - parseMinutes(b.startTime),
  );
  if (sorted.length === 1) {
    return `${formatTime12h(sorted[0].startTime)} – ${formatTime12h(sorted[0].endTime)}`;
  }
  return sorted
    .map((s) => `${s.label}: ${formatTime12h(s.startTime)} – ${formatTime12h(s.endTime)}`)
    .join(' · ');
}

export function isIntervalWithinSessions(
  startMin: number,
  endMin: number,
  sessions: OperatingSession[],
): OperatingSession | null {
  if (endMin <= startMin) return null;
  for (const session of sessions) {
    const sStart = parseMinutes(session.startTime);
    const sEnd = parseMinutes(session.endTime);
    if (startMin >= sStart && endMin <= sEnd) {
      return session;
    }
  }
  return null;
}

export function validateOperatingScheduleUpdate(
  sessions: OperatingSession[],
): ValidationResult {
  if (!Array.isArray(sessions) || sessions.length === 0) {
    return { valid: false, reason: 'At least one operating session is required.' };
  }

  const parsed: Array<{ label: string; start: number; end: number }> = [];
  for (const session of sessions) {
    if (!isValidTimeFormat(session.startTime) || !isValidTimeFormat(session.endTime)) {
      return {
        valid: false,
        reason: `Session "${session.label}" has an invalid time format. Use 24-hour HH:mm.`,
      };
    }
    const start = parseMinutes(session.startTime);
    const end = parseMinutes(session.endTime);
    if (start >= end) {
      return {
        valid: false,
        reason: `Session "${session.label}" opening time must be earlier than closing time.`,
      };
    }
    parsed.push({ label: session.label, start, end });
  }

  const sorted = [...parsed].sort((a, b) => a.start - b.start);
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i].start < sorted[i - 1].end) {
      return {
        valid: false,
        reason: `Sessions "${sorted[i - 1].label}" and "${sorted[i].label}" overlap. Adjust times to prevent conflicts.`,
      };
    }
  }

  return { valid: true };
}

export function filterFacilities(
  facilities: Facility[],
  filters: FacilityFilters,
): Facility[] {
  const q = filters.searchQuery.trim().toLowerCase();
  return facilities.filter((facility) => {
    if (filters.floor !== 'all' && facility.floor !== filters.floor) {
      return false;
    }
    if (filters.category !== 'all' && facility.category !== filters.category) {
      return false;
    }
    if (filters.bookableOnly && !facility.isBookable) {
      return false;
    }
    if (q.length > 0) {
      const haystack = [
        facility.name,
        facility.shortName,
        facility.category,
        facility.wing,
        facility.description,
        `floor ${facility.floor}`,
        `f${facility.floor}`,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }
    return true;
  });
}

export function groupFacilitiesByFloor(
  facilities: Facility[],
  direction: 'asc' | 'desc' = 'asc',
): Array<{ floor: number; items: Facility[] }> {
  const map = new Map<number, Facility[]>();
  for (const item of facilities) {
    const existing = map.get(item.floor) ?? [];
    existing.push(item);
    map.set(item.floor, existing);
  }
  const floors = Array.from(map.keys()).sort((a, b) =>
    direction === 'asc' ? a - b : b - a,
  );
  return floors.map((floor) => ({
    floor,
    items: map.get(floor) ?? [],
  }));
}

export function getRelatedFacilities(
  facilities: Facility[],
  target: Facility,
  limit = 3,
): Facility[] {
  const others = facilities.filter((f) => f.id !== target.id);
  const scored = others.map((f) => {
    let score = 0;
    if (f.floor === target.floor) score += 2;
    if (f.category === target.category) score += 1;
    return { f, score };
  });
  return scored
    .sort((a, b) => b.score - a.score || a.f.floor - b.f.floor)
    .slice(0, limit)
    .map((entry) => entry.f);
}

export function generateTimeSlots(
  facility: Facility,
  dateStr: string,
  existingBookings: DemoBooking[],
): TimeSlotPreview[] {
  const sessions = getFacilitySessions(facility);
  const step = Math.max(30, facility.slotDurationMinutes);

  const relevantBookings = existingBookings.filter(
    (b) =>
      b.facilityId === facility.id &&
      b.date === dateStr &&
      b.status !== 'Cancelled',
  );

  const slots: TimeSlotPreview[] = [];
  for (const session of sessions) {
    const open = parseMinutes(session.startTime);
    const close = parseMinutes(session.endTime);

    for (let start = open; start + step <= close; start += step) {
      const end = start + step;
      const conflict = relevantBookings.find((b) => {
        const bStart = parseMinutes(b.startTime);
        const bEnd = parseMinutes(b.endTime);
        return start < bEnd && end > bStart;
      });

      if (facility.statusDemo === 'Maintenance Scheduled') {
        slots.push({
          startTime: formatMinutes(start),
          endTime: formatMinutes(end),
          status: 'closed',
          sessionLabel: session.label,
        });
      } else if (conflict) {
        slots.push({
          startTime: formatMinutes(start),
          endTime: formatMinutes(end),
          status: 'booked',
          conflictRef: conflict.referenceCode,
          sessionLabel: session.label,
        });
      } else if (facility.requiresApproval) {
        slots.push({
          startTime: formatMinutes(start),
          endTime: formatMinutes(end),
          status: 'approval-required',
          sessionLabel: session.label,
        });
      } else {
        slots.push({
          startTime: formatMinutes(start),
          endTime: formatMinutes(end),
          status: 'available',
          sessionLabel: session.label,
        });
      }
    }
  }
  return slots;
}

export function validateLocalBookingProposal(
  facility: Facility,
  dateStr: string,
  startTime: string,
  partySize: number,
  existingBookings: DemoBooking[],
): ValidationResult {
  if (!facility.isBookable) {
    return {
      valid: false,
      reason: `${facility.name} is not open for direct reservation requests.`,
    };
  }
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { valid: false, reason: 'Please select a valid reservation date.' };
  }
  if (!isValidTimeFormat(startTime)) {
    return { valid: false, reason: 'Please select a valid start time (HH:mm).' };
  }
  if (!Number.isFinite(partySize) || partySize < 1) {
    return { valid: false, reason: 'Party size must be at least 1 attendee.' };
  }
  if (partySize > facility.capacity) {
    return {
      valid: false,
      reason: `Party size exceeds maximum venue capacity of ${facility.capacity}.`,
    };
  }

  const start = parseMinutes(startTime);
  const end = start + facility.slotDurationMinutes;
  const sessions = getFacilitySessions(facility);
  const matchedSession = isIntervalWithinSessions(start, end, sessions);

  if (!matchedSession) {
    // Provide specific rejection reason for midday closed window or crossing a break
    const hasSplit = sessions.length > 1;
    if (hasSplit) {
      for (let i = 1; i < sessions.length; i += 1) {
        const gapStart = parseMinutes(sessions[i - 1].endTime);
        const gapEnd = parseMinutes(sessions[i].startTime);
        if (start >= gapStart && start < gapEnd) {
          return {
            valid: false,
            reason: `Bookings are not permitted during the closed midday period (${formatTime12h(sessions[i - 1].endTime)} – ${formatTime12h(sessions[i].startTime)}). ${formatOperatingHoursSummary(facility)}.`,
          };
        }
        if (start < gapStart && end > gapStart) {
          return {
            valid: false,
            reason: `Selected slot (${formatTime12h(startTime)} – ${formatTime12h(formatMinutes(end))}) extends past the ${sessions[i - 1].label} session closing time (${formatTime12h(sessions[i - 1].endTime)}).`,
          };
        }
      }
      return {
        valid: false,
        reason: `Selected slot falls outside operating hours (${formatOperatingHoursSummary(facility)}).`,
      };
    }

    return {
      valid: false,
      reason: `Selected slot falls outside operating hours (${formatOperatingHoursSummary(facility)}).`,
    };
  }

  const conflict = existingBookings.find((b) => {
    if (
      b.facilityId !== facility.id ||
      b.date !== dateStr ||
      b.status === 'Cancelled'
    ) {
      return false;
    }
    const bStart = parseMinutes(b.startTime);
    const bEnd = parseMinutes(b.endTime);
    return start < bEnd && end > bStart;
  });

  if (conflict) {
    return {
      valid: false,
      reason: `Slot overlaps with existing sample booking ${conflict.referenceCode} (${formatTime12h(conflict.startTime)}–${formatTime12h(conflict.endTime)}).`,
      conflictBooking: conflict,
    };
  }

  return {
    valid: true,
    endTime: formatMinutes(end),
  };
}

export function getFloorSummaries(
  facilities: Facility[],
  floors: ClubhouseFloor[],
): Array<{
  floor: ClubhouseFloor;
  totalSpaces: number;
  bookableSpaces: number;
  totalCapacity: number;
}> {
  return floors.map((floor) => {
    const spaces = facilities.filter((f) => f.floor === floor.floor);
    return {
      floor,
      totalSpaces: spaces.length,
      bookableSpaces: spaces.filter((s) => s.isBookable).length,
      totalCapacity: spaces.reduce((acc, s) => acc + s.capacity, 0),
    };
  });
}

export function getComplexTotals(blocks: ResidentialBlock[], facilities: Facility[]) {
  return {
    blockCount: blocks.length,
    totalResidentialFloors: blocks.reduce((acc, b) => acc + b.floors, 0),
    totalUnits: blocks.reduce((acc, b) => acc + b.totalUnits, 0),
    occupiedUnitsDemo: blocks.reduce((acc, b) => acc + b.occupiedUnitsDemo, 0),
    facilityCount: facilities.length,
    bookableCount: facilities.filter((f) => f.isBookable).length,
  };
}

export function getRouteMeta(route: AppRoute, facilityName?: string): RouteMeta {
  switch (route) {
    case AppRoute.Landing:
      return {
        route,
        label: 'Overview',
        breadcrumb: 'ClubhouseOS',
        phase: ImplementationPhase.Phase1,
        isImplementedLive: true,
        summary: 'Public product introduction and 5-floor clubhouse overview.',
      };
    case AppRoute.Dashboard:
      return {
        route,
        label: 'Resident Dashboard',
        breadcrumb: 'Resident Dashboard',
        phase: ImplementationPhase.Phase1,
        isImplementedLive: true,
        summary: 'Overview of sample bookings, facility access, announcements, and open tasks.',
      };
    case AppRoute.Facilities:
      return {
        route,
        label: 'Facility Explorer',
        breadcrumb: 'Facility Explorer',
        phase: ImplementationPhase.Phase1,
        isImplementedLive: true,
        summary: 'Browse, search, and filter all 15 spaces across the 5-floor clubhouse.',
      };
    case AppRoute.FacilityDetail:
      return {
        route,
        label: facilityName ?? 'Amenity Detail',
        breadcrumb: `Facility Explorer / ${facilityName ?? 'Amenity'}`,
        phase: ImplementationPhase.Phase1,
        isImplementedLive: true,
        summary: 'Operating rules, specifications, equipment, and local slot conflict preview.',
      };
    case AppRoute.FloorGuide:
      return {
        route,
        label: 'Floor Directory',
        breadcrumb: 'Floor Directory',
        phase: ImplementationPhase.Phase1,
        isImplementedLive: true,
        summary: 'Interactive vertical cross-section of Floors 1–5 and residential blocks.',
      };
    case AppRoute.BookingCalendar:
      return {
        route,
        label: 'Booking Calendar',
        breadcrumb: 'Booking Calendar',
        phase: ImplementationPhase.Phase3,
        isImplementedLive: false,
        summary: 'Interactive preview of facility slots. Atomic Firestore slot locking arrives in Phase 3.',
      };
    case AppRoute.BookingHistory:
      return {
        route,
        label: 'Booking History',
        breadcrumb: 'Booking History',
        phase: ImplementationPhase.Phase3,
        isImplementedLive: false,
        summary: 'Sample reservation records. Persistent user booking history arrives in Phase 3.',
      };
    case AppRoute.Events:
      return {
        route,
        label: 'Event Management',
        breadcrumb: 'Event Management',
        phase: ImplementationPhase.Phase5,
        isImplementedLive: false,
        summary: 'Venue proposals and manager review pipeline preview. Calendar sync boundary planned for Phase 6.',
      };
    case AppRoute.Maintenance:
      return {
        route,
        label: 'Maintenance Portal',
        breadcrumb: 'Maintenance Portal',
        phase: ImplementationPhase.Phase5,
        isImplementedLive: false,
        summary: 'Sample maintenance tickets across clubhouse floors. Full complaint uploads arrive in Phase 5.',
      };
    case AppRoute.AiCommand:
      return {
        route,
        label: 'AI Command Centre',
        breadcrumb: 'AI Command Centre',
        phase: ImplementationPhase.Phase4,
        isImplementedLive: false,
        summary: 'Architecture blueprint for 6 specialized agents and Stateful Swarms blackboard adapter.',
      };
    case AppRoute.Admin:
      return {
        route,
        label: 'Admin Dashboard',
        breadcrumb: 'Admin Dashboard',
        phase: ImplementationPhase.Phase5,
        isImplementedLive: false,
        summary: 'Operational summary preview based on sample data. Role-gated analytics arrive in Phase 5.',
      };
    case AppRoute.Workers:
      return {
        route,
        label: 'Staff & Workers',
        breadcrumb: 'Staff & Workers',
        phase: ImplementationPhase.Phase5,
        isImplementedLive: false,
        summary: 'Sample shift roster across plumbing, electrical, housekeeping, and management.',
      };
    case AppRoute.Notifications:
      return {
        route,
        label: 'Notifications',
        breadcrumb: 'Notifications',
        phase: ImplementationPhase.Phase2,
        isImplementedLive: false,
        summary: 'Preview of community advisories and pending manager notices.',
      };
    case AppRoute.Profile:
      return {
        route,
        label: 'User Profile',
        breadcrumb: 'User Profile',
        phase: ImplementationPhase.Phase2,
        isImplementedLive: false,
        summary: 'Sample resident profile context. Authenticated Firebase profiles arrive in Phase 2.',
      };
    case AppRoute.AuditHistory:
      return {
        route,
        label: 'Audit & Agent Logs',
        breadcrumb: 'Audit & Agent Logs',
        phase: ImplementationPhase.Phase4,
        isImplementedLive: false,
        summary: 'Planned immutable trace schema for human actions and multi-agent workflow executions.',
      };
    case AppRoute.Login:
    case AppRoute.Auth:
      return {
        route,
        label: 'Sign In',
        breadcrumb: 'Sign In',
        phase: ImplementationPhase.Phase2,
        isImplementedLive: true,
        summary: 'Sign in with Firebase Authentication to access your role-specific workspace.',
      };
    case AppRoute.Register:
      return {
        route,
        label: 'Resident Registration',
        breadcrumb: 'Register',
        phase: ImplementationPhase.Phase2,
        isImplementedLive: true,
        summary: 'Create a resident account. Public registrations receive the Resident role only.',
      };
    case AppRoute.ForgotPassword:
      return {
        route,
        label: 'Reset Password',
        breadcrumb: 'Reset Password',
        phase: ImplementationPhase.Phase2,
        isImplementedLive: true,
        summary: 'Request a Firebase password reset link for your registered email.',
      };
    case AppRoute.AccessDenied:
      return {
        route,
        label: 'Access Denied',
        breadcrumb: 'Access Denied',
        phase: ImplementationPhase.Phase2,
        isImplementedLive: true,
        summary: 'This page requires a different verified community role.',
      };
    case AppRoute.ManagerDashboard:
      return {
        route,
        label: 'Manager Dashboard',
        breadcrumb: 'Manager Dashboard',
        phase: ImplementationPhase.Phase2,
        isImplementedLive: true,
        summary: 'Clubhouse operations, venue schedules, event review, and maintenance overview.',
      };
    case AppRoute.WorkerDashboard:
      return {
        route,
        label: 'Worker Dashboard',
        breadcrumb: 'Worker Dashboard',
        phase: ImplementationPhase.Phase2,
        isImplementedLive: true,
        summary: 'Assigned maintenance tasks, shift schedule, and facility operating hours.',
      };
    case AppRoute.Onboarding:
      return {
        route,
        label: 'Account Onboarding',
        breadcrumb: 'Onboarding',
        phase: ImplementationPhase.Phase2,
        isImplementedLive: true,
        summary: 'Complete your profile and submit your community or staff access request.',
      };
    case AppRoute.PendingApproval:
      return {
        route,
        label: 'Pending Approval',
        breadcrumb: 'Application Status',
        phase: ImplementationPhase.Phase2,
        isImplementedLive: true,
        summary: 'Track administrator review status for your ClubhouseOS access request.',
      };
    case AppRoute.AdminAccessControl:
      return {
        route,
        label: 'Access Control',
        breadcrumb: 'Administration / Access Control',
        phase: ImplementationPhase.Phase2,
        isImplementedLive: true,
        summary: 'RBAC role definitions, security boundaries, and verified account management.',
      };
  }
}
