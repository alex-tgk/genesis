import { useEffect, useRef } from 'react';
import { Message, AgentRole } from '@genesis/shared';
import {
  User,
  Bot,
  Code,
  Palette,
  CheckCircle,
  Server,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

interface ActivityFeedProps {
  messages: Message[];
}

const roleIcons: Record<AgentRole, React.ElementType> = {
  ProjectManager: User,
  Architect: AlertCircle,
  Backend: Server,
  Frontend: Palette,
  QA: CheckCircle,
  DevOps: Code,
};

const roleColors: Record<AgentRole, string> = {
  ProjectManager: 'text-purple-500',
  Architect: 'text-blue-500',
  Backend: 'text-green-500',
  Frontend: 'text-pink-500',
  QA: 'text-yellow-500',
  DevOps: 'text-orange-500',
};

export default function ActivityFeed({ messages }: ActivityFeedProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getIcon = (message: Message) => {
    if (message.role === 'user') {
      return <User className="w-4 h-4" />;
    }
    if (message.role === 'genesis') {
      return <Sparkles className="w-4 h-4" />;
    }
    if (message.agentRole) {
      const Icon = roleIcons[message.agentRole];
      return <Icon className="w-4 h-4" />;
    }
    return <Bot className="w-4 h-4" />;
  };

  const getColorClass = (message: Message) => {
    if (message.role === 'user') return 'text-primary';
    if (message.role === 'genesis') return 'text-secondary';
    if (message.agentRole) return roleColors[message.agentRole];
    return 'text-base-content/70';
  };

  const getLabel = (message: Message) => {
    if (message.role === 'user') return 'You';
    if (message.role === 'genesis') return 'Genesis';
    if (message.agentRole) return message.agentRole;
    return 'System';
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    // Less than 1 minute
    if (diff < 60000) {
      return 'Just now';
    }

    // Less than 1 hour
    if (diff < 3600000) {
      const minutes = Math.floor(diff / 60000);
      return `${minutes}m ago`;
    }

    // Less than 24 hours
    if (diff < 86400000) {
      const hours = Math.floor(diff / 3600000);
      return `${hours}h ago`;
    }

    // Format as time
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-y-auto space-y-4 p-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-base-content/50">
            <div className="text-center">
              <Bot className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Activity feed will appear here</p>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div key={message.id} className="flex items-start gap-3">
              {/* Icon */}
              <div
                className={`flex-shrink-0 w-8 h-8 rounded-full bg-base-200 flex items-center justify-center ${getColorClass(
                  message
                )}`}
              >
                {getIcon(message)}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold">
                    {getLabel(message)}
                  </span>
                  <span className="text-xs text-base-content/50">
                    {formatTimestamp(message.timestamp)}
                  </span>
                </div>
                <p className="text-sm text-base-content/80 whitespace-pre-wrap break-words">
                  {message.content}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
