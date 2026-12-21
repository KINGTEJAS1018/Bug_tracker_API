import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { GetBugsParams, useGetBugsQuery } from '../api/bugsApi';
import {
  useAddProjectMemberMutation,
  useGetProjectQuery,
  useRemoveProjectMemberMutation
} from '../api/projectsApi';
import { useGetUsersQuery } from '../api/usersApi';
import { BugCard } from '../components/BugCard';
import { CreateBugModal } from '../components/CreateBugModal';
import { FilterBar } from '../components/FilterBar';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../hooks/useAuth';
import { useBugFilters } from '../hooks/useBugFilters';
import { useDebounce } from '../hooks/useDebounce';
import { BugFilters, FeedbackMessage } from '../types';
import { getApiErrorMessage } from '../utils/errorHelpers';

const PAGE_LIMIT = 10;

export function ProjectPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const { filters, setFilter, clearFilters } = useBugFilters();
  const [searchInput, setSearchInput] = useState<string>('');
  const debouncedSearch = useDebounce(searchInput, 500);
  const [page, setPage] = useState<number>(1);

  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [isMembersOpen, setIsMembersOpen] = useState<boolean>(false);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const {
    data: project,
    isLoading: isProjectLoading,
    isError: isProjectError,
    error: projectError
  } = useGetProjectQuery(id, { skip: !id });

  const queryParams = useMemo<GetBugsParams>(
    () => ({
      id,
      status: filters.status,
      priority: filters.priority,
      assignee: filters.assignee,
      search: debouncedSearch.trim(),
      page,
      limit: PAGE_LIMIT
    }),
    [id, filters.status, filters.priority, filters.assignee, debouncedSearch, page]
  );

  const {
    data: bugsData,
    isLoading: isBugsLoading,
    isError: isBugsError,
    error: bugsError
  } = useGetBugsQuery(queryParams, { skip: !id });

  const { data: users = [] } = useGetUsersQuery();
  const [addProjectMember, { isLoading: isAddingMember }] = useAddProjectMemberMutation();
  const [removeProjectMember, { isLoading: isRemovingMember }] = useRemoveProjectMemberMutation();

  useEffect(() => {
    setPage(1);
  }, [filters.status, filters.priority, filters.assignee, debouncedSearch]);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const handleFilterChange = useCallback(
    <K extends keyof BugFilters>(key: K, value: BugFilters[K]) => {
      setFilter(key, value);
    },
    [setFilter]
  );

  const handleClearFilters = useCallback(() => {
    clearFilters();
    setSearchInput('');
    setPage(1);
  }, [clearFilters]);

  const availableNonMembers = useMemo(() => {
    const memberIds = new Set(
      (project?.members || []).map((m) => m._id || m.id || '')
    );
    return users.filter((u) => !memberIds.has(u._id || u.id || ''));
  }, [project, users]);

  const handleAddMember = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!selectedUserId || !id) return;
    try {
      await addProjectMember({ id, userId: selectedUserId }).unwrap();
      setSelectedUserId('');
      setFeedback({ type: 'success', text: 'Member added to project.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Failed to add member.')
      });
    }
  };

  const handleRemoveMember = async (userId: string): Promise<void> => {
    if (!id || !userId) return;
    try {
      await removeProjectMember({ id, userId }).unwrap();
      setFeedback({ type: 'success', text: 'Member removed from project.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Failed to remove member.')
      });
    }
  };

  const bugs = bugsData?.bugs || [];
  const pagination = bugsData?.pagination || {
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    pages: 0
  };
  const totalPages = pagination.pages || 1;
  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endItem = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="page-shell">
      <Navbar />
      <main className="page-container">
        <Link to="/dashboard" className="back-link">
          ← Dashboard
        </Link>

        {isProjectLoading && <div className="page-status">Loading...</div>}

        {isProjectError && (
          <div className="feedback-banner error">
            {getApiErrorMessage(projectError, 'Failed to load project.')}
          </div>
        )}

        {!isProjectLoading && !isProjectError && project && (
          <>
            <div className="project-header">
              <div>
                <h1>{project.name}</h1>
                {project.description && <p className="page-subtitle">{project.description}</p>}
              </div>

              <div className="header-actions">
                {isAdmin && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setIsMembersOpen((prev) => !prev)}
                  >
                    Manage Members ({project.members?.length || 0})
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setIsCreateOpen(true)}
                >
                  + Report Bug
                </button>
              </div>
            </div>

            {feedback && (
              <div className={`feedback-banner ${feedback.type}`}>{feedback.text}</div>
            )}

            {isAdmin && isMembersOpen && (
              <section className="panel-card members-panel">
                <h3>Project Members</h3>
                <div className="members-list">
                  {(project.members || []).map((member) => {
                    const memberId = member._id || member.id || '';
                    return (
                      <div key={memberId} className="member-chip">
                        <span>
                          {member.name} ({member.role})
                        </span>
                        <button
                          type="button"
                          className="btn-chip-remove"
                          disabled={isRemovingMember}
                          onClick={() => handleRemoveMember(memberId)}
                          aria-label={`Remove ${member.name}`}
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleAddMember} className="member-add-form">
                  <select
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    aria-label="Select user to add"
                  >
                    <option value="">Select user to add...</option>
                    {availableNonMembers.map((u) => {
                      const uId = u._id || u.id || '';
                      return (
                        <option key={uId} value={uId}>
                          {u.name} ({u.role})
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={!selectedUserId || isAddingMember}
                  >
                    {isAddingMember ? 'Adding...' : 'Add Member'}
                  </button>
                </form>
              </section>
            )}

            <FilterBar
              filters={filters}
              onFilterChange={handleFilterChange}
              searchValue={searchInput}
              onSearchChange={setSearchInput}
              onClear={handleClearFilters}
              users={users}
            />

            {isBugsLoading && <div className="page-status">Loading...</div>}

            {isBugsError && (
              <div className="feedback-banner error">
                {getApiErrorMessage(bugsError, 'Failed to load bugs.')}
              </div>
            )}

            {!isBugsLoading && !isBugsError && bugs.length === 0 && (
              <div className="empty-state">No bugs found</div>
            )}

            {!isBugsLoading && !isBugsError && bugs.length > 0 && (
              <>
                <div className="bug-table">
                  <div className="bug-table-head">
                    <div className="bug-col-title">TITLE</div>
                    <div className="bug-col-status">STATUS</div>
                    <div className="bug-col-priority">PRIORITY</div>
                    <div className="bug-col-assignee">ASSIGNEE</div>
                    <div className="bug-col-date">DATE</div>
                  </div>
                  <div className="bug-table-body">
                    {bugs.map((bug) => (
                      <BugCard key={bug._id} bug={bug} projectId={id} />
                    ))}
                  </div>
                </div>

                <div className="pagination-bar">
                  <span className="pagination-summary">
                    Showing {startItem}–{endItem} of {pagination.total} bugs
                  </span>
                  <div className="pagination-controls">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={pagination.page <= 1}
                      onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    >
                      ← Prev
                    </button>
                    <span className="page-indicator">
                      Page {pagination.page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={pagination.page >= totalPages}
                      onClick={() => setPage((prev) => prev + 1)}
                    >
                      Next →
                    </button>
                  </div>
                </div>
              </>
            )}

            <CreateBugModal
              projectId={id}
              isOpen={isCreateOpen}
              onClose={() => setIsCreateOpen(false)}
              onCreated={(msg) => setFeedback({ type: 'success', text: msg })}
            />
          </>
        )}
      </main>
    </div>
  );
}
