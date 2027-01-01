import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Home,
  Loader2,
  LogOut,
  RefreshCw,
  Shield,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AppRoute, type AppRole, type ResidentBlockOption } from '../types/clubhouse';
import {
  ADMIN_DEPARTMENTS,
  formatRoleLabel,
  MANAGER_DEPARTMENTS,
  sanitizeHttpsUrl,
  validateOnboardingStep,
  WORKER_DEPARTMENTS,
} from '../utils/authValidation';
import { AuthShell } from './AuthPages';

const ROLE_OPTIONS: Array<{
  role: AppRole;
  letter: string;
  title: string;
  summary: string;
  icon: typeof Home;
}> = [
  {
    role: 'RESIDENT',
    letter: 'A',
    title: 'Resident',
    summary: 'Book courts and clubhouse spaces, join events, submit maintenance tickets, and view community notices.',
    icon: Home,
  },
  {
    role: 'ADMINISTRATOR',
    letter: 'B',
    title: 'Administrator',
    summary: 'Community governance, user approvals, operating schedules, audit logs, and role provisioning.',
    icon: Shield,
  },
  {
    role: 'MANAGER',
    letter: 'C',
    title: 'Manager',
    summary: 'Daily clubhouse operations, worker attendance, event review, maintenance coordination, and reports.',
    icon: Briefcase,
  },
  {
    role: 'WORKER',
    letter: 'D',
    title: 'Maintenance Worker',
    summary: 'Shift check-in/check-out, assigned facility work orders, task completion, and maintenance updates.',
    icon: Wrench,
  },
];

