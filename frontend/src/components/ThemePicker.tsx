import { useEffect, useRef, useState } from 'react';

import {
  THEMES,
  type Theme
} from '../config/themes';

interface ThemePickerProps {
  theme: Theme;
  onChange: (theme: Theme) => void;
}

export function ThemePicker({
  theme,
  onChange,
}: ThemePickerProps) {
  const [open, setOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener(
      'pointerdown',
      handlePointerDown
    );

    document.addEventListener(
      'keydown',
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        'pointerdown',
        handlePointerDown
      );

      document.removeEventListener(
        'keydown',
        handleKeyDown
      );
    };
  }, [open]);

  return (
    <div
      className="theme-picker"
      ref={containerRef}
    >
      <button
        ref={triggerRef}
        type="button"
        className="theme-picker-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="theme-picker-panel"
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
          <path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3
                   2 2 0 0 1 1.5-3.3h2a3 3 0 0 0 3-3
                   C21 6.8 17 3 12 3Z" />
          <circle cx="7.5" cy="11" r="1" />
          <circle cx="10" cy="7" r="1" />
          <circle cx="15" cy="7" r="1" />
          <circle cx="17.5" cy="11" r="1" />
        </svg>

        <span>Themes</span>

        <svg
          className={`theme-picker-chevron ${
            open ? 'is-open' : ''
          }`}
          width="13"
          height="13"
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

      {open && (
        <section
          id="theme-picker-panel"
          className="theme-picker-panel"
          aria-labelledby="theme-picker-heading"
        >
          <div className="theme-picker-header">
            <div>
              <h2 id="theme-picker-heading">
                Pick your vibe <span aria-hidden="true">✳</span>
              </h2>

              <p>
                Same little corner. Different colours.
              </p>
            </div>

            <button
              type="button"
              className="theme-picker-close"
              aria-label="Close theme picker"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
            >
              ×
            </button>
          </div>

          <div
            className="theme-picker-grid"
            role="group"
            aria-label="Available colour themes"
          >
            {THEMES.map((item) => {
              const selected = item.id === theme;

              return (
                <button
                  type="button"
                  key={item.id}
                  aria-pressed={selected}
                  className={`theme-option ${
                    selected ? 'is-selected' : ''
                  }`}
                  onClick={() => onChange(item.id)}
                  style={{
                    background: item.bg,
                    color: item.ink,
                    borderColor: item.ink,
                  }}
                >
                  <div
                    className="theme-mini-preview"
                    aria-hidden="true"
                    style={{
                      background: item.surface,
                      borderColor: item.ink,
                    }}
                  >
                    <div
                      className="theme-mini-navbar"
                      style={{
                        borderColor: item.ink,
                      }}
                    >
                      <div
                        className="theme-mini-logo"
                        style={{
                          background: item.ink,
                        }}
                      />

                      <div
                        className="theme-mini-brand"
                        style={{
                          background: item.ink,
                        }}
                      />

                      <div
                        className="theme-mini-button"
                        style={{
                          background: item.accent,
                        }}
                      />
                    </div>

                    <div
                      className="theme-mini-content"
                      style={{
                        background: item.bg,
                      }}
                    >
                      <div
                        className="theme-mini-welcome"
                        style={{
                          background: item.surface,
                          borderColor: item.ink,
                        }}
                      >
                        <div
                          className="theme-mini-line"
                          style={{
                            background: item.ink,
                          }}
                        />

                        <div
                          className="theme-mini-doodle"
                          style={{
                            background: item.secondary,
                            borderColor: item.ink,
                          }}
                        />
                      </div>

                      <div className="theme-mini-layout">
                        <div
                          className="theme-mini-sidebar"
                          style={{
                            background: item.surface,
                            borderColor: item.ink,
                          }}
                        >
                          <div
                            className="theme-mini-input"
                            style={{
                              background: item.bg,
                            }}
                          />

                          <div
                            className="theme-mini-publish"
                            style={{
                              background: item.accent,
                            }}
                          />
                        </div>

                        <div className="theme-mini-feed">
                          {[0, 1].map((index) => (
                            <div
                              key={index}
                              className="theme-mini-card"
                              style={{
                                background: item.surface,
                                borderColor: item.ink,
                              }}
                            >
                              <div
                                className="theme-mini-avatar"
                                style={{
                                  background: item.secondary,
                                }}
                              />

                              <div
                                className="theme-mini-text"
                                style={{
                                  background: item.ink,
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="theme-option-meta">
                    <div
                      className="theme-swatches"
                      aria-hidden="true"
                    >
                      {[
                        item.bg,
                        item.accent,
                        item.secondary,
                        item.ink,
                      ].map((color) => (
                        <span
                          key={color}
                          style={{
                            background: color,
                            borderColor: item.ink,
                          }}
                        />
                      ))}
                    </div>

                    {selected && (
                      <span
                        className="theme-option-check"
                        style={{
                          background: item.ink,
                          color: item.surface,
                        }}
                        aria-hidden="true"
                      >
                        ✓
                      </span>
                    )}
                  </div>

                  <span className="theme-option-name">
                    {item.name}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="theme-picker-footer">
            All themes, always free. ♡
          </p>
        </section>
      )}
    </div>
  );
}

