import React, { useState } from 'react';
import { apiRequest } from '../utils/api';
import type { User } from '../types/user';

interface AuthProps {
  onAuthSuccess: (user: User, token: string) => void;
}

interface LoginResponse {
  user: User;
  token: string;
}

function AuthDoodle() {
  return (
    <svg
      className="auth-doodle"
      viewBox="0 0 160 105"
      fill="none"
      aria-hidden="true"
    >
      <g transform="rotate(-9 60 40)">
        <path
          d="M22 13H100Q109 13 109 22V52Q109 61
             100 61H56L40 75V61H22Q13 61 13 52V22
             Q13 13 22 13Z"
          fill="var(--secondary)"
          stroke="var(--ink)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        <circle cx="37" cy="37" r="4" fill="var(--ink)" />
        <circle cx="61" cy="37" r="4" fill="var(--ink)" />
        <circle cx="85" cy="37" r="4" fill="var(--ink)" />
      </g>

      <g transform="rotate(10 113 68)">
        <path
          d="M89 48H142Q149 48 149 55V79Q149 86
             142 86H127L119 97L111 86H89Q82 86
             82 79V55Q82 48 89 48Z"
          fill="var(--accent)"
          stroke="var(--ink)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        <circle cx="99" cy="62" r="2.5" fill="var(--ink)" />
        <circle cx="132" cy="62" r="2.5" fill="var(--ink)" />

        <path
          d="M101 71Q115 85 130 71"
          stroke="var(--ink)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>

      <path
        d="M133 4L137 15L148 19L137 23L133 34
           L129 23L118 19L129 15Z"
        fill="var(--accent)"
        stroke="var(--ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      <path
        d="M13 81L22 88M24 77L29 84"
        stroke="var(--ink)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PasswordIcon({ visible }: { visible: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {visible ? (
        <>
          <path d="M3 3L21 21" />
          <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" />
          <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.7" />
          <path d="M6.6 6.6C3.7 8.7 2 12 2 12s4 7 10 7a9.8 9.8 0 0 0 4.2-.9" />
        </>
      ) : (
        <>
          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

export const Auth: React.FC<AuthProps> = ({
  onAuthSuccess,
}) => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (loading) return;

    setError('');
    setSuccess('');

    if (!isLogin && !username.trim()) {
      setError('Please enter a username.');
      return;
    }

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        const data: LoginResponse  = await apiRequest('/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        });

        onAuthSuccess(data.user, data.token);
      } else {
        await apiRequest('/auth/signup', {
          method: 'POST',
          body: JSON.stringify({
            username: username.trim(),
            email: email.trim(),
            password,
          }),
        });

        setIsLogin(true);
        setUsername('');
        setPassword('');
        setShowPassword(false);

        setSuccess(
          'You are in! Your account is ready. Sign in to join the conversation.'
        );
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    if (loading) return;

    setIsLogin((value) => !value);
    setError('');
    setSuccess('');
    setUsername('');
    setPassword('');
    setShowPassword(false);
  };

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <section
          className="auth-card"
          aria-labelledby="auth-title"
        >
          <div className="auth-hero">
            <AuthDoodle />

            <div className="auth-eyebrow">
              YOUR LITTLE CORNER OF THE INTERNET
            </div>

            <h1
              id="auth-title"
              className="auth-heading"
            >
              {isLogin
                ? 'Hey, welcome back!'
                : 'Come join the club!'}
            </h1>

            <p className="auth-subheading">
              {isLogin
                ? 'Good conversations are waiting for you.'
                : 'A little curiosity goes a long way.'}
            </p>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              <span
                className="auth-message-icon"
                aria-hidden="true"
              >
                !
              </span>

              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="auth-success" role="status">
              <span
                className="auth-message-icon"
                aria-hidden="true"
              >
                ✓
              </span>

              <span>{success}</span>
            </div>
          )}

          <form
            key={isLogin ? 'login' : 'signup'}
            onSubmit={handleSubmit}
            className="auth-form"
            aria-busy={loading}
          >
            {!isLogin && (
              <div className="auth-field">
                <label
                  htmlFor="auth-username"
                  className="auth-label"
                >
                  Username
                </label>

                <input
                  id="auth-username"
                  name="username"
                  type="text"
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value)
                  }
                  required
                  disabled={loading}
                  autoComplete="username"
                  placeholder="Pick a little nickname"
                  className="auth-input"
                />
              </div>
            )}

            <div className="auth-field">
              <label
                htmlFor="auth-email"
                className="auth-label"
              >
                Email
              </label>

              <input
                id="auth-email"
                name="email"
                type="email"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                required
                disabled={loading}
                autoComplete="email"
                placeholder="you@example.com"
                className="auth-input"
              />
            </div>

            <div className="auth-field">
              <label
                htmlFor="auth-password"
                className="auth-label"
              >
                Password
              </label>

              <div className="auth-password-wrap">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  required
                  disabled={loading}
                  autoComplete={
                    isLogin
                      ? 'current-password'
                      : 'new-password'
                  }
                  placeholder="Your password"
                  className="auth-input auth-password-input"
                />

                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() =>
                    setShowPassword((value) => !value)
                  }
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                  disabled={loading}
                >
                  <PasswordIcon visible={showPassword} />
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="auth-submit"
            >
              {loading ? (
                <>
                  <span
                    className="auth-spinner"
                    aria-hidden="true"
                  />
                  Please wait...
                </>
              ) : (
                <>
                  {isLogin
                    ? "Let's talk"
                    : 'Create my account'}

                  <span aria-hidden="true">↗</span>
                </>
              )}
            </button>
          </form>

          <div className="auth-divider">
            <div className="auth-divider-line" />

            <span className="auth-divider-text">
              or
            </span>

            <div className="auth-divider-line" />
          </div>

          <p className="auth-switch-text">
            {isLogin
              ? 'New around here?'
              : 'Already part of the club?'}

            {' '}

            <button
              type="button"
              onClick={switchMode}
              disabled={loading}
              className="auth-switch-btn"
            >
              {isLogin ? 'Join the club' : 'Sign in'}
            </button>
          </p>
        </section>

        <footer className="auth-footer">
          Be kind. Stay curious. Be yourself. ♡
        </footer>
      </div>
    </main>
  );
};
