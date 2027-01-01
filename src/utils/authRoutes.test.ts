import assert from 'node:assert/strict';
import test from 'node:test';
import { AppRoute } from '../types/clubhouse';
import {
  canRoleAccessRoute,
  getDashboardRouteForRole,
  getPathForRoute,
  isProtectedRoute,
  parsePathname,
  resolveAuthenticatedRoute,
} from './authRoutes';
import {
  isValidHttpsUrlOrEmpty,
  mapFirebaseAuthError,
  sanitizeFullNameForProfile,
  validateEmailSignupInput,
  validateLoginInput,
  validateOnboardingStep,
  validateRegisterInput,
} from './authValidation';

test('getDashboardRouteForRole returns exact dashboard per role', () => {
  assert.equal(getDashboardRouteForRole('RESIDENT'), AppRoute.Dashboard);
  assert.equal(getDashboardRouteForRole('ADMINISTRATOR'), AppRoute.Admin);
  assert.equal(getDashboardRouteForRole('MANAGER'), AppRoute.ManagerDashboard);
  assert.equal(getDashboardRouteForRole('WORKER'), AppRoute.WorkerDashboard);
  assert.equal(getDashboardRouteForRole(null), AppRoute.AccessDenied);
  assert.equal(getDashboardRouteForRole(undefined), AppRoute.AccessDenied);
});

test('parsePathname and getPathForRoute cover all auth and role routes', () => {
  assert.deepEqual(parsePathname('/'), { route: AppRoute.Landing });
  assert.deepEqual(parsePathname('/login'), { route: AppRoute.Login });
  assert.deepEqual(parsePathname('/register'), { route: AppRoute.Register });
  assert.deepEqual(parsePathname('/forgot-password'), { route: AppRoute.ForgotPassword });
  assert.deepEqual(parsePathname('/access-denied'), { route: AppRoute.AccessDenied });
  assert.deepEqual(parsePathname('/resident/dashboard'), { route: AppRoute.Dashboard });
  assert.deepEqual(parsePathname('/admin/dashboard'), { route: AppRoute.Admin });
  assert.deepEqual(parsePathname('/manager/dashboard'), { route: AppRoute.ManagerDashboard });
  assert.deepEqual(parsePathname('/worker/dashboard'), { route: AppRoute.WorkerDashboard });
  assert.deepEqual(parsePathname('/admin/access-control'), { route: AppRoute.AdminAccessControl });
  assert.deepEqual(parsePathname('/facilities/badminton-court'), {
    route: AppRoute.FacilityDetail,
    facilityId: 'badminton-court',
  });

  assert.equal(getPathForRoute(AppRoute.Login), '/login');
  assert.equal(getPathForRoute(AppRoute.Auth), '/login');
  assert.equal(getPathForRoute(AppRoute.AdminAccessControl), '/admin/access-control');
  assert.equal(
    getPathForRoute(AppRoute.FacilityDetail, 'badminton-court'),
    '/facilities/badminton-court',
  );
});

test('isProtectedRoute separates public pages from role-gated workspaces', () => {
  assert.equal(isProtectedRoute(AppRoute.Landing), false);
  assert.equal(isProtectedRoute(AppRoute.Login), false);
  assert.equal(isProtectedRoute(AppRoute.Register), false);
  assert.equal(isProtectedRoute(AppRoute.ForgotPassword), false);
  assert.equal(isProtectedRoute(AppRoute.Facilities), false);
  assert.equal(isProtectedRoute(AppRoute.FloorGuide), false);

  assert.equal(isProtectedRoute(AppRoute.Dashboard), true);
  assert.equal(isProtectedRoute(AppRoute.Admin), true);
  assert.equal(isProtectedRoute(AppRoute.AdminAccessControl), true);
  assert.equal(isProtectedRoute(AppRoute.ManagerDashboard), true);
  assert.equal(isProtectedRoute(AppRoute.WorkerDashboard), true);
  assert.equal(isProtectedRoute(AppRoute.Profile), true);
});

