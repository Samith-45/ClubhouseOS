import { AppRoute, type AccountStatus, type AppRole } from '../types/clubhouse';

export interface ParsedRoute {
  route: AppRoute;
  facilityId?: string;
}

const ROUTE_TO_PATH: Record<AppRoute, string> = {
  [AppRoute.Landing]: '/',
  [AppRoute.Login]: '/login',
  [AppRoute.Register]: '/register',
  [AppRoute.Onboarding]: '/onboarding',
  [AppRoute.PendingApproval]: '/pending-approval',
  [AppRoute.ForgotPassword]: '/forgot-password',
  [AppRoute.AccessDenied]: '/access-denied',
  [AppRoute.Dashboard]: '/resident/dashboard',
  [AppRoute.ManagerDashboard]: '/manager/dashboard',
  [AppRoute.WorkerDashboard]: '/worker/dashboard',
  [AppRoute.Facilities]: '/facilities',
  [AppRoute.FacilityDetail]: '/facilities',
  [AppRoute.FloorGuide]: '/floor-directory',
  [AppRoute.BookingCalendar]: '/booking-calendar',
  [AppRoute.BookingHistory]: '/booking-history',
  [AppRoute.Events]: '/events',
  [AppRoute.Maintenance]: '/maintenance',
  [AppRoute.AiCommand]: '/ai-command',
  [AppRoute.Admin]: '/admin/dashboard',
  [AppRoute.AdminAccessControl]: '/admin/access-control',
  [AppRoute.Workers]: '/admin/workers',
  [AppRoute.AuditHistory]: '/admin/audit-logs',
  [AppRoute.Notifications]: '/notifications',
  [AppRoute.Profile]: '/profile',
  [AppRoute.Auth]: '/login',
};

export const PUBLIC_ROUTES: ReadonlySet<AppRoute> = new Set([
  AppRoute.Landing,
  AppRoute.Login,
  AppRoute.Register,
  AppRoute.ForgotPassword,
  AppRoute.Facilities,
  AppRoute.FacilityDetail,
  AppRoute.FloorGuide,
]);

export const AUTH_SCREEN_ROUTES: ReadonlySet<AppRoute> = new Set([
  AppRoute.Login,
  AppRoute.Register,
  AppRoute.ForgotPassword,
]);

export const ROLE_ALLOWED_ROUTES: Record<AppRole, ReadonlySet<AppRoute>> = {
  RESIDENT: new Set([
    AppRoute.Landing,
    AppRoute.Facilities,
    AppRoute.FacilityDetail,
    AppRoute.FloorGuide,
    AppRoute.Dashboard,
    AppRoute.BookingCalendar,
    AppRoute.BookingHistory,
    AppRoute.Events,
    AppRoute.Maintenance,
    AppRoute.AiCommand,
    AppRoute.Notifications,
    AppRoute.Profile,
    AppRoute.AccessDenied,
  ]),
  MANAGER: new Set([
    AppRoute.Landing,
    AppRoute.Facilities,
    AppRoute.FacilityDetail,
    AppRoute.FloorGuide,
    AppRoute.ManagerDashboard,
    AppRoute.BookingCalendar,
    AppRoute.BookingHistory,
    AppRoute.Events,
    AppRoute.Maintenance,
    AppRoute.Workers,
    AppRoute.AiCommand,
    AppRoute.Notifications,
    AppRoute.Profile,
    AppRoute.AccessDenied,
  ]),
  WORKER: new Set([
    AppRoute.Landing,
    AppRoute.Facilities,
    AppRoute.FacilityDetail,
    AppRoute.FloorGuide,
    AppRoute.WorkerDashboard,
    AppRoute.Maintenance,
    AppRoute.Notifications,
    AppRoute.Profile,
    AppRoute.AccessDenied,
  ]),
  ADMINISTRATOR: new Set([
    AppRoute.Landing,
    AppRoute.Facilities,
    AppRoute.FacilityDetail,
    AppRoute.FloorGuide,
    AppRoute.Dashboard,
    AppRoute.ManagerDashboard,
    AppRoute.WorkerDashboard,
    AppRoute.Admin,
    AppRoute.AdminAccessControl,
    AppRoute.Workers,
    AppRoute.AuditHistory,
    AppRoute.BookingCalendar,
    AppRoute.BookingHistory,
    AppRoute.Events,
    AppRoute.Maintenance,
    AppRoute.AiCommand,
    AppRoute.Notifications,
    AppRoute.Profile,
    AppRoute.AccessDenied,
  ]),
};

