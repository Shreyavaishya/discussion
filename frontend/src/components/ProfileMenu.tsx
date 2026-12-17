
import { useEffect, useRef, useState } from 'react';

interface ProfileMenuProps {
  user: {
    id: string;
    username: string;
    totalCredits: number;
  };
  onLogout: () => void;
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

export function ProfileMenu({
  user,
  onLogout,
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const name = user.username || 'friend';
  const initials = getInitials(name);
  const avatarColor = getAvatarColor(name);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKey);

    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div className="profile-menu" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className="profile-trigger"
        aria-label={`Account for ${name}`}
        aria-expanded={open}
        aria-controls="profile-dropdown"
        onClick={() => setOpen((value) => !value)}
      >
        <span
          className="profile-avatar"
          style={{ background: avatarColor }}
          aria-hidden="true"
        >
          {initials}
        </span>

        <span className="profile-trigger-name">
          {name}
        </span>

        <svg
          className={`profile-chevron ${open ? 'is-open' : ''}`}
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <section
        id="profile-dropdown"
        className={`profile-dropdown ${open ? 'is-open' : ''}`}
        aria-label="Your account"
        aria-hidden={!open}
        inert={!open}
      >
        <div className="profile-heading">
          <div
            className="profile-avatar profile-avatar-large"
            style={{ background: avatarColor }}
            aria-hidden="true"
          >
            {initials}
          </div>

          <div className="profile-heading-info">
            <div className="profile-name">{name}</div>
            <div className="profile-description">
              Community member
            </div>
          </div>
        </div>

        <div className="profile-credit-card">
          <div className="profile-credit-label">
            YOUR THREAD EARNINGS
          </div>

          <div className="profile-credit-value">
            <span aria-hidden="true">{'\u2726'}</span>
            {user.totalCredits ?? 0} credits
          </div>

          <p>Little conversations, big connections.</p>
        </div>

        <div className="profile-divider" />

        <button
          type="button"
          className="profile-logout"
          onClick={() => {
            setOpen(false);
            onLogout();
          }}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M10 17l5-5-5-5M15 12H3" />
            <path d="M13 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
          </svg>

          <span>Sign out</span>

          <span
            className="profile-logout-arrow"
            aria-hidden="true"
          >
            {'\u2197'}
          </span>
        </button>
      </section>
    </div>
  );
}