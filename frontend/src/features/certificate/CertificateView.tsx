import { Check, Copy, Download, RefreshCw, Scissors } from 'lucide-react';
import { useState } from 'react';
import { StampBadge } from '../../components/StampBadge';
import { BL_REQUISITES, CLAUSE_TITLES, ORIGINAL_SHEETS } from '../../data/billOfLading';
import { formatMaritimeUtc } from '../../lib/maritimeTime';
import type { ClauseId, ClauseStatus, StatsResponse } from '../../types/inspection';

interface CertificateViewProps {
  clauseStatuses: Record<ClauseId, ClauseStatus>;
  defectScore: number | null;
  defectMaxScore: number;
  customQuestion: string;
  customAnswer: string | null;
  stats: StatsResponse | null;
  statsLoading: boolean;
  onRefreshStats: () => void;
  onIssueBL: (verdict: 'clean' | 'with_reservations') => void;
  blIssued: boolean;
}

export function CertificateView({
  clauseStatuses,
  defectScore,
  defectMaxScore,
  customQuestion,
  customAnswer,
  stats,
  statsLoading,
  onRefreshStats,
  onIssueBL,
  blIssued,
}: CertificateViewProps) {
  const [copied, setCopied] = useState(false);
  const [issuedAt] = useState<string>(() => formatMaritimeUtc());

  const clauseIds = Object.keys(CLAUSE_TITLES) as ClauseId[];
  const pendingOrCallClauses = clauseIds.filter((id) => clauseStatuses[id] !== 'cleared');
  const isClean = pendingOrCallClauses.length === 0;
  const verdict: 'clean' | 'with_reservations' = isClean ? 'clean' : 'with_reservations';

  const statusText = (status: ClauseStatus) => {
    if (status === 'cleared') return 'Снята';
    if (status === 'needs_call') return 'На созвон';
    return 'Не досмотрена';
  };

  const buildPlainTextAct = () => {
    const lines = [
      `АКТ ДОСМОТРА · КОНОСАМЕНТ № ${BL_REQUISITES.blNumber}`,
      `Контейнер (ISO 6346): ${BL_REQUISITES.containerNo}`,
      `Отправитель: ${BL_REQUISITES.shipperValue}`,
      `Получатель: ${BL_REQUISITES.consigneeValue}`,
      `Время отметки: ${issuedAt}`,
      '',
      `Итоговый статус: ${isClean ? 'CLEAN ON BOARD · ЧИСТЫЙ' : `ПРИНЯТ С ОГОВОРКАМИ (${pendingOrCallClauses.length})`}`,
      `Игра «Найди дефект груза»: ${defectScore !== null ? `${defectScore} из ${defectMaxScore}` : 'не пройдена'}`,
      '',
      'Статус по оговоркам:',
      ...clauseIds.map((id) => `- ${CLAUSE_TITLES[id].full}: [${statusText(clauseStatuses[id])}]`),
    ];

    if (customQuestion) {
      lines.push('', `Свободный запрос инспектора: ${customQuestion}`);
      if (customAnswer) {
        lines.push(`Ответ системы: ${customAnswer}`);
      }
    }

    if (!isClean) {
      lines.push(
        '',
        'Повестка на созвон:',
        ...pendingOrCallClauses.map((id) => `* Проверить/обсудить: ${CLAUSE_TITLES[id].short}`),
      );
    }

    return lines.join('\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTextAct());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard might be restricted; fallback ignored safely
    }
  };

  const handleDownload = () => {
    const blob = new Blob([buildPlainTextAct()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clean-bl-act-${BL_REQUISITES.blNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-label="Итоговый коносамент и 3 оригинала">
      <div className="section-header">
        <div>
          <div className="mono-label">
            FINAL CERTIFICATE · THREE (3) ORIGINALS · {isClean ? 'NEGOTIABLE' : 'WITH RESERVATIONS'}
          </div>
          <h2 className="section-title">Итоговый коносамент-сертификат (Оригиналы 1/3 – 3/3)</h2>
        </div>

        <StampBadge
          kind={isClean ? 'clean_on_board' : 'with_reservations'}
          customMain={
            isClean
              ? 'CLEAN ON BOARD · ЧИСТЫЙ · ПРИНЯТ НА БОРТ'
              : `ПРИНЯТ С ОГОВОРКАМИ: ${pendingOrCallClauses.length}`
          }
          subtitle={
            isClean
              ? 'в видимом хорошем состоянии и исправности'
              : 'открытые пункты вынесены в повестку созвона'
          }
          stampedAt={issuedAt}
        />
      </div>

      <div className="detail-panel" style={{ marginBottom: 16 }}>
        <div className="mono-label">Сводка досмотра по 5 оговоркам</div>
        <div className="check-list">
          {clauseIds.map((id) => {
            const st = clauseStatuses[id];
            return (
              <div
                key={id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 0',
                  borderBottom: '1px dashed var(--rule-line)',
                }}
              >
                <span
                  className={st === 'cleared' ? 'clause-title--struck' : ''}
                  style={{ fontSize: '13.5px', fontWeight: 500 }}
                >
                  {CLAUSE_TITLES[id].full}
                </span>
                <span className={`clause-status-tag clause-status-tag--${st}`}>
                  {statusText(st)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="detail-meta">
          Игра «Найди дефект груза»:{' '}
          <strong>
            {defectScore !== null ? `${defectScore} из ${defectMaxScore}` : 'ещё не пройдена'}
          </strong>
        </div>

        {!isClean && (
          <div className="callout callout--warn">
            <strong>Готовая повестка на короткий созвон с MOX:</strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
              {pendingOrCallClauses.map((id) => (
                <li key={id}>
                  {CLAUSE_TITLES[id].short} — {statusText(clauseStatuses[id])}
                  {id === 'clause-5' && customQuestion ? ` («${customQuestion}»)` : ''}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="signature-row">
          <div className="signature-box">
            <div className="mono-label">MASTER / CARRIER SIGNATURE · ПОДПИСЬ ОТПРАВИТЕЛЯ</div>
            <svg
              className="signature-svg"
              viewBox="0 0 220 56"
              fill="none"
              aria-label="Рукописная подпись Геннадия Шендеровского"
            >
              <path
                className="signature-path"
                d="M12 40 C 16 14, 34 10, 32 32 C 30 44, 18 42, 26 26 C 36 18, 46 38, 56 32 C 62 28, 66 18, 72 28 C 76 36, 86 18, 96 29 C 102 36, 114 19, 126 30 C 134 38, 148 16, 162 28 C 174 36, 194 22, 210 24"
                stroke="#102A43"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="detail-meta">Геннадий Шендеровский · {issuedAt}</div>
          </div>
        </div>

        <div className="tear-line" aria-hidden="true">
          <Scissors size={14} />
          <span>ЛИНИЯ ОТРЫВА КОНОСАМЕНТА · TEAR HERE FOR DISPATCH</span>
        </div>

        <div className="btn-row">
          <button
            type="button"
            className="btn"
            onClick={() => onIssueBL(verdict)}
            disabled={blIssued}
          >
            {blIssued ? 'Акт зафиксирован в журнале SQLite' : 'Выпустить коносамент в журнал'}
          </button>
          <button type="button" className="btn btn--secondary" onClick={handleCopy}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            <span>{copied ? 'Скопировано!' : 'Скопировать акт'}</span>
          </button>
          <button type="button" className="btn btn--secondary" onClick={handleDownload}>
            <Download size={15} />
            <span>Скачать .txt</span>
          </button>
        </div>
      </div>

      <div className="mono-label" style={{ marginBottom: 8 }}>
        ТРИ ОРИГИНАЛА КОНОСАМЕНТА — 3 ПРИЧИНЫ РАБОТАТЬ СО МНОЙ
      </div>
      <div className="originals-grid" style={{ marginBottom: 18 }}>
        {ORIGINAL_SHEETS.map((sheet) => {
          const confirmed = clauseStatuses[sheet.linkedClause] === 'cleared';
          return (
            <article key={sheet.number} className="original-sheet">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span className="clause-index">ОРИГИНАЛ {sheet.number}</span>
                <span
                  className={`clause-status-tag ${
                    confirmed ? 'clause-status-tag--cleared' : 'clause-status-tag--pending'
                  }`}
                >
                  {confirmed ? 'Подтверждено досмотром' : 'Ожидает досмотра'}
                </span>
              </div>
              <div className="detail-meta">{sheet.engTitle}</div>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: '15px' }}>
                {sheet.ruTitle}
              </h3>
              <p className="lead-note" style={{ fontSize: '13.5px' }}>
                {sheet.thesis}
              </p>
              <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: '13px' }}>
                {sheet.proofs.map((proof) => (
                  <li key={proof} style={{ marginBottom: 4 }}>
                    {proof}
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>

      <div className="detail-panel">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span className="mono-label">Анонимная статистика инспекций из SQLite (/api/stats)</span>
          <button
            type="button"
            className="btn btn--secondary"
            style={{ minHeight: 36, padding: '4px 10px', fontSize: 12 }}
            onClick={onRefreshStats}
            disabled={statsLoading}
          >
            <RefreshCw size={13} />
            <span>{statsLoading ? 'Обновление...' : 'Обновить'}</span>
          </button>
        </div>

        {stats ? (
          <div className="stats-grid">
            <div className="metric-box">
              <div className="metric-label">Выпущено B/L</div>
              <div className="metric-val">{stats.total_inspections}</div>
            </div>
            <div className="metric-box">
              <div className="metric-label">Игр дефектов</div>
              <div className="metric-val">{stats.defects_games_completed}</div>
            </div>
            <div className="metric-box">
              <div className="metric-label">Средний счёт</div>
              <div className="metric-val">{stats.defects_avg_score} / 6</div>
            </div>
            <div className="metric-box">
              <div className="metric-label">Топ оговорка</div>
              <div className="metric-val" style={{ fontSize: 14 }}>
                {stats.top_clause ? CLAUSE_TITLES[stats.top_clause as ClauseId]?.short ?? stats.top_clause : '—'}
              </div>
            </div>
          </div>
        ) : (
          <div className="detail-meta">Статистика загрузится при активном FastAPI backend.</div>
        )}
      </div>
    </section>
  );
}
