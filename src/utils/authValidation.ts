import type { AccountStatus, AppRole, AssignedRole, ResidentBlockOption } from '../types/clubhouse';

// Validation constants synced verbatim with firebase-blueprint.json & firestore.rules
export const AUTH_CONSTRAINTS = {
  UID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  EMAIL_MIN: 5,
  EMAIL_MAX: 120,
  FULL_NAME_MIN: 2,
  FULL_NAME_MAX: 80,
  PHONE_PATTERN: /^[0-9+\-\s()]*$/,
  PHONE_MAX: 20,
  FLAT_PATTERN: /^[a-zA-Z0-9\-/ ]*$/,
  FLAT_MAX: 20,
  URL_MAX: 500,
  DEPT_MAX: 64,
  WORK_EXP_MAX: 1000,
  SKILLS_MAX: 300,
  RESPONSIBILITIES_MAX: 600,
  SUMMARY_MAX: 800,
  EMPLOYEE_ID_MAX: 40,
  REASON_MAX: 600,
  REVIEW_NOTE_MAX: 400,
  PASSWORD_MIN: 6,
  PASSWORD_MAX: 128,
  VALID_BLOCKS: ['Block A', 'Block B', 'Block C', 'Staff', 'N/A'] as readonly ResidentBlockOption[],
  VALID_ROLES: ['RESIDENT', 'ADMINISTRATOR', 'MANAGER', 'WORKER'] as readonly AppRole[],
  VALID_ASSIGNED_ROLES: ['NONE', 'RESIDENT', 'ADMINISTRATOR', 'MANAGER', 'WORKER'] as readonly AssignedRole[],
  VALID_ACCOUNT_STATUSES: ['PENDING', 'APPROVED', 'REJECTED', 'NEEDS_INFORMATION', 'SUSPENDED'] as readonly AccountStatus[],
};

export const WORKER_DEPARTMENTS = [
  'Electrical',
  'Plumbing',
  'Housekeeping',
  'Security',
  'Gym and equipment maintenance',
  'Swimming pool maintenance',
  'General maintenance',
  'Other',
] as const;

export const MANAGER_DEPARTMENTS = [
  'Facility Operations',
  'Events & Hospitality',
  'Resident Services',
  'Maintenance Supervision',
] as const;

export const ADMIN_DEPARTMENTS = [
  'Community Administration',
  'Committee Governance',
  'Security & Access Control',
  'Operations Oversight',
] as const;

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  phoneNumber: string;
  block: ResidentBlockOption;
  flatNumber: string;
  password: string;
  confirmPassword: string;
}

export interface EmailSignupInput {
  email: string;
  password: string;
  confirmPassword: string;
}

export interface OnboardingInput {
  fullName: string;
  email: string;
  phoneNumber: string;
  profileImage: string;
  block: ResidentBlockOption;
  flatNumber: string;
  requestedRole: AppRole;
  employeeId: string;
  department: string;
  workExperience: string;
  yearsOfExperience: number;
  skills: string;
  previousResponsibilities: string;
  professionalSummary: string;
  reasonForAccess: string;
  supportingDocUrl: string;
}

export interface AuthValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidAppRole(value: unknown): value is AppRole {
  return typeof value === 'string' && (AUTH_CONSTRAINTS.VALID_ROLES as readonly string[]).includes(value);
}

export function isValidAssignedRole(value: unknown): value is AssignedRole {
  return typeof value === 'string' && (AUTH_CONSTRAINTS.VALID_ASSIGNED_ROLES as readonly string[]).includes(value);
}

export function isValidAccountStatus(value: unknown): value is AccountStatus {
  return typeof value === 'string' && (AUTH_CONSTRAINTS.VALID_ACCOUNT_STATUSES as readonly string[]).includes(value);
}

