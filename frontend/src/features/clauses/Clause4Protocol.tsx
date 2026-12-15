import { useState } from 'react';
import { API_PROTOCOL_STEPS } from '../../data/billOfLading';

interface Clause4ProtocolProps {
  isCleared: boolean;
  visitedSteps: number[];
  onVisitStep: (step: number) => void;
  onClear: () => void;
}

export function Clause4Protocol({
  isCleared,
  visitedSteps,
  onVisitStep,
  onClear,
}: Clause4ProtocolProps) {
  const [activeStep, setActiveStep] = useState<number>(1);
  const current = API_PROTOCOL_STEPS.find((s) => s.step === activeStep) ?? API_PROTOCOL_STEPS[0];

  const handleSelectStep = (step: number) => {
    setActiveStep(step);
    onVisitStep(step);
  };

  return (
    <div className="console-split">
      <div className="console-col console-col--left">
        <p className="lead-note console-intro-note">
          Выберите шаг, чтобы увидеть пример из моей работы.
        </p>

        <div className="nodes-stack">
          {API_PROTOCOL_STEPS.map((item) => {
            const isCurrent = item.step === current.step;
            const isVisited = visitedSteps.includes(item.step);
            return (
              <button
                key={item.step}
                aria-pressed={isCurrent}
                type="button"
                className="node-btn"
                onClick={() => handleSelectStep(item.step)}
              >
                <span className="node-code">{isVisited ? '✓' : item.step}</span>
                <span className="node-title">{item.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="console-col console-col--right">
        <div className="detail-panel console-panel">
          <div className="detail-meta">
            Шаг {current.step} · {current.title}
          </div>
          <p className="lead-note">{current.summary}</p>
          <div className="callout callout--ok">
            <strong>Результат.</strong> {current.deliverable}
          </div>
          {current.snippet && (
            <div className="code-window" style={{ padding: '8px 10px', fontSize: '13px' }}>
              <div className="code-text">{current.snippet}</div>
            </div>
          )}
        </div>

        <div className="btn-row console-action-row">
          <button type="button" className="btn" onClick={onClear} disabled={isCleared}>
            {isCleared
              ? 'Проверка завершена'
              : 'Подтвердить проверку'}
          </button>
        </div>
      </div>
    </div>
  );
}
