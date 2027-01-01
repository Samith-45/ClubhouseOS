import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  AppRoute,
  type AccountStatus,
  type AppRole,
  type AssignedRole,
  type ResidentBlockOption,
  type RoleApplication,
  type UserProfile,
} from '../types/clubhouse';
import { resolveAuthenticatedRoute } from '../utils/authRoutes';
import {
  isValidAccountStatus,
  isValidAppRole,
  isValidAssignedRole,
  normalizeEmail,
  sanitizeFullNameForProfile,
  sanitizeHttpsUrl,
  type OnboardingInput,
  type RegisterInput,
} from '../utils/authValidation';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  latestApplication: RoleApplication | null;
  role: AppRole | null;
  accountStatus: AccountStatus | null;
  needsOnboarding: boolean;
  authReady: boolean;
  profileLoading: boolean;
  profileError: string | null;
  signIn: (email: string, password: string, rememberMe: boolean) => Promise<AppRoute>;
  signInWithGoogle: (rememberMe: boolean) => Promise<AppRoute>;
  registerWithEmail: (email: string, password: string, rememberMe?: boolean) => Promise<AppRoute>;
  registerResident: (input: RegisterInput) => Promise<AppRoute>;
  submitOnboardingApplication: (input: OnboardingInput) => Promise<AppRoute>;
  sendPasswordReset: (email: string) => Promise<void>;
  refreshProfile: () => Promise<AppRoute>;
  updateOwnProfile: (patch: {
    fullName: string;
    phoneNumber: string;
    profileImage: string;
    block: ResidentBlockOption;
    flatNumber: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function parseUserDoc(data: Record<string, unknown>, uid: string): UserProfile | null {
  const assignedRaw = data.assignedRole;
  const requestedRaw = data.requestedRole;
  const statusRaw = data.accountStatus;

  if (
    !isValidAssignedRole(assignedRaw) ||
    !isValidAppRole(requestedRaw) ||
    !isValidAccountStatus(statusRaw)
  ) {
    return null;
  }

  const assignedRole: AssignedRole = assignedRaw;
  const accountStatus: AccountStatus = statusRaw;
  const blockRaw = data.block;
  const block: ResidentBlockOption =
    blockRaw === 'Block A' ||
    blockRaw === 'Block B' ||
    blockRaw === 'Block C' ||
    blockRaw === 'Staff' ||
    blockRaw === 'N/A'
      ? blockRaw
      : 'N/A';

  const effectiveRole: AppRole | null =
    accountStatus === 'APPROVED' && assignedRole !== 'NONE' ? assignedRole : null;

  return {
    uid,
    fullName: typeof data.fullName === 'string' ? data.fullName : 'Community Member',
    email: typeof data.email === 'string' ? data.email : '',
    phoneNumber: typeof data.phoneNumber === 'string' ? data.phoneNumber : '',
    profileImage: typeof data.profileImage === 'string' ? data.profileImage : '',
    assignedRole,
    requestedRole: requestedRaw,
    accountStatus,
    block,
    flatNumber: typeof data.flatNumber === 'string' ? data.flatNumber : '',
    department: typeof data.department === 'string' ? data.department : '',
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    role: effectiveRole,
    isActive: accountStatus === 'APPROVED',
  };
}

function parseApplicationDoc(id: string, data: Record<string, unknown>): RoleApplication | null {
  if (!isValidAppRole(data.requestedRole)) return null;
  const statusRaw = data.applicationStatus;
  const applicationStatus =
    statusRaw === 'PENDING' ||
    statusRaw === 'APPROVED' ||
    statusRaw === 'REJECTED' ||
    statusRaw === 'NEEDS_INFORMATION'
      ? statusRaw
      : 'PENDING';
  const blockRaw = data.block;
  const block: ResidentBlockOption =
    blockRaw === 'Block A' ||
    blockRaw === 'Block B' ||
    blockRaw === 'Block C' ||
    blockRaw === 'Staff' ||
    blockRaw === 'N/A'
      ? blockRaw
      : 'N/A';

  return {
    id,
    applicantUid: String(data.applicantUid ?? ''),
    applicantName: String(data.applicantName ?? ''),
    applicantEmail: String(data.applicantEmail ?? ''),
    applicantPhone: String(data.applicantPhone ?? ''),
    block,
    flatNumber: String(data.flatNumber ?? ''),
    requestedRole: data.requestedRole,
    department: String(data.department ?? ''),
    workExperience: String(data.workExperience ?? ''),
    yearsOfExperience: typeof data.yearsOfExperience === 'number' ? data.yearsOfExperience : 0,
    skills: String(data.skills ?? ''),
    previousResponsibilities: String(data.previousResponsibilities ?? ''),
    professionalSummary: String(data.professionalSummary ?? ''),
    supportingDocUrl: String(data.supportingDocUrl ?? ''),
    employeeId: typeof data.employeeId === 'string' ? data.employeeId : '',
    reasonForAccess: typeof data.reasonForAccess === 'string' ? data.reasonForAccess : '',
    applicationStatus,
    reviewNote: String(data.reviewNote ?? ''),
    reviewedBy: String(data.reviewedBy ?? ''),
    reviewedAt: data.reviewedAt,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [latestApplication, setLatestApplication] = useState<RoleApplication | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadLatestApplication = useCallback(async (uid: string): Promise<RoleApplication | null> => {
    const path = 'roleApplications';
    try {
      const q = query(
        collection(db, path),
        where('applicantUid', '==', uid),
        limit(10),
      );
      const snap = await getDocs(q);
      const items: RoleApplication[] = [];
      snap.forEach((docSnap) => {
        const parsed = parseApplicationDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
        if (parsed) items.push(parsed);
      });
      if (items.length === 0) return null;
      // Pick most recently updated (fallback to id order if timestamps pending)
      items.sort((a, b) => {
        const tA = (a.updatedAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
        const tB = (b.updatedAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
        return tB - tA;
      });
      return items[0];
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, []);

  const loadAccountState = useCallback(
    async (
      firebaseUser: User,
    ): Promise<{
      profile: UserProfile | null;
      application: RoleApplication | null;
      needsOnboarding: boolean;
      targetRoute: AppRoute;
    }> => {
      const userPath = `users/${firebaseUser.uid}`;
      const userRef = doc(db, 'users', firebaseUser.uid);

      let snap;
      try {
        snap = await getDoc(userRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, userPath);
      }

      if (snap.exists()) {
        const parsed = parseUserDoc(snap.data() as Record<string, unknown>, firebaseUser.uid);
        if (!parsed) {
          return {
            profile: null,
            application: null,
            needsOnboarding: false,
            targetRoute: AppRoute.AccessDenied,
          };
        }
        const appDoc =
          parsed.accountStatus === 'PENDING' ||
          parsed.accountStatus === 'NEEDS_INFORMATION' ||
          parsed.accountStatus === 'REJECTED'
            ? await loadLatestApplication(firebaseUser.uid).catch(() => null)
            : null;
        return {
          profile: parsed,
          application: appDoc,
          needsOnboarding: false,
          targetRoute: resolveAuthenticatedRoute(parsed.accountStatus, parsed.role),
        };
      }

      // Verified bootstrapped administrator self-initializes as APPROVED ADMINISTRATOR
      const emailNormalized = normalizeEmail(firebaseUser.email ?? '');
      if (emailNormalized === BOOTSTRAPPED_ADMIN_EMAIL && firebaseUser.emailVerified) {
        const payload = {
          uid: firebaseUser.uid,
          fullName: sanitizeFullNameForProfile(firebaseUser.displayName),
          email: emailNormalized,
          phoneNumber: '',
          profileImage: sanitizeHttpsUrl(firebaseUser.photoURL),
          assignedRole: 'ADMINISTRATOR' as AssignedRole,
          requestedRole: 'ADMINISTRATOR' as AppRole,
          accountStatus: 'APPROVED' as AccountStatus,
          block: 'Staff' as ResidentBlockOption,
          flatNumber: 'ADMIN',
          department: 'Community Administration',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(userRef, payload);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, userPath);
        }
        const bootstrapped: UserProfile = {
          ...payload,
          role: 'ADMINISTRATOR',
          isActive: true,
        };
        return {
          profile: bootstrapped,
          application: null,
          needsOnboarding: false,
          targetRoute: AppRoute.Admin,
        };
      }

      // New user -> must complete multi-step onboarding; never auto-grant a privileged role!
      return {
        profile: null,
        application: null,
        needsOnboarding: true,
        targetRoute: AppRoute.Onboarding,
      };
    },
    [loadLatestApplication],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setProfileError(null);

      if (!nextUser) {
        setProfile(null);
        setLatestApplication(null);
        setNeedsOnboarding(false);
        setProfileLoading(false);
        setAuthReady(true);
        return;
      }

      setProfileLoading(true);
      try {
        const result = await loadAccountState(nextUser);
        setProfile(result.profile);
        setLatestApplication(result.application);
        setNeedsOnboarding(result.needsOnboarding);
      } catch (err) {
        setProfile(null);
        setLatestApplication(null);
        setNeedsOnboarding(false);
        setProfileError(err instanceof Error ? err.message : 'Unable to load account profile.');
      } finally {
        setProfileLoading(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [loadAccountState]);

  const applyPersistence = async (rememberMe: boolean) => {
    await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
  };

  const signIn = useCallback(
    async (email: string, password: string, rememberMe: boolean): Promise<AppRoute> => {
      await applyPersistence(rememberMe);
      const cred = await signInWithEmailAndPassword(auth, normalizeEmail(email), password);
      setProfileLoading(true);
      setProfileError(null);
      try {
        const result = await loadAccountState(cred.user);
        setProfile(result.profile);
        setLatestApplication(result.application);
        setNeedsOnboarding(result.needsOnboarding);
        return result.targetRoute;
      } finally {
        setProfileLoading(false);
      }
    },
    [loadAccountState],
  );

  const signInWithGoogle = useCallback(
    async (rememberMe: boolean): Promise<AppRoute> => {
      await applyPersistence(rememberMe);
      const cred = await signInWithPopup(auth, googleProvider);
      setProfileLoading(true);
      setProfileError(null);
      try {
        const result = await loadAccountState(cred.user);
        setProfile(result.profile);
        setLatestApplication(result.application);
        setNeedsOnboarding(result.needsOnboarding);
        return result.targetRoute;
      } finally {
        setProfileLoading(false);
      }
    },
    [loadAccountState],
  );

  const registerWithEmail = useCallback(
    async (email: string, password: string, rememberMe = true): Promise<AppRoute> => {
      await applyPersistence(rememberMe);
      const emailNormalized = normalizeEmail(email);
      const cred = await createUserWithEmailAndPassword(auth, emailNormalized, password);
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-fatal; user still proceeds to unified role-selection onboarding
      }
      setProfile(null);
      setLatestApplication(null);
      setNeedsOnboarding(true);
      setProfileError(null);
      return AppRoute.Onboarding;
    },
    [],
  );

  const registerResident = useCallback(async (input: RegisterInput): Promise<AppRoute> => {
    const emailNormalized = normalizeEmail(input.email);
    const fullName = input.fullName.trim();
    const phoneNumber = input.phoneNumber.trim();
    const flatNumber = input.flatNumber.trim();

    await setPersistence(auth, browserLocalPersistence);
    const cred = await createUserWithEmailAndPassword(auth, emailNormalized, input.password);
    await updateProfile(cred.user, { displayName: fullName });

    // Submit a PENDING RESIDENT application; admin approves & assigns role securely.
    const batch = writeBatch(db);
    const userRef = doc(db, 'users', cred.user.uid);
    const appRef = doc(db, 'roleApplications', `app-${cred.user.uid}`);
    const auditRef = doc(db, 'auditLogs', `aud-submit-${cred.user.uid}-${Date.now()}`);

    batch.set(userRef, {
      uid: cred.user.uid,
      fullName,
      email: emailNormalized,
      phoneNumber,
      profileImage: '',
      assignedRole: 'NONE',
      requestedRole: 'RESIDENT',
      accountStatus: 'PENDING',
      block: input.block,
      flatNumber,
      department: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(appRef, {
      applicantUid: cred.user.uid,
      applicantName: fullName,
      applicantEmail: emailNormalized,
      applicantPhone: phoneNumber,
      block: input.block,
      flatNumber,
      requestedRole: 'RESIDENT',
      department: '',
      workExperience: '',
      yearsOfExperience: 0,
      skills: '',
      previousResponsibilities: '',
      professionalSummary: '',
      supportingDocUrl: '',
      applicationStatus: 'PENDING',
      reviewNote: '',
      reviewedBy: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(auditRef, {
      actorUid: cred.user.uid,
      action: 'APPLICATION_SUBMITTED',
      targetUid: cred.user.uid,
      timestamp: serverTimestamp(),
      metadata: 'Initial resident registration submitted for approval.',
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'users+roleApplications+auditLogs');
    }

    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Non-fatal
    }

    setProfile({
      uid: cred.user.uid,
      fullName,
      email: emailNormalized,
      phoneNumber,
      profileImage: '',
      assignedRole: 'NONE',
      requestedRole: 'RESIDENT',
      accountStatus: 'PENDING',
      block: input.block,
      flatNumber,
      department: '',
      role: null,
      isActive: false,
    });
    setNeedsOnboarding(false);
    return AppRoute.PendingApproval;
  }, []);

  const submitOnboardingApplication = useCallback(
    async (input: OnboardingInput): Promise<AppRoute> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.email) {
        throw new Error('Your session has expired. Please sign in again to complete onboarding.');
      }

      const emailNormalized = normalizeEmail(currentUser.email);
      const fullName = input.fullName.trim();
      const phoneNumber = input.phoneNumber.trim();
      const profileImage = sanitizeHttpsUrl(input.profileImage);
      const isResident = input.requestedRole === 'RESIDENT';
      const block: ResidentBlockOption = isResident
        ? input.block
        : input.block === 'Block A' || input.block === 'Block B' || input.block === 'Block C'
          ? input.block
          : 'Staff';
      const flatNumber = input.flatNumber.trim();
      const department = isResident ? '' : input.department.trim();
      const supportingDocUrl = isResident ? '' : sanitizeHttpsUrl(input.supportingDocUrl);
      const employeeId = input.requestedRole === 'WORKER' ? input.employeeId.trim().slice(0, 40) : '';
      const reasonForAccess =
        input.requestedRole === 'ADMINISTRATOR' ? input.reasonForAccess.trim().slice(0, 600) : '';

      if (!currentUser.displayName && fullName.length >= 2) {
        await updateProfile(currentUser, { displayName: fullName }).catch(() => undefined);
      }

      const userRef = doc(db, 'users', currentUser.uid);
      const appId = latestApplication?.id ?? `app-${currentUser.uid}`;
      const appRef = doc(db, 'roleApplications', appId);
      const auditRef = doc(db, 'auditLogs', `aud-onb-${currentUser.uid}-${Date.now()}`);

      const isResubmission = Boolean(
        profile && profile.accountStatus === 'NEEDS_INFORMATION' && latestApplication,
      );

      const batch = writeBatch(db);

      if (isResubmission) {
        batch.update(userRef, {
          fullName,
          phoneNumber,
          profileImage,
          requestedRole: input.requestedRole,
          block,
          flatNumber,
          department,
          accountStatus: 'PENDING',
          updatedAt: serverTimestamp(),
        });
        batch.update(appRef, {
          applicantName: fullName,
          applicantPhone: phoneNumber,
          block,
          flatNumber,
          requestedRole: input.requestedRole,
          department,
          workExperience: isResident ? '' : input.workExperience.trim(),
          yearsOfExperience: isResident ? 0 : Math.max(0, Math.min(70, Number(input.yearsOfExperience) || 0)),
          skills: isResident ? '' : input.skills.trim(),
          previousResponsibilities: isResident ? '' : input.previousResponsibilities.trim(),
          professionalSummary: isResident ? '' : input.professionalSummary.trim(),
          supportingDocUrl,
          employeeId,
          reasonForAccess,
          applicationStatus: 'PENDING',
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(userRef, {
          uid: currentUser.uid,
          fullName,
          email: emailNormalized,
          phoneNumber,
          profileImage,
          assignedRole: 'NONE',
          requestedRole: input.requestedRole,
          accountStatus: 'PENDING',
          block,
          flatNumber,
          department,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(appRef, {
          applicantUid: currentUser.uid,
          applicantName: fullName,
          applicantEmail: emailNormalized,
          applicantPhone: phoneNumber,
          block,
          flatNumber,
          requestedRole: input.requestedRole,
          department,
          workExperience: isResident ? '' : input.workExperience.trim(),
          yearsOfExperience: isResident ? 0 : Math.max(0, Math.min(70, Number(input.yearsOfExperience) || 0)),
          skills: isResident ? '' : input.skills.trim(),
          previousResponsibilities: isResident ? '' : input.previousResponsibilities.trim(),
          professionalSummary: isResident ? '' : input.professionalSummary.trim(),
          supportingDocUrl,
          employeeId,
          reasonForAccess,
          applicationStatus: 'PENDING',
          reviewNote: '',
          reviewedBy: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(auditRef, {
        actorUid: currentUser.uid,
        action: isResubmission ? 'APPLICATION_RESUBMITTED' : 'APPLICATION_SUBMITTED',
        targetUid: currentUser.uid,
        timestamp: serverTimestamp(),
        metadata: `Requested role: ${input.requestedRole}${department ? ` (${department})` : ''}`,
      });

      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'users+roleApplications+auditLogs');
      }

      const nextProfile: UserProfile = {
        uid: currentUser.uid,
        fullName,
        email: emailNormalized,
        phoneNumber,
        profileImage,
        assignedRole: 'NONE',
        requestedRole: input.requestedRole,
        accountStatus: 'PENDING',
        block,
        flatNumber,
        department,
        role: null,
        isActive: false,
      };
      const nextApp: RoleApplication = {
        id: appId,
        applicantUid: currentUser.uid,
        applicantName: fullName,
        applicantEmail: emailNormalized,
        applicantPhone: phoneNumber,
        block,
        flatNumber,
        requestedRole: input.requestedRole,
        department,
        workExperience: isResident ? '' : input.workExperience.trim(),
        yearsOfExperience: isResident ? 0 : Math.max(0, Math.min(70, Number(input.yearsOfExperience) || 0)),
        skills: isResident ? '' : input.skills.trim(),
        previousResponsibilities: isResident ? '' : input.previousResponsibilities.trim(),
        professionalSummary: isResident ? '' : input.professionalSummary.trim(),
        supportingDocUrl,
        employeeId,
        reasonForAccess,
        applicationStatus: 'PENDING',
        reviewNote: isResubmission ? latestApplication?.reviewNote ?? '' : '',
        reviewedBy: isResubmission ? latestApplication?.reviewedBy ?? '' : '',
      };
      setProfile(nextProfile);
      setLatestApplication(nextApp);
      setNeedsOnboarding(false);
      return AppRoute.PendingApproval;
    },
    [latestApplication, profile],
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<void> => {
    await sendPasswordResetEmail(auth, normalizeEmail(email));
  }, []);

  const refreshProfile = useCallback(async (): Promise<AppRoute> => {
    if (!auth.currentUser) return AppRoute.Login;
    setProfileLoading(true);
    try {
      const result = await loadAccountState(auth.currentUser);
      setProfile(result.profile);
      setLatestApplication(result.application);
      setNeedsOnboarding(result.needsOnboarding);
      return result.targetRoute;
    } finally {
      setProfileLoading(false);
    }
  }, [loadAccountState]);

  const updateOwnProfile = useCallback(
    async (patch: {
      fullName: string;
      phoneNumber: string;
      profileImage: string;
      block: ResidentBlockOption;
      flatNumber: string;
    }) => {
      if (!auth.currentUser || !profile) {
        throw new Error('You must be signed in to update your profile.');
      }
      const userPath = `users/${auth.currentUser.uid}`;
      const userRef = doc(db, 'users', auth.currentUser.uid);
      const safePhoto = sanitizeHttpsUrl(patch.profileImage);
      try {
        await updateDoc(userRef, {
          fullName: patch.fullName.trim(),
          phoneNumber: patch.phoneNumber.trim(),
          profileImage: safePhoto,
          block: patch.block,
          flatNumber: patch.flatNumber.trim(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }

      setProfile({
        ...profile,
        fullName: patch.fullName.trim(),
        phoneNumber: patch.phoneNumber.trim(),
        profileImage: safePhoto,
        block: patch.block,
        flatNumber: patch.flatNumber.trim(),
      });
    },
    [profile],
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setLatestApplication(null);
    setNeedsOnboarding(false);
    setUser(null);
    setProfileError(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        latestApplication,
        role: profile?.accountStatus === 'APPROVED' && profile.assignedRole !== 'NONE' ? profile.assignedRole : null,
        accountStatus: profile?.accountStatus ?? null,
        needsOnboarding,
        authReady,
        profileLoading,
        profileError,
        signIn,
        signInWithGoogle,
        registerWithEmail,
        registerResident,
        submitOnboardingApplication,
        sendPasswordReset,
        refreshProfile,
        updateOwnProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
