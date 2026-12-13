import { Check, Copy, Download, Printer, RefreshCw, Scissors } from 'lucide-react';
import { useState } from 'react';
import { StampBadge } from '../../components/StampBadge';
import { BL_REQUISITES, CLAUSE_TITLES, ORIGINAL_SHEETS } from '../../data/billOfLading';
import { formatMaritimeUtc } from '../../lib/maritimeTime';
import type { ClauseId, ClauseStatus, StatsResponse } from '../../types/inspection';

export interface IssuedActSnapshot {
  issuedAt: string;
  verdict: 'clean' | 'with_reservations';
  clauseStatuses: Record<ClauseId, ClauseStatus>;
  defectScore: number | null;
  customQuestion: string;
  customAnswer: string | null;
  actText: string;
  alreadyIssuedNotice?: string | null;
  serverOnly?: boolean;
}

interface CertificateViewProps {
  companyName: string;
  clauseStatuses: Record<ClauseId, ClauseStatus>;
  defectScore: number | null;
  defectMaxScore: number;
  customQuestion: string;
  customAnswer: string | null;
  stats: StatsResponse | null;
  statsLoading: boolean;
  onRefreshStats: () => void;
  onIssueBL: (
    verdict: 'clean' | 'with_reservations',
    buildActText: (issuedAt: string, canonicalVerdict: 'clean' | 'with_reservations') => string,
  ) => Promise<void>;
  blIssuing: boolean;
  blIssueError: string | null;
  issuedSnapshot: IssuedActSnapshot | null;
  onResetInspection?: () => void;
}

const CLAUSE_IDS = Object.keys(CLAUSE_TITLES) as ClauseId[];

export function formatActPlainText(params: {
  companyName: string;
  timestamp: string;
  verdict: 'clean' | 'with_reservations';
  clauseStatuses: Record<ClauseId, ClauseStatus>;
  defectScore: number | null;
  defectMaxScore: number;
  customQuestion: string;
  customAnswer: string | null;
}): string {
  const {
    companyName,
    timestamp,
    verdict,
    clauseStatuses,
    defectScore,
    defectMaxScore,
    customQuestion,
    customAnswer,
  } = params;
  const openClauses = CLAUSE_IDS.filter((id) => clauseStatuses[id] !== 'cleared');
  const isClean = verdict === 'clean';
  const consignee = companyName.trim() || BL_REQUISITES.consigneeDefault;
  const statusText = (status: ClauseStatus) => {
    if (status === 'cleared') return 'Соответствует';
    if (status === 'needs_call') return 'На созвон';
    return 'Ожидает досмотра';
  };

  const lines = [
    `АКТ ИДК-ДОСМОТРА · ЧИСТЫЙ КОНОСАМЕНТ № ${BL_REQUISITES.blNumber}`,
    `Контейнер (ISO 6346): ${BL_REQUISITES.containerNo}`,
    `Отправитель: ${BL_REQUISITES.shipperValue}`,
    `Получатель: ${consignee}`,
    `Время отметки: ${timestamp}`,
    '',
    `Итоговый статус: ${isClean ? 'CLEAN ON BOARD · ЧИСТЫЙ' : `ПРИНЯТ С ОГОВОРКАМИ (${openClauses.length || 'по факту выпуска'})`}`,
    `Аудит AI-кода («Найди дефект»): ${defectScore !== null ? `${defectScore} из ${defectMaxScore}` : 'не пройден'}`,
    '',
    'Статус по отсекам (BAY 01–05):',
    ...CLAUSE_IDS.map((id) => `- ${CLAUSE_TITLES[id].full}: [${statusText(clauseStatuses[id])}]`),
  ];

  if (customQuestion) {
    lines.push('', `Свободный запрос инспектора: ${customQuestion}`);
    if (customAnswer) {
      lines.push(`Ответ системы: ${customAnswer}`);
    }
  }

  if (!isClean && openClauses.length > 0) {
    lines.push(
      '',
      'Повестка на созвон:',
      ...openClauses.map((id) => `* Проверить/обсудить: ${CLAUSE_TITLES[id].short}`),
    );
  }

  return lines.join('\n');
}