export function getDashboardRouteForRole(role: AppRole | null | undefined): AppRoute {
  switch (role) {
    case 'RESIDENT':
      return AppRoute.Dashboard;
    case 'ADMINISTRATOR':
      return AppRoute.Admin;
    case 'MANAGER':
      return AppRoute.ManagerDashboard;
    case 'WORKER':
      return AppRoute.WorkerDashboard;
    default:
      return AppRoute.AccessDenied;
  }
}

export function resolveAuthenticatedRoute(
  status: AccountStatus | null | undefined,
  role: AppRole | null | undefined,
): AppRoute {
  if (!status) return AppRoute.Onboarding;
  if (status === 'PENDING' || status === 'NEEDS_INFORMATION') {
    return AppRoute.PendingApproval;
  }
  if (status === 'REJECTED' || status === 'SUSPENDED') {
    return AppRoute.AccessDenied;
  }
  return getDashboardRouteForRole(role);
}

export function getPathForRoute(route: AppRoute, facilityId?: string): string {
  if (route === AppRoute.FacilityDetail && facilityId) {
    return `/facilities/${encodeURIComponent(facilityId)}`;
  }
  return ROUTE_TO_PATH[route] ?? '/';
}

export function parsePathname(pathname: string): ParsedRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { route: AppRoute.Landing };
  if (clean === '/login' || clean === '/signin' || clean === '/sign-in') {
    return { route: AppRoute.Login };
  }
  if (clean === '/register' || clean === '/signup') return { route: AppRoute.Register };
  if (clean === '/onboarding') return { route: AppRoute.Onboarding };
  if (clean === '/pending-approval') return { route: AppRoute.PendingApproval };
  if (clean === '/forgot-password') return { route: AppRoute.ForgotPassword };
  if (clean === '/access-denied') return { route: AppRoute.AccessDenied };
  if (clean === '/resident/dashboard' || clean === '/dashboard') {
    return { route: AppRoute.Dashboard };
  }
  if (clean === '/manager/dashboard') return { route: AppRoute.ManagerDashboard };
  if (clean === '/worker/dashboard') return { route: AppRoute.WorkerDashboard };
  if (clean === '/admin/dashboard' || clean === '/admin') return { route: AppRoute.Admin };
  if (clean === '/admin/access-control') return { route: AppRoute.AdminAccessControl };
  if (clean === '/admin/workers' || clean === '/workers') return { route: AppRoute.Workers };
  if (clean === '/admin/audit-logs' || clean === '/audit-logs') {
    return { route: AppRoute.AuditHistory };
  }
  if (clean === '/facilities') return { route: AppRoute.Facilities };
  if (clean.startsWith('/facilities/')) {
    const id = decodeURIComponent(clean.slice('/facilities/'.length));
    return id ? { route: AppRoute.FacilityDetail, facilityId: id } : { route: AppRoute.Facilities };
  }
  if (clean === '/floor-directory') return { route: AppRoute.FloorGuide };
  if (clean === '/booking-calendar') return { route: AppRoute.BookingCalendar };
  if (clean === '/booking-history') return { route: AppRoute.BookingHistory };
  if (clean === '/events') return { route: AppRoute.Events };
  if (clean === '/maintenance') return { route: AppRoute.Maintenance };
  if (clean === '/ai-command') return { route: AppRoute.AiCommand };
  if (clean === '/notifications') return { route: AppRoute.Notifications };
  if (clean === '/profile') return { route: AppRoute.Profile };
  return { route: AppRoute.Landing };
}

export function isProtectedRoute(route: AppRoute): boolean {
  return !PUBLIC_ROUTES.has(route);
}

export function canRoleAccessRoute(role: AppRole | null | undefined, route: AppRoute): boolean {
  if (PUBLIC_ROUTES.has(route)) return true;
  if (!role) return false;
  if (route === AppRoute.AccessDenied) return true;
  const allowed = ROLE_ALLOWED_ROUTES[role];
  return allowed ? allowed.has(route) : false;
}
