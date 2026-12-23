import { SEED_RESIDENTS } from '../data/residentSeed';
import type {
  PublicUser,
  ResidentRecord,
  UserAccount,
  UserRole
} from '../types/auth';
import { sanitizePlainText } from '../utils/patrol';
import { isValidRole } from '../utils/rbac';
import {
  mapKetToRoleAndLabel,
  normalizePhoneNumber,
  normalizeResidentName
} from '../utils/resident';

export const RESIDENTS_STORAGE_KEY = 'patroli-siskamling:residents:v1';
export const ACCOUNTS_STORAGE_KEY = 'patroli-siskamling:accounts:v2';
export const SESSION_STORAGE_KEY = 'patroli-siskamling:session:v2';

export class AuthStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthStorageError';
  }
}

export const DEMO_RESIDENT_SAMPLES = [
  {
    nama: 'BASTIAN',
    no_hp: '08816808152',
    label: 'Admin',
    tone: 'admin' as const
  },
  {
    nama: 'AIRLANGGA',
    no_hp: '088232955982',
    label: 'Ketua',
    tone: 'rt' as const
  },
  {
    nama: 'AGRESE',
    no_hp: '0882003076757',
    label: 'Anggota',
    tone: 'anggota' as const
  }
] as const;

export function isValidResidentRecord(value: unknown): value is ResidentRecord {
  if (!value || typeof value !== 'object') return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.no === 'number' &&
    Number.isFinite(c.no) &&
    typeof c.nama === 'string' &&
    c.nama.trim().length > 0 &&
    typeof c.no_hp === 'string' &&
    c.no_hp.trim().length > 0 &&
    typeof c.ket === 'string' &&
    isValidRole(c.role) &&
    typeof c.jabatan_label === 'string'
  );
}

export function isValidUserAccount(value: unknown): value is UserAccount {
  if (!value || typeof value !== 'object') return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.id === 'string' &&
    c.id.length > 0 &&
    typeof c.nama_lengkap === 'string' &&
    c.nama_lengkap.trim().length > 0 &&
    typeof c.no_hp === 'string' &&
    c.no_hp.trim().length > 0 &&
    isValidRole(c.role) &&
    typeof c.jabatan_label === 'string' &&
    typeof c.ket === 'string' &&
    typeof c.regu === 'string' &&
    typeof c.status_aktif === 'boolean' &&
    typeof c.sudah_terdaftar === 'boolean'
  );
}

function makeAccountKey(nama: string, noHp: string): string {
  return `${normalizeResidentName(nama)}|${normalizePhoneNumber(noHp)}`;
}

export function loadResidents(): ResidentRecord[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(RESIDENTS_STORAGE_KEY);
  } catch {
    return SEED_RESIDENTS.map((r) => ({ ...r }));
  }

  if (raw === null) {
    const seeded = SEED_RESIDENTS.map((r) => ({ ...r }));
    saveResidents(seeded);
    return seeded;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isValidResidentRecord)) {
      const seeded = SEED_RESIDENTS.map((r) => ({ ...r }));
      saveResidents(seeded);
      return seeded;
    }
    return parsed;
  } catch {
    const seeded = SEED_RESIDENTS.map((r) => ({ ...r }));
    saveResidents(seeded);
    return seeded;
  }
}

export function saveResidents(residents: readonly ResidentRecord[]): void {
  try {
    window.localStorage.setItem(
      RESIDENTS_STORAGE_KEY,
      JSON.stringify(residents)
    );
  } catch {
    throw new AuthStorageError(
      'Gagal menyimpan data penduduk ke penyimpanan lokal browser.'
    );
  }
}

export function loadAccounts(): UserAccount[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
  } catch {
    return [];
  }
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isValidUserAccount)) {
      return [];
    }
    return parsed;
  } catch {
    return [];
  }
}

export function saveAccounts(accounts: readonly UserAccount[]): void {
  try {
    window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    throw new AuthStorageError(
      'Gagal menyimpan data akun ke penyimpanan lokal browser.'
    );
  }
}

