/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { AmenityDetailPage } from './components/AmenityDetailPage';
import { AppShell } from './components/AppShell';
import {
  AccessDeniedPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
} from './components/AuthPages';
import { FacilityExplorer } from './components/FacilityExplorer';
import { FloorDirectoryPage } from './components/FloorDirectoryPage';
import { LandingPage } from './components/LandingPage';
import { ModulePreviewPages } from './components/ModulePreviewPages';
import { OnboardingPage, PendingApprovalPage } from './components/OnboardingPages';
import { ResidentDashboard } from './components/ResidentDashboard';
import { ManagerDashboard, WorkerDashboard } from './components/RoleDashboards';
import { useAuth } from './context/AuthContext';
import { FACILITIES } from './data/communityData';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AppRoute,
  type Facility,
  type OperatingSession,
  type ScheduleAuditEntry,
  type ValidationResult,
} from './types/clubhouse';
import {
  AUTH_SCREEN_ROUTES,
  canRoleAccessRoute,
  getPathForRoute,
  isProtectedRoute,
  parsePathname,
  resolveAuthenticatedRoute,
} from './utils/authRoutes';
import {
  formatOperatingHoursSummary,
  formatSessionsSummary,
  validateOperatingScheduleUpdate,
} from './utils/facilityLogic';

function getInitialLocation() {
  if (typeof window === 'undefined') {
    return { route: AppRoute.Landing, facilityId: FACILITIES[0].id };
  }
  const parsed = parsePathname(window.location.pathname);
  return {
    route: parsed.route,
    facilityId: parsed.facilityId ?? FACILITIES[0].id,
  };
}

