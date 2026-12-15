import { useState } from 'react';
import { PROD_SYSTEM_NODES } from '../../data/billOfLading';

interface Clause1ProductionProps {
  isCleared?: boolean;
  visitedIds?: string[];
  onVisitNode?: (nodeId: string) => void;
  onClear?: () => void;
}

export function Clause1Production({ isCleared, visitedIds, onVisitNode, onClear }: Clause1ProductionProps) {
  const [selected, setSelected] = useState(0);
  const node = PROD_SYSTEM_NODES[selected];

  const selectNode = (index: number) => {
    setSelected(index);
    onVisitNode?.(PROD_SYSTEM_NODES[index].id);
  };

  return (
    <div className="architecture">
      <p className="lead-note">Выберите узел, чтобы увидеть проблему и моё решение.</p>
      <div className="console-split">
        <div className="nodes-stack" role="group" aria-label="Архитектура NewLog">
          {PROD_SYSTEM_NODES.map((item, index) => (
            <button type="button" className="node-btn" key={item.id} aria-pressed={index === selected}
              onClick={() => selectNode(index)}>
              <span className="node-code">{visitedIds?.includes(item.id) ? '✓' : item.code.slice(0, 2)}</span>
              <span>{item.title}<small>{item.subtitle}</small></span>
            </button>
          ))}
        </div>
        <select aria-label="Часть системы" value={selected} onChange={event => selectNode(Number(event.target.value))}>
          {PROD_SYSTEM_NODES.map((item, index) => (
            <option key={item.id} value={index}>{item.code.slice(0, 2)} · {item.title}</option>
          ))}
        </select>
        <div className="console-col">
          <div className="architecture-detail" aria-live="polite">
            <div className="detail-meta">{node.stack}</div>
            <p>{node.purpose}</p>
            <div className="callout callout--warn"><strong>Проблема</strong>{node.incident}</div>
            <div className="callout callout--ok"><strong>Решение</strong>{node.safeguard}</div>
          </div>
          {onClear && (
            <button type="button" className="btn" onClick={onClear} disabled={isCleared}>
              {isCleared ? 'Архитектура проверена' : 'Подтвердить проверку'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
