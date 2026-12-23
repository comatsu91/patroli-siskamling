import { useState, type FormEvent } from 'react';
import {
  DEMO_RESIDENT_SAMPLES,
  loginByResident,
  registerByResident
} from '../services/authStorage';
import type { PublicUser, UserAccount } from '../types/auth';

type AuthMode = 'login' | 'register';

interface LoginModalProps {
  isOpen: boolean;
  notice?: string;
  onClose: () => void;
  onAuthSuccess: (user: PublicUser, accounts: UserAccount[]) => void;
}

export function LoginModal({
  isOpen,
  notice,
  onClose,
  onAuthSuccess
}: LoginModalProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [nama, setNama] = useState<string>('');
  const [noHp, setNoHp] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [errorCode, setErrorCode] = useState<string>('');

  if (!isOpen) {
    return null;
  }

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError('');
    setErrorCode('');
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result =
      mode === 'register'
        ? registerByResident(nama, noHp)
        : loginByResident(nama, noHp);

    if (!result.ok) {
      setError(result.error);
      setErrorCode(result.code);
      return;
    }

    setError('');
    setErrorCode('');
    setNama('');
    setNoHp('');
    onAuthSuccess(result.user, result.accounts);
  };

  const handleFillSample = (sampleName: string, samplePhone: string) => {
    setNama(sampleName);
    setNoHp(samplePhone);
    setError('');
    setErrorCode('');
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      data-testid="login-modal"
    >
      <div className="login-card">
        <div className="login-card__header">
          <div>
            <span className="hero-eyebrow">Tanpa OTP &bull; Data Penduduk Excel</span>
            <h2 id="login-modal-title" className="login-card__title">
              {mode === 'register'
                ? 'Daftar / Aktivasi Akun'
                : 'Masuk ke Patroli Siskamling'}
            </h2>
            <p className="login-card__subtitle">
              Cocokkan <strong>Nama Lengkap</strong> dan{' '}
              <strong>No. HP / WhatsApp</strong> sesuai data penduduk untuk{' '}
              {mode === 'register'
                ? 'mengaktifkan akun & menetapkan jabatan otomatis.'
                : 'masuk ke dasbor.'}
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Tutup jendela login"
            data-testid="login-close-btn"
          >
            &times;
          </button>
        </div>

        <div className="auth-mode-tabs" role="tablist" aria-label="Pilih mode akses">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-mode-tab ${mode === 'login' ? 'auth-mode-tab--active' : ''}`}
            onClick={() => switchMode('login')}
            data-testid="auth-tab-login"
          >
            Masuk / Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-mode-tab ${mode === 'register' ? 'auth-mode-tab--active' : ''}`}
            onClick={() => switchMode('register')}
            data-testid="auth-tab-register"
          >
            Daftar / Aktivasi Akun
          </button>
        </div>

        {notice && (
          <div className="login-notice" role="status">
            {notice}
          </div>
        )}

        {error && (
          <div
            className="alert alert--error login-alert"
            role="alert"
            data-testid="login-error"
          >
            <span>{error}</span>
            {errorCode === 'NOT_REGISTERED' && (
              <button
                type="button"
                className="btn-inline-link"
                onClick={() => switchMode('register')}
              >
                Buka Tab Daftar / Aktivasi &rarr;
              </button>
            )}
            {errorCode === 'ALREADY_REGISTERED' && (
              <button
                type="button"
                className="btn-inline-link"
                onClick={() => switchMode('login')}
              >
                Buka Tab Masuk / Login &rarr;
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form" noValidate>
          <div className="form-group">
            <label htmlFor="auth-nama" className="login-label">
              Nama Lengkap
            </label>
            <input
              id="auth-nama"
              name="nama"
              type="text"
              autoComplete="name"
              placeholder="Contoh: BASTIAN"
              className="login-input"
              value={nama}
              onChange={(e) => {
                setNama(e.target.value);
                if (error) {
                  setError('');
                  setErrorCode('');
                }
              }}
              data-testid="auth-name-input"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-phone" className="login-label">
              No. HP / WhatsApp
            </label>
            <input
              id="auth-phone"
              name="no_hp"
              type="tel"
              autoComplete="tel"
              placeholder="Contoh: 08816808152 atau +628816808152"
              className="login-input"
              value={noHp}
              onChange={(e) => {
                setNoHp(e.target.value);
                if (error) {
                  setError('');
                  setErrorCode('');
                }
              }}
              data-testid="auth-phone-input"
            />
            <span className="login-hint">
              Format <code>08...</code>, <code>8...</code>, <code>628...</code>,
              atau <code>+628...</code> disamakan otomatis.
            </span>
          </div>

          <button
            type="submit"
            className="btn-hero-primary login-submit-btn"
            data-testid="auth-submit-btn"
          >
            {mode === 'register' ? 'Daftar Sekarang' : 'Masuk'}
          </button>
        </form>

        <div className="demo-accounts-box" data-testid="demo-accounts-box">
          <p className="demo-accounts-box__title">
            Contoh Data Penduduk untuk Uji Presentasi
          </p>
          <ul className="demo-accounts-list">
            {DEMO_RESIDENT_SAMPLES.map((sample) => (
              <li key={sample.no_hp} className="demo-account-row">
                <div>
                  <span className={`role-badge role-badge--${sample.tone}`}>
                    {sample.label}
                  </span>{' '}
                  <code>{sample.nama}</code> &bull; <code>{sample.no_hp}</code>
                </div>
                <button
                  type="button"
                  className="btn-demo-fill"
                  onClick={() => handleFillSample(sample.nama, sample.no_hp)}
                  data-testid={`demo-fill-${sample.nama.toLowerCase()}`}
                >
                  Isi
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
