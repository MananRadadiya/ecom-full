import { Check } from 'lucide-react';

/**
 * Vertical status timeline showing order progression.
 * Each step has a dot (completed/current/upcoming), label, and optional timestamp.
 *
 * @param {Array<{key: string, label: string, date?: string}>} steps - All steps in order
 * @param {string} currentStep - Key of the currently active step
 */
export default function StatusTimeline({ steps = [], currentStep }) {
  const currentIdx = steps.findIndex(s => s.key === currentStep);

  return (
    <div className="timeline">
      {steps.map((step, i) => {
        let isCompleted = false;
        if (currentStep === 'cancelled') {
          // If cancelled, only mark steps as completed if they actually occurred (have a date)
          isCompleted = !!step.date && step.key !== 'cancelled';
        } else {
          isCompleted = i < currentIdx;
        }
        
        const isCurrent = step.key === currentStep;
        const isLast = i === steps.length - 1;

        let dotClass = 'upcoming';
        if (isCompleted) dotClass = 'completed';
        else if (isCurrent) dotClass = currentStep === 'cancelled' ? 'cancelled current' : 'current';

        return (
          <div key={step.key} className="timeline-step">
            {/* Connector line */}
            {!isLast && (
              <div className={`timeline-connector ${isCompleted ? 'completed' : ''}`} />
            )}

            {/* Dot */}
            <div className={`timeline-dot ${dotClass}`}>
              {isCompleted ? <Check size={14} strokeWidth={3} /> : (i + 1)}
            </div>

            {/* Content */}
            <div className="flex-1 pb-4">
              <p className={`text-sm font-semibold ${isCurrent ? 'text-ink' : isCompleted ? 'text-ink-2' : 'text-muted'}`}>
                {step.label}
              </p>
              {step.date && (
                <p className="text-xs text-muted mt-0.5">
                  {new Date(step.date).toLocaleString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric',
                    hour: '2-digit', minute: '2-digit',
                  })}
                </p>
              )}
              {step.description && (
                <p className="text-xs text-muted mt-0.5">{step.description}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
