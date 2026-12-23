import { useState, type FormEvent } from 'react';
import { authenticateUser, DEMO_ACCOUNTS } from '../services/authStorage';
import type { PublicUser } from '../types/auth';
import { ROLE_META } from '../utils/rbac';

interface LoginModalProps {
  isOpen: boolean;
  notice?: string;
  onClose: () => void;
  onLoginSuccess: (user: PublicUser) => void;
}

export function LoginModal({
  isOpen,
  notice,
  onClose,
  onLoginSuccess
}: LoginModalProps) {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  if (!isOpen) {
    return null;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = authenticateUser(username, password);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError('');
    setUsername('');
    setPassword('');
    setShowPassword(false);
    onLoginSuccess(result.user);
  };

  const handleFillDemo = (demoUsername: string, demoPassword: string) => {
    setUsername(demoUsername);
    setPassword(demoPassword);
    setError('');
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
            <span className="hero-eyebrow">Akses Keamanan Swakarsa</span>
            <h2 id="login-modal-title" className="login-card__title">
              Masuk ke Patroli Siskamling
            </h2>
            <p className="login-card__subtitle">
              Silakan login sesuai akun Anda untuk mencatat, memantau, atau mengelola laporan ronda.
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

        {notice && (
          <div className="login-notice" role="status">
            {notice}
          </div>
        )}

        {error && (
          <div className="alert alert--error login-alert" role="alert" data-testid="login-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form" noValidate>
          <div className="form-group">
            <label htmlFor="login-username" className="login-label">
              Username
            </label>
            <input
              id="login-username"
              name="username"
              type="text"
              autoComplete="username"
              placeholder="Masukkan username"
              className="login-input"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError('');
              }}
              data-testid="login-username-input"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="login-label">
              Password
            </label>
            <div className="password-field">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Masukkan password"
                className="login-input password-field__input"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                data-testid="login-password-input"
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                data-testid="toggle-password-btn"
              >
                {showPassword ? 'Sembunyikan' : 'Tampilkan'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn-hero-primary login-submit-btn"
            data-testid="login-submit-btn"
          >
            Masuk
          </button>
        </form>

        <div className="demo-accounts-box" data-testid="demo-accounts-box">
          <p className="demo-accounts-box__title">Akun Demo Presentasi</p>
          <ul className="demo-accounts-list">
            {DEMO_ACCOUNTS.map((acc) => (
              <li key={acc.id} className="demo-account-row">
                <div>
                  <span className={`role-badge role-badge--${ROLE_META[acc.role].tone}`}>
                    {ROLE_META[acc.role].label}
                  </span>{' '}
                  <code>{acc.username}</code> / <code>{acc.password}</code>
                </div>
                <button
                  type="button"
                  className="btn-demo-fill"
                  onClick={() => handleFillDemo(acc.username, acc.password)}
                  data-testid={`demo-fill-${acc.username}`}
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
