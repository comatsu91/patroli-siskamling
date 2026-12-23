import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import {
  computePointerEffects,
  HERO_DEFAULT_VISUAL,
  HERO_VISUAL_MAP,
  resolveHeroVisual
} from './components/HeroSection';
import { PatrolStorageError, STORAGE_KEY } from './services/patrolStorage';
import type { PublicUser } from './types/auth';
import type { PatrolEntry } from './types/patrol';
import {
  mapKetToRoleAndLabel,
  normalizePhoneNumber,
  normalizeResidentName
} from './utils/resident';

const ADMIN_USER: PublicUser = {
  id: 'res-11-test',
  nama_lengkap: 'BASTIAN',
  no_hp: '08816808152',
  role: 'admin',
  jabatan_label: 'Admin',
  ket: 'admin',
  regu: 'Admin',
  status_aktif: true,
  sudah_terdaftar: true
};

const KETUA_USER: PublicUser = {
  id: 'res-3-test',
  nama_lengkap: 'AIRLANGGA',
  no_hp: '088232955982',
  role: 'ketua_rt',
  jabatan_label: 'Ketua',
  ket: 'ketua',
  regu: 'Ketua',
  status_aktif: true,
  sudah_terdaftar: true
};

const ANGGOTA_USER: PublicUser = {
  id: 'res-2-test',
  nama_lengkap: 'AGRESE',
  no_hp: '0882003076757',
  role: 'anggota',
  jabatan_label: 'Anggota',
  ket: '',
  regu: 'Warga',
  status_aktif: true,
  sudah_terdaftar: true
};

describe('Normalisasi & Mapping Data Penduduk', () => {
  it('menormalisasi nama dan format nomor HP Indonesia ke 08...', () => {
    expect(normalizeResidentName('  Bastian   ')).toBe('bastian');
    expect(normalizePhoneNumber('+628816808152')).toBe('08816808152');
    expect(normalizePhoneNumber('62 881-6808-152')).toBe('08816808152');
    expect(normalizePhoneNumber('8816808152')).toBe('08816808152');
    expect(normalizePhoneNumber('0881-6808-152')).toBe('08816808152');
  });

  it('memetakan kolom KET menjadi role RBAC dan label jabatan', () => {
    expect(mapKetToRoleAndLabel('admin')).toEqual({
      role: 'admin',
      jabatan_label: 'Admin'
    });
    expect(mapKetToRoleAndLabel('ketua')).toEqual({
      role: 'ketua_rt',
      jabatan_label: 'Ketua'
    });
    expect(mapKetToRoleAndLabel('wakil')).toEqual({
      role: 'ketua_rt',
      jabatan_label: 'Wakil'
    });
    expect(mapKetToRoleAndLabel('sekre 1')).toEqual({
      role: 'ketua_rt',
      jabatan_label: 'Sekretaris 1'
    });
    expect(mapKetToRoleAndLabel('bend 2')).toEqual({
      role: 'ketua_rt',
      jabatan_label: 'Bendahara 2'
    });
    expect(mapKetToRoleAndLabel('')).toEqual({
      role: 'anggota',
      jabatan_label: 'Anggota'
    });
  });
});

