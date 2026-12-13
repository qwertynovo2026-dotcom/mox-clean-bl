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
          <strong>Позиция:</strong> незнакомый API или CMS осваиваются не «по памяти LLM», а по
          жёсткому 4-шаговому протоколу:
        </p>

        <div className="nodes-stack">
          {API_PROTOCOL_STEPS.map((item) => {
            const isCurrent = item.step === current.step;
            const isVisited = visitedSteps.includes(item.step);
            return (
              <button
                key={item.step}
                type="button"
                className={`node-btn ${isCurrent ? 'node-btn--active' : ''} ${isVisited ? 'node-btn--visited' : ''}`}
                onClick={() => handleSelectStep(item.step)}
              >
                <span className="node-code">{item.code}</span>
                <span className="node-title">{item.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="console-col console-col--right">
        <div className="detail-panel console-panel">
          <div className="detail-meta">
            {current.code} · {current.title} · шагов: {visitedSteps.length}/{API_PROTOCOL_STEPS.length}
          </div>
          <p className="lead-note">{current.summary}</p>
          <div className="callout callout--ok">
            <strong>Артефакт:</strong> {current.deliverable}
          </div>
          {current.snippet && (
            <div className="code-window" style={{ padding: '8px 10px', fontSize: '11.5px' }}>
              <div className="code-text">{current.snippet}</div>
            </div>
          )}
        </div>

        <div className="btn-row console-action-row">
          <button type="button" className="btn" onClick={onClear} disabled={isCleared}>
            {isCleared
              ? 'Отсек 04 подтверждён · СООТВЕТСТВУЕТ'
              : 'Подтвердить протокол и закрыть отсек 04'}
          </button>
        </div>
      </div>
    </div>
  );
}
