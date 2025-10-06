import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectsApi } from '../services/api';
import { Project } from '@genesis/shared';
import { Sparkles, ArrowLeft, Trash2, ExternalLink } from 'lucide-react';

export default function ProjectListPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const data = await projectsApi.getAll();
      setProjects(data);
    } catch (error) {
      console.error('Failed to load projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this project?')) return;

    try {
      await projectsApi.delete(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  };

  const getStatusBadge = (status: Project['status']) => {
    const badges = {
      initializing: 'badge-info',
      in_progress: 'badge-warning',
      completed: 'badge-success',
      failed: 'badge-error',
    };
    return badges[status] || 'badge-ghost';
  };

  return (
    <div className="min-h-screen bg-base-100">
      <header className="navbar bg-base-200 border-b border-base-300 px-6">
        <div className="flex-1">
          <button
            onClick={() => navigate('/')}
            className="btn btn-ghost btn-sm gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        </div>
        <div className="flex-none">
          <div className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            <span className="text-xl font-bold">Genesis</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12">
        <h1 className="text-4xl font-bold mb-8">My Projects</h1>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-lg text-base-content/70 mb-4">
              No projects yet. Create your first project to get started!
            </p>
            <button
              onClick={() => navigate('/')}
              className="btn btn-primary"
            >
              Create Project
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {projects.map((project) => (
              <div
                key={project.id}
                className="card bg-base-200 shadow-sm border border-base-300 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => navigate(`/project/${project.id}`)}
              >
                <div className="card-body">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h2 className="card-title">{project.name}</h2>
                      <p className="text-sm text-base-content/70 mt-2">
                        {project.description.slice(0, 150)}
                        {project.description.length > 150 ? '...' : ''}
                      </p>
                      <div className="flex gap-2 mt-4">
                        <span className={`badge ${getStatusBadge(project.status)}`}>
                          {project.status}
                        </span>
                        <span className="badge badge-outline">
                          {project.currentPhase}
                        </span>
                        <span className="badge badge-ghost">
                          {project.files.length} files
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/project/${project.id}`);
                        }}
                        className="btn btn-sm btn-ghost"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => handleDelete(project.id, e)}
                        className="btn btn-sm btn-ghost text-error"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