test('canRoleAccessRoute enforces strict RBAC separation across all roles', () => {
  // Unauthenticated
  assert.equal(canRoleAccessRoute(null, AppRoute.Landing), true);
  assert.equal(canRoleAccessRoute(null, AppRoute.Login), true);
  assert.equal(canRoleAccessRoute(null, AppRoute.Dashboard), false);
  assert.equal(canRoleAccessRoute(null, AppRoute.Admin), false);

  // Resident
  assert.equal(canRoleAccessRoute('RESIDENT', AppRoute.Dashboard), true);
  assert.equal(canRoleAccessRoute('RESIDENT', AppRoute.Admin), false);
  assert.equal(canRoleAccessRoute('RESIDENT', AppRoute.AdminAccessControl), false);
  assert.equal(canRoleAccessRoute('RESIDENT', AppRoute.ManagerDashboard), false);
  assert.equal(canRoleAccessRoute('RESIDENT', AppRoute.WorkerDashboard), false);
  assert.equal(canRoleAccessRoute('RESIDENT', AppRoute.Workers), false);

  // Worker
  assert.equal(canRoleAccessRoute('WORKER', AppRoute.WorkerDashboard), true);
  assert.equal(canRoleAccessRoute('WORKER', AppRoute.Maintenance), true);
  assert.equal(canRoleAccessRoute('WORKER', AppRoute.Admin), false);
  assert.equal(canRoleAccessRoute('WORKER', AppRoute.AdminAccessControl), false);
  assert.equal(canRoleAccessRoute('WORKER', AppRoute.ManagerDashboard), false);
  assert.equal(canRoleAccessRoute('WORKER', AppRoute.Dashboard), false);

  // Manager
  assert.equal(canRoleAccessRoute('MANAGER', AppRoute.ManagerDashboard), true);
  assert.equal(canRoleAccessRoute('MANAGER', AppRoute.Events), true);
  assert.equal(canRoleAccessRoute('MANAGER', AppRoute.Workers), true);
  assert.equal(canRoleAccessRoute('MANAGER', AppRoute.Admin), false);
  assert.equal(canRoleAccessRoute('MANAGER', AppRoute.AdminAccessControl), false);

  // Administrator
  assert.equal(canRoleAccessRoute('ADMINISTRATOR', AppRoute.Admin), true);
  assert.equal(canRoleAccessRoute('ADMINISTRATOR', AppRoute.AdminAccessControl), true);
  assert.equal(canRoleAccessRoute('ADMINISTRATOR', AppRoute.AuditHistory), true);
  assert.equal(canRoleAccessRoute('ADMINISTRATOR', AppRoute.ManagerDashboard), true);
});

test('validateLoginInput rejects invalid emails and empty passwords', () => {
  assert.equal(validateLoginInput({ email: '', password: '' }).valid, false);
  assert.equal(validateLoginInput({ email: 'not-an-email', password: 'secret' }).valid, false);
  assert.equal(validateLoginInput({ email: 'resident@example.com', password: '' }).valid, false);
  assert.equal(validateLoginInput({ email: 'resident@example.com', password: 'password123' }).valid, true);
});

test('validateRegisterInput enforces blueprint constraints and resident blocks', () => {
  const valid = validateRegisterInput({
    fullName: 'Aarav Mehta',
    email: 'aarav@example.com',
    phoneNumber: '+91 98765 43210',
    block: 'Block A',
    flatNumber: '604',
    password: 'StrongPassword1',
    confirmPassword: 'StrongPassword1',
  });
  assert.equal(valid.valid, true);

  const mismatched = validateRegisterInput({
    fullName: 'A',
    email: 'bad',
    phoneNumber: '12',
    block: 'Staff',
    flatNumber: '',
    password: '123',
    confirmPassword: '456',
  });
  assert.equal(mismatched.valid, false);
  assert.ok(mismatched.errors.fullName);
  assert.ok(mismatched.errors.email);
  assert.ok(mismatched.errors.phoneNumber);
  assert.ok(mismatched.errors.block);
  assert.ok(mismatched.errors.flatNumber);
  assert.ok(mismatched.errors.password);
  assert.ok(mismatched.errors.confirmPassword);
});

