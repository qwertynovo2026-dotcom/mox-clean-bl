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
    correctCount >= 4
      ? 'var(--stamp-clean)'
      : correctCount >= 2
        ? 'var(--stamp-warn)'
        : 'var(--stamp-demurrage)';

  return (
    <div className="clause-body">
      <div className="callout">
        <strong>Запрос клиента студии:</strong>{' '}
        <em>
          «Нужен AI-бот на сайт и в Telegram: сам отвечает, принимает заявки и считает стоимость.
          Как у конкурентов, только умнее. Запуск к выставке через 3 недели, бюджет обсудим».
        </em>
      </div>

      <div className="sim-metrics">
        <div className="metric-box">
          <div className="metric-label">Срок запуска</div>
          <div className="metric-val">3 недели</div>
        </div>
        <div className="metric-box">
          <div className="metric-label">Риск переделок</div>
          <div className="metric-val" style={{ color: riskColor }}>
            {riskLevel}
          </div>
        </div>
        <div className="metric-box">
          <div className="metric-label">Верных решений</div>
          <div className="metric-val">
            {correctCount} / {totalSteps}
          </div>
        </div>
      </div>

      <div className="detail-panel">
        <div className="detail-meta">
          {currentStep.title} (шаг {stepIndex + 1} из {totalSteps})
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
                <span style={{ fontSize: '13.5px', fontWeight: 500 }}>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {chosenOption && (
          <div className={`callout ${chosenOption.isRecommended ? 'callout--ok' : 'callout--warn'}`}>
            {chosenOption.feedback}
          </div>
        )}

        <div className="btn-row">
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
              Следующий шаг ({stepIndex + 2}/{totalSteps})
            </button>
          )}
        </div>
      </div>

      {allAnswered && (
        <div className="callout callout--ok">
          <div>
            <strong>
              Как я обычно раскладываю такой бриф (по вашим ответам риск переделок: {riskLevel}):
            </strong>
          </div>
          <ul style={{ margin: '6px 0', paddingLeft: 18, fontSize: '13.5px' }}>
            <li>
              <strong>MVP к выставке (3 недели):</strong> сайт + Telegram, ответы по FAQ, сбор
              заявок в CRM, расчёт стоимости подтверждает менеджер.
            </li>
            <li>
              <strong>Второй этап после выставки:</strong> калькулятор стоимости на реальных данных
              о заявках.
            </li>
          </ul>
          <div style={{ fontSize: '13px', fontStyle: 'italic' }}>
            «Именно так я разбирал запросы клиентов в логистике и B2B. Код здесь — последний шаг, а
            не первый».
          </div>
        </div>
      )}

      <div className="btn-row">
        <button
          type="button"
          className="btn"
          onClick={onClear}
          disabled={isCleared || !allAnswered}
        >
          {isCleared
            ? 'Оговорка №2 снята'
            : allAnswered
              ? 'Подтвердить продуктовый подход и снять оговорку №2'
              : `Пройдите все ${totalSteps} шага брифа для снятия оговорки`}
        </button>
      </div>
    </div>
  );
}
