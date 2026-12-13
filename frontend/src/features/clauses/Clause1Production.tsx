import { useState } from 'react';
import { StampBadge } from '../../components/StampBadge';
import { PROD_SYSTEM_NODES } from '../../data/billOfLading';

interface Clause1ProductionProps {
  isCleared: boolean;
  visitedIds: string[];
  onVisitNode: (nodeId: string) => void;
  onClear: () => void;
}

export function Clause1Production({
  isCleared,
  visitedIds,
  onVisitNode,
  onClear,
}: Clause1ProductionProps) {
  const [selectedId, setSelectedId] = useState<string>(PROD_SYSTEM_NODES[0].id);

  const activeNode =
    PROD_SYSTEM_NODES.find((n) => n.id === selectedId) ?? PROD_SYSTEM_NODES[0];

  const handleSelectNode = (nodeId: string) => {
    setSelectedId(nodeId);
    onVisitNode(nodeId);
  };

  return (
    <div className="console-split">
      <div className="console-col console-col--left">
        <p className="lead-note console-intro-note">
          <strong>Факт:</strong> без формального IT-найма, но с запущенным собственным B2B-продом
          на VPS. Кликайте по узлам — каждый проясняет рентген выше:
        </p>

        <div className="nodes-stack" role="tablist" aria-label="Узлы продакшн-системы">
          {PROD_SYSTEM_NODES.map((node) => {
            const isActive = node.id === activeNode.id;
            const isVisited = visitedIds.includes(node.id);
            return (
              <button
                key={node.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`node-btn ${isActive ? 'node-btn--active' : ''} ${isVisited ? 'node-btn--visited' : ''}`}
                onClick={() => handleSelectNode(node.id)}
              >
                <span className="node-code">{node.code}</span>
                <span className="node-title">{node.title}</span>
                <span className="node-sub">{node.subtitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="console-col console-col--right" role="tabpanel">
        <div className="detail-panel console-panel">
          <div className="detail-meta">
            {activeNode.code} · {activeNode.stack} · осмотрено: {visitedIds.length}/{PROD_SYSTEM_NODES.length}
          </div>
          <p className="lead-note">
            <strong>Назначение:</strong> {activeNode.purpose}
          </p>
          <div className="callout callout--warn">
            <strong>{activeNode.incident}</strong>
          </div>
          <div className="callout callout--ok">
            <strong>Как закрыто в коде:</strong> {activeNode.safeguard}
          </div>
        </div>

        <div className="btn-row console-action-row">
          <button type="button" className="btn" onClick={onClear} disabled={isCleared}>
            {isCleared
              ? 'Отсек 01 подтверждён · СООТВЕТСТВУЕТ'
              : 'Подтвердить узлы и закрыть отсек 01'}
          </button>
          {isCleared && (
            <StampBadge
              kind="opened_matches"
              subtitle={`узлов проверено: ${visitedIds.length}/${PROD_SYSTEM_NODES.length}`}
            />
          )}
        </div>
      </div>
    </div>
  );
}
