import { FormEvent, useEffect, useState } from 'react';
import { UpdateBugRequest, useUpdateBugMutation } from '../api/bugsApi';
import { useAuth } from '../hooks/useAuth';
import { Bug, BugPriority, BugStatus, FeedbackMessage } from '../types';
import { getApiErrorMessage } from '../utils/errorHelpers';

interface EditBugModalProps {
  projectId: string;
  bug: Bug | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated?: (message: string) => void;
}

interface FormErrors {
  title?: string;
  priority?: string;
}

export function EditBugModal({ projectId, bug, isOpen, onClose, onUpdated }: EditBugModalProps) {
  const { user } = useAuth();
  const role = user?.role;
  const canEditStatus = role === 'developer' || role === 'admin';
  const canEditContent = role === 'admin' || role === 'reporter';

  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [priority, setPriority] = useState<BugPriority>('medium');
  const [status, setStatus] = useState<BugStatus>('open');
  const [errors, setErrors] = useState<FormErrors>({});
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const [updateBug, { isLoading }] = useUpdateBugMutation();

  useEffect(() => {
    if (bug && isOpen) {
      setTitle(bug.title || '');
      setDescription(bug.description || '');
      setPriority(bug.priority || 'medium');
      setStatus(bug.status || 'open');
      setErrors({});
      setFeedback(null);
    }
  }, [bug, isOpen]);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [feedback]);

  if (!isOpen || !bug) return null;

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (canEditContent) {
      if (!title.trim()) {
        nextErrors.title = 'Title is required';
      } else if (title.trim().length < 5) {
        nextErrors.title = 'Title must be at least 5 characters';
      }
      if (!['low', 'medium', 'high', 'critical'].includes(priority)) {
        nextErrors.priority = 'Priority is required';
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setFeedback(null);

    if (!validate()) return;

    try {
      const payload: UpdateBugRequest = { id: projectId, bugId: bug._id };
      if (role === 'developer') {
        payload.status = status;
      } else if (role === 'reporter') {
        payload.title = title.trim();
        payload.description = description.trim();
        payload.priority = priority;
      } else if (role === 'admin') {
        payload.title = title.trim();
        payload.description = description.trim();
        payload.priority = priority;
        payload.status = status;
      }

      await updateBug(payload).unwrap();
      setFeedback({ type: 'success', text: 'Bug updated successfully!' });
      if (onUpdated) {
        onUpdated('Bug updated successfully!');
      }
      onClose();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Failed to update bug.')
      });
    }
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="edit-bug-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="edit-bug-title">Edit Bug</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close modal">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-group">
            <label htmlFor="edit-bug-title-input">TITLE</label>
            <input
              id="edit-bug-title-input"
              type="text"
              value={title}
              disabled={!canEditContent}
              onChange={(e) => setTitle(e.target.value)}
            />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="edit-bug-desc-input">DESCRIPTION</label>
            <textarea
              id="edit-bug-desc-input"
              rows={4}
              value={description}
              disabled={!canEditContent}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-row-two">
            <div className="form-group">
              <label htmlFor="edit-bug-priority">PRIORITY</label>
              <select
                id="edit-bug-priority"
                value={priority}
                disabled={!canEditContent}
                onChange={(e) => setPriority(e.target.value as BugPriority)}
              >
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
                <option value="critical">critical</option>
              </select>
              {errors.priority && <span className="field-error">{errors.priority}</span>}
            </div>

            {canEditStatus && (
              <div className="form-group">
                <label htmlFor="edit-bug-status">STATUS</label>
                <select
                  id="edit-bug-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as BugStatus)}
                >
                  <option value="open">open</option>
                  <option value="in-progress">in-progress</option>
                  <option value="resolved">resolved</option>
                  <option value="closed">closed</option>
                </select>
              </div>
            )}
          </div>

          {feedback && (
            <div className={`feedback-banner ${feedback.type}`}>{feedback.text}</div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
