import {
  useState,
  useEffect,
  useCallback,
  useRef
} from 'react';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { PostDetails } from './components/PostDetails';
import { ProfileMenu } from './components/ProfileMenu';
import { ThemePicker } from './components/ThemePicker';
import {
  THEMES,
  type Theme
} from './config/themes';
import type { User } from './types/user';
import {
  apiRequest,
  SESSION_EXPIRED_EVENT
} from './utils/api';

const THEME_KEY = 'discussion-theme';
const CREDIT_REFRESH_INTERVAL = 30_000;

interface CurrentUserResponse {
  user: User;
}

function getSavedTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);

    return THEMES.some((theme) => theme.id === saved)
      ? (saved as Theme)
      : 'internet-club';
  } catch {
    return 'internet-club';
  }
}

function isValidUser(value: unknown): value is User {
  if (
    typeof value !== 'object' ||
    value === null
  ) {
    return false;
  }

  const candidate = value as Partial<User>;

  return (
    typeof candidate.id === 'string' &&
    typeof candidate.username === 'string' &&
    typeof candidate.totalCredits === 'number' &&
    Number.isFinite(candidate.totalCredits)
  );
}

function getSavedUser(): User | null {
  try {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');

    if (!savedUser || !token) {
      return null;
    }

    const parsedUser: unknown = JSON.parse(savedUser);

    return isValidUser(parsedUser)
      ? parsedUser
      : null;
  } catch {
    return null;
  }
}

function App() {
  const [user, setUser] = useState<User | null>(getSavedUser);

  const [selectedPostId, setSelectedPostId] =
    useState<string | null>(null);

  const [theme, setTheme] =
    useState<Theme>(getSavedTheme);

  const refreshTokenRef = useRef<string | null>(null);

  const userId = user?.id;

  // --------------------------------------------------
  // THEME MANAGEMENT
  // --------------------------------------------------

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    const activeTheme = THEMES.find(
      (item) => item.id === theme
    );

    if (activeTheme) {
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', activeTheme.bg);
    }

    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Theme still works if storage is unavailable.
    }
  }, [theme]);

  // --------------------------------------------------
  // LOGOUT
  // --------------------------------------------------

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    refreshTokenRef.current = null;

    setUser(null);
    setSelectedPostId(null);
  }, []);

  // --------------------------------------------------
  // REFRESH CURRENT USER AND CREDITS
  // --------------------------------------------------

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('token');

    if (!token) return;

    // Prevent duplicate requests for the same session.
    if (refreshTokenRef.current === token) {
      return;
    }

    refreshTokenRef.current = token;

    try {
      const data: CurrentUserResponse =
        await apiRequest('/auth/me', {
          cache: 'no-store'
        });

      // Ignore responses from an old session.
      if (localStorage.getItem('token') !== token) {
        return;
      }

      if (!isValidUser(data.user)) {
        return;
      }

      const updatedUser = data.user;

      localStorage.setItem(
        'user',
        JSON.stringify(updatedUser)
      );

      setUser((previousUser) => {
        if (
          previousUser?.id === updatedUser.id &&
          previousUser.username === updatedUser.username &&
          previousUser.totalCredits === updatedUser.totalCredits
        ) {
          return previousUser;
        }

        return updatedUser;
      });
    } catch {
      // Temporary network errors should not log users out.
      // Invalid sessions are handled by apiRequest.
    } finally {
      if (refreshTokenRef.current === token) {
        refreshTokenRef.current = null;
      }
    }
  }, []);

  // --------------------------------------------------
  // HANDLE EXPIRED SESSIONS
  // --------------------------------------------------

  useEffect(() => {
    const handleSessionExpired = () => {
      handleLogout();
    };

    window.addEventListener(
      SESSION_EXPIRED_EVENT,
      handleSessionExpired
    );

    return () => {
      window.removeEventListener(
        SESSION_EXPIRED_EVENT,
        handleSessionExpired
      );
    };
  }, [handleLogout]);

  // --------------------------------------------------
  // RESTORE EXISTING SESSION
  // --------------------------------------------------

  useEffect(() => {
    if (!userId) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }, [userId]);

  // --------------------------------------------------
  // AUTOMATIC CREDIT SYNCHRONIZATION
  // --------------------------------------------------

  useEffect(() => {
    if (!userId) return;

    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshUser();
      }
    };

    const intervalId = window.setInterval(
      refreshWhenVisible,
      CREDIT_REFRESH_INTERVAL
    );

    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    window.addEventListener('online', refreshWhenVisible);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      window.removeEventListener('online', refreshWhenVisible);
    };
  }, [userId, refreshUser]);

  // Refresh after login, session restoration, and navigation.
  useEffect(() => {
    if (!userId) return;

    const controller = new AbortController();

    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        void refreshUser();
      }
    });

    return () => {
      controller.abort();
    };
  }, [selectedPostId, userId, refreshUser]);

  // --------------------------------------------------
  // LOGIN SUCCESS
  // --------------------------------------------------

  const handleAuthSuccess = (
    loggedInUser: User,
    token: string
  ) => {
    localStorage.setItem('token', token);

    localStorage.setItem(
      'user',
      JSON.stringify(loggedInUser)
    );

    refreshTokenRef.current = null;

    setSelectedPostId(null);
    setUser(loggedInUser);
  };

  // --------------------------------------------------
  // APPLICATION UI
  // --------------------------------------------------

  return (
    <div className="app-root">
      <header className="app-navbar">
        <button
          type="button"
          className="app-navbar-brand"
          onClick={() => setSelectedPostId(null)}
          aria-label="Discussion home"
          style={{
            border: 'none',
            background: 'transparent',
            padding: 0
          }}
        >
          <div className="app-navbar-icon">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M21 11.5a8.4 8.4 0 0 1-.9 3.8
                   8.5 8.5 0 0 1-7.6 4.7
                   8.4 8.4 0 0 1-3.8-.9L3 21
                   l1.9-5.7a8.4 8.4 0 0 1-.9-3.8
                   8.5 8.5 0 0 1 4.7-7.6
                   8.4 8.4 0 0 1 3.8-.9h.5
                   a8.5 8.5 0 0 1 8 8z"
                stroke="white"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <path
                d="M8 11h8M8 14h5"
                stroke="white"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <span className="app-navbar-name">
            discussion.
          </span>
        </button>

        <div className="app-navbar-right">
          <ThemePicker
            theme={theme}
            onChange={setTheme}
          />

          {selectedPostId && (
            <button
              type="button"
              className="app-back-btn"
              onClick={() => setSelectedPostId(null)}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M8 2L4 6l4 4"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              Back to feed
            </button>
          )}

          {user && (
            <ProfileMenu
              user={user}
              onLogout={handleLogout}
            />
          )}
        </div>
      </header>

      <div className="app-content">
        {!user ? (
          <Auth onAuthSuccess={handleAuthSuccess} />
        ) : selectedPostId ? (
          <PostDetails
            key={selectedPostId}
            postId={selectedPostId}
            currentUserId={user.id}
            onBack={() => setSelectedPostId(null)}
          />
        ) : (
          <Dashboard
            user={user}
            onSelectPost={setSelectedPostId}
          />
        )}
      </div>
    </div>
  );
}

export default App;