test('mapFirebaseAuthError gives helpful guidance for operation-not-allowed and invalid credentials', () => {
  assert.match(
    mapFirebaseAuthError({ code: 'auth/invalid-credential' }),
    /Incorrect email address or password/i,
  );
  assert.match(
    mapFirebaseAuthError({ code: 'auth/operation-not-allowed' }),
    /Firebase Console/i,
  );
  assert.equal(sanitizeFullNameForProfile(''), 'Community Member');
  assert.equal(sanitizeFullNameForProfile('A'), 'Community Member');
  assert.equal(sanitizeFullNameForProfile('Priya'), 'Priya');
});

test('parsePathname recognizes onboarding and pending-approval routes', () => {
  assert.deepEqual(parsePathname('/onboarding'), { route: AppRoute.Onboarding });
  assert.deepEqual(parsePathname('/pending-approval'), { route: AppRoute.PendingApproval });
  assert.equal(getPathForRoute(AppRoute.Onboarding), '/onboarding');
  assert.equal(getPathForRoute(AppRoute.PendingApproval), '/pending-approval');
  assert.equal(isProtectedRoute(AppRoute.Onboarding), true);
  assert.equal(isProtectedRoute(AppRoute.PendingApproval), true);
});

test('resolveAuthenticatedRoute enforces account status before role routing', () => {
  assert.equal(resolveAuthenticatedRoute(null, null), AppRoute.Onboarding);
  assert.equal(resolveAuthenticatedRoute('PENDING', 'RESIDENT'), AppRoute.PendingApproval);
  assert.equal(resolveAuthenticatedRoute('NEEDS_INFORMATION', 'WORKER'), AppRoute.PendingApproval);
  assert.equal(resolveAuthenticatedRoute('REJECTED', 'RESIDENT'), AppRoute.AccessDenied);
  assert.equal(resolveAuthenticatedRoute('SUSPENDED', 'MANAGER'), AppRoute.AccessDenied);
  assert.equal(resolveAuthenticatedRoute('APPROVED', 'ADMINISTRATOR'), AppRoute.Admin);
  assert.equal(resolveAuthenticatedRoute('APPROVED', 'MANAGER'), AppRoute.ManagerDashboard);
  assert.equal(resolveAuthenticatedRoute('APPROVED', 'WORKER'), AppRoute.WorkerDashboard);
  assert.equal(resolveAuthenticatedRoute('APPROVED', 'RESIDENT'), AppRoute.Dashboard);
  assert.equal(resolveAuthenticatedRoute('APPROVED', null), AppRoute.AccessDenied);
});

test('isValidHttpsUrlOrEmpty rejects javascript and insecure http URLs', () => {
  assert.equal(isValidHttpsUrlOrEmpty(''), true);
  assert.equal(isValidHttpsUrlOrEmpty('https://lh3.googleusercontent.com/photo.png'), true);
  assert.equal(isValidHttpsUrlOrEmpty('http://insecure.example.com/photo.png'), false);
  assert.equal(isValidHttpsUrlOrEmpty('javascript:alert(1)'), false);
  assert.equal(isValidHttpsUrlOrEmpty('data:image/png;base64,abc'), false);
});

test('validateEmailSignupInput validates unified email signup fields', () => {
  assert.equal(
    validateEmailSignupInput({ email: 'bad', password: '123', confirmPassword: '456' }).valid,
    false,
  );
  const bad = validateEmailSignupInput({ email: 'bad', password: '123', confirmPassword: '456' });
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.password);
  assert.ok(bad.errors.confirmPassword);

  const valid = validateEmailSignupInput({
    email: 'member@example.com',
    password: 'StrongPassword1',
    confirmPassword: 'StrongPassword1',
  });
  assert.equal(valid.valid, true);
});

