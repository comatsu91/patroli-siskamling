import type {
  AccountFormInput,
  AccountValidationErrors,
  PublicUser,
  UserAccount,
  UserRole
} from '../types/auth';
import { sanitizePlainText } from '../utils/patrol';
import { canManageRole, isValidRole } from '../utils/rbac';

export const ACCOUNTS_STORAGE_KEY = 'patroli-siskamling:accounts:v1';
export const SESSION_STORAGE_KEY = 'patroli-siskamling:session:v1';

export class AuthStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthStorageError';
  }
}

export const DEMO_ACCOUNTS: readonly UserAccount[] = [
  {
    id: 'user-admin',
    nama_lengkap: 'Bpk. Admin Sistem',
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    regu: 'Pengurus Inti',
    status_aktif: true
  },
  {
    id: 'user-ketuart',
    nama_lengkap: 'Bpk. Rahmat',
    username: 'ketuart',
    password: 'rt123',
    role: 'ketua_rt',
    regu: 'Pengurus RT',
    status_aktif: true
  },
  {
    id: 'user-anggota',
    nama_lengkap: 'Mas Andi',
    username: 'anggota',
    password: 'anggota123',
    role: 'anggota',
    regu: 'Regu Melati',
    status_aktif: true
  }
];

export function toPublicUser(account: UserAccount): PublicUser {
  const { password: _password, ...rest } = account;
  void _password;
  return rest;
}

export function isValidUserAccount(value: unknown): value is UserAccount {
  if (!value || typeof value !== 'object') return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.id === 'string' &&
    c.id.length > 0 &&
    typeof c.nama_lengkap === 'string' &&
    c.nama_lengkap.trim().length > 0 &&
    typeof c.username === 'string' &&
    c.username.trim().length > 0 &&
    typeof c.password === 'string' &&
    c.password.length > 0 &&
    isValidRole(c.role) &&
    typeof c.regu === 'string' &&
    typeof c.status_aktif === 'boolean'
  );
}

export function loadAccounts(): UserAccount[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
  } catch {
    return DEMO_ACCOUNTS.map((acc) => ({ ...acc }));
  }

  if (raw === null) {
    const seeded = DEMO_ACCOUNTS.map((acc) => ({ ...acc }));
    saveAccounts(seeded);
    return seeded;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isValidUserAccount)) {
      const seeded = DEMO_ACCOUNTS.map((acc) => ({ ...acc }));
      saveAccounts(seeded);
      return seeded;
    }
    return parsed;
  } catch {
    const seeded = DEMO_ACCOUNTS.map((acc) => ({ ...acc }));
    saveAccounts(seeded);
    return seeded;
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
    if (!parsed || typeof parsed !== 'object') return null;
    const candidate = parsed as Record<string, unknown>;
    if (typeof candidate.id !== 'string') return null;

    // Re-sync with current account list so status_aktif & role changes take effect
    const accounts = loadAccounts();
    const matched = accounts.find((acc) => acc.id === candidate.id);
    if (!matched || !matched.status_aktif) {
      clearSession();
      return null;
    }
    return toPublicUser(matched);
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
  | { ok: true; user: PublicUser }
  | { ok: false; error: string };

export function authenticateUser(
  usernameInput: string,
  passwordInput: string
): AuthResult {
  const username = sanitizePlainText(usernameInput).toLowerCase();
  const password = passwordInput;

  if (!username || !password) {
    return {
      ok: false,
      error: 'Username dan password wajib diisi.'
    };
  }

  const accounts = loadAccounts();
  const matched = accounts.find(
    (acc) => acc.username.toLowerCase() === username
  );

  if (!matched || matched.password !== password) {
    return {
      ok: false,
      error: 'Username atau password salah. Silakan periksa kembali.'
    };
  }

  if (!matched.status_aktif) {
    return {
      ok: false,
      error:
        'Akun ini sedang dinonaktifkan. Silakan hubungi Admin atau Ketua RT.'
    };
  }

  const publicUser = toPublicUser(matched);
  saveSession(publicUser);
  return { ok: true, user: publicUser };
}

export function validateAccountInput(
  input: AccountFormInput,
  options: { requirePassword: boolean; existingUsernames: string[] }
): AccountValidationErrors {
  const errors: AccountValidationErrors = {};
  const nama = sanitizePlainText(input.nama_lengkap);
  const username = sanitizePlainText(input.username).toLowerCase();
  const regu = sanitizePlainText(input.regu);

  if (!nama) {
    errors.nama_lengkap = 'Nama lengkap wajib diisi.';
  } else if (nama.length < 3) {
    errors.nama_lengkap = 'Nama lengkap minimal 3 karakter.';
  } else if (nama.length > 80) {
    errors.nama_lengkap = 'Nama lengkap maksimal 80 karakter.';
  }

  if (!username) {
    errors.username = 'Username wajib diisi.';
  } else if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    errors.username =
      'Username 3–32 karakter (huruf kecil, angka, titik, garis bawah, atau strip).';
  } else if (options.existingUsernames.includes(username)) {
    errors.username = 'Username sudah digunakan oleh akun lain.';
  }

  if (options.requirePassword) {
    if (!input.password) {
      errors.password = 'Password wajib diisi.';
    } else if (input.password.length < 4) {
      errors.password = 'Password minimal 4 karakter.';
    }
  } else if (input.password.length > 0 && input.password.length < 4) {
    errors.password = 'Password minimal 4 karakter.';
  }

  if (!isValidRole(input.role)) {
    errors.role = 'Role akun tidak valid.';
  }

  if (!regu) {
    errors.regu = 'Regu / jabatan wajib diisi.';
  } else if (regu.length < 2) {
    errors.regu = 'Regu minimal 2 karakter.';
  }

  return errors;
}

