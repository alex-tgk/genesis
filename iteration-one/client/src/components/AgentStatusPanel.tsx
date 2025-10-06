import { Agent, AgentRole } from '@genesis/shared';
import {
  User,
  Code,
  Palette,
  CheckCircle,
  Server,
  AlertCircle,
  Loader2,
} from 'lucide-react';

interface AgentStatusPanelProps {
  agents: Agent[];
}

const roleIcons: Record<AgentRole, React.ElementType> = {
  ProjectManager: User,
  Architect: AlertCircle,
  Backend: Server,
  Frontend: Palette,
  QA: CheckCircle,
  DevOps: Code,
};

const statusColors = {
  idle: 'text-base-content/50',
  working: 'text-primary',
  blocked: 'text-warning',
  completed: 'text-success',
};

const statusBadges = {
  idle: 'badge-ghost',
  working: 'badge-primary',
  blocked: 'badge-warning',
  completed: 'badge-success',
};

export default function AgentStatusPanel({ agents }: AgentStatusPanelProps) {
  return (
    <div className="space-y-3">
      {agents.map((agent) => {
        const Icon = roleIcons[agent.role];
        const statusColor = statusColors[agent.status];
        const statusBadge = statusBadges[agent.status];

        return (
          <div
            key={agent.id}
            className="card bg-base-200 border border-base-300 shadow-sm"
          >
            <div className="card-body p-4">
              <div className="flex items-start justify-between gap-3">
                {/* Agent Info */}
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className={`mt-1 ${statusColor}`}>
                    {agent.status === 'working' ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-sm">{agent.role}</h3>
                      <span className={`badge badge-sm ${statusBadge}`}>
                        {agent.status}
                      </span>
                    </div>

                    {/* Current Task */}
                    {agent.currentTask && (
                      <p className="text-xs text-base-content/70 mb-2">
                        {agent.currentTask}
                      </p>
                    )}

                    {/* Completed Tasks Count */}
                    {agent.completedTasks.length > 0 && (
                      <div className="text-xs text-success">
                        <span className="font-medium">
                          {agent.completedTasks.length}
                        </span>{' '}
                        tasks completed
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Completed Tasks Accordion */}
              {agent.completedTasks.length > 0 && (
                <div className="collapse collapse-arrow bg-base-100 mt-2">
                  <input type="checkbox" className="min-h-0" />
                  <div className="collapse-title min-h-0 py-2 px-3 text-xs font-medium">
                    View completed tasks
                  </div>
                  <div className="collapse-content px-3">
                    <ul className="space-y-1">
                      {agent.completedTasks.map((task, index) => (
                        <li
                          key={index}
                          className="text-xs text-base-content/70 flex items-start gap-2"
                        >
                          <CheckCircle className="w-3 h-3 mt-0.5 text-success flex-shrink-0" />
                          <span>{task}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