export function loadSession(): PublicUser | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidUserAccount(parsed)) {
      clearSession();
      return null;
    }

    const accounts = loadAccounts();
    const matched = accounts.find((acc) => acc.id === parsed.id);
    if (!matched || !matched.status_aktif || !matched.sudah_terdaftar) {
      clearSession();
      return null;
    }
    return matched;
  } catch {
    return null;
  }
}

export function saveSession(user: PublicUser): void {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
  } catch {
    throw new AuthStorageError(
      'Gagal menyimpan sesi login di penyimpanan lokal browser.'
    );
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export type AuthResult =
  | { ok: true; user: PublicUser; accounts: UserAccount[] }
  | { ok: false; code: 'INVALID_INPUT' | 'NOT_FOUND' | 'ALREADY_REGISTERED' | 'NOT_REGISTERED' | 'INACTIVE'; error: string };

/** Matches normalized Name + Phone against resident directory and activates account without OTP. */
export function registerByResident(
  nameInput: string,
  phoneInput: string
): AuthResult {
  const normName = normalizeResidentName(nameInput);
  const normPhone = normalizePhoneNumber(phoneInput);

  if (!normName || !normPhone) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Nama Lengkap dan No. HP / WhatsApp wajib diisi.'
    };
  }

  const residents = loadResidents();
  const resident = residents.find(
    (r) =>
      normalizeResidentName(r.nama) === normName &&
      normalizePhoneNumber(r.no_hp) === normPhone
  );

  if (!resident) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      error: 'Nama atau Nomor HP tidak ditemukan di data penduduk.'
    };
  }

  const accounts = loadAccounts();
  const key = makeAccountKey(resident.nama, resident.no_hp);
  const existing = accounts.find(
    (acc) => makeAccountKey(acc.nama_lengkap, acc.no_hp) === key
  );

  if (existing && existing.sudah_terdaftar) {
    return {
      ok: false,
      code: 'ALREADY_REGISTERED',
      error:
        'Akun ini sudah pernah terdaftar. Silakan masuk melalui tab Masuk / Login.'
    };
  }

  const mapped = mapKetToRoleAndLabel(resident.ket);
  const newAccount: UserAccount = {
    id:
      existing?.id ??
      `res-${resident.no}-${Date.now().toString(36)}`,
    nama_lengkap: sanitizePlainText(resident.nama),
    no_hp: resident.no_hp,
    role: mapped.role,
    jabatan_label: mapped.jabatan_label,
    ket: resident.ket,
    regu: mapped.role === 'anggota' ? 'Warga' : mapped.jabatan_label,
    status_aktif: true,
    sudah_terdaftar: true,
    registeredAt: new Date().toISOString()
  };

  const nextAccounts = existing
    ? accounts.map((acc) => (acc.id === existing.id ? newAccount : acc))
    : [...accounts, newAccount];

  saveAccounts(nextAccounts);
  saveSession(newAccount);
  return { ok: true, user: newAccount, accounts: nextAccounts };
}

/** Logs in an already-registered resident by matching normalized Name + Phone without OTP. */
export function loginByResident(
  nameInput: string,
  phoneInput: string
): AuthResult {
  const normName = normalizeResidentName(nameInput);
  const normPhone = normalizePhoneNumber(phoneInput);

  if (!normName || !normPhone) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Nama Lengkap dan No. HP / WhatsApp wajib diisi.'
    };
  }

  const residents = loadResidents();
  const resident = residents.find(
    (r) =>
      normalizeResidentName(r.nama) === normName &&
      normalizePhoneNumber(r.no_hp) === normPhone
  );

  if (!resident) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      error: 'Nama atau Nomor HP tidak ditemukan di data penduduk.'
    };
  }

  const accounts = loadAccounts();
  const key = makeAccountKey(resident.nama, resident.no_hp);
  const matched = accounts.find(
    (acc) => makeAccountKey(acc.nama_lengkap, acc.no_hp) === key
  );

  if (!matched || !matched.sudah_terdaftar) {
    return {
      ok: false,
      code: 'NOT_REGISTERED',
      error:
        'Nomor ditemukan, silakan lakukan Daftar / Aktivasi terlebih dahulu.'
    };
  }

  if (!matched.status_aktif) {
    return {
      ok: false,
      code: 'INACTIVE',
      error: 'Akun ini sedang dinonaktifkan. Silakan hubungi Admin.'
    };
  }

  saveSession(matched);
  return { ok: true, user: matched, accounts };
}

