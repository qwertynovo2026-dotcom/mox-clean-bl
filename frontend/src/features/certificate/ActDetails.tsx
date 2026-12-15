import { RefreshCw } from 'lucide-react';
import { CLAUSE_TITLES, ORIGINAL_SHEETS } from '../../data/billOfLading';
import type { ClauseId, ClauseStatus, StatsResponse } from '../../types/inspection';

export function ActDetails({ statuses }: { statuses: Record<ClauseId, ClauseStatus> }) {
  return (
    <section className="act-originals">
      <h2>Три оригинала коносамента</h2>
      <div>
        {ORIGINAL_SHEETS.map(sheet => (
          <article key={sheet.number}>
            <div className="doc-index">
              {sheet.number} · {statuses[sheet.linkedClause] === 'cleared' ? 'Проверено' : 'Не проверено'}
            </div>
            <h3>{sheet.ruTitle}</h3>
            <p>{sheet.thesis}</p>
            <ul>{sheet.proofs.map(proof => <li key={proof}>{proof}</li>)}</ul>
          </article>
        ))}
      </div>
    </section>
  );
}

interface ActStatsProps {
  stats: StatsResponse | null;
  loading: boolean;
  onRefresh: () => void;
  maxScore: number;
}

export function ActStats({ stats, loading, onRefresh, maxScore }: ActStatsProps) {
  return (
    <details className="act-stats no-print">
      <summary>Анонимная статистика досмотров</summary>
      {stats ? (
        <>
          <dl>
            <div><dt>Визиты</dt><dd>{stats.total_visits ?? '—'}</dd></div>
            <div><dt>Выпущено актов</dt><dd>{stats.total_inspections}</dd></div>
            <div><dt>Средний счёт</dt><dd>{stats.defects_games_completed ? stats.defects_avg_score + ' / ' + maxScore : '—'}</dd></div>
            <div><dt>Популярное задание</dt><dd>
              {stats.top_clause ? CLAUSE_TITLES[stats.top_clause as ClauseId]?.short ?? stats.top_clause : '—'}
            </dd></div>
          </dl>
          {!!stats.recent_runs?.length && (
            <>
              <strong>Последние прохождения</strong>
              <ul>
                {stats.recent_runs.map((run, index) => (
                  <li key={index}>
                    {run.created_at.slice(0, 10)} · {run.bays_cleared}/5 · {run.verdict === 'clean' ? 'Чистый' : 'С оговорками'}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      ) : <p>{loading ? 'Загружаю статистику…' : 'Статистика пока недоступна.'}</p>}
      <button type="button" className="btn btn--secondary" onClick={onRefresh} disabled={loading}>
        <RefreshCw size={16} /> {loading ? 'Обновляю…' : 'Обновить'}
      </button>
    </details>
  );
}
