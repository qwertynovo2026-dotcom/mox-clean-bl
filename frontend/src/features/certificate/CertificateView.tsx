import { ArrowUpRight, Check, Copy, Download, Printer } from 'lucide-react';
import { useLayoutEffect, useState } from 'react';
import { StampBadge } from '../../components/StampBadge';
import { ActRecipient } from './ActRecipient';
import { ActDetails, ActStats } from './ActDetails';
import { CLAUSE_IDS, formatActPlainText, statusText } from './actText';
import { BL_REQUISITES, CLAUSE_TITLES } from '../../data/billOfLading';
import { formatMaritimeUtc } from '../../lib/maritimeTime';
import type { ClauseId, ClauseStatus, StatsResponse } from '../../types/inspection';

export interface IssuedActSnapshot {
  issuedAt: string;
  companyName?: string;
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
  onSaveRecipient: (name: string, skipped: boolean) => void;
  onReview: (id: ClauseId) => void;
  onResetInspection?: () => void;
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
  onSaveRecipient,
  onReview,
}: CertificateViewProps) {
  const [copied, setCopied] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const [previewTime] = useState<string>(() => formatMaritimeUtc());

  const activeStatuses = issuedSnapshot?.clauseStatuses ?? clauseStatuses;
  const activeDefectScore = issuedSnapshot ? issuedSnapshot.defectScore : defectScore;
  const activeCustomQuestion = issuedSnapshot ? issuedSnapshot.customQuestion : customQuestion;
  const activeCustomAnswer = issuedSnapshot ? issuedSnapshot.customAnswer : customAnswer;

  const pendingOrCallClauses = CLAUSE_IDS.filter((id) => activeStatuses[id] !== 'cleared');
  // Older session snapshots stored the recipient only in the exported text.
  const recipient = issuedSnapshot
    ? issuedSnapshot.companyName ?? issuedSnapshot.actText.match(/^Получатель: (.+)$/m)?.[1]
    : companyName;
  const serverOnly = issuedSnapshot?.serverOnly;
  const count = CLAUSE_IDS.length - pendingOrCallClauses.length;
  const liveVerdict: 'clean' | 'with_reservations' =
    pendingOrCallClauses.length === 0 ? 'clean' : 'with_reservations';
  const displayVerdict = issuedSnapshot?.verdict ?? liveVerdict;
  const isClean = displayVerdict === 'clean';
  const displayTime = issuedSnapshot?.issuedAt ?? previewTime;

  useLayoutEffect(() => {
    if (issuedSnapshot) document.getElementById('act-heading')?.focus();
  }, [issuedSnapshot]);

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
      preview: true,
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
      setManualCopy(false);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setManualCopy(true);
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
    <section className="certificate" aria-labelledby="act-heading">
      <div className="act-heading">
        <div>
          <div className="doc-kicker">{issuedSnapshot ? 'Акт выпущен' : 'Предпросмотр'} · № {BL_REQUISITES.blNumber}</div>
          <h1 id="act-heading" tabIndex={-1}>Акт досмотра</h1>
          <div className="doc-index">Контейнер {BL_REQUISITES.containerNo}</div>
        </div>
        <StampBadge kind={isClean ? 'clean_on_board' : 'with_reservations'}
          customMain={isClean ? 'Чистый коносамент' : 'С оговорками'}
          subtitle={serverOnly ? 'По данным сервера' : `Выполнено заданий · ${count} из ${CLAUSE_IDS.length}`}
          stampedAt={displayTime} />
      </div>

      {issuedSnapshot?.alreadyIssuedNotice && <p role="status">{issuedSnapshot.alreadyIssuedNotice}</p>}
      {!serverOnly && (
        <>
          <div className="act-consignee">
            <span>Получатель: <strong>{recipient || BL_REQUISITES.consigneeDefault}</strong></span>
            {!issuedSnapshot && !blIssuing && <ActRecipient companyName={companyName} onSave={onSaveRecipient} />}
          </div>
          <ol className="act-checks">
            {CLAUSE_IDS.map(id => {
              const status = activeStatuses[id];
              const title = CLAUSE_TITLES[id];
              const canReview = !issuedSnapshot && !blIssuing && status !== 'cleared';
              return (
                <li key={id}>
                  <span className="doc-index">{title.bay}</span>
                  {canReview ? (
                    <button type="button" onClick={() => onReview(id)} aria-label={`Перейти к заданию · ${title.full}`}>
                      {title.full} <ArrowUpRight size={16} aria-hidden="true" />
                    </button>
                  ) : <span>{title.full}</span>}
                  <span className={`act-status act-status--${status}`}>{statusText(status)}</span>
                </li>
              );
            })}
          </ol>
          <p>Игра «Найди ошибку» · <strong>
            {activeDefectScore !== null ? `${activeDefectScore} из ${defectMaxScore}` : 'ещё не пройдена'}
          </strong></p>
          {activeCustomQuestion && (
            <div className="act-answer">
              <strong>{activeCustomQuestion}</strong>
              {activeCustomAnswer && <p>{activeCustomAnswer}</p>}
            </div>
          )}
          {!isClean && pendingOrCallClauses.length > 0 && (
            <p className="act-agenda"><strong>Обсудить лично</strong>
              {pendingOrCallClauses.map(id => CLAUSE_TITLES[id].short).join(' · ')}</p>
          )}
        </>
      )}
      <div className="act-sign">
        <span>Геннадий Шендеровский</span>
        <svg
          className="signature-svg"
          viewBox="0 0 220 56"
          fill="none"
          aria-hidden="true"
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
      </div>
      <div className="no-print">
        {blIssueError && <p role="alert">Не удалось выпустить акт. {blIssueError}</p>}
        {!issuedSnapshot && (
          <p className="doc-note">
            {count === 0 && 'Пока не пройдено ни одного задания. '}
            {pendingOrCallClauses.length > 0 && 'Выберите задание в списке или выпустите акт с оговорками. '}
            После выпуска результаты в этом акте изменить нельзя.
          </p>
        )}
        <div className="act-actions">
          {!issuedSnapshot && (
            <button type="button" className="btn" onClick={() => void onIssueBL(liveVerdict, buildActForIssue)}
              disabled={blIssuing}>
              {blIssuing ? 'Сохраняю…' : 'Выпустить акт'}
            </button>
          )}
          <button type="button" className="btn btn--secondary" onClick={handleCopy}>
            {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Скопировано' : 'Скопировать акт'}
          </button>
          <button type="button" className="btn btn--secondary" onClick={handleDownload}>
            <Download size={16} /> Скачать .txt
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => window.print()}>
            <Printer size={16} /> Печать / PDF
          </button>
          {issuedSnapshot && onResetInspection && (
            <button type="button" className="btn" onClick={onResetInspection}>Начать новый досмотр</button>
          )}
        </div>
        {manualCopy && (
          <label>Браузер заблокировал копирование. Скопируйте текст вручную.
            <textarea readOnly value={getCurrentActText()} onFocus={e => e.currentTarget.select()} rows={8} />
          </label>
        )}
      </div>
      {!serverOnly && <ActDetails statuses={activeStatuses} />}
      <ActStats stats={stats} loading={statsLoading} onRefresh={onRefreshStats} maxScore={defectMaxScore} />
      <p className="act-print-contact">Геннадий Шендеровский · @NewVoshod · gennadiynovo@gmail.com</p>
    </section>
  );
}
