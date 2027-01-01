# ClubhouseOS

**Residential community management platform for Subhishi Polam Luxury Apartments.**

ClubhouseOS connects residents, administrators, facility managers, and maintenance workers inside a role-aware web application built with React, TypeScript, Tailwind CSS, Vite, Firebase Authentication, and Cloud Firestore.

---

## Key Features

### Public Community Experience
- **Landing Page** highlighting community heritage, clubhouse philosophy, wellness programs, sports amenities, and a single unified **Sign In** entry point.
- **Typography & Design System** powered by **Manrope** (`400` / `500` / `600` / `700`) with a high-contrast architectural navy (`#091220`), slate canvas (`#F6F8FB`), and royal blue accent (`#1D4ED8`).
- **Facility Explorer** with search, floor tabs, category filters, reservable-only toggle, and Grid/List views.
- **Individual Amenity Detail Pages** with photography or architectural floor-plan schematics, specifications, rules, equipment lists, split operating hours, and local slot-conflict validation.
- **5-Floor Clubhouse Directory** presenting a vertical cross-section alongside the three residential towers.

### Community & Clubhouse Layout
- **Residential Towers**: 3 blocks (Block A, Block B, Block C) × 12 floors.
- **Clubhouse (5 floors, 15 spaces)**:
  - **Floor 1 — Sports & Events**: Badminton Court, Squash Court, Banquet Hall (Grand Hall)
  - **Floor 2 — Indoor Games & Office**: Table Tennis, Billiards, Foosball, Carrom, Chess, Manager Cabin
  - **Floor 3 — Fitness, Wellness & Events**: Gym, Yoga Room, Banquet Hall (Terrace Hall)
  - **Floor 4 — Hospitality**: Guest Changing Rooms
  - **Floor 5 — Aquatic & Outdoor**: Swimming Pool, Party Lawn

### Official Split-Session Operating Hours
Applied to the 9 sports, indoor games, fitness, and aquatic venues (Badminton Court, Squash Court, Table Tennis, Billiards, Foosball, Carrom, Chess, Gym, Swimming Pool):
- **Morning Session:** `05:00 AM – 10:00 AM`
- **Midday Closed:** `10:00 AM – 04:00 PM` (bookings rejected)
- **Evening Session:** `04:00 PM – 10:00 PM`

Event venues, wellness studios, guest changing rooms, and the Manager Cabin keep their own separate schedules.

### Unified Authentication & Role-Based Onboarding
- **Two Sign-In / Sign-Up Methods**:
  - **Continue with Google** (Firebase Google Auth)
  - **Continue with Email** (Firebase Email/Password Auth)
- **Unified 4-Step Multi-Role Onboarding (`/onboarding`)**:
  1. Role Selection — *"How would you like to access ClubhouseOS?"* (`RESIDENT`, `ADMINISTRATOR`, `MANAGER`, `WORKER`) stored strictly as `requestedRole` (never grants privileges automatically)
  2. Role-Aware Personal Details (Block A/B/C & Flat for Residents; optional Employee ID for Workers)
  3. Experience & Qualifications for non-residents (exact 8 trade departments for Workers; required **Reason for requesting administrator access** and responsibilities for Administrators)
  4. Review & Submit (`PENDING` application awaiting Administrator approval)
- **Role-Based Dashboards & Protected Routes**:
  - `/resident/dashboard` — Resident workspace
  - `/manager/dashboard` — Facility manager overview & live staff attendance view
  - `/worker/dashboard` — Maintenance worker shift check-in / check-out (persisted to Firestore `attendanceLogs`)
  - `/admin/dashboard` & `/admin/access-control` — Administrator **Approval Queue** (Approve / Reject / Request Info with audit logs & notifications), **User Role Management**, and facility operating schedule editor
  - `/pending-approval` — Status tracker and reviewer feedback for pending or `NEEDS_INFORMATION` accounts
  - `/notifications` — Per-user Firestore notifications with mark-as-read support
  - `/profile` — Editable user profile synced to Firestore

### Security Architecture
- Enforced server-side via hardened [`firestore.rules`](./firestore.rules) with strict document schemas, type/length checks, `https://`-only URL validation, and global default-deny fallback.
- `requestedRole` is strictly separated from `assignedRole` and `accountStatus` (`PENDING`, `APPROVED`, `REJECTED`, `NEEDS_INFORMATION`, `SUSPENDED`); only authorized administrators can approve requests or assign privileged roles.
- **Note on planned features:** Atomic transactional booking locks, persistent maintenance tickets/events, Gemini server-side multi-agent orchestration, and Google Calendar OAuth sync are currently modeled as architectural/preview views while core auth, onboarding, RBAC, notifications, approvals, and worker attendance run live on Firebase.