export function CertificateView({
  companyName,
  clauseStatuses,
  defectScore,
  defectMaxScore,
  customQuestion,
  customAnswer,
  stats,
  statsLoading,
  onRefreshStats,
  onIssueBL,
  blIssuing,
  blIssueError,
  issuedSnapshot,
  onResetInspection,
}: CertificateViewProps) {
  const [copied, setCopied] = useState(false);
  const [manualCopyText, setManualCopyText] = useState<string | null>(null);
  const [previewTime] = useState<string>(() => formatMaritimeUtc());

  const activeStatuses = issuedSnapshot?.clauseStatuses ?? clauseStatuses;
  const activeDefectScore = issuedSnapshot ? issuedSnapshot.defectScore : defectScore;
  const activeCustomQuestion = issuedSnapshot ? issuedSnapshot.customQuestion : customQuestion;
  const activeCustomAnswer = issuedSnapshot ? issuedSnapshot.customAnswer : customAnswer;

  const pendingOrCallClauses = CLAUSE_IDS.filter((id) => activeStatuses[id] !== 'cleared');
  const allPending = CLAUSE_IDS.every((id) => activeStatuses[id] === 'pending');
  const liveVerdict: 'clean' | 'with_reservations' =
    pendingOrCallClauses.length === 0 ? 'clean' : 'with_reservations';
  const displayVerdict = issuedSnapshot?.verdict ?? liveVerdict;
  const isClean = displayVerdict === 'clean';
  const displayTime = issuedSnapshot?.issuedAt ?? previewTime;

  const statusText = (status: ClauseStatus) => {
    if (status === 'cleared') return 'Снята';
    if (status === 'needs_call') return 'На созвон';
    return 'Ожидает досмотра';
  };

  const buildActForIssue = (issuedAt: string, canonicalVerdict: 'clean' | 'with_reservations') =>
    formatActPlainText({
      companyName,
      timestamp: issuedAt,
      verdict: canonicalVerdict,
      clauseStatuses,
      defectScore,
      defectMaxScore,
      customQuestion,
      customAnswer,
    });

  const getCurrentActText = () =>
    issuedSnapshot?.actText ??
    formatActPlainText({
      companyName,
      timestamp: displayTime,
      verdict: displayVerdict,
      clauseStatuses: activeStatuses,
      defectScore: activeDefectScore,
      defectMaxScore,
      customQuestion: activeCustomQuestion,
      customAnswer: activeCustomAnswer,
    });

  const handleCopy = async () => {
    const act = getCurrentActText();
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(act);
      setCopied(true);
      setManualCopyText(null);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setManualCopyText(act);
    }
  };

  const handleDownload = () => {
    const act = getCurrentActText();
    const blob = new Blob([act], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clean-bl-act-${BL_REQUISITES.blNumber}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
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
          stampedAt={displayTime}
        />
      </div>

      <div className="detail-panel" style={{ marginBottom: 16 }}>
        {issuedSnapshot?.alreadyIssuedNotice && (
          <div className="callout callout--warn" role="status">
            {issuedSnapshot.alreadyIssuedNotice}
          </div>
        )}

        <div className="mono-label">
          Сводка ИДК-досмотра по 5 отсекам {companyName ? `· Получатель: ${companyName}` : ''}{' '}
          {issuedSnapshot ? '(зафиксированный снимок акта)' : ''}
        </div>

        {issuedSnapshot?.serverOnly ? (
          <div className="detail-meta">
            Канонический вердикт сервера: <strong>{isClean ? 'Чистый' : 'С оговорками'}</strong> ·
            время фиксации: <strong>{displayTime}</strong>.
          </div>
        ) : (
          <>
            <div className="check-list">
              {CLAUSE_IDS.map((id) => {
                const st = activeStatuses[id];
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
                {activeDefectScore !== null ? `${activeDefectScore} из ${defectMaxScore}` : 'ещё не пройдена'}
              </strong>
            </div>

            {!isClean && pendingOrCallClauses.length > 0 && (
              <div className="callout callout--warn">
                <strong>
                  Готовая повестка на короткий созвон{companyName ? ` с ${companyName}` : ''}:
                </strong>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                  {pendingOrCallClauses.map((id) => (
                    <li key={id}>
                      {CLAUSE_TITLES[id].short} — {statusText(activeStatuses[id])}
                      {id === 'clause-5' && activeCustomQuestion ? ` («${activeCustomQuestion}»)` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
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
            <div className="detail-meta">Геннадий Шендеровский · {displayTime}</div>
          </div>
        </div>

        <div className="tear-line" aria-hidden="true">
          <Scissors size={14} />
          <span>ЛИНИЯ ОТРЫВА КОНОСАМЕНТА · TEAR HERE FOR DISPATCH</span>
        </div>

        {blIssueError && (
          <div className="callout callout--danger" role="alert">
            Не удалось зафиксировать коносамент в журнале: {blIssueError}. Попробуйте ещё раз.
          </div>
        )}

        {!issuedSnapshot && allPending && (
          <div className="callout callout--warn">
            Пока отмечено <strong>0 из 5</strong> оговорок — если выпустить коносамент сейчас, все 5
            пунктов зафиксируются в этой сессии как требующие проверки на созвоне.
          </div>
        )}

        <div className="btn-row">
          <button
            type="button"
            className="btn"
            onClick={() => void onIssueBL(liveVerdict, buildActForIssue)}
            disabled={Boolean(issuedSnapshot) || blIssuing}
          >
            {issuedSnapshot
              ? `Акт зафиксирован (${issuedSnapshot.issuedAt})`
              : blIssuing
                ? 'Сохранение в SQLite...'
                : 'Выпустить коносамент в журнал'}
          </button>
          <button type="button" className="btn btn--secondary" onClick={handleCopy}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            <span>{copied ? 'Скопировано!' : 'Скопировать акт'}</span>
          </button>
          <button type="button" className="btn btn--secondary" onClick={handleDownload}>
            <Download size={15} />
            <span>Скачать .txt</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary no-print"
            onClick={() => window.print()}
          >
            <Printer size={15} />
            <span>Печать / PDF</span>
          </button>
          {issuedSnapshot && onResetInspection && (
            <button type="button" className="btn btn--secondary" onClick={onResetInspection}>
              Начать новый досмотр
            </button>
          )}
        </div>

        {manualCopyText && (
          <div className="callout callout--warn">
            <div className="mono-label" style={{ marginBottom: 6 }}>
              Буфер обмена заблокирован браузером — выделите текст акта вручную:
            </div>
            <textarea
              readOnly
              className="custom-textarea"
              value={manualCopyText}
              onFocus={(e) => e.currentTarget.select()}
              rows={8}
            />
          </div>
        )}
      </div>

      <div className="mono-label" style={{ marginBottom: 8 }}>
        ТРИ ОРИГИНАЛА КОНОСАМЕНТА — 3 ПРИЧИНЫ РАБОТАТЬ СО МНОЙ
      </div>
      <div className="originals-grid" style={{ marginBottom: 18 }}>
        {ORIGINAL_SHEETS.map((sheet) => {
          const confirmed = activeStatuses[sheet.linkedClause] === 'cleared';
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
            style={{ minHeight: 44, padding: '8px 14px', fontSize: 12 }}
            onClick={onRefreshStats}
            disabled={statsLoading}
          >
            <RefreshCw size={13} />
            <span>{statsLoading ? 'Обновление...' : 'Обновить'}</span>
          </button>
        </div>

        {stats ? (
          <>
            <div className="stats-grid">
              <div className="metric-box">
                <div className="metric-label">Визитов ИДК</div>
                <div className="metric-val">{stats.total_visits ?? stats.total_inspections}</div>
              </div>
              <div className="metric-box">
                <div className="metric-label">Выпущено B/L</div>
                <div className="metric-val">{stats.total_inspections}</div>
              </div>
              <div className="metric-box">
                <div className="metric-label">Средний счёт</div>
                <div className="metric-val">{stats.defects_avg_score} / 6</div>
              </div>
              <div className="metric-box">
                <div className="metric-label">Топ отсек</div>
                <div className="metric-val" style={{ fontSize: 14 }}>
                  {stats.top_clause ? CLAUSE_TITLES[stats.top_clause as ClauseId]?.short ?? stats.top_clause : '—'}
                </div>
              </div>
            </div>
            {stats.recent_runs && stats.recent_runs.length > 0 && (
              <div className="recent-runs-strip">
                <div className="mono-label">Последние анонимные прохождения ИДК:</div>
                <div className="recent-runs-list">
                  {stats.recent_runs.map((run, idx) => (
                    <span key={`${run.created_at}-${idx}`} className="recent-run-chip">
                      {run.created_at.slice(0, 10)} · {run.bays_cleared}/5 отсеков ·{' '}
                      <strong>{run.verdict === 'clean' ? 'CLEAN' : 'С ОГОВОРКАМИ'}</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="detail-meta">Статистика загрузится при активном FastAPI backend.</div>
        )}
      </div>

      <div className="detail-panel" style={{ marginTop: 16 }}>
        <div className="mono-label">КОНТАКТЫ И КОД ПРОЕКТА</div>
        <div className="footer-links">
          <a href="https://t.me/NewVoshod" target="_blank" rel="noreferrer">
            Telegram: @NewVoshod
          </a>
          <a href="mailto:gennadiynovo@gmail.com">Email: gennadiynovo@gmail.com</a>
          <a
            href="https://github.com/qwertynovo2026-dotcom/mox-clean-bl"
            target="_blank"
            rel="noreferrer"
          >
            GitHub: mox-clean-bl
          </a>
          <a
            href="https://github.com/qwertynovo2026-dotcom/mox-clean-bl/blob/main/AI_WORKLOG.md"
            target="_blank"
            rel="noreferrer"
          >
            AI_WORKLOG.md
          </a>
        </div>
      </div>
    </section>
  );
}
