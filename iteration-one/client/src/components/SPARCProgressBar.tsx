import { SPARCPhase } from '@genesis/shared';
import { Check } from 'lucide-react';

interface SPARCProgressBarProps {
  currentPhase: SPARCPhase;
}

const phases: { key: SPARCPhase; label: string }[] = [
  { key: 'specification', label: 'Specification' },
  { key: 'pseudocode', label: 'Pseudocode' },
  { key: 'architecture', label: 'Architecture' },
  { key: 'refinement', label: 'Refinement' },
  { key: 'completion', label: 'Completion' },
];

export default function SPARCProgressBar({ currentPhase }: SPARCProgressBarProps) {
  const currentIndex = phases.findIndex((p) => p.key === currentPhase);

  const getPhaseStatus = (index: number) => {
    if (index < currentIndex) return 'completed';
    if (index === currentIndex) return 'active';
    return 'pending';
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        {phases.map((phase, index) => {
          const status = getPhaseStatus(index);
          const isLast = index === phases.length - 1;

          return (
            <div key={phase.key} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                {/* Step Circle */}
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                    status === 'completed'
                      ? 'bg-success border-success text-success-content'
                      : status === 'active'
                      ? 'bg-primary border-primary text-primary-content'
                      : 'bg-base-200 border-base-300 text-base-content/50'
                  }`}
                >
                  {status === 'completed' ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <span className="text-sm font-semibold">{index + 1}</span>
                  )}
                </div>

                {/* Phase Label */}
                <div
                  className={`mt-2 text-xs font-medium text-center ${
                    status === 'active'
                      ? 'text-primary'
                      : status === 'completed'
                      ? 'text-success'
                      : 'text-base-content/50'
                  }`}
                >
                  {phase.label}
                </div>
              </div>

              {/* Connecting Line */}
              {!isLast && (
                <div
                  className={`h-0.5 flex-1 mx-2 transition-all ${
                    index < currentIndex ? 'bg-success' : 'bg-base-300'
                  }`}
                  style={{ marginTop: '-2.5rem' }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
