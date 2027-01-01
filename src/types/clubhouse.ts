export enum AppRoute {
  Landing = 'landing',
  Login = 'login',
  Register = 'register',
  Onboarding = 'onboarding',
  PendingApproval = 'pending-approval',
  ForgotPassword = 'forgot-password',
  AccessDenied = 'access-denied',
  Dashboard = 'dashboard',
  ManagerDashboard = 'manager-dashboard',
  WorkerDashboard = 'worker-dashboard',
  Facilities = 'facilities',
  FacilityDetail = 'facility-detail',
  FloorGuide = 'floor-guide',
  BookingCalendar = 'booking-calendar',
  BookingHistory = 'booking-history',
  Events = 'events',
  Maintenance = 'maintenance',
  AiCommand = 'ai-command',
  Admin = 'admin',
  AdminAccessControl = 'admin-access-control',
  Workers = 'workers',
  Profile = 'profile',
  Notifications = 'notifications',
  AuditHistory = 'audit-history',
  Auth = 'auth',
}

export type AppRole = 'RESIDENT' | 'ADMINISTRATOR' | 'MANAGER' | 'WORKER';
export type AssignedRole = 'NONE' | AppRole;
export type AccountStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'NEEDS_INFORMATION' | 'SUSPENDED';
export type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'NEEDS_INFORMATION';
export type ResidentBlockOption = 'Block A' | 'Block B' | 'Block C' | 'Staff' | 'N/A';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  profileImage: string;
  assignedRole: AssignedRole;
  requestedRole: AppRole;
  accountStatus: AccountStatus;
  block: ResidentBlockOption;
  flatNumber: string;
  department: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  // Computed helpers exposed for UI convenience
  role: AppRole | null;
  isActive: boolean;
}

