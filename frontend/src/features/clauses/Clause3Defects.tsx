import { StampBadge } from '../../components/StampBadge';
import { DEFECT_ROUNDS } from '../../data/defects';

interface Clause3DefectsProps {
  started: boolean;
  roundIndex: number;
  answers: Record<string, number>;
  onStartGame: () => void;
  onSelectLine: (roundId: string, lineNum: number) => void;
  onChangeRound: (nextIndex: number) => void;
  onGoToNext?: () => void;
}

export function isDefectLineMatch(
  round: (typeof DEFECT_ROUNDS)[number],
  lineNum: number | undefined,
): boolean {
  if (lineNum === undefined) return false;
  return lineNum === round.defectLine || Boolean(round.altDefectLines?.includes(lineNum));
}

export function Clause3Defects({
  started,
  roundIndex,
  answers,
  onStartGame,
  onSelectLine,
  onChangeRound,
  onGoToNext,
}: Clause3DefectsProps) {
  const totalRounds = DEFECT_ROUNDS.length;
  const currentRound = DEFECT_ROUNDS[roundIndex];
  const chosenLine = currentRound ? answers[currentRound.id] : undefined;
  const isAnswered = chosenLine !== undefined;
  const answeredCount = Object.keys(answers).length;
  const isFinished = answeredCount === totalRounds && started;

  const computedScore = DEFECT_ROUNDS.reduce((sum, round) => {
    return sum + (isDefectLineMatch(round, answers[round.id]) ? 1 : 0);
  }, 0);

  return (
    <div className="clause-body">
      <p className="lead-note">
        <strong>Ядро проверки для MOX:</strong> быстрая генерация AI экономит часы, но без
        инженерного досмотра пропускает уязвимости и тихие логические баги. Ниже —{' '}
        <strong>{totalRounds} раундов</strong>. Нажмите прямо на номер/строку кода, в которой
        спрятан дефект:
      </p>

      {!started && (
        <div className="btn-row">
          <button type="button" className="btn" onClick={onStartGame}>
            Начать досмотр груза ({totalRounds} раундов)
          </button>
        </div>
      )}

      {started && currentRound && (
        <>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <StampBadge kind="open_on_receipt" />
            <span className="mono-label">
              Раунд {currentRound.index} / {totalRounds} · Счёт инспектора: {computedScore}
            </span>
          </div>

          <div className="round-pills" role="navigation" aria-label="Раунды игры дефектов">
            {DEFECT_ROUNDS.map((round, idx) => {
              const roundAns = answers[round.id];
              const unlocked = idx <= answeredCount || roundAns !== undefined || idx === roundIndex;
              const isCurrent = idx === roundIndex;
              let stateCls = '';
              if (roundAns !== undefined) {
                stateCls = isDefectLineMatch(round, roundAns)
                  ? 'round-pill--ok'
                  : 'round-pill--wrong';
              }
              return (
                <button
                  key={round.id}
                  type="button"
                  className={`round-pill ${isCurrent ? 'round-pill--active' : ''} ${stateCls}`}
                  disabled={!unlocked}
                  onClick={() => onChangeRound(idx)}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  Р{round.index}
                  {roundAns !== undefined ? (isDefectLineMatch(round, roundAns) ? ' ✓' : ' ×') : ''}
                </button>
              );
            })}
          </div>

          <div className="detail-panel">
            <div className="detail-meta">{currentRound.sourceTag}</div>
            <div style={{ fontWeight: 700, fontSize: '15px' }}>{currentRound.title}</div>
            <p className="lead-note" style={{ fontSize: '13.5px' }}>
              {currentRound.context}
            </p>

            <div className="code-window code-window--interactive" role="group" aria-label="Нажмите на строку с дефектом">
              {currentRound.codeLines.map((line) => {
                if (!line.code.trim()) {
                  return (
                    <div key={line.num} className="code-line-spacer" aria-hidden="true">
                      <span className="code-num">{line.num}</span>
                      <span className="code-text">&nbsp;</span>
                    </div>
                  );
                }

                const isDefect = isDefectLineMatch(currentRound, line.num);
                const isSelected = chosenLine === line.num;
                let stateClass = '';
                if (isAnswered) {
                  if (isDefect) stateClass = 'code-line-btn--defect';
                  else if (isSelected) stateClass = 'code-line-btn--wrong';
                }

                return (
                  <button
                    key={line.num}
                    type="button"
                    className={`code-line-btn ${stateClass}`}
                    onClick={() => !isAnswered && onSelectLine(currentRound.id, line.num)}
                    disabled={isAnswered}
                    aria-label={`Строка ${line.num}: ${line.code}`}
                  >
                    <span className="code-num">{line.num}</span>
                    <span className="code-text">{line.code}</span>
                  </button>
                );
              })}
            </div>

            {!isAnswered && (
              <div className="detail-meta">
                Подсказка: кликните по конкретной строке кода выше, чтобы поставить пломбу на дефект.
              </div>
            )}

            {isAnswered && (
              <div className="callout callout--ok">
                <div>
                  <strong>
                    {isDefectLineMatch(currentRound, chosenLine)
                      ? 'Верно, дефект пойман!'
                      : `Мимо (выбрана строка ${chosenLine}) — дефект в строке ${currentRound.defectLine}.`}
                  </strong>{' '}
                  {currentRound.aiTrapReason}
                </div>
                <div style={{ marginTop: 6 }}>
                  <strong>Исправление:</strong> {currentRound.controlFix}
                </div>
                {currentRound.demurrageLink && (
                  <div style={{ marginTop: 8 }}>
                    <StampBadge
                      kind="demurrage"
                      subtitle="связанный штамп: исправленный guard при превышении лимита ставит ДЕМЕРЕДЖ"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="btn-row">
              {isAnswered && roundIndex < totalRounds - 1 && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => onChangeRound(roundIndex + 1)}
                >
                  Следующий раунд ({roundIndex + 2}/{totalRounds})
                </button>
              )}

              {isFinished && (
                <>
                  <StampBadge
                    kind="human_verified"
                    subtitle={`Human-in-the-Loop · дефектов найдено: ${computedScore} из ${totalRounds}`}
                  />
                  {onGoToNext && (
                    <button type="button" className="btn" onClick={onGoToNext}>
                      Перейти к Оговорке №4 →
                    </button>
                  )}
                  <button type="button" className="btn btn--secondary" onClick={onStartGame}>
                    Пройти досмотр заново
                  </button>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