export default function App() {
  const {
    user,
    profile,
    role,
    accountStatus,
    needsOnboarding,
    latestApplication,
    authReady,
    profileLoading,
    profileError,
    logout,
  } = useAuth();
  const initialLoc = getInitialLocation();
  const [route, setRoute] = useState<AppRoute>(initialLoc.route);
  const [facilities, setFacilities] = useState<Facility[]>(FACILITIES);
  const [scheduleAuditLogs, setScheduleAuditLogs] = useState<ScheduleAuditEntry[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>(initialLoc.facilityId);
  const [explorerFloorFilter, setExplorerFloorFilter] = useState<number | 'all'>('all');

  const selectedFacility =
    facilities.find((f) => f.id === selectedFacilityId) ?? facilities[0];

  const pushRoute = useCallback(
    (nextRoute: AppRoute, facilityId?: string, replace = false) => {
      const targetId = facilityId ?? selectedFacilityId;
      const nextPath = getPathForRoute(nextRoute, targetId);
      if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
        if (replace) {
          window.history.replaceState({}, '', nextPath);
        } else {
          window.history.pushState({}, '', nextPath);
        }
      }
      if (facilityId) {
        setSelectedFacilityId(facilityId);
      }
      setRoute(nextRoute);
    },
    [selectedFacilityId],
  );

  // Sync browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      const parsed = parsePathname(window.location.pathname);
      if (parsed.facilityId) {
        setSelectedFacilityId(parsed.facilityId);
      }
      setRoute(parsed.route);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Redirect users strictly based on authentication state, onboarding completion, approval status, and role
  useEffect(() => {
    if (!authReady || profileLoading) return;

    if (!user) {
      if (isProtectedRoute(route)) {
        pushRoute(AppRoute.Login, undefined, true);
      }
      return;
    }

    // New user without a users/{uid} profile goes straight to /onboarding
    if (needsOnboarding) {
      if (
        route !== AppRoute.Onboarding &&
        (isProtectedRoute(route) || (AUTH_SCREEN_ROUTES.has(route) && route !== AppRoute.ForgotPassword))
      ) {
        pushRoute(AppRoute.Onboarding, undefined, true);
      }
      return;
    }

    // Pending / Needs Information users cannot access protected dashboards
    if (accountStatus === 'PENDING' || accountStatus === 'NEEDS_INFORMATION') {
      const allowOnboardingEdit =
        accountStatus === 'NEEDS_INFORMATION' && route === AppRoute.Onboarding;
      if (
        route !== AppRoute.PendingApproval &&
        !allowOnboardingEdit &&
        (isProtectedRoute(route) || (AUTH_SCREEN_ROUTES.has(route) && route !== AppRoute.ForgotPassword))
      ) {
        pushRoute(AppRoute.PendingApproval, undefined, true);
      }
      return;
    }

    // Rejected / Suspended users are directed to Access Denied screen
    if (accountStatus === 'REJECTED' || accountStatus === 'SUSPENDED') {
      if (
        route !== AppRoute.AccessDenied &&
        (isProtectedRoute(route) || (AUTH_SCREEN_ROUTES.has(route) && route !== AppRoute.ForgotPassword))
      ) {
        pushRoute(AppRoute.AccessDenied, undefined, true);
      }
      return;
    }

    // Approved users leave /login, /register, /onboarding, and /pending-approval for their role dashboard
    if (
      (AUTH_SCREEN_ROUTES.has(route) && route !== AppRoute.ForgotPassword) ||
      route === AppRoute.Onboarding ||
      route === AppRoute.PendingApproval
    ) {
      pushRoute(resolveAuthenticatedRoute(accountStatus, role), undefined, true);
    }
  }, [authReady, profileLoading, user, needsOnboarding, accountStatus, role, route, pushRoute]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route, selectedFacilityId]);

  const handleUpdateFacilitySchedule = (
    facilityId: string,
    nextSessions: OperatingSession[],
    note?: string,
  ): ValidationResult => {
    const validation = validateOperatingScheduleUpdate(nextSessions);
    if (!validation.valid) {
      return validation;
    }

    const target = facilities.find((f) => f.id === facilityId);
    if (!target) {
      return { valid: false, reason: 'Target facility not found.' };
    }

    const sorted = [...nextSessions].sort((a, b) => a.startTime.localeCompare(b.startTime));
    const previousSummary = formatOperatingHoursSummary(target);
    const nextSummary = formatSessionsSummary(sorted);

    if (previousSummary === nextSummary) {
      return { valid: false, reason: 'No schedule changes detected.' };
    }

    const isSplit = sorted.length > 1;
    const updatedMidday = isSplit
      ? `Closed ${sorted[0].endTime}–${sorted[1].startTime}`
      : undefined;

    setFacilities((prev) =>
      prev.map((item) =>
        item.id === facilityId
          ? {
              ...item,
              openTime: sorted[0].startTime,
              closeTime: sorted[sorted.length - 1].endTime,
              operatingSessions: isSplit ? sorted : undefined,
              usesSplitSessions: isSplit,
              middayClosedNote: updatedMidday,
            }
          : item,
      ),
    );

    const entry: ScheduleAuditEntry = {
      id: `aud-sched-${Date.now()}`,
      facilityId: target.id,
      facilityName: target.name,
      previousSummary,
      nextSummary,
      changedBy: profile?.fullName ?? user?.email ?? 'Administrator',
      changedRole: role ?? 'ADMINISTRATOR',
      timestamp: new Date().toLocaleString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
      note: note?.trim() || undefined,
    };

    setScheduleAuditLogs((prev) => [entry, ...prev]);

    // Persist audit log in Firestore when signed in as Administrator
    if (user && role === 'ADMINISTRATOR') {
      const path = 'scheduleAuditLogs';
      void addDoc(collection(db, path), {
        facilityId: target.id,
        facilityName: target.name.slice(0, 100),
        previousSummary: previousSummary.slice(0, 180),
        nextSummary: nextSummary.slice(0, 180),
        changedByUid: user.uid,
        changedByName: (profile?.fullName ?? 'Administrator').slice(0, 80),
        changedRole: 'ADMINISTRATOR',
        note: (note?.trim() ?? '').slice(0, 240),
        createdAt: serverTimestamp(),
      }).catch((err) => {
        try {
          handleFirestoreError(err, OperationType.CREATE, path);
        } catch {
          // Non-fatal UI continuity after local state update; error already logged
        }
      });
    }

    return { valid: true };
  };

  const handleNavigate = (nextRoute: AppRoute) => {
    if (nextRoute === AppRoute.Facilities && route !== AppRoute.FacilityDetail) {
      setExplorerFloorFilter('all');
    }
    pushRoute(nextRoute);
  };

  const handleEnterWorkspace = (targetRoute = AppRoute.Login, facilityId?: string) => {
    if (facilityId) {
      pushRoute(AppRoute.FacilityDetail, facilityId);
      return;
    }
    if (targetRoute === AppRoute.Auth) {
      pushRoute(AppRoute.Login);
      return;
    }
    pushRoute(targetRoute);
  };

  const handleSelectFacility = (facilityId: string) => {
    pushRoute(AppRoute.FacilityDetail, facilityId);
  };

  const handleFilterByFloor = (floor: number) => {
    setExplorerFloorFilter(floor);
    pushRoute(AppRoute.Facilities);
  };

  const handleSignOut = async () => {
    await logout();
    pushRoute(AppRoute.Landing, undefined, true);
  };

  // Auth loading gate only on protected routes or auth redirects
  if ((!authReady || profileLoading) && isProtectedRoute(route)) {
    return (
      <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm font-medium text-[#334155]">
          <Loader2 className="h-5 w-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
          <span>Verifying community session...</span>
        </div>
      </div>
    );
  }

  // Dedicated authentication routes
  if (route === AppRoute.Login || route === AppRoute.Auth) {
    return <LoginPage onNavigate={handleNavigate} />;
  }

  if (route === AppRoute.Register) {
    return <RegisterPage onNavigate={handleNavigate} />;
  }

  if (route === AppRoute.ForgotPassword) {
    return <ForgotPasswordPage onNavigate={handleNavigate} />;
  }

  // Public landing page
  if (route === AppRoute.Landing) {
    return (
      <LandingPage
        facilities={facilities}
        onEnterWorkspace={handleEnterWorkspace}
      />
    );
  }

  // Protected route unauthenticated fallback (before redirect effect fires)
  if (isProtectedRoute(route) && !user) {
    return <LoginPage onNavigate={handleNavigate} />;
  }

  // Dedicated onboarding route for authenticated new users or NEEDS_INFORMATION resubmissions
  if (route === AppRoute.Onboarding) {
    if (!user) {
      return <LoginPage onNavigate={handleNavigate} />;
    }
    if (!needsOnboarding && accountStatus !== 'NEEDS_INFORMATION') {
      return <PendingApprovalPage onNavigate={handleNavigate} />;
    }
    return <OnboardingPage onNavigate={handleNavigate} />;
  }

  // Dedicated waiting screen for PENDING / NEEDS_INFORMATION applicants
  if (route === AppRoute.PendingApproval) {
    if (!user) {
      return <LoginPage onNavigate={handleNavigate} />;
    }
    return <PendingApprovalPage onNavigate={handleNavigate} />;
  }

  // Explicit account rejection / suspension screen
  if (
    user &&
    (accountStatus === 'REJECTED' || accountStatus === 'SUSPENDED')
  ) {
    return (
      <AccessDeniedPage
        role={null}
        email={user.email ?? null}
        statusLabel={accountStatus}
        reason={
          latestApplication?.reviewNote ||
          (accountStatus === 'REJECTED'
            ? 'Your onboarding application was not approved by the Administrator.'
            : 'Your account has been suspended by the Administrator.')
        }
        onNavigate={handleNavigate}
      />
    );
  }

  // Role authorization check for protected routes
  if (
    route === AppRoute.AccessDenied ||
    (isProtectedRoute(route) &&
      (needsOnboarding ||
        accountStatus !== 'APPROVED' ||
        !role ||
        !canRoleAccessRoute(role, route)))
  ) {
    if (user && needsOnboarding) {
      return <OnboardingPage onNavigate={handleNavigate} />;
    }
    if (user && (accountStatus === 'PENDING' || accountStatus === 'NEEDS_INFORMATION')) {
      return <PendingApprovalPage onNavigate={handleNavigate} />;
    }
    return (
      <AccessDeniedPage
        role={role}
        email={user?.email ?? null}
        statusLabel={accountStatus}
        reason={
          !role
            ? profileError ?? 'No approved community role is assigned to this account.'
            : 'Your verified account role does not permit access to this workspace page.'
        }
        onNavigate={handleNavigate}
      />
    );
  }

  return (
    <AppShell
      currentRoute={route}
      selectedFacilityName={route === AppRoute.FacilityDetail ? selectedFacility.name : undefined}
      role={role}
      profile={profile}
      isAuthenticated={Boolean(user)}
      onNavigate={handleNavigate}
      onReturnLanding={() => pushRoute(AppRoute.Landing)}
      onSignOut={() => void handleSignOut()}
    >
      {route === AppRoute.Dashboard && (
        <ResidentDashboard
          facilities={facilities}
          profile={profile}
          onNavigate={handleNavigate}
          onSelectFacility={handleSelectFacility}
          onFilterByFloor={handleFilterByFloor}
        />
      )}

      {route === AppRoute.ManagerDashboard && (
        <ManagerDashboard
          profile={profile}
          facilities={facilities}
          onNavigate={handleNavigate}
          onSelectFacility={handleSelectFacility}
        />
      )}

      {route === AppRoute.WorkerDashboard && (
        <WorkerDashboard
          profile={profile}
          facilities={facilities}
          onNavigate={handleNavigate}
          onSelectFacility={handleSelectFacility}
        />
      )}

      {route === AppRoute.Facilities && (
        <FacilityExplorer
          key={String(explorerFloorFilter)}
          facilities={facilities}
          initialFloorFilter={explorerFloorFilter}
          onSelectFacility={handleSelectFacility}
        />
      )}

      {route === AppRoute.FacilityDetail && (
        <AmenityDetailPage
          facility={selectedFacility}
          facilities={facilities}
          onBack={() => pushRoute(AppRoute.Facilities)}
          onSelectFacility={handleSelectFacility}
        />
      )}

      {route === AppRoute.FloorGuide && (
        <FloorDirectoryPage
          facilities={facilities}
          onSelectFacility={handleSelectFacility}
        />
      )}

      {route !== AppRoute.Dashboard &&
        route !== AppRoute.ManagerDashboard &&
        route !== AppRoute.WorkerDashboard &&
        route !== AppRoute.Facilities &&
        route !== AppRoute.FacilityDetail &&
        route !== AppRoute.FloorGuide && (
          <ModulePreviewPages
            route={route}
            facilities={facilities}
            scheduleAuditLogs={scheduleAuditLogs}
            onUpdateFacilitySchedule={handleUpdateFacilitySchedule}
            onSelectFacility={handleSelectFacility}
            onNavigate={handleNavigate}
          />
        )}
    </AppShell>
  );
}