export interface RoleApplication {
  id: string;
  applicantUid: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  block: ResidentBlockOption;
  flatNumber: string;
  requestedRole: AppRole;
  department: string;
  workExperience: string;
  yearsOfExperience: number;
  skills: string;
  previousResponsibilities: string;
  professionalSummary: string;
  supportingDocUrl: string;
  employeeId?: string;
  reasonForAccess?: string;
  applicationStatus: ApplicationStatus;
  reviewNote: string;
  reviewedBy: string;
  reviewedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceLog {
  id: string;
  workerUid: string;
  workerName: string;
  department: string;
  action: 'CHECK_IN' | 'CHECK_OUT';
  dateKey: string;
  timestamp?: unknown;
}

export interface NotificationRecord {
  id: string;
  recipientUid: string;
  title: string;
  message: string;
  type: 'APPROVAL' | 'STATUS' | 'COMMUNITY' | 'MAINTENANCE';
  isRead: boolean;
  createdAt?: unknown;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  action: string;
  targetUid: string;
  timestamp?: unknown;
  metadata: string;
}

export enum FacilityCategory {
  Sports = 'Sports',
  Recreation = 'Recreation',
  Wellness = 'Wellness',
  Events = 'Events',
  Hospitality = 'Hospitality',
  Administration = 'Administration',
}

export enum UserRole {
  Resident = 'Resident',
  Manager = 'Manager',
  Administrator = 'Administrator',
  Worker = 'Maintenance Worker',
}

export enum ImplementationPhase {
  Phase1 = 'Phase 1 · Active Foundation',
  Phase2 = 'Phase 2 · Auth & Firestore',
  Phase3 = 'Phase 3 · Transactional Booking',
  Phase4 = 'Phase 4 · Gemini Multi-Agent',
  Phase5 = 'Phase 5 · Operations & Admin',
  Phase6 = 'Phase 6 · Testing & Deployment',
}

export type SchematicKind =
  | 'squash'
  | 'table-tennis'
  | 'foosball'
  | 'carrom'
  | 'chess'
  | 'manager-cabin'
  | 'yoga'
  | 'banquet-terrace'
  | 'changing-rooms'
  | 'party-lawn';

export interface ResidentialBlock {
  id: string;
  name: string;
  floors: number;
  apartmentsPerFloor: number;
  totalUnits: number;
  occupiedUnitsDemo: number;
  liftCount: number;
  wingNote: string;
}

export interface ClubhouseFloor {
  floor: number;
  label: string;
  theme: string;
  summary: string;
  accessHours: string;
  elevationLabel: string;
}

export type OperatingSessionLabel = 'Morning' | 'Evening' | 'Full Day' | 'Custom';

export interface OperatingSession {
  label: OperatingSessionLabel;
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
}

export interface ScheduleAuditEntry {
  id: string;
  facilityId: string;
  facilityName: string;
  previousSummary: string;
  nextSummary: string;
  changedBy: string;
  changedRole: string;
  timestamp: string;
  note?: string;
}

export interface Facility {
  id: string;
  name: string;
  shortName: string;
  floor: number;
  wing: string;
  category: FacilityCategory;
  description: string;
  longDescription: string;
  capacity: number;
  areaSqFt: number;
  dimensionsLabel: string;
  openTime: string; // "HH:mm" outer opening time (or single-session start)
  closeTime: string; // "HH:mm" outer closing time (or single-session end)
  operatingSessions?: OperatingSession[];
  usesSplitSessions?: boolean;
  middayClosedNote?: string;
  slotDurationMinutes: number;
  maxBookingHoursPerResident: number;
  requiresApproval: boolean;
  isBookable: boolean;
  imageUrl?: string;
  imageAlt?: string;
  schematicKind?: SchematicKind;
  rules: string[];
  equipment: string[];
  statusDemo: 'Available' | 'Maintenance Scheduled' | 'Office Hours';
  peakHoursNote: string;
}

export interface DemoBooking {
  id: string;
  facilityId: string;
  facilityName: string;
  floor: number;
  residentName: string;
  unitLabel: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  partySize: number;
  status: 'Confirmed' | 'Pending Approval' | 'Cancelled' | 'Completed';
  referenceCode: string;
  notes?: string;
}

export interface DemoAnnouncement {
  id: string;
  title: string;
  category: 'Operations' | 'Events' | 'Maintenance' | 'Community';
  dateLabel: string;
  author: string;
  summary: string;
  floorRef?: number;
}

export interface DemoMaintenanceTicket {
  id: string;
  ticketCode: string;
  title: string;
  location: string;
  floor?: number;
  category: 'Electrical' | 'Plumbing' | 'Cleaning' | 'Equipment';
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Open' | 'Assigned' | 'In Progress' | 'Resolved';
  reportedBy: string;
  reportedDate: string;
  assignedWorker?: string;
}

export interface DemoEvent {
  id: string;
  title: string;
  venueId: string;
  venueName: string;
  floor: number;
  date: string;
  timeRange: string;
  expectedAttendance: number;
  organizerUnit: string;
  status: 'Approved' | 'Awaiting Manager Review' | 'Draft Proposal';
  requirements: string[];
}

export interface DemoWorker {
  id: string;
  name: string;
  specialty: 'Electrical' | 'Plumbing' | 'Housekeeping' | 'Equipment Tech' | 'Facility Manager';
  shift: string;
  assignedCount: number;
  availability: 'On Duty' | 'Assigned' | 'Off Shift';
}

export interface AgentBlueprint {
  id: string;
  name: string;
  code: string;
  responsibility: string;
  inputs: string[];
  guardrails: string;
  blackboardKeys: string[];
}

export interface PhaseMilestone {
  phase: number;
  title: string;
  status: 'Completed' | 'Planned';
  scope: string;
  keyDeliverables: string[];
}

export interface FacilityFilters {
  floor: number | 'all';
  category: FacilityCategory | 'all';
  searchQuery: string;
  bookableOnly: boolean;
}

export interface TimeSlotPreview {
  startTime: string;
  endTime: string;
  status: 'available' | 'booked' | 'approval-required' | 'closed';
  conflictRef?: string;
  sessionLabel?: OperatingSessionLabel;
}

export interface ValidationResult {
  valid: boolean;
  reason?: string;
  endTime?: string;
  conflictBooking?: DemoBooking;
}

export interface RouteMeta {
  route: AppRoute;
  label: string;
  breadcrumb: string;
  phase: ImplementationPhase;
  isImplementedLive: boolean;
  summary: string;
}
