import { useState } from 'react';
import { API_PROTOCOL_STEPS } from '../../data/billOfLading';

interface Clause4ProtocolProps {
  isCleared: boolean;
  onClear: () => void;
}

export function Clause4Protocol({ isCleared, onClear }: Clause4ProtocolProps) {
  const [activeStep, setActiveStep] = useState<number>(1);
  const current = API_PROTOCOL_STEPS.find((s) => s.step === activeStep) ?? API_PROTOCOL_STEPS[0];

  return (
    <div className="clause-body">
      <p className="lead-note">
        <strong>Позиция:</strong> в агентстве постоянно появляются новые CMS, CRM и внешние API.
        Вместо того чтобы «угадывать» интеграцию по памяти модели, я захожу в любой незнакомый стек
        по жёсткому 4-шаговому протоколу:
      </p>

      <div className="nodes-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
        {API_PROTOCOL_STEPS.map((item) => {
          const isCurrent = item.step === current.step;
          return (
            <button
              key={item.step}
              type="button"
              className={`node-btn ${isCurrent ? 'node-btn--active' : ''}`}
              onClick={() => setActiveStep(item.step)}
            >
              <span className="node-code">{item.code}</span>
              <span className="node-title">{item.title}</span>
            </button>
          );
        })}
      </div>

      <div className="detail-panel">
        <div className="detail-meta">
          {current.code} · {current.title}
        </div>
        <p className="lead-note">{current.summary}</p>
        <div className="callout callout--ok">
          <strong>Артефакт шага:</strong> {current.deliverable}
        </div>
        {current.snippet && (
          <div className="code-window">
            <div className="code-text">{current.snippet}</div>
          </div>
        )}
      </div>

      <div className="btn-row">
        <button type="button" className="btn" onClick={onClear} disabled={isCleared}>
          {isCleared
            ? 'Оговорка №4 снята'
            : 'Протокол входа в стек проверен — снять оговорку №4'}
        </button>
      </div>
    </div>
  );
}
