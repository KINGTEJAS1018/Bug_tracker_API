import { BugFilters, BugPriority, BugStatus, User } from '../types';

interface FilterBarProps {
  filters: BugFilters;
  onFilterChange: <K extends keyof BugFilters>(key: K, value: BugFilters[K]) => void;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onClear: () => void;
  users?: User[];
}

export function FilterBar({
  filters,
  onFilterChange,
  searchValue,
  onSearchChange,
  onClear,
  users = []
}: FilterBarProps) {
  const hasActiveFilters =
    Boolean(filters.status) ||
    Boolean(filters.priority) ||
    Boolean(filters.assignee) ||
    Boolean(searchValue.trim());

  return (
    <div className="filter-bar">
      <select
        aria-label="Filter by status"
        className="filter-select"
        value={filters.status}
        onChange={(e) => onFilterChange('status', e.target.value as BugStatus | '')}
      >
        <option value="">Status: All</option>
        <option value="open">open</option>
        <option value="in-progress">in-progress</option>
        <option value="resolved">resolved</option>
        <option value="closed">closed</option>
      </select>

      <select
        aria-label="Filter by priority"
        className="filter-select"
        value={filters.priority}
        onChange={(e) => onFilterChange('priority', e.target.value as BugPriority | '')}
      >
        <option value="">Priority: All</option>
        <option value="low">low</option>
        <option value="medium">medium</option>
        <option value="high">high</option>
        <option value="critical">critical</option>
      </select>

      <select
        aria-label="Filter by assignee"
        className="filter-select"
        value={filters.assignee}
        onChange={(e) => onFilterChange('assignee', e.target.value)}
      >
        <option value="">Assignee: All</option>
        {users.map((member) => {
          const memberId = member._id || member.id || '';
          return (
            <option key={memberId} value={memberId}>
              {member.name}
            </option>
          );
        })}
      </select>

      <input
        type="text"
        aria-label="Search bugs"
        className="filter-search"
        placeholder="Search bugs..."
        value={searchValue}
        onChange={(e) => onSearchChange(e.target.value)}
      />

      {hasActiveFilters && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onClear}>
          Clear
        </button>
      )}
    </div>
  );
}
