export type UserRole = 'admin' | 'ketua_rt' | 'anggota';

export interface UserAccount {
  id: string;
  nama_lengkap: string;
  username: string;
  password: string;
  role: UserRole;
  regu: string;
  status_aktif: boolean;
}

export type PublicUser = Omit<UserAccount, 'password'>;

export interface AccountFormInput {
  nama_lengkap: string;
  username: string;
  password: string;
  role: UserRole;
  regu: string;
}

export type AccountValidationErrors = Partial<
  Record<'nama_lengkap' | 'username' | 'password' | 'role' | 'regu', string>
>;
