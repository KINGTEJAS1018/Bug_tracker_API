import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  useDeleteBugMutation,
  useGetBugQuery,
  useUpdateBugMutation
} from '../api/bugsApi';
import {
  useCreateCommentMutation,
  useDeleteCommentMutation,
  useGetCommentsQuery
} from '../api/commentsApi';
import { useGetProjectQuery } from '../api/projectsApi';
import { useGetUsersQuery } from '../api/usersApi';
import { EditBugModal } from '../components/EditBugModal';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../hooks/useAuth';
import { FeedbackMessage } from '../types';
import { getApiErrorMessage } from '../utils/errorHelpers';

const formatFullDate = (dateValue?: string): string => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const formatDateTime = (dateValue?: string): string => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
};

export function BugDetailPage() {
  const { id = '', bugId = '' } = useParams<{ id: string; bugId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);
  const [commentText, setCommentText] = useState<string>('');
  const [commentError, setCommentError] = useState<string>('');
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const { data: project } = useGetProjectQuery(id, { skip: !id });
  const { data: bug, isLoading, isError, error } = useGetBugQuery(
    { id, bugId },
    { skip: !id || !bugId }
  );
  const { data: users = [] } = useGetUsersQuery();
  const { data: comments = [], isLoading: isCommentsLoading } = useGetCommentsQuery(bugId, {
    skip: !bugId
  });

  const [updateBug, { isLoading: isAssigning }] = useUpdateBugMutation();
  const [deleteBug, { isLoading: isDeleting }] = useDeleteBugMutation();
  const [createComment, { isLoading: isPostingComment }] = useCreateCommentMutation();
  const [deleteComment] = useDeleteCommentMutation();

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const developers = useMemo(
    () => users.filter((u) => u.role === 'developer'),
    [users]
  );

  const currentUserId = user?.id || user?._id;
  const isAdmin = user?.role === 'admin';
  const isDeveloper = user?.role === 'developer';
  const isOwnReporter =
    user?.role === 'reporter' && bug?.reportedBy?._id === currentUserId;
  const canEditBug = isAdmin || isDeveloper || isOwnReporter;

  const handleAssignChange = async (e: ChangeEvent<HTMLSelectElement>): Promise<void> => {
    const assigneeId = e.target.value || null;
    try {
      await updateBug({ id, bugId, assignedTo: assigneeId }).unwrap();
      setFeedback({ type: 'success', text: 'Bug assignment updated.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Failed to assign bug.')
      });
    }
  };

  const handleDeleteBug = async (): Promise<void> => {
    try {
      await deleteBug({ id, bugId }).unwrap();
      navigate(`/projects/${id}`, { replace: true });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Failed to delete bug.')
      });
    }
  };

  const handleCommentSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setCommentError('');

    if (!commentText.trim()) {
      setCommentError('Comment cannot be empty');
      return;
    }

    try {
      await createComment({ bugId, content: commentText.trim() }).unwrap();
      setCommentText('');
      setFeedback({ type: 'success', text: 'Comment posted.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Failed to post comment.')
      });
    }
  };

  const handleDeleteComment = async (commentId: string): Promise<void> => {
    try {
      await deleteComment({ bugId, commentId }).unwrap();
      setFeedback({ type: 'success', text: 'Comment deleted.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Failed to delete comment.')
      });
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <main className="page-container">
        <Link to={`/projects/${id}`} className="back-link">
          ← Back to {project?.name || 'Project'}
        </Link>

        {isLoading && <div className="page-status">Loading...</div>}

        {isError && (
          <div className="feedback-banner error">
            {getApiErrorMessage(error, 'Failed to load bug details.')}
          </div>
        )}

        {!isLoading && !isError && bug && (
          <>
            <div className="bug-detail-header">
              <h1>{bug.title}</h1>
              <div className="header-actions">
                {canEditBug && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setIsEditOpen(true)}
                  >
                    Edit Bug
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={isDeleting}
                    onClick={handleDeleteBug}
                  >
                    {isDeleting ? 'Deleting...' : 'Delete Bug'}
                  </button>
                )}
              </div>
            </div>

            {feedback && (
              <div className={`feedback-banner ${feedback.type}`}>{feedback.text}</div>
            )}

            <div className="bug-detail-grid">
              <div className="bug-detail-main">
                <section className="panel-card">
                  <h2 className="panel-label">DESCRIPTION</h2>
                  <p className="bug-description-text">
                    {bug.description || 'No description provided.'}
                  </p>
                </section>

                <section className="panel-card comments-section">
                  <div className="comments-header">
                    <h2>Comments</h2>
                  </div>

                  {isCommentsLoading && <div className="page-status">Loading...</div>}

                  {!isCommentsLoading && comments.length === 0 && (
                    <div className="empty-state compact">No comments yet</div>
                  )}

                  {!isCommentsLoading && comments.length > 0 && (
                    <div className="comments-list">
                      {comments.map((comment) => {
                        const canDeleteThisComment =
                          isAdmin || comment.author?._id === currentUserId;
                        return (
                          <div key={comment._id} className="comment-card">
                            <div className="comment-meta">
                              <strong>{comment.author?.name || 'Unknown'}</strong>
                              <div className="comment-meta-right">
                                <span>{formatDateTime(comment.createdAt)}</span>
                                {canDeleteThisComment && (
                                  <button
                                    type="button"
                                    className="btn-link-danger"
                                    onClick={() => handleDeleteComment(comment._id)}
                                  >
                                    Delete
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="comment-body">{comment.content}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <form onSubmit={handleCommentSubmit} noValidate className="comment-form">
                    <textarea
                      rows={3}
                      placeholder="Add a comment..."
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                    />
                    {commentError && <span className="field-error">{commentError}</span>}
                    <div className="comment-form-actions">
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={isPostingComment}
                      >
                        {isPostingComment ? 'Posting...' : 'Post Comment'}
                      </button>
                    </div>
                  </form>
                </section>
              </div>

              <aside className="panel-card details-sidebar">
                <h2 className="panel-label">DETAILS</h2>
                <dl className="details-list">
                  <div className="detail-item">
                    <dt>Status</dt>
                    <dd>
                      <span className={`badge status-${bug.status}`}>{bug.status}</span>
                    </dd>
                  </div>
                  <div className="detail-item">
                    <dt>Priority</dt>
                    <dd>
                      <span className={`badge priority-${bug.priority}`}>{bug.priority}</span>
                    </dd>
                  </div>
                  <div className="detail-item">
                    <dt>Reporter</dt>
                    <dd>{bug.reportedBy?.name || '—'}</dd>
                  </div>
                  <div className="detail-item">
                    <dt>Assignee</dt>
                    <dd>
                      {isAdmin ? (
                        <select
                          aria-label="Assign Bug"
                          className="inline-select"
                          value={bug.assignedTo?._id || ''}
                          disabled={isAssigning}
                          onChange={handleAssignChange}
                        >
                          <option value="">Unassigned</option>
                          {developers.map((dev) => {
                            const devId = dev._id || dev.id || '';
                            return (
                              <option key={devId} value={devId}>
                                {dev.name}
                              </option>
                            );
                          })}
                        </select>
                      ) : (
                        bug.assignedTo?.name || 'Unassigned'
                      )}
                    </dd>
                  </div>
                  <div className="detail-item">
                    <dt>Tags</dt>
                    <dd className="tags-inline">
                      {bug.tags && bug.tags.length > 0
                        ? bug.tags.map((tag) => (
                            <span key={tag._id} className="tag-badge">
                              {tag.name}
                            </span>
                          ))
                        : '—'}
                    </dd>
                  </div>
                  <div className="detail-item">
                    <dt>Created</dt>
                    <dd>{formatFullDate(bug.createdAt)}</dd>
                  </div>
                  <div className="detail-item">
                    <dt>Updated</dt>
                    <dd>{formatFullDate(bug.updatedAt)}</dd>
                  </div>
                </dl>
              </aside>
            </div>

            <EditBugModal
              projectId={id}
              bug={bug}
              isOpen={isEditOpen}
              onClose={() => setIsEditOpen(false)}
              onUpdated={(msg) => setFeedback({ type: 'success', text: msg })}
            />
          </>
        )}
      </main>
    </div>
  );
}
