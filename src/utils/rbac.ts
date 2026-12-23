import type { PublicUser, UserRole } from '../types/auth';
import type { PatrolEntry } from '../types/patrol';

export interface RoleMeta {
  value: UserRole;
  label: string;
  tone: 'admin' | 'rt' | 'anggota';
}

export const ROLE_META: Record<UserRole, RoleMeta> = {
  admin: { value: 'admin', label: 'Admin', tone: 'admin' },
  ketua_rt: { value: 'ketua_rt', label: 'Ketua RT', tone: 'rt' },
  anggota: { value: 'anggota', label: 'Anggota', tone: 'anggota' }
};

export function isValidRole(value: unknown): value is UserRole {
  return value === 'admin' || value === 'ketua_rt' || value === 'anggota';
}

export function canCreatePatrol(user: PublicUser | null): boolean {
  return Boolean(user && user.status_aktif);
}

export function canViewAssistant(user: PublicUser | null): boolean {
  if (!user || !user.status_aktif) return false;
  return user.role === 'admin' || user.role === 'ketua_rt';
}

export function canManageAccounts(user: PublicUser | null): boolean {
  if (!user || !user.status_aktif) return false;
  return user.role === 'admin' || user.role === 'ketua_rt';
}

export function canManageRole(
  actor: PublicUser | null,
  targetRole: UserRole
): boolean {
  if (!actor || !actor.status_aktif) return false;
  if (actor.role === 'admin') return true;
  if (actor.role === 'ketua_rt') return targetRole === 'anggota';
  return false;
}

export function canClearAllPatrols(user: PublicUser | null): boolean {
  if (!user || !user.status_aktif) return false;
  return user.role === 'admin';
}

export function isOwnPatrol(user: PublicUser, entry: PatrolEntry): boolean {
  if (entry.authorId && entry.authorId === user.id) {
    return true;
  }
  return entry.officerName.trim().toLowerCase() === user.nama_lengkap.trim().toLowerCase();
}

export function isTeamPatrol(user: PublicUser, entry: PatrolEntry): boolean {
  if (isOwnPatrol(user, entry)) return true;
  const userRegu = user.regu.trim().toLowerCase();
  if (!userRegu) return false;
  if (entry.authorRegu && entry.authorRegu.trim().toLowerCase() === userRegu) {
    return true;
  }
  return entry.officerName.toLowerCase().includes(userRegu);
}

export function canEditPatrol(
  user: PublicUser | null,
  entry: PatrolEntry
): boolean {
  if (!user || !user.status_aktif) return false;
  if (user.role === 'admin') return true;
  if (user.role === 'anggota') {
    return isOwnPatrol(user, entry) && !entry.verified;
  }
  // ketua_rt can edit own unverified entries
  return isOwnPatrol(user, entry) && !entry.verified;
}

export function canDeletePatrol(
  user: PublicUser | null,
  entry: PatrolEntry
): boolean {
  if (!user || !user.status_aktif) return false;
  if (user.role === 'admin') return true;
  if (user.role === 'anggota') {
    return isOwnPatrol(user, entry) && !entry.verified;
  }
  return false;
}

export function canVerifyPatrol(
  user: PublicUser | null,
  entry: PatrolEntry
): boolean {
  if (!user || !user.status_aktif) return false;
  if (user.role === 'admin') return true;
  if (user.role === 'ketua_rt') {
    return entry.status === 'perlu_perhatian' || entry.status === 'insiden';
  }
  return false;
}

export function filterPatrolsByRole(
  entries: readonly PatrolEntry[],
  user: PublicUser | null
): PatrolEntry[] {
  if (!user) return [];
  if (user.role === 'admin' || user.role === 'ketua_rt') {
    return [...entries];
  }
  return entries.filter((entry) => isTeamPatrol(user, entry));
}
