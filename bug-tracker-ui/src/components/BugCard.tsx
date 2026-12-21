import { Link } from 'react-router-dom';
import { Bug } from '../types';

interface BugCardProps {
  bug: Bug;
  projectId: string;
}

const formatShortDate = (dateValue?: string): string => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });
};

export function BugCard({ bug, projectId }: BugCardProps) {
  return (
    <Link to={`/projects/${projectId}/bugs/${bug._id}`} className="bug-row">
      <div className="bug-col-title">{bug.title}</div>
      <div className="bug-col-status">
        <span className={`badge status-${bug.status}`}>{bug.status}</span>
      </div>
      <div className="bug-col-priority">
        <span className={`badge priority-${bug.priority}`}>{bug.priority}</span>
      </div>
      <div className="bug-col-assignee">{bug.assignedTo?.name || '—'}</div>
      <div className="bug-col-date">{formatShortDate(bug.createdAt)}</div>
    </Link>
  );
}
