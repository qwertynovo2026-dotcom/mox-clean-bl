import { useState } from 'react';
import { StampBadge } from '../../components/StampBadge';
import { PROD_SYSTEM_NODES } from '../../data/billOfLading';

interface Clause1ProductionProps {
  isCleared: boolean;
  onClear: () => void;
}

export function Clause1Production({ isCleared, onClear }: Clause1ProductionProps) {
  const [selectedId, setSelectedId] = useState<string>(PROD_SYSTEM_NODES[0].id);
  const [visitedIds, setVisitedIds] = useState<string[]>([PROD_SYSTEM_NODES[0].id]);

  const activeNode =
    PROD_SYSTEM_NODES.find((n) => n.id === selectedId) ?? PROD_SYSTEM_NODES[0];

  const handleSelectNode = (nodeId: string) => {
    setSelectedId(nodeId);
    setVisitedIds((prev) => (prev.includes(nodeId) ? prev : [...prev, nodeId]));
  };

  return (
    <div className="clause-body">
      <p className="lead-note">
        <strong>Факт без прикрас:</strong> формального стажа по найму на должности программиста в
        IT-компании нет. Практический опыт наработан на создании и запуске в продакшн собственного
        B2B-проекта AI-автоматизации (обезличенная архитектура без раскрытия юр. лиц и клиентов).
        Нажмите на узлы бортовой схемы ниже, чтобы увидеть устройство и реальные инциденты:
      </p>

      <div className="nodes-grid" role="tablist" aria-label="Узлы продакшн-системы">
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

      <div className="detail-panel" role="tabpanel">
        <div className="detail-meta">
          {activeNode.code} · {activeNode.stack} · осмотрено узлов: {visitedIds.length} из{' '}
          {PROD_SYSTEM_NODES.length}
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

      <div className="btn-row">
        <button type="button" className="btn" onClick={onClear} disabled={isCleared}>
          {isCleared
            ? 'Штамп поставлен: содержимое проверено'
            : 'Подтвердить досмотр узлов и снять оговорку №1'}
        </button>

        {isCleared && (
          <StampBadge
            kind="opened_matches"
            subtitle={`said to contain — проверено узлов: ${visitedIds.length}/${PROD_SYSTEM_NODES.length}`}
          />
        )}
      </div>
    </div>
  );
}
