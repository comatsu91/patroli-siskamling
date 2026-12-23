export type UserRole = 'admin' | 'ketua_rt' | 'anggota';

export interface ResidentRecord {
  no: number;
  nama: string;
  no_hp: string;
  ket: string;
  role: UserRole;
  jabatan_label: string;
}

export interface UserAccount {
  id: string;
  nama_lengkap: string;
  no_hp: string;
  role: UserRole;
  jabatan_label: string;
  ket: string;
  regu: string;
  status_aktif: boolean;
  sudah_terdaftar: boolean;
  registeredAt?: string;
}

export type PublicUser = UserAccount;

export interface ResidentValidationResult {
  total: number;
  residents: ResidentRecord[];
  sheetName: string;
}