export function createAccount(
  actor: PublicUser,
  accounts: readonly UserAccount[],
  input: AccountFormInput
): UserAccount[] {
  if (!canManageRole(actor, input.role)) {
    throw new AuthStorageError(
      'Anda tidak memiliki hak akses untuk membuat akun dengan role ini.'
    );
  }

  const newAccount: UserAccount = {
    id:
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `user-${crypto.randomUUID()}`
        : `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    nama_lengkap: sanitizePlainText(input.nama_lengkap),
    username: sanitizePlainText(input.username).toLowerCase(),
    password: input.password,
    role: input.role,
    regu: sanitizePlainText(input.regu),
    status_aktif: true
  };

  const updated = [...accounts, newAccount];
  saveAccounts(updated);
  return updated;
}

export function updateAccount(
  actor: PublicUser,
  accounts: readonly UserAccount[],
  accountId: string,
  patch: Partial<Pick<UserAccount, 'nama_lengkap' | 'username' | 'role' | 'regu'>>
): UserAccount[] {
  const target = accounts.find((acc) => acc.id === accountId);
  if (!target) {
    throw new AuthStorageError('Akun tidak ditemukan.');
  }
  if (!canManageRole(actor, target.role)) {
    throw new AuthStorageError(
      'Anda tidak memiliki hak akses untuk mengubah akun ini.'
    );
  }
  const nextRole: UserRole = patch.role ?? target.role;
  if (!canManageRole(actor, nextRole)) {
    throw new AuthStorageError(
      'Anda tidak memiliki hak akses untuk mengubah role menjadi level ini.'
    );
  }

  const updated = accounts.map((acc) =>
    acc.id === accountId
      ? {
          ...acc,
          nama_lengkap:
            patch.nama_lengkap !== undefined
              ? sanitizePlainText(patch.nama_lengkap)
              : acc.nama_lengkap,
          username:
            patch.username !== undefined
              ? sanitizePlainText(patch.username).toLowerCase()
              : acc.username,
          role: nextRole,
          regu:
            patch.regu !== undefined
              ? sanitizePlainText(patch.regu)
              : acc.regu
        }
      : acc
  );
  saveAccounts(updated);
  return updated;
}

export function toggleAccountStatus(
  actor: PublicUser,
  accounts: readonly UserAccount[],
  accountId: string
): UserAccount[] {
  const target = accounts.find((acc) => acc.id === accountId);
  if (!target) {
    throw new AuthStorageError('Akun tidak ditemukan.');
  }
  if (target.id === actor.id) {
    throw new AuthStorageError(
      'Tidak dapat menonaktifkan akun yang sedang digunakan.'
    );
  }
  if (!canManageRole(actor, target.role)) {
    throw new AuthStorageError(
      'Anda tidak memiliki hak akses untuk mengubah status akun ini.'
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

export function resetAccountPassword(
  actor: PublicUser,
  accounts: readonly UserAccount[],
  accountId: string,
  newPassword: string
): UserAccount[] {
  const target = accounts.find((acc) => acc.id === accountId);
  if (!target) {
    throw new AuthStorageError('Akun tidak ditemukan.');
  }
  if (!canManageRole(actor, target.role)) {
    throw new AuthStorageError(
      'Anda tidak memiliki hak akses untuk mereset password akun ini.'
    );
  }
  if (!newPassword || newPassword.length < 4) {
    throw new AuthStorageError('Password baru minimal 4 karakter.');
  }

  const updated = accounts.map((acc) =>
    acc.id === accountId ? { ...acc, password: newPassword } : acc
  );
  saveAccounts(updated);
  return updated;
}
