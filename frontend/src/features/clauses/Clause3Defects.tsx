import { StampBadge } from '../../components/StampBadge';
import { DEFECT_ROUNDS } from '../../data/defects';
import { highlightCodeLine } from '../../lib/codeHighlight';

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

  if (!started) {
    return (
      <div className="console-split">
        <div className="console-col console-col--left">
          <div className="detail-panel console-panel">
            <div className="detail-meta">КАРАНТИН AI-КОДА · 6 АНОМАЛИЙ НА РЕНТГЕНЕ</div>
            <p className="lead-note">
              Быстрая генерация AI экономит часы, но без инженерного досмотра пропускает утечки
              ключей, SQL-инъекции и тихие логические баги (включая реальный баг разработки этого
              приложения).
            </p>
            <div className="btn-row">
              <button type="button" className="btn" onClick={onStartGame}>
                Запустить аудит AI-кода ({totalRounds} раундов) →
              </button>
            </div>
          </div>
        </div>
        <div className="console-col console-col--right">
          <div className="detail-panel console-panel">
            <div className="detail-meta">КАК РАБОТАЕТ ДОСМОТР</div>
            <p className="lead-note">
              В каждом раунде кликайте прямо по строке кода с уязвимостью. На экране ИДК выше
              каждая найденная строка гасит красную аномалию и повышает резкость контейнера.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="console-split console-split--code">
      <div className="console-col console-col--left">
        <div className="console-code-bar">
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
          <span className="mono-label">
            Счёт: {computedScore}/{totalRounds}
          </span>
        </div>

        {currentRound && (
          <div
            className="code-window code-window--interactive"
            role="group"
            aria-label="Нажмите на строку с дефектом"
          >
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
                  <span className="code-text">{highlightCodeLine(line.code)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {currentRound && (
        <div className="console-col console-col--right">
          <div className="detail-panel console-panel">
            <div className="detail-meta">
              {currentRound.sourceTag} · Раунд {currentRound.index}/{totalRounds}
            </div>
            <div style={{ fontWeight: 700, fontSize: '14px' }}>{currentRound.title}</div>
            <p className="lead-note" style={{ fontSize: '13px' }}>
              {currentRound.context}
            </p>

            {!isAnswered ? (
              <div className="callout">
                Кликните по дефектной строке кода слева, чтобы обезвредить аномалию на рентгене.
              </div>
            ) : (
              <div className="callout callout--ok" style={{ fontSize: '12.5px' }}>
                <div>
                  <strong>
                    {isDefectLineMatch(currentRound, chosenLine)
                      ? 'Верно, дефект пойман!'
                      : `Мимо (строка ${chosenLine}) — дефект в строке ${currentRound.defectLine}.`}
                  </strong>{' '}
                  {currentRound.aiTrapReason}
                </div>
                <div style={{ marginTop: 5 }}>
                  <strong>Исправление:</strong> {currentRound.controlFix}
                </div>
              </div>
            )}
          </div>

          <div className="btn-row console-action-row">
            {isAnswered && roundIndex < totalRounds - 1 && (
              <button
                type="button"
                className="btn"
                onClick={() => onChangeRound(roundIndex + 1)}
              >
                Следующий раунд ({roundIndex + 2}/{totalRounds}) →
              </button>
            )}

            {isFinished && (
              <>
                <StampBadge
                  kind="human_verified"
                  subtitle={`дефектов найдено: ${computedScore} из ${totalRounds}`}
                />
                {onGoToNext && (
                  <button type="button" className="btn" onClick={onGoToNext}>
                    Прокатить на BAY 04 →
                  </button>
                )}
                <button type="button" className="btn btn--secondary" onClick={onStartGame}>
                  Заново
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