describe('App — Registrasi/Login Nama + No HP Tanpa OTP & RBAC', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('menjalankan alur Login belum terdaftar -> error, Daftar/Aktivasi -> berhasil masuk tanpa OTP, dan Logout', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('summary-total')).toHaveTextContent('3');
    });

    expect(screen.getByTestId('auth-gate')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('navbar-login-btn'));
    expect(screen.getByTestId('login-modal')).toBeInTheDocument();

    // 1. Coba login dengan data tidak ada di Excel
    fireEvent.change(screen.getByTestId('auth-name-input'), {
      target: { value: 'NAMA ASING' }
    });
    fireEvent.change(screen.getByTestId('auth-phone-input'), {
      target: { value: '089999999999' }
    });
    fireEvent.click(screen.getByTestId('auth-submit-btn'));
    expect(screen.getByTestId('login-error')).toHaveTextContent(
      'Nama atau Nomor HP tidak ditemukan di data penduduk.'
    );

    // 2. Coba login dengan BASTIAN (+62 format) sebelum aktivasi
    fireEvent.change(screen.getByTestId('auth-name-input'), {
      target: { value: '  bastian ' }
    });
    fireEvent.change(screen.getByTestId('auth-phone-input'), {
      target: { value: '+62 881-6808-152' }
    });
    fireEvent.click(screen.getByTestId('auth-submit-btn'));
    expect(screen.getByTestId('login-error')).toHaveTextContent(
      'Nomor ditemukan, silakan lakukan Daftar / Aktivasi terlebih dahulu.'
    );

    // 3. Pindah ke tab Daftar / Aktivasi dan aktivasi akun BASTIAN (otomatis jadi Admin)
    fireEvent.click(screen.getByTestId('auth-tab-register'));
    fireEvent.click(screen.getByTestId('auth-submit-btn'));

    await waitFor(() => {
      expect(screen.queryByTestId('login-modal')).not.toBeInTheDocument();
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
    });
    expect(screen.getByTestId('navbar-user-name')).toHaveTextContent('BASTIAN');
    expect(screen.getByTestId('navbar-user-role')).toHaveTextContent('Admin');
    expect(screen.getByTestId('tab-accounts')).toBeInTheDocument();

    // 4. Logout lalu coba daftar ulang -> ditolak karena sudah terdaftar
    fireEvent.click(screen.getByTestId('navbar-logout-btn'));
    fireEvent.click(screen.getByTestId('navbar-login-btn'));
    expect(screen.queryByTestId('demo-accounts-box')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('auth-tab-register'));
    fireEvent.change(screen.getByTestId('auth-name-input'), {
      target: { value: 'BASTIAN' }
    });
    fireEvent.change(screen.getByTestId('auth-phone-input'), {
      target: { value: '08816808152' }
    });
    fireEvent.click(screen.getByTestId('auth-submit-btn'));
    expect(screen.getByTestId('login-error')).toHaveTextContent(
      /sudah pernah terdaftar/i
    );

    // 5. Masuk lewat tab Login -> berhasil langsung
    fireEvent.click(screen.getByTestId('auth-tab-login'));
    fireEvent.change(screen.getByTestId('auth-name-input'), {
      target: { value: 'BASTIAN' }
    });
    fireEvent.change(screen.getByTestId('auth-phone-input'), {
      target: { value: '08816808152' }
    });
    fireEvent.click(screen.getByTestId('auth-submit-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
    });
  });

  it('menampilkan kondisi loading lalu memuat data jurnal awal', async () => {
    let resolveLoad!: (entries: never[]) => void;
    const deferredLoader = () =>
      new Promise<never[]>((resolve) => {
        resolveLoad = resolve;
      });

    render(<App initialUser={ADMIN_USER} loadEntries={deferredLoader} />);
    expect(screen.getByTestId('loading-state')).toBeInTheDocument();

    resolveLoad([]);
    await waitFor(() => {
      expect(screen.getByTestId('empty-state-all')).toBeInTheDocument();
    });
  });

  it('menangani error pembacaan penyimpanan dan dapat memulihkan data contoh', async () => {
    window.localStorage.setItem(STORAGE_KEY, '{corrupted-json');
    render(<App initialUser={ADMIN_USER} />);

    await waitFor(() => {
      expect(screen.getByTestId('load-error')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Pulihkan Data Contoh/i }));
    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
      expect(screen.getByTestId('summary-total')).toHaveTextContent('3');
    });
  });

  it('menolak pengiriman form kosong atau kurang panjang dan mengisi otomatis nama pelapor', async () => {
    render(<App initialUser={ADMIN_USER} />);

    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
    });

    const officerInput = screen.getByLabelText(/Nama Petugas/i);
    expect(officerInput).toHaveValue('BASTIAN');
    expect(officerInput).toHaveAttribute('readonly');

    fireEvent.click(screen.getByRole('button', { name: /Simpan Jurnal Patroli/i }));
    expect(
      screen.getByText('Area atau pos patroli wajib diisi.')
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Area \/ Pos/i), {
      target: { value: 'P1' }
    });
    fireEvent.click(screen.getByRole('radio', { name: /Perlu Perhatian/i }));
    fireEvent.change(screen.getByLabelText(/Catatan/i), {
      target: { value: 'Pendek' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Jurnal Patroli/i }));

    expect(
      screen.getByText('Area atau pos patroli minimal 3 karakter.')
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Catatan lapangan minimal 10 karakter/i)
    ).toBeInTheDocument();
  });

  it('mengirim form valid -> muncul di urutan teratas, ringkasan diperbarui, dan filter bekerja', async () => {
    render(<App initialUser={ADMIN_USER} />);

    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Area \/ Pos/i), {
      target: { value: 'Pos Ronda Blok D' }
    });
    fireEvent.click(screen.getByRole('radio', { name: /Perlu Perhatian/i }));
    fireEvent.change(screen.getByLabelText(/Catatan/i), {
      target: {
        value: 'Lampu penerangan di pertigaan Blok D berkedip dan perlu diganti.'
      }
    });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Jurnal Patroli/i }));

    await waitFor(() => {
      expect(screen.getByTestId('form-success')).toBeInTheDocument();
    });

    expect(screen.getByTestId('summary-total')).toHaveTextContent('4');
    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Pos Ronda Blok D');
    expect(items[0]).toHaveTextContent('BASTIAN');

    fireEvent.click(screen.getByTestId('filter-perlu_perhatian'));
    expect(screen.getByTestId('patrol-list').children).toHaveLength(2);
    fireEvent.click(screen.getByTestId('filter-semua'));
    expect(screen.getByTestId('patrol-list').children).toHaveLength(4);
  });

  it('menangani error penyimpanan saat submit tanpa menghilangkan input pengguna', async () => {
    render(<App initialUser={ADMIN_USER} />);

    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
    });

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new PatrolStorageError('WRITE_ERROR', 'Storage penuh');
    });

    const areaInput = screen.getByLabelText(/Area \/ Pos/i);
    fireEvent.change(areaInput, { target: { value: 'Gerbang Barat' } });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Jurnal Patroli/i }));

    await waitFor(() => {
      expect(screen.getByTestId('form-error')).toBeInTheDocument();
    });
    expect(areaInput).toHaveValue('Gerbang Barat');
  });

  it('membatasi hak akses role Anggota (tanpa tombol Verifikasi, Edit/Hapus hanya saat belum diverifikasi), Ketua, dan Admin', async () => {
    const nowIso = new Date().toISOString();
    const mixedEntries: PatrolEntry[] = [
      {
        id: 'ang-unverified',
        patrolAt: nowIso,
        officerName: ANGGOTA_USER.nama_lengkap,
        area: 'Pos Blok A',
        status: 'perlu_perhatian',
        notes: 'Lampu depan Pos Blok A mulai redup dan perlu dicek.',
        createdAt: nowIso,
        authorId: ANGGOTA_USER.id,
        authorRegu: ANGGOTA_USER.regu,
        verified: false
      },
      {
        id: 'ang-verified',
        patrolAt: new Date(Date.now() - 3600 * 1000).toISOString(),
        officerName: ANGGOTA_USER.nama_lengkap,
        area: 'Pos Blok B',
        status: 'insiden',
        notes: 'Pagar samping sempat terbuka namun sudah diamankan.',
        createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
        authorId: ANGGOTA_USER.id,
        authorRegu: ANGGOTA_USER.regu,
        verified: true,
        verifiedBy: 'AIRLANGGA',
        verifiedAt: nowIso,
        followUpNote: 'Sudah dicek Ketua RT.'
      },
      {
        id: 'other-user',
        patrolAt: new Date(Date.now() - 7200 * 1000).toISOString(),
        officerName: 'WARGA LAIN',
        area: 'Pos Blok C',
        status: 'aman',
        notes: 'Aman terkendali.',
        createdAt: new Date(Date.now() - 7200 * 1000).toISOString(),
        authorId: 'other-id',
        authorRegu: 'Regu Lain',
        verified: false
      }
    ];

    const { unmount } = render(
      <App
        initialUser={ANGGOTA_USER}
        loadEntries={() => Promise.resolve(mixedEntries)}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('tab-accounts')).not.toBeInTheDocument();
    expect(screen.queryByTestId('patrol-assistant')).not.toBeInTheDocument();
    expect(screen.queryByTestId('request-clear-btn')).not.toBeInTheDocument();

    // Hanya melihat 2 laporan miliknya sendiri
    expect(screen.getByTestId('patrol-list').children).toHaveLength(2);

    // Laporan belum diverifikasi: Edit & Hapus tampil, Verifikasi disembunyikan
    expect(screen.getByTestId('edit-btn-ang-unverified')).toBeInTheDocument();
    expect(screen.getByTestId('delete-btn-ang-unverified')).toBeInTheDocument();
    expect(screen.queryByTestId('verify-btn-ang-unverified')).not.toBeInTheDocument();

    // Laporan sudah diverifikasi: tampil badge Terverifikasi & info verifikator, semua tombol disembunyikan
    expect(screen.getByTestId('verified-badge-ang-verified')).toBeInTheDocument();
    expect(screen.getByText(/Diverifikasi oleh/i)).toHaveTextContent('AIRLANGGA');
    expect(screen.queryByTestId('edit-btn-ang-verified')).not.toBeInTheDocument();
    expect(screen.queryByTestId('delete-btn-ang-verified')).not.toBeInTheDocument();
    expect(screen.queryByTestId('verify-btn-ang-verified')).not.toBeInTheDocument();

    unmount();

    const { unmount: unmountKetua } = render(
      <App
        initialUser={KETUA_USER}
        loadEntries={() => Promise.resolve(mixedEntries)}
      />
    );
    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('tab-accounts')).not.toBeInTheDocument();
    expect(screen.getByTestId('patrol-assistant')).toBeInTheDocument();
    expect(screen.getByTestId('verify-btn-ang-unverified')).toBeInTheDocument();
    expect(screen.getByTestId('verify-btn-ang-verified')).toBeInTheDocument();
    expect(screen.queryByTestId('verify-btn-other-user')).not.toBeInTheDocument();
    unmountKetua();

    render(
      <App
        initialUser={ADMIN_USER}
        loadEntries={() => Promise.resolve(mixedEntries)}
      />
    );
    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
    });
    expect(screen.getByTestId('verify-btn-ang-unverified')).toBeInTheDocument();
    expect(screen.getByTestId('verify-btn-other-user')).toBeInTheDocument();
    expect(screen.getByTestId('edit-btn-ang-verified')).toBeInTheDocument();
    expect(screen.getByTestId('delete-btn-ang-verified')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('tab-accounts'));
    expect(screen.getByTestId('account-manager')).toBeInTheDocument();
    expect(screen.getByTestId('excel-upload-input')).toBeInTheDocument();
    expect(screen.getByTestId('resident-table')).toBeInTheDocument();
    expect(screen.getByTestId('resident-row-bastian')).toBeInTheDocument();
    expect(screen.getByTestId('resident-row-airlangga')).toBeInTheDocument();
  });

  it('menampilkan hero section 3D, badge kondisi terkini, animasi aman, dan interaksi senter insiden', async () => {
    const incidentEntries: PatrolEntry[] = [
      {
        id: 'inc-1',
        patrolAt: new Date().toISOString(),
        officerName: 'Regu Garuda',
        area: 'Pos Utama',
        status: 'insiden',
        notes: 'Pintu gerbang rusak dan butuh koordinasi segera.',
        createdAt: new Date().toISOString()
      }
    ];

    render(
      <App
        initialUser={ADMIN_USER}
        loadEntries={() => Promise.resolve(incidentEntries)}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('hero-3d-frame')).toHaveAttribute(
        'data-visual-tone',
        'danger'
      );
    });

    const canvas = screen.getByTestId('hero-3d-canvas');
    expect(screen.getByTestId('hero-3d-image')).toHaveAttribute(
      'src',
      HERO_VISUAL_MAP.insiden.src
    );
    expect(resolveHeroVisual('tidak_valid', false)).toEqual(HERO_DEFAULT_VISUAL);

    const clamped = computePointerEffects(1.8, 1.5, HERO_VISUAL_MAP.insiden.anchor);
    expect(clamped.pointerX).toBe('100.00%');
    expect(clamped.headRotate).toBe('5.00deg');
    expect(canvas).toBeInTheDocument();
  });
});
