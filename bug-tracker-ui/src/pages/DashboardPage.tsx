import { Link } from 'react-router-dom';
import { useGetProjectsQuery } from '../api/projectsApi';
import { Navbar } from '../components/Navbar';
import { getApiErrorMessage } from '../utils/errorHelpers';

export function DashboardPage() {
  const { data: projects = [], isLoading, isError, error } = useGetProjectsQuery();

  return (
    <div className="page-shell">
      <Navbar />
      <main className="page-container">
        <div className="page-heading">
          <h1>My Projects</h1>
          <p className="page-subtitle">Click any project card to view its bugs →</p>
        </div>

        {isLoading && <div className="page-status">Loading...</div>}

        {isError && (
          <div className="feedback-banner error">
            {getApiErrorMessage(error, 'Failed to load projects.')}
          </div>
        )}

        {!isLoading && !isError && projects.length === 0 && (
          <div className="empty-state">You are not a member of any projects yet</div>
        )}

        {!isLoading && !isError && projects.length > 0 && (
          <div className="projects-grid">
            {projects.map((project) => (
              <Link
                key={project._id}
                to={`/projects/${project._id}`}
                className="project-card"
              >
                <h2 className="project-card-title">{project.name}</h2>
                <p className="project-card-desc">
                  {project.description || 'No description provided'}
                </p>
                <div className="project-card-stats">
                  <span className="stat-badge stat-open">
                    {project.openBugsCount ?? 0} open
                  </span>
                  <span className="stat-badge stat-total">
                    {project.totalBugsCount ?? 0} total
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
