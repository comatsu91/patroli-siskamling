import { useState, type FormEvent } from 'react';
import {
  createAccount,
  resetAccountPassword,
  toggleAccountStatus,
  updateAccount,
  validateAccountInput
} from '../services/authStorage';
import type {
  AccountFormInput,
  AccountValidationErrors,
  PublicUser,
  UserAccount,
  UserRole
} from '../types/auth';
import { canManageRole, ROLE_META } from '../utils/rbac';

interface AccountManagerProps {
  currentUser: PublicUser;
  accounts: readonly UserAccount[];
  onAccountsChange: (nextAccounts: UserAccount[]) => void;
}

function createEmptyAccountForm(defaultRole: UserRole): AccountFormInput {
  return {
    nama_lengkap: '',
    username: '',
    password: '',
    role: defaultRole,
    regu: ''
  };
}

export function AccountManager({
  currentUser,
  accounts,
  onAccountsChange
}: AccountManagerProps) {
  const isAdmin = currentUser.role === 'admin';
  const allowedRoles: UserRole[] = isAdmin
    ? ['admin', 'ketua_rt', 'anggota']
    : ['anggota'];

  const [form, setForm] = useState<AccountFormInput>(() =>
    createEmptyAccountForm('anggota')
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<AccountValidationErrors>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState<string>('');

  const handleFieldChange = <K extends keyof AccountFormInput>(
    field: K,
    value: AccountFormInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (feedback) setFeedback(null);
  };

  const handleStartEdit = (account: UserAccount) => {
    setEditingId(account.id);
    setForm({
      nama_lengkap: account.nama_lengkap,
      username: account.username,
      password: '',
      role: account.role,
      regu: account.regu
    });
    setErrors({});
    setFeedback(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm(createEmptyAccountForm('anggota'));
    setErrors({});
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const existingUsernames = accounts
      .filter((acc) => acc.id !== editingId)
      .map((acc) => acc.username.toLowerCase());

    const validationErrors = validateAccountInput(form, {
      requirePassword: !editingId,
      existingUsernames
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFeedback(null);
      return;
    }

    try {
      if (editingId) {
        const updated = updateAccount(currentUser, accounts, editingId, {
          nama_lengkap: form.nama_lengkap,
          username: form.username,
          role: form.role,
          regu: form.regu
        });
        onAccountsChange(updated);
        setFeedback({ type: 'success', text: 'Data akun berhasil diperbarui.' });
      } else {
        const updated = createAccount(currentUser, accounts, form);
        onAccountsChange(updated);
        setFeedback({ type: 'success', text: 'Akun baru berhasil ditambahkan.' });
      }
      setEditingId(null);
      setForm(createEmptyAccountForm('anggota'));
      setErrors({});
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Gagal menyimpan data akun.'
      });
    }
  };

  const handleToggleStatus = (accountId: string) => {
    try {
      const updated = toggleAccountStatus(currentUser, accounts, accountId);
      onAccountsChange(updated);
      setFeedback({ type: 'success', text: 'Status aktif akun berhasil diperbarui.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Gagal mengubah status akun.'
      });
    }
  };

  const handleConfirmResetPassword = (accountId: string) => {
    try {
      const updated = resetAccountPassword(
        currentUser,
        accounts,
        accountId,
        newPassword
      );
      onAccountsChange(updated);
      setResetTargetId(null);
      setNewPassword('');
      setFeedback({ type: 'success', text: 'Password akun berhasil direset.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Gagal mereset password.'
      });
    }
  };

  return (
    <section
      className="workspace-grid account-manager-grid"
      aria-labelledby="account-manager-heading"
      data-testid="account-manager"
    >
      <div className="card">
        <div className="card-header">
          <h2 id="account-manager-heading">
            {editingId ? 'Edit Akun' : 'Tambah Akun Baru'}
          </h2>
          <p className="card-subtitle">
            {isAdmin
              ? 'Admin dapat mengelola seluruh akun (Admin, Ketua RT, dan Anggota).'
              : 'Ketua RT dapat menambahkan dan mengelola akun khusus role Anggota.'}
          </p>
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

        <form onSubmit={handleSubmit} className="patrol-form" noValidate>
          <div className="form-group">
            <label htmlFor="acc-nama" className="form-label">
              Nama Lengkap <span className="required-mark">*</span>
            </label>
            <input
              id="acc-nama"
              type="text"
              className={`form-input ${errors.nama_lengkap ? 'form-input--error' : ''}`}
              placeholder="Contoh: Pak Budi Santoso"
              value={form.nama_lengkap}
              onChange={(e) => handleFieldChange('nama_lengkap', e.target.value)}
            />
            {errors.nama_lengkap && (
              <p className="field-error" role="alert">{errors.nama_lengkap}</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="acc-username" className="form-label">
              Username <span className="required-mark">*</span>
            </label>
            <input
              id="acc-username"
              type="text"
              className={`form-input ${errors.username ? 'form-input--error' : ''}`}
              placeholder="Contoh: budi.ronda"
              value={form.username}
              onChange={(e) => handleFieldChange('username', e.target.value)}
            />
            {errors.username && (
              <p className="field-error" role="alert">{errors.username}</p>
            )}
          </div>

          {!editingId && (
            <div className="form-group">
              <label htmlFor="acc-password" className="form-label">
                Password Awal <span className="required-mark">*</span>
              </label>
              <input
                id="acc-password"
                type="password"
                className={`form-input ${errors.password ? 'form-input--error' : ''}`}
                placeholder="Minimal 4 karakter"
                value={form.password}
                onChange={(e) => handleFieldChange('password', e.target.value)}
              />
              {errors.password && (
                <p className="field-error" role="alert">{errors.password}</p>
              )}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="acc-role" className="form-label">
              Role <span className="required-mark">*</span>
            </label>
            <select
              id="acc-role"
              className="form-input"
              value={form.role}
              onChange={(e) =>
                handleFieldChange('role', e.target.value as UserRole)
              }
              disabled={!isAdmin}
            >
              {allowedRoles.map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="acc-regu" className="form-label">
              Regu / Jabatan <span className="required-mark">*</span>
            </label>
            <input
              id="acc-regu"
              type="text"
              className={`form-input ${errors.regu ? 'form-input--error' : ''}`}
              placeholder="Contoh: Regu Melati"
              value={form.regu}
              onChange={(e) => handleFieldChange('regu', e.target.value)}
            />
            {errors.regu && (
              <p className="field-error" role="alert">{errors.regu}</p>
            )}
          </div>

          <div className="form-actions-row">
            <button type="submit" className="btn-primary">
              {editingId ? 'Simpan Perubahan' : 'Tambah Akun'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={handleCancelEdit}
              >
                Batal
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Daftar Akun Pengguna</h2>
          <p className="card-subtitle">
            Total {accounts.length} akun terdaftar dalam sistem.
          </p>
        </div>

        <ul className="account-list" data-testid="account-list">
          {accounts.map((acc) => {
            const canManage = canManageRole(currentUser, acc.role);
            const isSelf = acc.id === currentUser.id;
            const roleMeta = ROLE_META[acc.role];

            return (
              <li
                key={acc.id}
                className={`account-item ${!acc.status_aktif ? 'account-item--inactive' : ''}`}
                data-testid={`account-item-${acc.username}`}
              >
                <div className="account-item__top">
                  <div>
                    <div className="account-item__heading">
                      <strong>{acc.nama_lengkap}</strong>
                      <span className={`role-badge role-badge--${roleMeta.tone}`}>
                        {roleMeta.label}
                      </span>
                      <span
                        className={`status-badge ${
                          acc.status_aktif ? 'status-badge--safe' : 'status-badge--danger'
                        }`}
                      >
                        {acc.status_aktif ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>
                    <p className="account-item__meta">
                      Username: <code>{acc.username}</code> &bull; Regu:{' '}
                      <span>{acc.regu}</span>
                    </p>
                  </div>

                  {canManage && (
                    <div className="account-item__actions">
                      <button
                        type="button"
                        className="btn-secondary btn-xs"
                        onClick={() => handleStartEdit(acc)}
                        data-testid={`account-edit-${acc.username}`}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-secondary btn-xs"
                        onClick={() => {
                          setResetTargetId(resetTargetId === acc.id ? null : acc.id);
                          setNewPassword('');
                        }}
                        data-testid={`account-reset-btn-${acc.username}`}
                      >
                        Reset Password
                      </button>
                      {!isSelf && (
                        <button
                          type="button"
                          className={
                            acc.status_aktif
                              ? 'btn-ghost-danger btn-xs'
                              : 'btn-secondary btn-xs'
                          }
                          onClick={() => handleToggleStatus(acc.id)}
                          data-testid={`account-toggle-${acc.username}`}
                        >
                          {acc.status_aktif ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {resetTargetId === acc.id && (
                  <div className="reset-password-bar">
                    <input
                      type="password"
                      className="form-input reset-password-bar__input"
                      placeholder="Password baru (min. 4 karakter)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      data-testid={`reset-password-input-${acc.username}`}
                    />
                    <button
                      type="button"
                      className="btn-primary btn-xs"
                      onClick={() => handleConfirmResetPassword(acc.id)}
                      data-testid={`reset-password-save-${acc.username}`}
                    >
                      Simpan Password
                    </button>
                    <button
                      type="button"
                      className="btn-secondary btn-xs"
                      onClick={() => setResetTargetId(null)}
                    >
                      Batal
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
