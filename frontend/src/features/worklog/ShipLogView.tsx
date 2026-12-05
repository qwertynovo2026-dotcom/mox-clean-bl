import { AI_FEATURED_EPISODE, WORKFLOW_META, WORKLOG_STAGES } from '../../data/workflowLog';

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
        человек, какие ошибки AI нашли внешние аудиты и как проверялся результат.
      </p>

      <article className="detail-panel" style={{ marginBottom: 16 }}>
        <div className="mono-label">СВОДКА ПРОЦЕССА · СРЕДЫ, ТОКЕНЫ И СЛЕДУЮЩИЙ ШАГ</div>
        <div style={{ fontSize: '13.5px' }}>
          <div>
            <strong>Итого времени (Этапы 0–4):</strong> {WORKFLOW_META.totalTime}
          </div>
          <div style={{ marginTop: 4 }}>
            <strong>Фактические инструменты и модели:</strong> {WORKFLOW_META.toolsUsed}
          </div>
          <div style={{ marginTop: 4 }}>
            <strong>Токены:</strong> {WORKFLOW_META.tokensNote}
          </div>
          <div style={{ marginTop: 4 }}>
            <strong>Следующее улучшение:</strong> {WORKFLOW_META.nextImprovement}
          </div>
        </div>
      </article>

      <article className="detail-panel" style={{ marginBottom: 16, borderLeft: '4px solid var(--stamp-human)' }}>
        <div className="mono-label">ЧЕСТНЫЙ ЭПИЗОД РАБОТЫ С AI</div>
        <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '14.5px' }}>
          {AI_FEATURED_EPISODE.title}
        </strong>
        <div className="callout" style={{ fontSize: '13.5px' }}>
          <strong>Постановка:</strong> {AI_FEATURED_EPISODE.promptContext}
        </div>
        <div className="callout callout--warn" style={{ fontSize: '13.5px' }}>
          <strong>Предложение AI:</strong> {AI_FEATURED_EPISODE.aiOutput}
        </div>
        <div className="callout callout--ok" style={{ fontSize: '13.5px' }}>
          <strong>Решение человека и проверка:</strong> {AI_FEATURED_EPISODE.humanDecision}
        </div>
        <div className="detail-meta">{AI_FEATURED_EPISODE.auditTakeaway}</div>
      </article>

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
