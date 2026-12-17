
import React, { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../utils/api';

interface DashboardProps {
  user: {
    id: string;
    username: string;
    totalCredits: number;
  };
  onSelectPost: (postId: string) => void;
}

interface Post {
  _id: string;
  title: string;
  body: string;
  author?: {
    username?: string;
    totalCredits?: number;
  } | null;
}

const getInitials = (name: string) =>
  name
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('') || '?';

const getAvatarColor = (name: string) => {
  const colors = [
    'var(--secondary)',
    'var(--accent)',
    'var(--soft)',
    'var(--bg)',
  ];

  const hash = Array.from(name).reduce(
    (sum, char) => sum + char.charCodeAt(0),
    0
  );

  return colors[hash % colors.length];
};

const getErrorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.';

const WelcomeDoodle = () => (
  <svg
    viewBox="0 0 180 140"
    className="dash-welcome-doodle"
    aria-hidden="true"
    fill="none"
  >
    <g
      stroke="var(--ink)"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform="rotate(-9 65 55)">
        <path
          d="M23 24 H108 Q120 24 120 36 V75
             Q120 87 108 87 H60 L37 105 V87
             H23 Q11 87 11 75 V36 Q11 24 23 24Z"
          fill="var(--secondary)"
        />
        <circle cx="39" cy="55" r="4" fill="var(--ink)" />
        <circle cx="65" cy="55" r="4" fill="var(--ink)" />
        <circle cx="91" cy="55" r="4" fill="var(--ink)" />
      </g>

      <g transform="rotate(10 125 100)">
        <path
          d="M98 76 H153 Q164 76 164 87 V111
             Q164 122 153 122 H144 L144 134
             L127 122 H98 Q87 122 87 111 V87
             Q87 76 98 76Z"
          fill="var(--accent)"
        />
        <path d="M110 99 Q125 116 141 99" />
        <path d="M110 91 V93 M141 91 V93" />
      </g>

      <path
        d="M148 8 L152 20 L164 24 L152 28
           L148 40 L144 28 L132 24 L144 20Z"
        fill="var(--accent)"
      />

      <path d="M23 119 L29 127 M13 128 L22 134" />
      <path d="M165 49 V61 M159 55 H171" />
    </g>
  </svg>
);

export const Dashboard: React.FC<DashboardProps> = ({
  user,
  onSelectPost,
}) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [feedError, setFeedError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);

 const fetchPosts = useCallback(
  async (signal?: AbortSignal) => {
    if (signal?.aborted) return;

    setIsLoading(true);
    setFeedError('');

    try {
      const data: Post[] = await apiRequest(
        '/forum/posts',
        { signal }
      );

      if (!signal?.aborted) {
        setPosts(data);
      }
    } catch (err: unknown) {
      if (!signal?.aborted) {
        setFeedError(getErrorMessage(err));
      }
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  },
  []
);

useEffect(() => {
  const controller = new AbortController();

  void Promise.resolve().then(() => {
    if (!controller.signal.aborted) {
      void fetchPosts(controller.signal);
    }
  });

  return () => {
    controller.abort();
  };
}, [fetchPosts]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isPublishing) return;

    setError('');

    if (!title.trim() || !body.trim()) {
      setError('Please add a title and some details.');
      return;
    }

    setIsPublishing(true);

    try {
      await apiRequest('/forum/posts', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
        }),
      });

      setTitle('');
      setBody('');

      await fetchPosts();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setIsPublishing(false);
    }
  };

  const displayName = user.username || 'friend';

  return (
    <main className="dash-page">

      {/* Welcome section */}
      <section className="dash-welcome">
        <div className="dash-welcome-content">
          <div className="dash-eyebrow">
            <span aria-hidden="true">✳</span>
            Your little corner of the internet
          </div>

          <h1 className="dash-welcome-heading">
            Hey, {displayName}!
          </h1>

          <p className="dash-welcome-description">
            Good conversations start with a little curiosity.
          </p>
        </div>

        <WelcomeDoodle />

        <div className="dash-profile-strip">
          <div className="dash-topbar-left">
            <div
              className="dash-avatar"
              style={{
                background: getAvatarColor(displayName),
                color: 'var(--ink)',
              }}
            >
              {getInitials(displayName)}
            </div>

            <div className="dash-profile-info">
              <div className="dash-username">
                {displayName}
              </div>

              <div className="dash-credits-row">
                <span className="dash-credit-badge">
                  ✦ {user.totalCredits ?? 0} credits
                </span>
                <span className="dash-credits-label">
                  Thread earnings
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main layout */}
      <div className="dash-layout">

        {/* Thread composer */}
        <aside className="dash-panel">
          <div className="dash-composer-heading">
            <div className="dash-composer-icon" aria-hidden="true">
              <svg
                width="23"
                height="23"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 20H21" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L9 17l-4 1 1-4Z" />
              </svg>
            </div>

            <h2 className="dash-panel-title">
              Start a thread
            </h2>

            <p className="dash-panel-description">
              Share a thought, ask a question, or just say hello.
            </p>
          </div>

          {error && (
            <p className="dash-error-msg" role="alert">
              {error}
            </p>
          )}

          <form onSubmit={handleCreatePost}>
            <div className="dash-field">
              <label
                htmlFor="thread-title"
                className="dash-field-label"
              >
                Title
              </label>

              <input
                id="thread-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                disabled={isPublishing}
                placeholder="What's on your mind?"
                className="dash-input"
              />
            </div>

            <div className="dash-field">
              <label
                htmlFor="thread-body"
                className="dash-field-label"
              >
                Details
              </label>

              <textarea
                id="thread-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                disabled={isPublishing}
                rows={6}
                placeholder="Tell us a little more..."
                className="dash-input dash-textarea"
              />
            </div>

            <hr className="dash-divider" />

            <button
              type="submit"
              className="dash-publish-btn"
              disabled={
                isPublishing ||
                !title.trim() ||
                !body.trim()
              }
            >
              {isPublishing ? 'Publishing...' : 'Publish thread'}
              <span aria-hidden="true">↗</span>
            </button>
          </form>

          <div className="dash-composer-note">
            <span aria-hidden="true">♡</span>
            Be kind. Stay curious.
          </div>
        </aside>

        {/* Discussion feed */}
        <section
          className="dash-feed-col"
          aria-labelledby="discussion-feed-heading"
          aria-busy={isLoading}
        >
          <header className="dash-feed-header">
            <div>
              <div className="dash-feed-eyebrow">
                THE COMMUNITY BOARD
              </div>

              <h2
                id="discussion-feed-heading"
                className="dash-feed-title"
              >
                The conversation
                <span aria-hidden="true"> ✳</span>
              </h2>
            </div>

            {!isLoading && !feedError && (
              <span className="dash-feed-count">
                {posts.length}{' '}
                {posts.length === 1 ? 'thread' : 'threads'}
              </span>
            )}
          </header>

          {isLoading ? (
             <div
              className="dash-skeleton-list"
              role="status"
              aria-label="Loading conversations"
            >
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="dash-skeleton-card"
                  aria-hidden="true"
                >
                  <div className="dash-skeleton-meta">
                    <div className="skeleton skeleton-avatar" />
                    <div className="skeleton skeleton-name" />
                    <div className="skeleton skeleton-points" />
                  </div>

                  <div className="skeleton skeleton-title" />
                  <div className="skeleton skeleton-line" />
                  <div className="skeleton skeleton-line-short" />

                  <div className="dash-skeleton-footer">
                    <div className="skeleton skeleton-link" />
                  </div>
                </div>
              ))}
            </div>
          ) : feedError ? (
            <div className="dash-empty-state" role="alert">
              <span className="dash-state-icon" aria-hidden="true">
                !
              </span>

              <p>{feedError}</p>

              <button
                type="button"
                className="dash-retry-btn"
                onClick={() => void fetchPosts()}
              >
                Try again
              </button>
            </div>
          ) : posts.length === 0 ? (
            <div className="dash-empty-state">
              <span className="dash-state-icon" aria-hidden="true">
                ♡
              </span>

              <h3>It's a little quiet here.</h3>
              <p>Start the first conversation!</p>
            </div>
          ) : (
            <div className="dash-feed-list">
              {posts.map((post) => {
                const authorName =
                  post.author?.username || 'anonymous';

                return (
                  <button
                    type="button"
                    key={post._id}
                    className="dash-post-card"
                    onClick={() => onSelectPost(post._id)}
                  >
                    <div className="dash-post-meta">
                      <div className="dash-post-author">
                        <div
                          className="dash-mini-avatar"
                          style={{
                            background: getAvatarColor(authorName),
                            color: 'var(--ink)',
                          }}
                        >
                          {getInitials(authorName)}
                        </div>

                        <span className="dash-author-name">
                          {authorName}
                        </span>
                      </div>

                      <span className="dash-pts-tag">
                        ✦ {post.author?.totalCredits ?? 0} pts
                      </span>
                    </div>

                    <div className="dash-post-title">
                      {post.title}
                    </div>

                    <div className="dash-post-body">
                      {post.body}
                    </div>

                    <div className="dash-post-footer">
                      <span>Join discussion</span>
                      <span
                        className="dash-post-arrow"
                        aria-hidden="true"
                      >
                        ↗
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <footer className="dash-footer">
        Made for curious minds.
        <span aria-hidden="true"> ♡</span>
      </footer>
    </main>
  );
};