export function isValidHttpsUrlOrEmpty(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > AUTH_CONSTRAINTS.URL_MAX) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateEmailField(email: string): string | null {
  const cleaned = normalizeEmail(email);
  if (!cleaned) return 'Email address is required.';
  if (cleaned.length < AUTH_CONSTRAINTS.EMAIL_MIN || cleaned.length > AUTH_CONSTRAINTS.EMAIL_MAX) {
    return `Email must be between ${AUTH_CONSTRAINTS.EMAIL_MIN} and ${AUTH_CONSTRAINTS.EMAIL_MAX} characters.`;
  }
  if (!AUTH_CONSTRAINTS.EMAIL_PATTERN.test(cleaned)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validateLoginInput(input: LoginInput): AuthValidationResult {
  const errors: Record<string, string> = {};
  const emailErr = validateEmailField(input.email);
  if (emailErr) errors.email = emailErr;

  if (!input.password) {
    errors.password = 'Password is required.';
  } else if (input.password.length > AUTH_CONSTRAINTS.PASSWORD_MAX) {
    errors.password = 'Password is too long.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateRegisterInput(input: RegisterInput): AuthValidationResult {
  const errors: Record<string, string> = {};
  const fullName = input.fullName.trim();
  const phone = input.phoneNumber.trim();
  const flat = input.flatNumber.trim();

  if (fullName.length < AUTH_CONSTRAINTS.FULL_NAME_MIN) {
    errors.fullName = 'Enter your full name (at least 2 characters).';
  } else if (fullName.length > AUTH_CONSTRAINTS.FULL_NAME_MAX) {
    errors.fullName = `Full name must be under ${AUTH_CONSTRAINTS.FULL_NAME_MAX} characters.`;
  }

  const emailErr = validateEmailField(input.email);
  if (emailErr) errors.email = emailErr;

  if (!phone) {
    errors.phoneNumber = 'Phone number is required.';
  } else if (phone.length > AUTH_CONSTRAINTS.PHONE_MAX || !AUTH_CONSTRAINTS.PHONE_PATTERN.test(phone)) {
    errors.phoneNumber = 'Enter a valid phone number (digits, +, -, spaces only).';
  } else if (phone.replace(/\D/g, '').length < 7) {
    errors.phoneNumber = 'Phone number must include at least 7 digits.';
  }

  if (!AUTH_CONSTRAINTS.VALID_BLOCKS.includes(input.block) || input.block === 'Staff' || input.block === 'N/A') {
    errors.block = 'Select your residential block (Block A, Block B, or Block C).';
  }

  if (!flat) {
    errors.flatNumber = 'Flat number is required (e.g., 604).';
  } else if (flat.length > AUTH_CONSTRAINTS.FLAT_MAX || !AUTH_CONSTRAINTS.FLAT_PATTERN.test(flat)) {
    errors.flatNumber = 'Enter a valid flat number.';
  }

  if (!input.password || input.password.length < AUTH_CONSTRAINTS.PASSWORD_MIN) {
    errors.password = `Password must be at least ${AUTH_CONSTRAINTS.PASSWORD_MIN} characters.`;
  } else if (input.password.length > AUTH_CONSTRAINTS.PASSWORD_MAX) {
    errors.password = 'Password is too long.';
  }

  if (!input.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateEmailSignupInput(input: EmailSignupInput): AuthValidationResult {
  const errors: Record<string, string> = {};
  const emailErr = validateEmailField(input.email);
  if (emailErr) errors.email = emailErr;

  if (!input.password || input.password.length < AUTH_CONSTRAINTS.PASSWORD_MIN) {
    errors.password = `Password must be at least ${AUTH_CONSTRAINTS.PASSWORD_MIN} characters.`;
  } else if (input.password.length > AUTH_CONSTRAINTS.PASSWORD_MAX) {
    errors.password = 'Password is too long.';
  }

  if (!input.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateOnboardingStep(step: number, input: OnboardingInput): AuthValidationResult {
  const errors: Record<string, string> = {};

  // Step 1: Unified role selection
  if (step === 1 || step === 4) {
    if (!isValidAppRole(input.requestedRole)) {
      errors.requestedRole = 'Select how you would like to access ClubhouseOS.';
    }
  }

  // Step 2: Role-aware personal & contact details
  if (step === 2 || step === 4) {
    const fullName = input.fullName.trim();
    const phone = input.phoneNumber.trim();
    const flat = input.flatNumber.trim();

    if (fullName.length < AUTH_CONSTRAINTS.FULL_NAME_MIN) {
      errors.fullName = 'Full name must be at least 2 characters.';
    } else if (fullName.length > AUTH_CONSTRAINTS.FULL_NAME_MAX) {
      errors.fullName = `Full name must be under ${AUTH_CONSTRAINTS.FULL_NAME_MAX} characters.`;
    }
    if (!phone) {
      errors.phoneNumber = 'Phone number is required.';
    } else if (phone.length > AUTH_CONSTRAINTS.PHONE_MAX || !AUTH_CONSTRAINTS.PHONE_PATTERN.test(phone)) {
      errors.phoneNumber = 'Enter a valid phone number.';
    } else if (phone.replace(/\D/g, '').length < 7) {
      errors.phoneNumber = 'Phone number must include at least 7 digits.';
    }
    if (!isValidHttpsUrlOrEmpty(input.profileImage)) {
      errors.profileImage = 'Profile photo link must start with https:// or be left blank.';
    }
    if (input.requestedRole === 'RESIDENT') {
      if (!['Block A', 'Block B', 'Block C'].includes(input.block)) {
        errors.block = 'Residents must select Block A, Block B, or Block C.';
      }
      if (!flat) {
        errors.flatNumber = 'Residents must provide their flat number.';
      } else if (flat.length > AUTH_CONSTRAINTS.FLAT_MAX || !AUTH_CONSTRAINTS.FLAT_PATTERN.test(flat)) {
        errors.flatNumber = 'Enter a valid flat number.';
      }
    } else if (flat && (flat.length > AUTH_CONSTRAINTS.FLAT_MAX || !AUTH_CONSTRAINTS.FLAT_PATTERN.test(flat))) {
      errors.flatNumber = 'Enter a valid flat number.';
    }
    if (
      input.requestedRole === 'WORKER' &&
      input.employeeId.trim().length > AUTH_CONSTRAINTS.EMPLOYEE_ID_MAX
    ) {
      errors.employeeId = `Employee ID must be under ${AUTH_CONSTRAINTS.EMPLOYEE_ID_MAX} characters.`;
    }
  }

  // Step 3: Experience & qualifications (non-residents only)
  if ((step === 3 || step === 4) && input.requestedRole !== 'RESIDENT') {
    if (!input.department.trim()) {
      errors.department = 'Please select or specify a department.';
    } else if (input.department.trim().length > AUTH_CONSTRAINTS.DEPT_MAX) {
      errors.department = 'Department name is too long.';
    }
    if (!input.workExperience.trim() || input.workExperience.trim().length < 10) {
      errors.workExperience = 'Describe your previous relevant experience (at least 10 characters).';
    } else if (input.workExperience.trim().length > AUTH_CONSTRAINTS.WORK_EXP_MAX) {
      errors.workExperience = `Maximum ${AUTH_CONSTRAINTS.WORK_EXP_MAX} characters.`;
    }
    if (!Number.isFinite(input.yearsOfExperience) || input.yearsOfExperience < 0 || input.yearsOfExperience > 70) {
      errors.yearsOfExperience = 'Enter valid years of experience (0–70).';
    }
    if (!input.skills.trim()) {
      errors.skills = 'List at least one relevant skill.';
    } else if (input.skills.trim().length > AUTH_CONSTRAINTS.SKILLS_MAX) {
      errors.skills = `Maximum ${AUTH_CONSTRAINTS.SKILLS_MAX} characters.`;
    }
    if (input.previousResponsibilities.trim().length > AUTH_CONSTRAINTS.RESPONSIBILITIES_MAX) {
      errors.previousResponsibilities = `Maximum ${AUTH_CONSTRAINTS.RESPONSIBILITIES_MAX} characters.`;
    }
    if (!input.professionalSummary.trim() || input.professionalSummary.trim().length < 10) {
      errors.professionalSummary = 'Provide a brief professional background summary.';
    } else if (input.professionalSummary.trim().length > AUTH_CONSTRAINTS.SUMMARY_MAX) {
      errors.professionalSummary = `Maximum ${AUTH_CONSTRAINTS.SUMMARY_MAX} characters.`;
    }
    if (input.requestedRole === 'ADMINISTRATOR') {
      if (!input.reasonForAccess.trim() || input.reasonForAccess.trim().length < 10) {
        errors.reasonForAccess = 'Explain why you are requesting administrator access (at least 10 characters).';
      } else if (input.reasonForAccess.trim().length > AUTH_CONSTRAINTS.REASON_MAX) {
        errors.reasonForAccess = `Maximum ${AUTH_CONSTRAINTS.REASON_MAX} characters.`;
      }
    }
    if (!isValidHttpsUrlOrEmpty(input.supportingDocUrl)) {
      errors.supportingDocUrl = 'Supporting document link must start with https:// or be left blank.';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function sanitizeFullNameForProfile(raw: string | null | undefined): string {
  const cleaned = (raw ?? '').trim().slice(0, AUTH_CONSTRAINTS.FULL_NAME_MAX);
  return cleaned.length >= AUTH_CONSTRAINTS.FULL_NAME_MIN ? cleaned : 'Community Member';
}

export function sanitizeHttpsUrl(raw: string | null | undefined): string {
  const trimmed = (raw ?? '').trim();
  return isValidHttpsUrlOrEmpty(trimmed) ? trimmed : '';
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Incorrect email address or password. Please check your credentials and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters with letters and numbers.';
    case 'auth/user-disabled':
      return 'This account has been suspended or disabled. Contact your community administrator.';
    case 'auth/too-many-requests':
      return 'Too many unsuccessful attempts. Please wait a few minutes or reset your password.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was cancelled before finishing. You can try again whenever ready.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console. Enable Email/Password under Authentication → Sign-in method, or use Continue with Google.';
    case 'auth/requires-recent-login':
      return 'Your session expired for this action. Please sign in again.';
    case 'auth/user-token-expired':
      return 'Your authentication session has expired. Please sign in again.';
    default:
      return error instanceof Error && error.message
        ? error.message.replace(/^Firebase:\s*/i, '')
        : 'Authentication failed. Please try again.';
  }
}

export function formatRoleLabel(role: AppRole | AssignedRole | null | undefined): string {
  switch (role) {
    case 'ADMINISTRATOR':
      return 'Administrator';
    case 'MANAGER':
      return 'Facility Manager';
    case 'WORKER':
      return 'Maintenance Worker';
    case 'RESIDENT':
      return 'Resident';
    case 'NONE':
      return 'Pending Assignment';
    default:
      return 'Unassigned';
  }
}
