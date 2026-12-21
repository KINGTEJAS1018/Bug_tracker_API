import { FormEvent, useEffect, useState } from 'react';
import { useCreateBugMutation } from '../api/bugsApi';
import { useGetTagsQuery } from '../api/tagsApi';
import { BugPriority, FeedbackMessage } from '../types';
import { getApiErrorMessage } from '../utils/errorHelpers';

interface CreateBugModalProps {
  projectId: string;
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (message: string) => void;
}

interface FormErrors {
  title?: string;
  description?: string;
  priority?: string;
}

const VALID_PRIORITIES: BugPriority[] = ['low', 'medium', 'high', 'critical'];

export function CreateBugModal({ projectId, isOpen, onClose, onCreated }: CreateBugModalProps) {
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [priority, setPriority] = useState<BugPriority | ''>('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const { data: tags = [] } = useGetTagsQuery(undefined, { skip: !isOpen });
  const [createBug, { isLoading }] = useCreateBugMutation();

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [feedback]);

  if (!isOpen) return null;

  const toggleTag = (tagId: string): void => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (!title.trim()) {
      nextErrors.title = 'Title is required';
    } else if (title.trim().length < 5) {
      nextErrors.title = 'Title must be at least 5 characters';
    }
    if (!description.trim()) {
      nextErrors.description = 'Description is required';
    }
    if (!priority || !VALID_PRIORITIES.includes(priority)) {
      nextErrors.priority = 'Priority is required';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setFeedback(null);

    if (!validate() || !priority) return;

    try {
      await createBug({
        id: projectId,
        title: title.trim(),
        description: description.trim(),
        priority,
        ...(selectedTags.length > 0 ? { tags: selectedTags } : {})
      }).unwrap();

      setTitle('');
      setDescription('');
      setPriority('');
      setSelectedTags([]);
      setErrors({});
      setFeedback({ type: 'success', text: 'Bug created successfully!' });
      if (onCreated) {
        onCreated('Bug created successfully!');
      }
      onClose();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Failed to create bug. Please try again.')
      });
    }
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="create-bug-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="create-bug-title">Report New Bug</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close modal">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-group">
            <label htmlFor="bug-title">TITLE</label>
            <input
              id="bug-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Brief summary of the bug"
            />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="bug-description">DESCRIPTION</label>
            <textarea
              id="bug-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Steps to reproduce, expected vs actual behavior..."
            />
            {errors.description && <span className="field-error">{errors.description}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="bug-priority">PRIORITY</label>
            <select
              id="bug-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as BugPriority | '')}
            >
              <option value="">Select priority</option>
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
              <option value="critical">critical</option>
            </select>
            {errors.priority && <span className="field-error">{errors.priority}</span>}
          </div>

          {tags.length > 0 && (
            <div className="form-group">
              <label>TAGS (OPTIONAL)</label>
              <div className="tags-picker">
                {tags.map((tag) => {
                  const selected = selectedTags.includes(tag._id);
                  return (
                    <button
                      key={tag._id}
                      type="button"
                      className={selected ? 'tag-option selected' : 'tag-option'}
                      onClick={() => toggleTag(tag._id)}
                    >
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {feedback && (
            <div className={`feedback-banner ${feedback.type}`}>{feedback.text}</div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isLoading}>
              {isLoading ? 'Creating...' : 'Create Bug'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
