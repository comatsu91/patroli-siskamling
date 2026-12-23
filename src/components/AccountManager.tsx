import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  importResidents,
  toggleAccountStatus,
  updateAccountRole
} from '../services/authStorage';
import type {
  PublicUser,
  ResidentRecord,
  UserAccount,
  UserRole
} from '../types/auth';
import { ROLE_META } from '../utils/rbac';
import {
  normalizePhoneNumber,
  normalizeResidentName,
  parseResidentsFromArrayBuffer
} from '../utils/resident';

interface AccountManagerProps {
  currentUser: PublicUser;
  residents: readonly ResidentRecord[];
  accounts: readonly UserAccount[];
  onDataChange: (nextResidents: ResidentRecord[], nextAccounts: UserAccount[]) => void;
}

export function AccountManager({
  currentUser,
  residents,
  accounts,
  onDataChange
}: AccountManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [regFilter, setRegFilter] = useState<'semua' | 'terdaftar' | 'belum'>(
    'semua'
  );

  const accountByKey = useMemo(() => {
    const map = new Map<string, UserAccount>();
    for (const acc of accounts) {
      map.set(
        `${normalizeResidentName(acc.nama_lengkap)}|${normalizePhoneNumber(acc.no_hp)}`,
        acc
      );
    }
    return map;
  }, [accounts]);

  const rows = useMemo(() => {
    return residents.map((resident) => {
      const key = `${normalizeResidentName(resident.nama)}|${normalizePhoneNumber(resident.no_hp)}`;
      const account = accountByKey.get(key) ?? null;
      return { resident, account };
    });
  }, [residents, accountByKey]);

  const registeredCount = rows.filter((r) => r.account?.sudah_terdaftar).length;

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter(({ resident, account }) => {
      if (regFilter === 'terdaftar' && !account?.sudah_terdaftar) return false;
      if (regFilter === 'belum' && account?.sudah_terdaftar) return false;
      if (!q) return true;
      return (
        resident.nama.toLowerCase().includes(q) ||
        resident.no_hp.includes(q) ||
        resident.jabatan_label.toLowerCase().includes(q)
      );
    });
  }, [rows, regFilter, searchQuery]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setFeedback(null);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseResidentsFromArrayBuffer(buffer);
      const updated = importResidents(currentUser, parsed.residents);
      onDataChange(updated.residents, updated.accounts);
      setFeedback({
        type: 'success',
        text: `Berhasil mengimpor ${parsed.total} data penduduk dari sheet "${parsed.sheetName}" (${file.name}).`
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Gagal membaca file Excel (.xlsx).'
      });
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleToggleStatus = (accountId: string) => {
    try {
      const updated = toggleAccountStatus(currentUser, accounts, accountId);
      onDataChange([...residents], updated);
      setFeedback({
        type: 'success',
        text: 'Status aktif akun berhasil diperbarui.'
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text:
          error instanceof Error ? error.message : 'Gagal mengubah status akun.'
      });
    }
  };

  const handleChangeRole = (accountId: string, nextRole: UserRole) => {
    try {
      const updated = updateAccountRole(
        currentUser,
        accounts,
        accountId,
        nextRole
      );
      onDataChange([...residents], updated);
      setFeedback({
        type: 'success',
        text: 'Role akun berhasil diperbarui.'
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text:
          error instanceof Error ? error.message : 'Gagal mengubah role akun.'
      });
    }
  };

  return (
    <section
      className="account-manager-stack"
      aria-labelledby="account-manager-heading"
      data-testid="account-manager"
    >
      <div className="card">
        <div className="account-import__header">
          <div>
            <h2 id="account-manager-heading">
              Import Data Penduduk (Excel .xlsx)
            </h2>
            <p className="card-subtitle">
              Format header di baris 2: <code>NO</code>, <code>NAMA</code>,{' '}
              <code>NO. HP</code>, dan <code>KET</code> (<code>admin</code>,{' '}
              <code>ketua</code>, <code>wakil</code>, <code>sekre 1/2</code>,{' '}
              <code>bend 1/2</code>, atau kosong untuk Anggota).
            </p>
          </div>

          <div className="account-import__controls">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => void handleFileChange(e)}
              disabled={isImporting}
              className="file-input-hidden"
              id="resident-excel-upload"
              data-testid="excel-upload-input"
            />
            <label
              htmlFor="resident-excel-upload"
              className="btn-hero-primary btn-upload-label"
            >
              {isImporting ? 'Membaca Excel...' : 'Upload File .xlsx'}
            </label>
          </div>
        </div>

        <div className="resident-stats-row">
          <span className="resident-stat-pill">
            Total Data Penduduk: <strong>{residents.length}</strong>
          </span>
          <span className="resident-stat-pill resident-stat-pill--safe">
            Sudah Registrasi: <strong>{registeredCount}</strong>
          </span>
          <span className="resident-stat-pill resident-stat-pill--muted">
            Belum Registrasi: <strong>{residents.length - registeredCount}</strong>
          </span>
        </div>

        {feedback && (
          <div
            className={`alert alert--${feedback.type}`}
            role={feedback.type === 'error' ? 'alert' : 'status'}
            data-testid="account-feedback"
          >
            {feedback.text}
          </div>
        )}
      </div>

      <div className="card">
        <div className="account-list-header">
          <div>
            <h2>Daftar Penduduk &amp; Status Aktivasi</h2>
            <p className="card-subtitle">
              Menampilkan {filteredRows.length} dari {residents.length} data penduduk.
            </p>
          </div>

          <div className="account-filter-controls">
            <input
              type="search"
              className="form-input account-search-input"
              placeholder="Cari nama, no HP, atau jabatan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <select
              className="form-input account-filter-select"
              value={regFilter}
              onChange={(e) =>
                setRegFilter(
                  e.target.value as 'semua' | 'terdaftar' | 'belum'
                )
              }
              aria-label="Filter status registrasi"
            >
              <option value="semua">Semua Status</option>
              <option value="terdaftar">Sudah Terdaftar</option>
              <option value="belum">Belum Registrasi</option>
            </select>
          </div>
        </div>

        <div className="resident-table-wrap">
          <table className="resident-table" data-testid="resident-table">
            <thead>
              <tr>
                <th>No</th>
                <th>Nama</th>
                <th>No. HP</th>
                <th>Jabatan / Role</th>
                <th>Registrasi</th>
                <th>Aksi Admin</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map(({ resident, account }) => {
                const effectiveRole = account?.role ?? resident.role;
                const effectiveLabel =
                  account?.jabatan_label ?? resident.jabatan_label;
                const roleMeta = ROLE_META[effectiveRole];
                const isSelf = account?.id === currentUser.id;

                return (
                  <tr
                    key={`${resident.no}-${resident.no_hp}`}
                    data-testid={`resident-row-${resident.nama.toLowerCase()}`}
                  >
                    <td>{resident.no}</td>
                    <td>
                      <strong>{resident.nama}</strong>
                    </td>
                    <td>
                      <code>{resident.no_hp}</code>
                    </td>
                    <td>
                      <span className={`role-badge role-badge--${roleMeta.tone}`}>
                        {effectiveLabel}
                      </span>
                    </td>
                    <td>
                      {account?.sudah_terdaftar ? (
                        <span
                          className={`status-badge ${
                            account.status_aktif
                              ? 'status-badge--safe'
                              : 'status-badge--danger'
                          }`}
                        >
                          {account.status_aktif
                            ? 'Sudah Terdaftar'
                            : 'Nonaktif'}
                        </span>
                      ) : (
                        <span className="verify-badge verify-badge--pending">
                          Belum Registrasi
                        </span>
                      )}
                    </td>
                    <td>
                      {account?.sudah_terdaftar ? (
                        <div className="resident-row-actions">
                          {!isSelf && (
                            <>
                              <select
                                className="form-input resident-role-select"
                                value={account.role}
                                onChange={(e) =>
                                  handleChangeRole(
                                    account.id,
                                    e.target.value as UserRole
                                  )
                                }
                                aria-label={`Ubah role ${resident.nama}`}
                              >
                                <option value="admin">Admin</option>
                                <option value="ketua_rt">Ketua / Pengurus</option>
                                <option value="anggota">Anggota</option>
                              </select>
                              <button
                                type="button"
                                className={
                                  account.status_aktif
                                    ? 'btn-ghost-danger btn-xs'
                                    : 'btn-secondary btn-xs'
                                }
                                onClick={() => handleToggleStatus(account.id)}
                                data-testid={`account-toggle-${resident.nama.toLowerCase()}`}
                              >
                                {account.status_aktif ? 'Nonaktifkan' : 'Aktifkan'}
                              </button>
                            </>
                          )}
                          {isSelf && (
                            <span className="field-hint">Akun Anda</span>
                          )}
                        </div>
                      ) : (
                        <span className="field-hint">Menunggu aktivasi</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={6} className="resident-table-empty">
                    Tidak ada data penduduk yang sesuai pencarian/filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
