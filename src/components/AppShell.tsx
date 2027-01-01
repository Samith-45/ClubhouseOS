import { type ReactNode, useEffect, useState } from 'react';
import {
  Bell,
  Bot,
  Building2,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  Compass,
  History,
  Home,
  Layers,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  User,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { AppRoute, type AppRole, type UserProfile } from '../types/clubhouse';
import { canRoleAccessRoute } from '../utils/authRoutes';
import { formatRoleLabel } from '../utils/authValidation';
import { getRouteMeta } from '../utils/facilityLogic';

interface NavGroup {
  label: string;
  items: Array<{
    route: AppRoute;
    label: string;
    icon: typeof Home;
    phaseTag?: string;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { route: AppRoute.Dashboard, label: 'Resident Dashboard', icon: LayoutDashboard },
      { route: AppRoute.ManagerDashboard, label: 'Manager Dashboard', icon: LayoutDashboard },
      { route: AppRoute.WorkerDashboard, label: 'Worker Dashboard', icon: LayoutDashboard },
      { route: AppRoute.Facilities, label: 'Facility Explorer', icon: Compass },
      { route: AppRoute.FloorGuide, label: 'Floor Directory', icon: Layers },
    ],
  },
  {
    label: 'Reservations & Events',
    items: [
      { route: AppRoute.BookingCalendar, label: 'Booking Calendar', icon: CalendarDays, phaseTag: 'P3' },
      { route: AppRoute.BookingHistory, label: 'Booking History', icon: History, phaseTag: 'P3' },
      { route: AppRoute.Events, label: 'Event Management', icon: CalendarRange, phaseTag: 'P5' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { route: AppRoute.Maintenance, label: 'Maintenance Portal', icon: Wrench, phaseTag: 'P5' },
      { route: AppRoute.AiCommand, label: 'AI Command Centre', icon: Bot, phaseTag: 'P4' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { route: AppRoute.Admin, label: 'Admin Dashboard', icon: ShieldCheck },
      { route: AppRoute.AdminAccessControl, label: 'Access Control', icon: Lock },
      { route: AppRoute.Workers, label: 'Staff & Workers', icon: Users, phaseTag: 'P5' },
      { route: AppRoute.AuditHistory, label: 'Audit & Agent Logs', icon: ClipboardList },
    ],
  },
  {
    label: 'Account',
    items: [
      { route: AppRoute.Notifications, label: 'Notifications', icon: Bell },
      { route: AppRoute.Profile, label: 'User Profile', icon: User },
    ],
  },
];

interface AppShellProps {
  currentRoute: AppRoute;
  selectedFacilityName?: string;
  role: AppRole | null;
  profile: UserProfile | null;
  isAuthenticated: boolean;
  onNavigate: (route: AppRoute) => void;
  onReturnLanding: () => void;
  onSignOut: () => void;
  children: ReactNode;
}

export function AppShell({
  currentRoute,
  selectedFacilityName,
  role,
  profile,
  isAuthenticated,
  onNavigate,
  onReturnLanding,
  onSignOut,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const routeMeta = getRouteMeta(currentRoute, selectedFacilityName);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleNavClick = (route: AppRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      // Keep dashboard entry matched to the user's role unless Administrator
      if (!isAuthenticated || !role) {
        return item.route === AppRoute.Facilities || item.route === AppRoute.FloorGuide;
      }
      if (
        role !== 'ADMINISTRATOR' &&
        (item.route === AppRoute.Dashboard ||
          item.route === AppRoute.ManagerDashboard ||
          item.route === AppRoute.WorkerDashboard)
      ) {
        return canRoleAccessRoute(role, item.route);
      }
      return canRoleAccessRoute(role, item.route);
    }),
  })).filter((group) => group.items.length > 0);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#091220] text-[#CBD5E1]">
      {/* Brand Lockup */}
      <div className="flex h-16 items-center justify-between border-b border-[#162944] px-5 shrink-0">
        <button
          type="button"
          onClick={onReturnLanding}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] rounded"
        >
          <Building2 className="h-5 w-5 text-[#60A5FA] shrink-0" aria-hidden="true" />
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            ClubhouseOS
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden rounded p-1.5 text-[#94A3B8] hover:text-white hover:bg-[#162944]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {visibleGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-1.5 text-[11px] font-medium text-[#94A3B8]">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  currentRoute === item.route ||
                  (item.route === AppRoute.Facilities && currentRoute === AppRoute.FacilityDetail);
                return (
                  <li key={item.route}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(item.route)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] ${
                        isActive
                          ? 'bg-[#162944] text-white'
                          : 'text-[#94A3B8] hover:bg-[#0F1D32] hover:text-[#F1F5F9]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-[#60A5FA]' : 'text-[#64748B]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.phaseTag ? (
                        <span className="font-mono text-[10px] text-[#94A3B8] shrink-0">
                          {item.phaseTag}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Authenticated Account Footer */}
      <div className="border-t border-[#162944] px-4 py-4 text-[11px] text-[#CBD5E1] shrink-0 space-y-3">
        {isAuthenticated && profile ? (
          <>
            <div className="px-1 space-y-0.5">
              <p className="font-semibold text-white truncate">{profile.fullName}</p>
              <p className="text-[#93C5FD] font-mono text-[10px]">
                {formatRoleLabel(profile.role)}
              </p>
              <p className="text-[#94A3B8] truncate">
                {profile.block}
                {profile.flatNumber ? ` · Unit ${profile.flatNumber}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#1E3352] bg-[#0F1D32] px-3 py-2 text-xs font-medium text-[#E2E8F0] hover:bg-[#162944] transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </>
        ) : (
          <>
            <p className="px-1 leading-snug text-[#94A3B8]">
              Browsing public clubhouse directory. Sign in for your community workspace.
            </p>
            <button
              type="button"
              onClick={() => handleNavClick(AppRoute.Login)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign In</span>
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#091220]/60 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Workspace Top Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-[#E2E8F0] bg-[#FFFFFF]/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-[#475569] hover:bg-[#EFF3F8] hover:text-[#091220] shrink-0"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-[#64748B] truncate">
                <span className="hidden sm:inline">
                  <button
                    type="button"
                    onClick={onReturnLanding}
                    className="hover:text-[#091220] transition-colors"
                  >
                    ClubhouseOS
                  </button>
                  <span aria-hidden="true" className="mx-1.5 text-[#CBD5E1]">/</span>
                </span>
                <span className="font-medium text-[#0F172A]">{routeMeta.breadcrumb}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isAuthenticated && role ? (
              <span className="hidden sm:inline text-xs font-mono text-[#64748B] whitespace-nowrap">
                {formatRoleLabel(role)}
              </span>
            ) : null}
            <button
              type="button"
              onClick={onReturnLanding}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#EFF3F8] transition-colors whitespace-nowrap shrink-0"
            >
              <Home className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
              <span>Overview</span>
            </button>
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