---

## Firestore Collections

| Collection | Purpose |
| --- | --- |
| `users/{uid}` | User profiles, `requestedRole`, `assignedRole`, `accountStatus`, unit/department |
| `roleApplications/{applicationId}` | Onboarding applications (`employeeId`, `reasonForAccess`, experience, reviewer metadata) |
| `admins/{uid}` | Authoritative administrator privilege markers |
| `attendanceLogs/{logId}` | Append-only worker shift `CHECK_IN` / `CHECK_OUT` records |
| `notifications/{notifId}` | Per-user approval, status, and community notifications |
| `auditLogs/{logId}` | Append-only log for onboarding and role-approval actions |
| `scheduleAuditLogs/{logId}` | Append-only log for facility operating schedule changes |

Schema definitions are documented in [`firebase-blueprint.json`](./firebase-blueprint.json).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide React
- **Backend / BaaS:** Firebase Authentication & Cloud Firestore
- **Testing & Quality:** Node.js built-in test runner (`node:test` via `tsx`), TypeScript (`tsc --noEmit`), ESLint with `@firebase/eslint-plugin-security-rules`

---

## Project Structure

```text
├── firebase-applet-config.json   # Client Firebase project config
├── firebase-blueprint.json       # Firestore entity schemas & constraints
├── firestore.rules               # Hardened Firestore security rules
├── index.html                    # Entry HTML & Manrope Google Font import
├── public/assets/                # Static photography & uploaded assets
└── src/
    ├── App.tsx                   # Pathname router & RBAC route guards
    ├── firebase.ts               # Firebase app, Auth & Firestore init
    ├── context/AuthContext.tsx   # Auth state, Google/Email auth, onboarding
    ├── data/communityData.ts     # Towers, 5-floor clubhouse & sample data
    ├── types/clubhouse.ts        # Shared TypeScript interfaces & enums
    ├── utils/
    │   ├── authRoutes.ts         # Route parsing, RBAC matrix & redirects
    │   ├── authRoutes.test.ts    # Unit tests for auth, RBAC & onboarding
    │   ├── authValidation.ts     # Field constraints, validators & error mapping
    │   ├── facilityLogic.ts      # Filtering, split schedules & conflict checks
    │   └── facilityLogic.test.ts # Unit tests for facility & schedule logic
    └── components/
        ├── LandingPage.tsx
        ├── AuthPages.tsx
        ├── OnboardingPages.tsx
        ├── AdminApprovalQueue.tsx
        ├── AdminUserManagement.tsx
        ├── ResidentDashboard.tsx
        ├── RoleDashboards.tsx
        ├── FacilityExplorer.tsx
        ├── AmenityDetailPage.tsx
        ├── FloorDirectoryPage.tsx
        ├── ModulePreviewPages.tsx
        ├── OperatingHoursBlock.tsx
        ├── AmenityVisual.tsx
        ├── AppShell.tsx
        ├── PhaseNotice.tsx
        └── ErrorBoundary.tsx
```

---

## Getting Started

### Prerequisites
- Node.js 20+ (LTS recommended)
- A Firebase project with **Firestore** and **Authentication** enabled

### Local Development

```bash
npm install
npm run dev
```

The development server runs at `http://localhost:3000`.

### Firebase Setup Checklist
1. In Firebase Console under **Authentication → Sign-in method**, enable:
   - **Google**
   - **Email/Password**
2. Under **Authentication → Settings → Authorized domains**, add `localhost` and your deployed app domain(s).
3. Ensure `firestore.rules` is deployed to your Firestore database.
4. Keep client config values in `firebase-applet-config.json` (never commit server secrets or service account private keys).

### Environment Variables
See [`.env.example`](./.env.example) for optional environment configuration.

---

## Scripts & Verification

```bash
# Start development server
npm run dev

# Run unit tests (26 tests covering auth, RBAC, onboarding, facilities & schedules)
npx tsx --test src/utils/*.test.ts

# Type-check TypeScript
npm run lint

# Lint Firestore security rules
npx eslint firestore.rules

# Production build
npm run build
```

---

## License

MIT — see [LICENSE](./LICENSE).
