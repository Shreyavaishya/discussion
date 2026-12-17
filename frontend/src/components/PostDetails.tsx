
import React, {
  useState,
  useEffect,
  useCallback,
} from 'react';
import { apiRequest } from '../utils/api';

interface PostDetailsProps {
  postId: string;
  currentUserId: string;
  onBack: () => void;
}

interface Author {
  _id?: string;
  username?: string;
}

interface Comment {
  _id: string;
  body: string;
  author?: Author | null;
  parentCommentId: string | null;
  depth: number;
  isDeleted: boolean;
}

interface ThreadData {
  post: {
    _id: string;
    title: string;
    body: string;
    author?: Author | null;
  };
  comments: Comment[];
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

function Avatar({
  name,
  small = false,
}: {
  name: string;
  small?: boolean;
}) {
  return (
    <div
      className={`pd-avatar ${small ? 'pd-avatar-small' : ''}`}
      style={{ background: getAvatarColor(name) }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}

export const PostDetails: React.FC<PostDetailsProps> = ({
  postId,
  currentUserId,
  onBack,
}) => {
  const [data, setData] = useState<ThreadData | null>(null);
  const [commentInput, setCommentInput] = useState('');
  const [replyTargetId, setReplyTargetId] =
    useState<string | null>(null);
  const [replyInput, setReplyInput] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');

  const [pendingAction, setPendingAction] =
    useState<string | null>(null);

    const loadPostData = useCallback(
  async (signal?: AbortSignal) => {
    if (signal?.aborted) return;

    setLoadError('');

    try {
      const response: ThreadData = await apiRequest(
        `/forum/posts/${postId}`,
        { signal }
      );

      if (!signal?.aborted) {
        setData(response);
      }
    } catch (err: unknown) {
      if (!signal?.aborted) {
        setLoadError(getErrorMessage(err));
      }
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  },
  [postId]
);

useEffect(() => {
  const controller = new AbortController();

  void Promise.resolve().then(() => {
    if (!controller.signal.aborted) {
      void loadPostData(controller.signal);
    }
  });

  return () => {
    controller.abort();
  };
}, [loadPostData]);

  const handleAddRootComment = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    if (!commentInput.trim() || pendingAction) return;

    setActionError('');
    setPendingAction('comment');

    try {
      await apiRequest('/forum/comments', {
        method: 'POST',
        body: JSON.stringify({
          postId,
          body: commentInput.trim(),
        }),
      });

      setCommentInput('');
      await loadPostData();
    } catch (err: unknown) {
      setActionError(getErrorMessage(err));
    } finally {
      setPendingAction(null);
    }
  };

  const handleAddReply = async (
    e: React.FormEvent,
    parentCommentId: string
  ) => {
    e.preventDefault();

    if (!replyInput.trim() || pendingAction) return;

    setActionError('');
    setPendingAction(`reply-${parentCommentId}`);

    try {
      await apiRequest('/forum/comments', {
        method: 'POST',
        body: JSON.stringify({
          postId,
          body: replyInput.trim(),
          parentCommentId,
        }),
      });

      setReplyInput('');
      setReplyTargetId(null);

      await loadPostData();
    } catch (err: unknown) {
      setActionError(getErrorMessage(err));
    } finally {
      setPendingAction(null);
    }
  };

  const handleDeleteComment = async (
    commentId: string
  ) => {
    if (pendingAction) return;

    const confirmed = window.confirm(
      'Delete this comment? This will remove the associated credits from the original poster.'
    );

    if (!confirmed) return;

    setActionError('');
    setPendingAction(`delete-${commentId}`);

    try {
      await apiRequest(`/forum/comments/${commentId}`, {
        method: 'DELETE',
      });

      if (replyTargetId === commentId) {
        setReplyTargetId(null);
        setReplyInput('');
      }

      await loadPostData();
    } catch (err: unknown) {
      setActionError(getErrorMessage(err));
    } finally {
      setPendingAction(null);
    }
  };

  const renderCommentTree = (
    parentId: string | null = null
  ): React.ReactNode => {
    if (!data) return null;

    const nodes = data.comments.filter(
      (comment) => comment.parentCommentId === parentId
    );

    return nodes.map((comment) => {
      const authorName =
        comment.author?.username || 'Anonymous';

      const isOwner =
        comment.author?._id === currentUserId;

      const isReplying =
        replyTargetId === comment._id;

      const isSubmittingReply =
        pendingAction === `reply-${comment._id}`;

      const isDeleting =
        pendingAction === `delete-${comment._id}`;

      return (
        <div
          key={comment._id}
          className={`pd-comment-node ${
            parentId === null
              ? 'pd-root-comment'
              : 'pd-nested-comment'
          }`}
        >
          <article className="pd-comment-card">
            <div className="pd-comment-meta">
              <div className="pd-comment-meta-left">
                <Avatar name={authorName} small />

                <div className="pd-comment-author-info">
                  <span className="pd-comment-author">
                    {authorName}
                  </span>

                  {isOwner && (
                    <span className="pd-you-tag">
                      You
                    </span>
                  )}
                </div>
              </div>

              {isOwner && !comment.isDeleted && (
                <button
                  type="button"
                  className="pd-delete-btn"
                  disabled={pendingAction !== null}
                  onClick={() =>
                    void handleDeleteComment(comment._id)
                  }
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              )}
            </div>

            <p
              className={`pd-comment-body${
                comment.isDeleted ? ' deleted' : ''
              }`}
            >
              {comment.isDeleted
                ? 'This comment has been deleted.'
                : comment.body}
            </p>

            {!comment.isDeleted && (
              isReplying ? (
                <form
                  className="pd-reply-form"
                  onSubmit={(e) =>
                    void handleAddReply(e, comment._id)
                  }
                >
                  <textarea
                    value={replyInput}
                    onChange={(e) =>
                      setReplyInput(e.target.value)
                    }
                    placeholder={`Reply to ${authorName}...`}
                    aria-label={`Reply to ${authorName}`}
                    className="pd-reply-input"
                    rows={3}
                    autoFocus
                    required
                    disabled={pendingAction !== null}
                  />

                  <div className="pd-reply-actions">
                    <button
                      type="button"
                      className="pd-reply-cancel"
                      disabled={pendingAction !== null}
                      onClick={() => {
                        setReplyTargetId(null);
                        setReplyInput('');
                      }}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="pd-reply-submit"
                      disabled={
                        pendingAction !== null ||
                        !replyInput.trim()
                      }
                    >
                      {isSubmittingReply
                        ? 'Posting...'
                        : 'Post reply'}
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  className="pd-reply-btn"
                  disabled={pendingAction !== null}
                  onClick={() => {
                    setReplyTargetId(comment._id);
                    setReplyInput('');
                  }}
                >
                  <span aria-hidden="true">↳</span>
                  Reply
                </button>
              )
            )}
          </article>

          <div className="pd-comment-children">
            {renderCommentTree(comment._id)}
          </div>
        </div>
      );
    });
  };

  return (
    <main className="pd-page">
      <button
        type="button"
        className="pd-back-link"
        onClick={onBack}
      >
        <span aria-hidden="true">←</span>
        Back to conversations
      </button>

      {isLoading ? (
        <div className="pd-state" role="status">
          <span className="pd-state-icon" aria-hidden="true">
            ✳
          </span>
          <p>Loading conversation...</p>
        </div>
      ) : !data ? (
        <div className="pd-state" role="alert">
          <span className="pd-state-icon" aria-hidden="true">
            !
          </span>

          <p>{loadError || 'Thread not found.'}</p>

          <button
            type="button"
            className="pd-retry-btn"
            onClick={() => {
              setIsLoading(true);
              void loadPostData();
            }}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* Original discussion */}
          <article className="pd-post-card">
            <div className="pd-thread-eyebrow">
              <span aria-hidden="true">✳</span>
              Community thread
            </div>

            <div className="pd-thread-author">
              <Avatar
                name={
                  data.post.author?.username ||
                  'Anonymous'
                }
              />

              <div>
                <div className="pd-thread-author-name">
                  {data.post.author?.username ||
                    'Anonymous'}
                </div>

                <p className="pd-post-author">
                  Started this conversation
                </p>
              </div>
            </div>

            <h1 className="pd-post-title">
              {data.post.title}
            </h1>

            <p className="pd-post-body">
              {data.post.body}
            </p>
          </article>

          {/* Errors */}
          {(actionError || loadError) && (
            <div className="pd-action-error" role="alert">
              <span>{actionError || loadError}</span>

              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => {
                  setActionError('');
                  setLoadError('');
                }}
              >
                ×
              </button>
            </div>
          )}

          {/* Root comment composer */}
          <section className="pd-comment-box">
            <h2 className="pd-comment-box-title">
              Add your thoughts
              <span aria-hidden="true"> ✎</span>
            </h2>

            <p className="pd-composer-description">
              Every conversation starts somewhere.
            </p>

            <form
              onSubmit={handleAddRootComment}
              className="pd-comment-form"
            >
              <textarea
                value={commentInput}
                onChange={(e) =>
                  setCommentInput(e.target.value)
                }
                placeholder="What do you think?"
                aria-label="Write a comment"
                required
                rows={3}
                disabled={pendingAction !== null}
                className="pd-comment-input"
              />

              <div className="pd-comment-actions">
                <span className="pd-kind-note">
                  ♡ Be kind. Stay curious.
                </span>

                <button
                  type="submit"
                  className="pd-comment-submit"
                  disabled={
                    pendingAction !== null ||
                    !commentInput.trim()
                  }
                >
                  {pendingAction === 'comment'
                    ? 'Posting...'
                    : 'Post comment'}

                  <span aria-hidden="true"> ↗</span>
                </button>
              </div>
            </form>
          </section>

          {/* Discussion responses */}
          <section
            className="pd-responses-section"
            aria-labelledby="pd-replies-heading"
          >
            <header className="pd-responses-header">
              <div>
                <div className="pd-thread-eyebrow">
                  Keep the conversation going
                </div>

                <h2
                  id="pd-replies-heading"
                  className="pd-responses-title"
                >
                  The replies
                  <span aria-hidden="true"> ✳</span>
                </h2>
              </div>

              <span className="pd-response-count">
                {data.comments.length}{' '}
                {data.comments.length === 1
                  ? 'response'
                  : 'responses'}
              </span>
            </header>

            <div className="pd-responses-panel">
              {data.comments.length === 0 ? (
                <div className="pd-empty">
                  <span
                    className="pd-state-icon"
                    aria-hidden="true"
                  >
                    ♡
                  </span>

                  <h3>It's a little quiet here.</h3>
                  <p>Be the first to join the conversation.</p>
                </div>
              ) : (
                renderCommentTree(null)
              )}
            </div>
          </section>

          <footer className="pd-footer">
            Good conversations make the internet better. ♡
          </footer>
        </>
      )}
    </main>
  );
};
