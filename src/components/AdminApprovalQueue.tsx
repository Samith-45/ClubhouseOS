import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AppRole,
  ApplicationStatus,
  ResidentBlockOption,
  RoleApplication,
} from '../types/clubhouse';
import { formatRoleLabel, isValidAppRole, sanitizeHttpsUrl } from '../utils/authValidation';

function formatTimestamp(ts: unknown): string {
  if (!ts || typeof ts !== 'object') return '—';
  const maybe = ts as { toDate?: () => Date };
  if (typeof maybe.toDate !== 'function') return '—';
  return maybe.toDate().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

export function AdminApprovalQueue() {
  const { user, role } = useAuth();
  const [applications, setApplications] = useState<RoleApplication[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<RoleApplication | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [acting, setActing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const loadApplications = useCallback(async () => {
    if (!user || role !== 'ADMINISTRATOR') return;
    setLoading(true);
    setFeedback(null);
    const path = 'roleApplications';
    try {
      const q = query(collection(db, path), limit(50));
      const snap = await getDocs(q);
      const list: RoleApplication[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        if (!isValidAppRole(d.requestedRole)) return;
        const st = d.applicationStatus;
        const applicationStatus: ApplicationStatus =
          st === 'PENDING' || st === 'APPROVED' || st === 'REJECTED' || st === 'NEEDS_INFORMATION'
            ? st
            : 'PENDING';
        const blk = d.block;
        const block: ResidentBlockOption =
          blk === 'Block A' || blk === 'Block B' || blk === 'Block C' || blk === 'Staff' || blk === 'N/A'
            ? blk
            : 'N/A';

        list.push({
          id: docSnap.id,
          applicantUid: String(d.applicantUid ?? ''),
          applicantName: String(d.applicantName ?? ''),
          applicantEmail: String(d.applicantEmail ?? ''),
          applicantPhone: String(d.applicantPhone ?? ''),
          block,
          flatNumber: String(d.flatNumber ?? ''),
          requestedRole: d.requestedRole as AppRole,
          department: String(d.department ?? ''),
          workExperience: String(d.workExperience ?? ''),
          yearsOfExperience: typeof d.yearsOfExperience === 'number' ? d.yearsOfExperience : 0,
          skills: String(d.skills ?? ''),
          previousResponsibilities: String(d.previousResponsibilities ?? ''),
          professionalSummary: String(d.professionalSummary ?? ''),
          supportingDocUrl: String(d.supportingDocUrl ?? ''),
          employeeId: typeof d.employeeId === 'string' ? d.employeeId : '',
          reasonForAccess: typeof d.reasonForAccess === 'string' ? d.reasonForAccess : '',
          applicationStatus,
          reviewNote: String(d.reviewNote ?? ''),
          reviewedBy: String(d.reviewedBy ?? ''),
          reviewedAt: d.reviewedAt,
          createdAt: d.createdAt,
          updatedAt: d.updatedAt,
        });
      });

      const order: Record<ApplicationStatus, number> = {
        PENDING: 0,
        NEEDS_INFORMATION: 1,
        REJECTED: 2,
        APPROVED: 3,
      };
      list.sort((a, b) => order[a.applicationStatus] - order[b.applicationStatus]);
      setApplications(list);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: 'Unable to load role applications. Verify your Administrator permissions.',
      });
      handleFirestoreError(error, OperationType.LIST, path);
    } finally {
      setLoading(false);
    }
  }, [user, role]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const applyDecision = async (
    target: RoleApplication,
    decision: 'APPROVED' | 'REJECTED' | 'NEEDS_INFORMATION',
  ) => {
    if (!user || role !== 'ADMINISTRATOR') return;
    setActing(true);
    setFeedback(null);

    const safeNote = reviewNote.trim().slice(0, 400);
    const batch = writeBatch(db);
    const appRef = doc(db, 'roleApplications', target.id);
    const userRef = doc(db, 'users', target.applicantUid);
    const auditRef = doc(db, 'auditLogs', `aud-rev-${target.applicantUid}-${Date.now()}`);
    const notifRef = doc(db, 'notifications', `notif-${target.applicantUid}-${Date.now()}`);

    batch.update(appRef, {
      applicationStatus: decision,
      reviewNote: safeNote,
      reviewedBy: user.uid,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (decision === 'APPROVED') {
      batch.update(userRef, {
        assignedRole: target.requestedRole,
        accountStatus: 'APPROVED',
        department: target.department,
        updatedAt: serverTimestamp(),
      });
      if (target.requestedRole === 'ADMINISTRATOR') {
        batch.set(doc(db, 'admins', target.applicantUid), {
          uid: target.applicantUid,
          email: target.applicantEmail,
          grantedBy: user.uid,
          createdAt: serverTimestamp(),
        });
      }
    } else {
      batch.update(userRef, {
        assignedRole: 'NONE',
        accountStatus: decision,
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(auditRef, {
      actorUid: user.uid,
      action:
        decision === 'APPROVED'
          ? 'APPLICATION_APPROVED'
          : decision === 'REJECTED'
            ? 'APPLICATION_REJECTED'
            : 'APPLICATION_NEEDS_INFO',
      targetUid: target.applicantUid,
      timestamp: serverTimestamp(),
      metadata: `Role: ${target.requestedRole}${safeNote ? ` | Note: ${safeNote.slice(0, 120)}` : ''}`,
    });

    batch.set(notifRef, {
      recipientUid: target.applicantUid,
      title:
        decision === 'APPROVED'
          ? 'Account Approved'
          : decision === 'REJECTED'
            ? 'Application Not Approved'
            : 'More Information Requested',
      message:
        decision === 'APPROVED'
          ? `Your ${formatRoleLabel(target.requestedRole)} access to ClubhouseOS has been approved.`
          : decision === 'REJECTED'
            ? `Your ${formatRoleLabel(target.requestedRole)} application was declined.${safeNote ? ` Note: ${safeNote}` : ''}`
            : `Please update your application and resubmit.${safeNote ? ` Note: ${safeNote}` : ''}`,
      type: decision === 'APPROVED' ? 'APPROVAL' : 'STATUS',
      isRead: false,
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      if (decision !== 'APPROVED' && target.requestedRole === 'ADMINISTRATOR' && target.applicantUid !== user.uid) {
        await deleteDoc(doc(db, 'admins', target.applicantUid)).catch(() => undefined);
      }
    } catch (error) {
      setActing(false);
      setFeedback({ type: 'error', text: `Failed to save decision for ${target.applicantEmail}.` });
      handleFirestoreError(error, OperationType.WRITE, `roleApplications/${target.id}`);
    }

    setApplications((prev) =>
      prev.map((item) =>
        item.id === target.id
          ? {
              ...item,
              applicationStatus: decision,
              reviewNote: safeNote,
              reviewedBy: user.uid,
            }
          : item,
      ),
    );
    setSelected(null);
    setReviewNote('');
    setActing(false);
    setFeedback({
      type: 'ok',
      text: `${target.applicantName} marked as ${decision}. Audit log and applicant notification created.`,
    });
  };

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
      <div className="border-b border-[#E2E8F0] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-[#091220]">
            Account approval queue ({applications.filter((a) => a.applicationStatus === 'PENDING').length} pending)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Review onboarding requests for Residents, Workers, Managers, and Administrators.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadApplications()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] hover:bg-[#EFF3F8] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>Refresh</span>
        </button>
      </div>

      {feedback ? (
        <div
          role="status"
          className={`mx-5 mt-4 flex items-start gap-2 rounded-lg border p-3 text-xs ${
            feedback.type === 'ok'
              ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
              : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      <div className="overflow-x-auto mt-2">
        {loading && applications.length === 0 ? (
          <div className="px-5 py-8 flex items-center gap-2 text-xs text-[#64748B]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Loading onboarding applications...</span>
          </div>
        ) : applications.length === 0 ? (
          <div className="px-5 py-8 text-xs text-[#64748B]">
            No onboarding applications submitted yet.
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F6F8FB] text-[#64748B]">
                <th className="py-2.5 px-5 font-medium">Applicant</th>
                <th className="py-2.5 px-4 font-medium">Requested Role</th>
                <th className="py-2.5 px-4 font-medium">Department</th>
                <th className="py-2.5 px-4 font-medium">Experience</th>
                <th className="py-2.5 px-4 font-medium">Submitted</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 px-5">
                    <p className="font-medium text-[#091220]">{app.applicantName}</p>
                    <p className="font-mono text-[11px] text-[#64748B]">{app.applicantEmail}</p>
                  </td>
                  <td className="py-3 px-4 font-medium text-[#091220] whitespace-nowrap">
                    {formatRoleLabel(app.requestedRole)}
                  </td>
                  <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                    {app.department || `${app.block}${app.flatNumber ? ` · ${app.flatNumber}` : ''}`}
                  </td>
                  <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                    {app.requestedRole === 'RESIDENT' ? '—' : `${app.yearsOfExperience} yrs`}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#64748B] whitespace-nowrap">
                    {formatTimestamp(app.createdAt)}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-[#091220] whitespace-nowrap">
                    {app.applicationStatus}
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(app);
                        setReviewNote(app.reviewNote);
                      }}
                      className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Review Modal */}
      {selected ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#091220]/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Review role application"
        >
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
              <div>
                <p className="font-mono text-xs text-[#1D4ED8]">
                  {formatRoleLabel(selected.requestedRole)} Application
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#091220]">
                  {selected.applicantName}
                </h3>
                <p className="text-xs font-mono text-[#64748B]">{selected.applicantEmail}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close review modal"
                className="p-1 text-[#64748B] hover:text-[#091220]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs bg-[#F6F8FB] rounded-lg border border-[#E2E8F0] p-4">
              <div>
                <dt className="text-[#64748B]">Phone</dt>
                <dd className="font-medium text-[#091220]">{selected.applicantPhone || '—'}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Block / Flat</dt>
                <dd className="font-medium text-[#091220]">
                  {selected.block}
                  {selected.flatNumber ? ` · ${selected.flatNumber}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Department</dt>
                <dd className="font-medium text-[#091220]">{selected.department || '—'}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Years Experience</dt>
                <dd className="font-medium text-[#091220]">
                  {selected.requestedRole === 'RESIDENT' ? 'N/A' : `${selected.yearsOfExperience} years`}
                </dd>
              </div>
            </dl>

            {selected.employeeId ? (
              <div className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs flex justify-between gap-4">
                <span className="text-[#64748B]">Employee ID</span>
                <span className="font-mono font-semibold text-[#091220]">{selected.employeeId}</span>
              </div>
            ) : null}

            {selected.requestedRole !== 'RESIDENT' ? (
              <div className="space-y-3 text-xs">
                <div>
                  <p className="font-semibold text-[#091220] mb-1">Work Experience</p>
                  <p className="text-[#475569] leading-relaxed">{selected.workExperience || '—'}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#091220] mb-1">Skills</p>
                  <p className="text-[#475569]">{selected.skills || '—'}</p>
                </div>
                {selected.previousResponsibilities ? (
                  <div>
                    <p className="font-semibold text-[#091220] mb-1">Responsibilities</p>
                    <p className="text-[#475569] leading-relaxed">{selected.previousResponsibilities}</p>
                  </div>
                ) : null}
                {selected.reasonForAccess ? (
                  <div>
                    <p className="font-semibold text-[#091220] mb-1">Reason for Administrator Access</p>
                    <p className="text-[#475569] leading-relaxed">{selected.reasonForAccess}</p>
                  </div>
                ) : null}
                <div>
                  <p className="font-semibold text-[#091220] mb-1">Professional Summary</p>
                  <p className="text-[#475569] leading-relaxed">{selected.professionalSummary || '—'}</p>
                </div>
                {sanitizeHttpsUrl(selected.supportingDocUrl) ? (
                  <div>
                    <p className="font-semibold text-[#091220] mb-1">Supporting Document</p>
                    <a
                      href={sanitizeHttpsUrl(selected.supportingDocUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#1D4ED8] underline break-all"
                    >
                      {sanitizeHttpsUrl(selected.supportingDocUrl)}
                    </a>
                  </div>
                ) : null}
              </div>
            ) : null}

            {selected.reviewedBy ? (
              <p className="text-[11px] font-mono text-[#64748B]">
                Last reviewed by {selected.reviewedBy} · {formatTimestamp(selected.reviewedAt)}
              </p>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="admin-review-note" className="text-xs font-medium text-[#334155]">
                Reviewer note (shown to applicant on rejection / info request)
              </label>
              <textarea
                id="admin-review-note"
                rows={2}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Optional note or requested clarification..."
                className="w-full rounded-lg border border-[#CBD5E1] p-2.5 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
              <button
                type="button"
                disabled={acting}
                onClick={() => void applyDecision(selected, 'NEEDS_INFORMATION')}
                className="rounded-lg border border-[#F59E0B] bg-white px-3.5 py-2 text-xs font-semibold text-[#B45309] hover:bg-[#FFFBEB] disabled:opacity-60"
              >
                Request Info
              </button>
              <button
                type="button"
                disabled={acting}
                onClick={() => void applyDecision(selected, 'REJECTED')}
                className="rounded-lg border border-[#DC2626] bg-white px-3.5 py-2 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] disabled:opacity-60"
              >
                Reject
              </button>
              <button
                type="button"
                disabled={acting}
                onClick={() => void applyDecision(selected, 'APPROVED')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#091220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162944] disabled:opacity-60"
              >
                {acting ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
                <span>Approve & Provision Role</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