/** Imports a new resident list (Admin only), preserving registration state for matching residents. */
export function importResidents(
  actor: PublicUser,
  imported: readonly ResidentRecord[]
): { residents: ResidentRecord[]; accounts: UserAccount[] } {
  if (actor.role !== 'admin') {
    throw new AuthStorageError(
      'Hanya Admin yang memiliki hak akses untuk mengimpor data penduduk.'
    );
  }

  const existingAccounts = loadAccounts();
  const residentByKey = new Map<string, ResidentRecord>();
  for (const r of imported) {
    residentByKey.set(makeAccountKey(r.nama, r.no_hp), r);
  }

  const updatedAccounts = existingAccounts.map((acc) => {
    const matched = residentByKey.get(
      makeAccountKey(acc.nama_lengkap, acc.no_hp)
    );
    if (!matched) {
      return acc;
    }
    const mapped = mapKetToRoleAndLabel(matched.ket);
    return {
      ...acc,
      ket: matched.ket,
      role: mapped.role,
      jabatan_label: mapped.jabatan_label,
      regu: mapped.role === 'anggota' ? 'Warga' : mapped.jabatan_label
    };
  });

  const cleanResidents = imported.map((r) => ({ ...r }));
  saveResidents(cleanResidents);
  saveAccounts(updatedAccounts);
  return { residents: cleanResidents, accounts: updatedAccounts };
}

/** Toggles active status of a registered account (Admin only). */
export function toggleAccountStatus(
  actor: PublicUser,
  accounts: readonly UserAccount[],
  accountId: string
): UserAccount[] {
  if (actor.role !== 'admin') {
    throw new AuthStorageError(
      'Hanya Admin yang dapat mengubah status aktif akun.'
    );
  }
  const target = accounts.find((acc) => acc.id === accountId);
  if (!target) {
    throw new AuthStorageError('Akun tidak ditemukan.');
  }
  if (target.id === actor.id) {
    throw new AuthStorageError(
      'Tidak dapat menonaktifkan akun yang sedang digunakan.'
    );
  }

  const updated = accounts.map((acc) =>
    acc.id === accountId
      ? { ...acc, status_aktif: !acc.status_aktif }
      : acc
  );
  saveAccounts(updated);
  return updated;
}

/** Allows Admin to manually adjust a registered user's RBAC role. */
export function updateAccountRole(
  actor: PublicUser,
  accounts: readonly UserAccount[],
  accountId: string,
  nextRole: UserRole
): UserAccount[] {
  if (actor.role !== 'admin') {
    throw new AuthStorageError('Hanya Admin yang dapat mengubah role akun.');
  }
  const target = accounts.find((acc) => acc.id === accountId);
  if (!target) {
    throw new AuthStorageError('Akun tidak ditemukan.');
  }
  if (target.id === actor.id && nextRole !== 'admin') {
    throw new AuthStorageError(
      'Tidak dapat menurunkan role akun Admin yang sedang digunakan.'
    );
  }

  const defaultLabel =
    nextRole === 'admin'
      ? 'Admin'
      : nextRole === 'ketua_rt'
        ? target.role === 'ketua_rt'
          ? target.jabatan_label
          : 'Pengurus / Ketua RT'
        : 'Anggota';

  const updated = accounts.map((acc) =>
    acc.id === accountId
      ? {
          ...acc,
          role: nextRole,
          jabatan_label: defaultLabel
        }
      : acc
  );
  saveAccounts(updated);
  return updated;
}
