import { WORKLOG_STAGES } from '../../data/workflowLog';

export function ShipLogView() {
  return (
    <section aria-label="Судовой журнал AI Workflow">
      <div className="section-header">
        <div>
          <div className="mono-label">SHIP’S LOG · AI WORKFLOW</div>
          <h2 className="section-title">Судовой журнал разработки (строго по AI_WORKLOG.md)</h2>
        </div>
      </div>

      <p className="lead-note" style={{ marginBottom: 14 }}>
        Честная хронология создания этого приложения: какие модели использовались, что решил
        человек, какие ошибки и слабые предложения AI пришлось отклонить и как проверялся результат.
      </p>

      <div className="clauses-stack">
        {WORKLOG_STAGES.map((item) => (
          <article key={item.stage} className="detail-panel">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '14.5px' }}>
                {item.stage}
              </strong>
              <span className="clause-status-tag clause-status-tag--cleared">
                {item.date} · {item.duration}
              </span>
            </div>

            <div className="detail-meta">Инструменты и модели: {item.tools}</div>
            <p className="lead-note">{item.summary}</p>
            <div className="callout">
              <strong>Человек vs AI:</strong> {item.humanVsAi}
            </div>
            <div className="callout callout--warn">
              <strong>Реальные правки и отклонённые решения:</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                {item.realFixes.map((fix) => (
                  <li key={fix}>{fix}</li>
                ))}
              </ul>
            </div>
            <div className="detail-meta">
              <strong>Проверка:</strong> {item.verification}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
