import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { AccountStatus, AppRole, AssignedRole, ResidentBlockOption, UserProfile } from '../types/clubhouse';
import {
  AUTH_CONSTRAINTS,
  formatRoleLabel,
  isValidAccountStatus,
  isValidAppRole,
  isValidAssignedRole,
} from '../utils/authValidation';

export function AdminUserManagement() {
  const { user, role } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const loadUsers = useCallback(async () => {
    if (!user || role !== 'ADMINISTRATOR') return;
    setLoading(true);
    setFeedback(null);
    const path = 'users';
    try {
      const q = query(collection(db, path), limit(50));
      const snap = await getDocs(q);
      const list: UserProfile[] = [];
      snap.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        if (
          !isValidAssignedRole(data.assignedRole) ||
          !isValidAppRole(data.requestedRole) ||
          !isValidAccountStatus(data.accountStatus)
        ) {
          return;
        }
        const blockRaw = data.block;
        const block: ResidentBlockOption =
          blockRaw === 'Block A' ||
          blockRaw === 'Block B' ||
          blockRaw === 'Block C' ||
          blockRaw === 'Staff' ||
          blockRaw === 'N/A'
            ? blockRaw
            : 'N/A';

        list.push({
          uid: d.id,
          email: String(data.email ?? ''),
          fullName: String(data.fullName ?? ''),
          phoneNumber: String(data.phoneNumber ?? ''),
          profileImage: String(data.profileImage ?? ''),
          assignedRole: data.assignedRole,
          requestedRole: data.requestedRole,
          accountStatus: data.accountStatus,
          block,
          flatNumber: String(data.flatNumber ?? ''),
          department: String(data.department ?? ''),
          role: data.accountStatus === 'APPROVED' && data.assignedRole !== 'NONE' ? data.assignedRole : null,
          isActive: data.accountStatus === 'APPROVED',
        });
      });
      setUsers(list.sort((a, b) => a.email.localeCompare(b.email)));
    } catch (error) {
      setFeedback({
        type: 'error',
        text: 'Unable to load community accounts. Confirm your account has verified Administrator permissions.',
      });
      handleFirestoreError(error, OperationType.LIST, path);
    } finally {
      setLoading(false);
    }
  }, [user, role]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (target: UserProfile, nextRole: AppRole) => {
    if (!user || role !== 'ADMINISTRATOR') return;
    if (target.assignedRole === nextRole && target.accountStatus === 'APPROVED') return;
    if (target.uid === user.uid && nextRole !== 'ADMINISTRATOR') {
      setFeedback({
        type: 'error',
        text: 'You cannot remove your own Administrator role.',
      });
      return;
    }

    setSavingUid(target.uid);
    setFeedback(null);

    try {
      await updateDoc(doc(db, 'users', target.uid), {
        assignedRole: nextRole as AssignedRole,
        accountStatus: 'APPROVED' as AccountStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      setSavingUid(null);
      setFeedback({ type: 'error', text: `Failed to update role for ${target.email}.` });
      handleFirestoreError(error, OperationType.UPDATE, `users/${target.uid}`);
    }

    try {
      if (nextRole === 'ADMINISTRATOR') {
        await setDoc(doc(db, 'admins', target.uid), {
          uid: target.uid,
          email: target.email,
          grantedBy: user.uid,
          createdAt: serverTimestamp(),
        });
      } else if (target.assignedRole === 'ADMINISTRATOR' && target.uid !== user.uid) {
        await deleteDoc(doc(db, 'admins', target.uid));
      }
    } catch (error) {
      setSavingUid(null);
      setFeedback({
        type: 'error',
        text: `Role updated on profile, but failed to sync admin marker for ${target.email}.`,
      });
      handleFirestoreError(error, OperationType.WRITE, `admins/${target.uid}`);
    }

    setUsers((prev) =>
      prev.map((item) =>
        item.uid === target.uid
          ? { ...item, assignedRole: nextRole, accountStatus: 'APPROVED', role: nextRole, isActive: true }
          : item,
      ),
    );
    setSavingUid(null);
    setFeedback({
      type: 'ok',
      text: `Updated ${target.email} to ${formatRoleLabel(nextRole)} (APPROVED).`,
    });
  };

  const handleStatusToggle = async (target: UserProfile, nextStatus: AccountStatus) => {
    if (!user || role !== 'ADMINISTRATOR') return;
    if (target.uid === user.uid && nextStatus !== 'APPROVED') {
      setFeedback({ type: 'error', text: 'You cannot suspend your own Administrator account.' });
      return;
    }
    setSavingUid(target.uid);
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        accountStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setUsers((prev) =>
        prev.map((item) =>
          item.uid === target.uid
            ? {
                ...item,
                accountStatus: nextStatus,
                isActive: nextStatus === 'APPROVED',
                role: nextStatus === 'APPROVED' && item.assignedRole !== 'NONE' ? item.assignedRole : null,
              }
            : item,
        ),
      );
      setFeedback({ type: 'ok', text: `Set ${target.email} status to ${nextStatus}.` });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${target.uid}`);
    } finally {
      setSavingUid(null);
    }
  };

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
      <div className="border-b border-[#E2E8F0] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-[#091220]">
            Registered accounts & role assignments
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Live Firestore accounts (`users`, bounded to 50). Assigning Administrator also syncs `/admins/{'{uid}'}`.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadUsers()}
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
        {loading && users.length === 0 ? (
          <div className="px-5 py-8 flex items-center gap-2 text-xs text-[#64748B]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Loading registered user accounts...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="px-5 py-8 text-xs text-[#64748B]">
            No user accounts loaded yet. Accounts appear here after onboarding or verified sign-in.
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F6F8FB] text-[#64748B]">
                <th className="py-2.5 px-5 font-medium">User</th>
                <th className="py-2.5 px-4 font-medium">Unit / Dept</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-5 font-medium text-right">Assigned Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {users.map((entry) => (
                <tr key={entry.uid} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 px-5">
                    <p className="font-medium text-[#091220]">{entry.fullName}</p>
                    <p className="font-mono text-[11px] text-[#64748B]">{entry.email}</p>
                  </td>
                  <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                    {entry.department || `${entry.block}${entry.flatNumber ? ` · ${entry.flatNumber}` : ''}`}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <select
                      aria-label={`Status for ${entry.email}`}
                      value={entry.accountStatus}
                      disabled={savingUid === entry.uid}
                      onChange={(e) => void handleStatusToggle(entry, e.target.value as AccountStatus)}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-mono text-[#0F172A] disabled:opacity-60"
                    >
                      {AUTH_CONSTRAINTS.VALID_ACCOUNT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap">
                    <select
                      aria-label={`Role for ${entry.email}`}
                      value={entry.assignedRole === 'NONE' ? entry.requestedRole : entry.assignedRole}
                      disabled={savingUid === entry.uid}
                      onChange={(e) => void handleRoleChange(entry, e.target.value as AppRole)}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none disabled:opacity-60"
                    >
                      {AUTH_CONSTRAINTS.VALID_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {formatRoleLabel(r)}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
