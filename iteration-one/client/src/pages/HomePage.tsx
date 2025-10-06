import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectsApi } from '../services/api';
import { Sparkles, ArrowRight, List } from 'lucide-react';

export default function HomePage() {
  const [prompt, setPrompt] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleCreate = async () => {
    if (!prompt.trim()) {
      setError('Please describe your project idea');
      return;
    }

    setError('');
    setIsCreating(true);

    try {
      const project = await projectsApi.create(prompt);
      navigate(`/project/${project.id}`);
    } catch (err) {
      setError('Failed to create project. Please try again.');
      console.error(err);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-100 flex flex-col">
      {/* Header */}
      <header className="navbar bg-base-200 border-b border-base-300 px-6">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            <span className="text-xl font-bold">Genesis</span>
          </div>
        </div>
        <div className="flex-none">
          <button
            onClick={() => navigate('/projects')}
            className="btn btn-ghost btn-sm gap-2"
          >
            <List className="w-4 h-4" />
            My Projects
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-4xl w-full">
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold mb-4">
              Build Your Application with AI
            </h1>
            <p className="text-lg text-base-content/70">
              Describe your idea, and Genesis will architect, code, and test a
              complete application following professional development standards.
            </p>
          </div>

          {/* Input Section */}
          <div className="card bg-base-200 shadow-lg border border-base-300">
            <div className="card-body">
              <h2 className="card-title text-xl mb-4">
                What would you like to build?
              </h2>

              <textarea
                className="textarea textarea-bordered h-32 text-base"
                placeholder="E.g., A task management app with user authentication, real-time updates, and a clean dashboard..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={isCreating}
              />

              {error && (
                <div className="alert alert-error mt-4">
                  <span>{error}</span>
                </div>
              )}

              <div className="card-actions justify-end mt-4">
                <button
                  onClick={handleCreate}
                  className="btn btn-primary gap-2"
                  disabled={isCreating || !prompt.trim()}
                >
                  {isCreating ? (
                    <>
                      <span className="loading loading-spinner loading-sm"></span>
                      Creating Project...
                    </>
                  ) : (
                    <>
                      Create Project
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
            <div className="text-center">
              <div className="text-primary text-2xl font-bold mb-2">
                SPARC Methodology
              </div>
              <p className="text-sm text-base-content/70">
                Structured approach: Specification, Pseudocode, Architecture,
                Refinement, Completion
              </p>
            </div>
            <div className="text-center">
              <div className="text-primary text-2xl font-bold mb-2">
                AI Agent Team
              </div>
              <p className="text-sm text-base-content/70">
                Specialized agents for architecture, backend, frontend, QA, and
                DevOps
              </p>
            </div>
            <div className="text-center">
              <div className="text-primary text-2xl font-bold mb-2">
                Production Ready
              </div>
              <p className="text-sm text-base-content/70">
                Full testing, documentation, and deployment scripts included
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="footer footer-center p-4 bg-base-200 text-base-content border-t border-base-300">
        <div>
          <p className="text-sm">
            Genesis AI Software Architect - Building the future of software
            development
          </p>
        </div>
      </footer>
    </div>
  );
}