export function OnboardingPage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { user, profile, latestApplication, submitOnboardingApplication, logout } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [requestedRole, setRequestedRole] = useState<AppRole>(
    latestApplication?.requestedRole || profile?.requestedRole || 'RESIDENT',
  );
  const [fullName, setFullName] = useState(
    profile?.fullName || user?.displayName || '',
  );
  const [phoneNumber, setPhoneNumber] = useState(
    profile?.phoneNumber || latestApplication?.applicantPhone || '',
  );
  const [profileImage, setProfileImage] = useState(
    profile?.profileImage || sanitizeHttpsUrl(user?.photoURL) || '',
  );
  const [block, setBlock] = useState<ResidentBlockOption>(
    profile?.block === 'Block A' || profile?.block === 'Block B' || profile?.block === 'Block C'
      ? profile.block
      : latestApplication?.block === 'Block A' ||
          latestApplication?.block === 'Block B' ||
          latestApplication?.block === 'Block C'
        ? latestApplication.block
        : 'Block A',
  );
  const [flatNumber, setFlatNumber] = useState(
    profile?.flatNumber || latestApplication?.flatNumber || '',
  );
  const [employeeId, setEmployeeId] = useState(
    latestApplication?.employeeId || '',
  );
  const [department, setDepartment] = useState(
    latestApplication?.department || profile?.department || '',
  );
  const [workExperience, setWorkExperience] = useState(
    latestApplication?.workExperience || '',
  );
  const [yearsOfExperience, setYearsOfExperience] = useState<number>(
    latestApplication?.yearsOfExperience ?? 0,
  );
  const [skills, setSkills] = useState(latestApplication?.skills || '');
  const [previousResponsibilities, setPreviousResponsibilities] = useState(
    latestApplication?.previousResponsibilities || '',
  );
  const [professionalSummary, setProfessionalSummary] = useState(
    latestApplication?.professionalSummary || '',
  );
  const [reasonForAccess, setReasonForAccess] = useState(
    latestApplication?.reasonForAccess || '',
  );
  const [supportingDocUrl, setSupportingDocUrl] = useState(
    latestApplication?.supportingDocUrl || '',
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const email = user?.email ?? profile?.email ?? '';
  const isResident = requestedRole === 'RESIDENT';
  const isWorker = requestedRole === 'WORKER';
  const isAdmin = requestedRole === 'ADMINISTRATOR';
  const isManager = requestedRole === 'MANAGER';

  const departmentSuggestions: readonly string[] =
    isWorker
      ? WORKER_DEPARTMENTS
      : isManager
        ? MANAGER_DEPARTMENTS
        : ADMIN_DEPARTMENTS;

  const getFormPayload = () => ({
    fullName,
    email,
    phoneNumber,
    profileImage,
    block: isResident ? block : 'Staff' as ResidentBlockOption,
    flatNumber: isResident ? flatNumber : '',
    requestedRole,
    employeeId: isWorker ? employeeId : '',
    department: isResident ? '' : department,
    workExperience: isResident ? '' : workExperience,
    yearsOfExperience: isResident ? 0 : yearsOfExperience,
    skills: isResident ? '' : skills,
    previousResponsibilities: isResident ? '' : previousResponsibilities,
    professionalSummary: isResident ? '' : professionalSummary,
    reasonForAccess: isAdmin ? reasonForAccess : '',
    supportingDocUrl: isResident ? '' : supportingDocUrl,
  });

  const handleSelectRole = (nextRole: AppRole) => {
    setRequestedRole(nextRole);
    if (nextRole !== 'RESIDENT') {
      const targetList: readonly string[] =
        nextRole === 'WORKER'
          ? WORKER_DEPARTMENTS
          : nextRole === 'MANAGER'
            ? MANAGER_DEPARTMENTS
            : ADMIN_DEPARTMENTS;
      if (!department || !targetList.includes(department)) {
        setDepartment(targetList[0]);
      }
    }
    setErrors({});
  };

  const handleNext = () => {
    setFormError(null);
    const check = validateOnboardingStep(step, getFormPayload());
    setErrors(check.errors);
    if (!check.valid) return;

    if (step === 2 && isResident) {
      setStep(4);
      return;
    }
    setStep((prev) => (prev < 4 ? ((prev + 1) as 1 | 2 | 3 | 4) : 4));
  };

  const handleBack = () => {
    setErrors({});
    setFormError(null);
    if (step === 4 && isResident) {
      setStep(2);
      return;
    }
    setStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3 | 4) : 1));
  };

  const handleSubmit = async () => {
    setFormError(null);
    const check = validateOnboardingStep(4, getFormPayload());
    setErrors(check.errors);
    if (!check.valid) {
      setFormError('Please review and correct the highlighted fields before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const nextRoute = await submitOnboardingApplication(getFormPayload());
      onNavigate(nextRoute);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your onboarding application. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    onNavigate(AppRoute.Login);
  };

  const visibleSteps = isResident
    ? [
        { num: 1, label: 'Role' },
        { num: 2, label: 'Personal' },
        { num: 4, label: 'Review' },
      ]
    : [
        { num: 1, label: 'Role' },
        { num: 2, label: 'Personal' },
        { num: 3, label: 'Experience' },
        { num: 4, label: 'Review' },
      ];

  return (
    <AuthShell onNavigate={onNavigate} wide>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#1D4ED8]">
              {profile?.accountStatus === 'NEEDS_INFORMATION'
                ? 'Update Application'
                : 'Unified Multi-Role Onboarding'}
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#091220]">
              {step === 1 ? 'How would you like to access ClubhouseOS?' : 'Complete Your Profile'}
            </h1>
            <p className="text-xs text-[#475569]">
              Signed in as <span className="font-mono text-[#091220]">{email}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#091220] shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>

        {profile?.accountStatus === 'NEEDS_INFORMATION' && latestApplication?.reviewNote ? (
          <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#92400E] leading-relaxed">
            <p className="font-semibold mb-1">Administrator requested more information:</p>
            <p>{latestApplication.reviewNote}</p>
          </div>
        ) : null}

        {/* Stepper */}
        <ol className="flex flex-wrap items-center gap-2 text-xs" aria-label="Onboarding steps">
          {visibleSteps.map((s, idx) => {
            const isActive = step === s.num;
            const isDone = step > s.num;
            return (
              <li key={s.num} className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium ${
                    isActive
                      ? 'bg-[#091220] text-white'
                      : isDone
                        ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'bg-[#F1F5F9] text-[#64748B]'
                  }`}
                >
                  <span className="font-mono text-[11px]">{idx + 1}</span>
                  <span>{s.label}</span>
                </span>
                {idx < visibleSteps.length - 1 ? (
                  <span aria-hidden="true" className="text-[#CBD5E1]">/</span>
                ) : null}
              </li>
            );
          })}
        </ol>

        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        {/* STEP 1: Unified Role Selection */}
        {step === 1 ? (
          <div className="flex flex-col gap-4">
            <p className="text-xs text-[#475569] leading-relaxed">
              Choose the role you are applying for. Your selection is saved as a <span className="font-mono text-[#091220]">requestedRole</span> only — it does not grant access until verified by an authorized administrator.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ROLE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = requestedRole === opt.role;
                return (
                  <button
                    key={opt.role}
                    type="button"
                    data-role-option={opt.role}
                    aria-pressed={active}
                    onClick={() => handleSelectRole(opt.role)}
                    className={`rounded-xl border p-4 text-left transition-colors flex flex-col gap-2 ${
                      active
                        ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                        : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-display text-sm font-semibold text-[#091220]">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${active ? 'text-[#1D4ED8]' : 'text-[#64748B]'}`}
                          aria-hidden="true"
                        />
                        <span>
                          {opt.letter}. {opt.title}
                        </span>
                      </span>
                      {active ? (
                        <CheckCircle2 className="h-4 w-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                      ) : null}
                    </div>
                    <p className="text-xs text-[#475569] leading-relaxed">{opt.summary}</p>
                  </button>
                );
              })}
            </div>

            {errors.requestedRole ? (
              <p className="text-xs text-[#DC2626]">{errors.requestedRole}</p>
            ) : null}

            <div className="rounded-lg border border-[#E2E8F0] bg-[#F6F8FB] p-3.5 text-xs text-[#475569] leading-relaxed">
              <strong className="text-[#091220]">Security notice:</strong> Administrator, Manager, Maintenance Worker, and Resident requests all require verification before dashboard privileges are assigned.
            </div>
          </div>
        ) : null}

        {/* STEP 2: Role-Aware Personal Details */}
        {step === 2 ? (
          <div className="flex flex-col gap-4">
            <p className="font-mono text-xs text-[#1D4ED8]">
              Requested Role: {formatRoleLabel(requestedRole)}
            </p>

            <div className="flex items-center gap-4">
              {sanitizeHttpsUrl(profileImage) ? (
                <img
                  src={sanitizeHttpsUrl(profileImage)}
                  alt="Profile preview"
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-full object-cover border border-[#CBD5E1] shrink-0"
                />
              ) : (
                <div className="h-14 w-14 rounded-full bg-[#EFF3F8] border border-[#CBD5E1] flex items-center justify-center font-display font-bold text-[#091220] shrink-0">
                  {(fullName.trim()[0] ?? 'U').toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <label htmlFor="onb-photo" className="block text-xs font-medium text-[#334155] mb-1">
                  Profile photograph URL (optional, https://)
                </label>
                <input
                  id="onb-photo"
                  type="url"
                  value={profileImage}
                  onChange={(e) => setProfileImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
                {errors.profileImage ? (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.profileImage}</p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="onb-name" className="text-xs font-medium text-[#334155]">
                  Full name
                </label>
                <input
                  id="onb-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
                {errors.fullName ? <p className="text-xs text-[#DC2626]">{errors.fullName}</p> : null}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="onb-phone" className="text-xs font-medium text-[#334155]">
                  Phone number
                </label>
                <input
                  id="onb-phone"
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
                {errors.phoneNumber ? (
                  <p className="text-xs text-[#DC2626]">{errors.phoneNumber}</p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="onb-email" className="text-xs font-medium text-[#334155]">
                Verified email address
              </label>
              <input
                id="onb-email"
                type="email"
                readOnly
                value={email}
                className="w-full h-10 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm text-[#475569] font-mono"
              />
            </div>

            {isResident ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label htmlFor="onb-block" className="text-xs font-medium text-[#334155]">
                    Residential block
                  </label>
                  <select
                    id="onb-block"
                    value={block}
                    onChange={(e) => setBlock(e.target.value as ResidentBlockOption)}
                    className="w-full h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="Block A">Block A</option>
                    <option value="Block B">Block B</option>
                    <option value="Block C">Block C</option>
                  </select>
                  {errors.block ? <p className="text-xs text-[#DC2626]">{errors.block}</p> : null}
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="onb-flat" className="text-xs font-medium text-[#334155]">
                    Flat number
                  </label>
                  <input
                    id="onb-flat"
                    type="text"
                    value={flatNumber}
                    onChange={(e) => setFlatNumber(e.target.value)}
                    placeholder="e.g., 604"
                    className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                  />
                  {errors.flatNumber ? (
                    <p className="text-xs text-[#DC2626]">{errors.flatNumber}</p>
                  ) : null}
                </div>
              </div>
            ) : null}

            {isWorker ? (
              <div className="flex flex-col gap-1">
                <label htmlFor="onb-empid" className="text-xs font-medium text-[#334155]">
                  Employee ID (optional, if already assigned)
                </label>
                <input
                  id="onb-empid"
                  type="text"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="e.g., EMP-1042"
                  className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm font-mono text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
                {errors.employeeId ? (
                  <p className="text-xs text-[#DC2626]">{errors.employeeId}</p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* STEP 3: Role-Specific Experience (non-residents only) */}
        {step === 3 && !isResident ? (
          <div className="flex flex-col gap-4">
            <div>
              <p className="font-mono text-xs text-[#1D4ED8]">
                Requested Role: {formatRoleLabel(requestedRole)}
              </p>
              <h2 className="mt-1 font-display text-lg font-semibold text-[#091220]">
                {isAdmin
                  ? 'Administrative Experience & Access Request'
                  : isManager
                    ? 'Management Experience & Department'
                    : 'Work Experience & Trade Skills'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="onb-dept" className="text-xs font-medium text-[#334155]">
                  Department
                </label>
                <select
                  id="onb-dept"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="">Select department</option>
                  {departmentSuggestions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                {errors.department ? (
                  <p className="text-xs text-[#DC2626]">{errors.department}</p>
                ) : null}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="onb-years" className="text-xs font-medium text-[#334155]">
                  Years of experience
                </label>
                <input
                  id="onb-years"
                  type="number"
                  min={0}
                  max={70}
                  value={yearsOfExperience}
                  onChange={(e) => setYearsOfExperience(Number(e.target.value))}
                  className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm text-[#0F172A] font-mono focus:border-[#1D4ED8] focus:outline-none"
                />
                {errors.yearsOfExperience ? (
                  <p className="text-xs text-[#DC2626]">{errors.yearsOfExperience}</p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="onb-workexp" className="text-xs font-medium text-[#334155]">
                {isAdmin
                  ? 'Previous administrative experience'
                  : isManager
                    ? 'Previous management experience'
                    : 'Previous work experience'}
              </label>
              <textarea
                id="onb-workexp"
                rows={3}
                value={workExperience}
                onChange={(e) => setWorkExperience(e.target.value)}
                placeholder={
                  isWorker
                    ? 'List previous residential societies, hotels, or maintenance roles...'
                    : isManager
                      ? 'Summarize facility management and operations experience...'
                      : 'Summarize community governance and administration experience...'
                }
                className="w-full rounded-lg border border-[#CBD5E1] p-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
              {errors.workExperience ? (
                <p className="text-xs text-[#DC2626]">{errors.workExperience}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="onb-skills" className="text-xs font-medium text-[#334155]">
                Relevant skills (comma-separated)
              </label>
              <input
                id="onb-skills"
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder={
                  isWorker
                    ? 'Electrical panels, pool filtration, plumbing repair'
                    : 'Team scheduling, vendor coordination, resident relations'
                }
                className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
              {errors.skills ? <p className="text-xs text-[#DC2626]">{errors.skills}</p> : null}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="onb-resp" className="text-xs font-medium text-[#334155]">
                {isAdmin ? 'Responsibilities' : 'Previous responsibilities (optional)'}
              </label>
              <textarea
                id="onb-resp"
                rows={2}
                value={previousResponsibilities}
                onChange={(e) => setPreviousResponsibilities(e.target.value)}
                placeholder="Key duties handled in previous roles"
                className="w-full rounded-lg border border-[#CBD5E1] p-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            {isAdmin ? (
              <div className="flex flex-col gap-1">
                <label htmlFor="onb-reason" className="text-xs font-medium text-[#334155]">
                  Reason for requesting administrator access
                </label>
                <textarea
                  id="onb-reason"
                  rows={2}
                  value={reasonForAccess}
                  onChange={(e) => setReasonForAccess(e.target.value)}
                  placeholder="Describe your authorized role with Subhishi Polam management committee..."
                  className="w-full rounded-lg border border-[#CBD5E1] p-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
                {errors.reasonForAccess ? (
                  <p className="text-xs text-[#DC2626]">{errors.reasonForAccess}</p>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-col gap-1">
              <label htmlFor="onb-summary" className="text-xs font-medium text-[#334155]">
                Brief professional background
              </label>
              <textarea
                id="onb-summary"
                rows={2}
                value={professionalSummary}
                onChange={(e) => setProfessionalSummary(e.target.value)}
                placeholder="Short overview of your background and suitability for this role"
                className="w-full rounded-lg border border-[#CBD5E1] p-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
              {errors.professionalSummary ? (
                <p className="text-xs text-[#DC2626]">{errors.professionalSummary}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="onb-doc" className="text-xs font-medium text-[#334155]">
                Supporting document URL (optional, https://)
              </label>
              <input
                id="onb-doc"
                type="url"
                value={supportingDocUrl}
                onChange={(e) => setSupportingDocUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
              {errors.supportingDocUrl ? (
                <p className="text-xs text-[#DC2626]">{errors.supportingDocUrl}</p>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* STEP 4: Review & Submit */}
        {step === 4 ? (
          <div className="flex flex-col gap-4">
            <h2 className="font-display text-lg font-semibold text-[#091220]">
              Review Your Application
            </h2>
            <dl className="rounded-xl border border-[#E2E8F0] bg-[#F6F8FB] divide-y divide-[#E2E8F0] text-xs">
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-[#64748B]">Requested Role</dt>
                <dd className="font-semibold text-[#1D4ED8] text-right">
                  {formatRoleLabel(requestedRole)}
                </dd>
              </div>
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-[#64748B]">Assigned Role</dt>
                <dd className="font-mono text-[#64748B] text-right">NONE (Pending Approval)</dd>
              </div>
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-[#64748B]">Full Name</dt>
                <dd className="font-medium text-[#091220] text-right">{fullName}</dd>
              </div>
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-[#64748B]">Email</dt>
                <dd className="font-mono text-[#091220] text-right break-all">{email}</dd>
              </div>
              <div className="px-4 py-3 flex justify-between gap-4">
                <dt className="text-[#64748B]">Phone</dt>
                <dd className="text-[#091220] text-right">{phoneNumber}</dd>
              </div>
              {isResident ? (
                <div className="px-4 py-3 flex justify-between gap-4">
                  <dt className="text-[#64748B]">Unit / Block</dt>
                  <dd className="text-[#091220] text-right">
                    {block}
                    {flatNumber ? ` · Flat ${flatNumber}` : ''}
                  </dd>
                </div>
              ) : null}
              {isWorker && employeeId.trim() ? (
                <div className="px-4 py-3 flex justify-between gap-4">
                  <dt className="text-[#64748B]">Employee ID</dt>
                  <dd className="font-mono text-[#091220] text-right">{employeeId.trim()}</dd>
                </div>
              ) : null}
              {!isResident ? (
                <>
                  <div className="px-4 py-3 flex justify-between gap-4">
                    <dt className="text-[#64748B]">Department</dt>
                    <dd className="text-[#091220] text-right">{department}</dd>
                  </div>
                  <div className="px-4 py-3 flex justify-between gap-4">
                    <dt className="text-[#64748B]">Experience</dt>
                    <dd className="text-[#091220] text-right">{yearsOfExperience} years</dd>
                  </div>
                  <div className="px-4 py-3 flex flex-col gap-1">
                    <dt className="text-[#64748B]">Skills</dt>
                    <dd className="text-[#091220]">{skills}</dd>
                  </div>
                  {previousResponsibilities.trim() ? (
                    <div className="px-4 py-3 flex flex-col gap-1">
                      <dt className="text-[#64748B]">Responsibilities</dt>
                      <dd className="text-[#091220] leading-relaxed">{previousResponsibilities}</dd>
                    </div>
                  ) : null}
                  {isAdmin && reasonForAccess.trim() ? (
                    <div className="px-4 py-3 flex flex-col gap-1">
                      <dt className="text-[#64748B]">Reason for Administrator Access</dt>
                      <dd className="text-[#091220] leading-relaxed">{reasonForAccess}</dd>
                    </div>
                  ) : null}
                  <div className="px-4 py-3 flex flex-col gap-1">
                    <dt className="text-[#64748B]">Background Summary</dt>
                    <dd className="text-[#091220] leading-relaxed">{professionalSummary}</dd>
                  </div>
                </>
              ) : null}
            </dl>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Submitting records your application with status <strong className="text-[#091220]">PENDING</strong>. An authorized administrator will review and assign your role before workspace access activates.
            </p>
          </div>
        ) : null}

        {/* Footer Controls */}
        <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === 1 || submitting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#334155] hover:bg-[#EFF3F8] disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#091220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162944]"
            >
              <span>Continue</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
            </button>
          )}
        </div>
      </div>
    </AuthShell>
  );
}

export function PendingApprovalPage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { user, profile, latestApplication, refreshProfile, logout } = useAuth();
  const [checking, setChecking] = useState(false);

  const status = profile?.accountStatus ?? 'PENDING';
  const needsInfo = status === 'NEEDS_INFORMATION';

  const handleRefresh = async () => {
    setChecking(true);
    try {
      const nextRoute = await refreshProfile();
      if (nextRoute !== AppRoute.PendingApproval) {
        onNavigate(nextRoute);
      }
    } finally {
      setChecking(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    onNavigate(AppRoute.Login);
  };

  return (
    <AuthShell onNavigate={onNavigate}>
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          {needsInfo ? (
            <AlertCircle className="h-6 w-6 text-[#B45309] shrink-0" aria-hidden="true" />
          ) : (
            <Clock className="h-6 w-6 text-[#1D4ED8] shrink-0" aria-hidden="true" />
          )}
          <h1 className="font-display text-xl font-bold text-[#091220]">
            {needsInfo ? 'Additional Information Needed' : 'Application Pending Approval'}
          </h1>
        </div>

        <p className="text-sm text-[#475569] leading-relaxed">
          {needsInfo
            ? 'An administrator reviewed your request and asked for updated details before granting access.'
            : 'Thank you for submitting your ClubhouseOS onboarding request. An authorized administrator must approve your account before dashboard access is enabled.'}
        </p>

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F6F8FB] p-4 flex flex-col gap-2 text-xs">
          <p className="flex justify-between gap-3">
            <span className="text-[#64748B]">Applicant</span>
            <span className="font-medium text-[#091220] text-right">
              {profile?.fullName ?? user?.displayName ?? 'Applicant'}
            </span>
          </p>
          <p className="flex justify-between gap-3">
            <span className="text-[#64748B]">Email</span>
            <span className="font-mono text-[#091220] break-all text-right">
              {profile?.email ?? user?.email ?? '—'}
            </span>
          </p>
          <p className="flex justify-between gap-3">
            <span className="text-[#64748B]">Requested role</span>
            <span className="font-semibold text-[#1D4ED8] text-right">
              {formatRoleLabel(profile?.requestedRole)}
            </span>
          </p>
          <p className="flex justify-between gap-3">
            <span className="text-[#64748B]">Status</span>
            <span className="font-mono font-semibold text-[#091220]">{status}</span>
          </p>
        </div>

        {latestApplication?.reviewNote ? (
          <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs text-[#92400E] leading-relaxed">
            <p className="font-semibold mb-1">Reviewer note:</p>
            <p>{latestApplication.reviewNote}</p>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-3">
          {needsInfo ? (
            <button
              type="button"
              onClick={() => onNavigate(AppRoute.Onboarding)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Update Application</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={checking}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#091220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162944] disabled:opacity-60"
          >
            {checking ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Check Status</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#334155] hover:bg-[#EFF3F8]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </AuthShell>
  );
}
