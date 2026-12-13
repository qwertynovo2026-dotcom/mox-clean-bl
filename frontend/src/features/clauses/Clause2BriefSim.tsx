import { BRIEF_STEPS } from '../../data/billOfLading';

interface Clause2BriefSimProps {
  stepIndex: number;
  answers: Record<number, string>;
  isCleared: boolean;
  onSelectOption: (step: number, optionId: string) => void;
  onChangeStep: (nextIndex: number) => void;
  onClear: () => void;
}

export function Clause2BriefSim({
  stepIndex,
  answers,
  isCleared,
  onSelectOption,
  onChangeStep,
  onClear,
}: Clause2BriefSimProps) {
  const totalSteps = BRIEF_STEPS.length;
  const currentStep = BRIEF_STEPS[stepIndex] ?? BRIEF_STEPS[0];
  const chosenOptionId = answers[currentStep.step];
  const chosenOption = currentStep.options.find((o) => o.id === chosenOptionId);

  const correctCount = BRIEF_STEPS.reduce((sum, st) => {
    const picked = st.options.find((o) => o.id === answers[st.step]);
    return sum + (picked?.isRecommended ? 1 : 0);
  }, 0);

  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === totalSteps;

  const riskLevel =
    correctCount >= 4 ? 'НИЗКИЙ' : correctCount >= 2 ? 'СРЕДНИЙ' : 'ВЫСОКИЙ';
  const riskColor =
    correctCount >= 4 ? '#34D399' : correctCount >= 2 ? '#FBBF24' : '#FB7185';

  return (
    <div className="console-split">
      <div className="console-col console-col--left">
        <div className="callout console-brief-quote">
          <strong>Бриф клиента:</strong>{' '}
          <em>
            «Нужен AI-бот на сайт и в Telegram: отвечает, принимает заявки и сам считает цену.
            Как у конкурентов, только умнее. Запуск через 3 недели».
          </em>
        </div>

        <div className="detail-meta">
          {currentStep.title} (шаг {stepIndex + 1} / {totalSteps})
        </div>

        <div className="check-list" role="radiogroup" aria-label={currentStep.title}>
          {currentStep.options.map((opt) => {
            const isSelected = chosenOptionId === opt.id;
            let stateClass = '';
            if (isSelected) {
              stateClass = opt.isRecommended ? 'option-btn--correct' : 'option-btn--wrong';
            }

            return (
              <button
                key={opt.id}
                type="button"
                className={`option-btn ${stateClass}`}
                onClick={() => onSelectOption(currentStep.step, opt.id)}
              >
                <span className="mono-label">Вариант {opt.key}</span>
                <span style={{ fontSize: '13px', fontWeight: 500 }}>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="console-col console-col--right">
        <div className="sim-metrics sim-metrics--compact">
          <div className="metric-box">
            <div className="metric-label">Срок</div>
            <div className="metric-val">3 нед.</div>
          </div>
          <div className="metric-box">
            <div className="metric-label">Риск</div>
            <div className="metric-val" style={{ color: riskColor }}>
              {riskLevel}
            </div>
          </div>
          <div className="metric-box">
            <div className="metric-label">Баланс</div>
            <div className="metric-val">
              {correctCount}/{totalSteps}
            </div>
          </div>
        </div>

        {chosenOption ? (
          <div className={`callout ${chosenOption.isRecommended ? 'callout--ok' : 'callout--warn'}`}>
            {chosenOption.feedback}
          </div>
        ) : (
          <div className="detail-panel console-panel">
            <div className="detail-meta">ОЖИДАНИЕ РЕШЕНИЯ ИНСПЕКТОРА</div>
            <p className="lead-note">
              Выберите вариант ответа слева — на рентгене выше выровняется «перекос груза» и
              снизится риск срыва сроков.
            </p>
          </div>
        )}

        {allAnswered && (
          <div className="callout callout--ok" style={{ fontSize: '12.5px' }}>
            <strong>MVP (3 недели):</strong> сайт + Telegram + FAQ + сбор заявок в CRM; точную цену
            подтверждает менеджер, а калькулятор идёт во 2-й этап. В B2B-практике такой подход давал
            −25% логистических затрат.
          </div>
        )}

        <div className="btn-row console-action-row">
          {stepIndex > 0 && (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => onChangeStep(stepIndex - 1)}
            >
              Назад
            </button>
          )}
          {stepIndex < totalSteps - 1 && (
            <button
              type="button"
              className="btn"
              disabled={!chosenOption}
              onClick={() => onChangeStep(stepIndex + 1)}
            >
              Шаг {stepIndex + 2}/{totalSteps} →
            </button>
          )}
          <button
            type="button"
            className="btn"
            onClick={onClear}
            disabled={isCleared || !allAnswered}
          >
            {isCleared
              ? 'Отсек 02 подтверждён'
              : allAnswered
                ? 'Закрыть отсек 02'
                : `Ответьте на все ${totalSteps} шага`}
          </button>
        </div>
      </div>
    </div>
  );
}
