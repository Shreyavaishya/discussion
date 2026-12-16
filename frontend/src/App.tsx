
import { useState, useEffect } from 'react';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { PostDetails } from './components/PostDetails';
import {
  ThemePicker,
  THEMES,
  type Theme,
} from './components/ThemePicker';

const THEME_KEY = 'discussion-theme';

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

function App() {
  const [user, setUser] = useState<any>(null);

  const [selectedPostId, setSelectedPostId] =
    useState<string | null>(null);

  const [loading, setLoading] = useState(true);

  const [theme, setTheme] =
    useState<Theme>(getSavedTheme);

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

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('user');
      const token = localStorage.getItem('token');

      if (savedUser && token) {
        setUser(JSON.parse(savedUser));
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleAuthSuccess = (
    loggedInUser: any,
    token: string
  ) => {
    localStorage.setItem('token', token);

    localStorage.setItem(
      'user',
      JSON.stringify(loggedInUser)
    );

    setUser(loggedInUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    setUser(null);
    setSelectedPostId(null);
  };

  if (loading) {
    return (
      <div className="app-loading">
        Loading your little corner...
      </div>
    );
  }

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
            padding: 0,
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
            <div className="app-user-pill">
              {user.username}
            </div>
          )}
        </div>
      </header>

      <div className="app-content">
        {!user ? (
          <Auth onAuthSuccess={handleAuthSuccess} />
        ) : selectedPostId ? (
          <PostDetails
            postId={selectedPostId}
            currentUserId={user.id}
            onBack={() => setSelectedPostId(null)}
          />
        ) : (
          <Dashboard
            user={user}
            onLogout={handleLogout}
            onSelectPost={setSelectedPostId}
          />
        )}
      </div>
    </div>
  );
}

export default App;