test('validateOnboardingStep validates unified role selection, resident, worker, manager, and admin flows', () => {
  const baseResident = {
    fullName: 'Meera Nair',
    email: 'meera@example.com',
    phoneNumber: '+91 98765 43210',
    profileImage: '',
    block: 'Block B' as const,
    flatNumber: '402',
    requestedRole: 'RESIDENT' as const,
    employeeId: '',
    department: '',
    workExperience: '',
    yearsOfExperience: 0,
    skills: '',
    previousResponsibilities: '',
    professionalSummary: '',
    reasonForAccess: '',
    supportingDocUrl: '',
  };
  assert.equal(validateOnboardingStep(1, baseResident).valid, true);
  assert.equal(validateOnboardingStep(2, baseResident).valid, true);
  assert.equal(validateOnboardingStep(3, baseResident).valid, true);
  assert.equal(validateOnboardingStep(4, baseResident).valid, true);

  const badPhoto = { ...baseResident, profileImage: 'javascript:alert(1)' };
  assert.equal(validateOnboardingStep(1, badPhoto).valid, true);
  assert.equal(validateOnboardingStep(2, badPhoto).valid, false);
  assert.ok(validateOnboardingStep(2, badPhoto).errors.profileImage);

  const incompleteWorker = {
    ...baseResident,
    block: 'Staff' as const,
    flatNumber: '',
    requestedRole: 'WORKER' as const,
  };
  assert.equal(validateOnboardingStep(1, incompleteWorker).valid, true);
  assert.equal(validateOnboardingStep(2, incompleteWorker).valid, true);
  assert.equal(validateOnboardingStep(3, incompleteWorker).valid, false);
  assert.ok(validateOnboardingStep(3, incompleteWorker).errors.department);
  assert.ok(validateOnboardingStep(3, incompleteWorker).errors.workExperience);
  assert.ok(validateOnboardingStep(3, incompleteWorker).errors.skills);
  assert.ok(validateOnboardingStep(3, incompleteWorker).errors.professionalSummary);

  const longEmpIdWorker = {
    ...incompleteWorker,
    employeeId: 'EMP-1234567890-1234567890-1234567890-1234567890',
  };
  assert.equal(validateOnboardingStep(2, longEmpIdWorker).valid, false);
  assert.ok(validateOnboardingStep(2, longEmpIdWorker).errors.employeeId);

  const validWorker = {
    ...incompleteWorker,
    employeeId: 'EMP-1042',
    department: 'Electrical',
    workExperience: 'Managed residential clubhouse switchgear and court lighting maintenance.',
    yearsOfExperience: 5,
    skills: 'Electrical panels, LED lighting, safety checks',
    previousResponsibilities: 'Scheduled panel audits and fault resolution across 3 blocks.',
    professionalSummary: 'Certified maintenance technician with 5 years of apartment operations experience.',
  };
  assert.equal(validateOnboardingStep(1, validWorker).valid, true);
  assert.equal(validateOnboardingStep(2, validWorker).valid, true);
  assert.equal(validateOnboardingStep(3, validWorker).valid, true);
  assert.equal(validateOnboardingStep(4, validWorker).valid, true);

  const incompleteAdmin = {
    ...incompleteWorker,
    requestedRole: 'ADMINISTRATOR' as const,
    department: 'Community Administration',
    workExperience: 'Served as residential association secretary overseeing vendors and audits.',
    yearsOfExperience: 6,
    skills: 'Governance, compliance, resident escalation',
    professionalSummary: 'Experienced community committee member seeking portal administration rights.',
    reasonForAccess: 'short',
  };
  assert.equal(validateOnboardingStep(3, incompleteAdmin).valid, false);
  assert.ok(validateOnboardingStep(3, incompleteAdmin).errors.reasonForAccess);

  const validAdmin = {
    ...incompleteAdmin,
    reasonForAccess: 'Appointed by the Subhishi Polam management committee to oversee role approvals.',
  };
  assert.equal(validateOnboardingStep(1, validAdmin).valid, true);
  assert.equal(validateOnboardingStep(2, validAdmin).valid, true);
  assert.equal(validateOnboardingStep(3, validAdmin).valid, true);
  assert.equal(validateOnboardingStep(4, validAdmin).valid, true);

  const validManager = {
    ...incompleteWorker,
    requestedRole: 'MANAGER' as const,
    department: 'Facility Operations',
    workExperience: 'Supervised daily clubhouse sports, pool, and housekeeping teams.',
    yearsOfExperience: 4,
    skills: 'Scheduling, vendor coordination, safety checklists',
    previousResponsibilities: 'Daily shift planning and resident feedback resolution.',
    professionalSummary: 'Clubhouse operations manager with 4 years of luxury residential experience.',
  };
  assert.equal(validateOnboardingStep(1, validManager).valid, true);
  assert.equal(validateOnboardingStep(2, validManager).valid, true);
  assert.equal(validateOnboardingStep(3, validManager).valid, true);
  assert.equal(validateOnboardingStep(4, validManager).valid, true);
});

