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
          {currentStep.title}
        </div>

        <div className="check-list" role="group" aria-label={currentStep.title}>
          {currentStep.options.map((opt) => {
            const isSelected = chosenOptionId === opt.id;
            let stateClass = '';
            if (isSelected) {
              stateClass = opt.isRecommended ? 'option-btn--correct' : 'option-btn--wrong';
            }

            return (
              <button
                key={opt.id}
                aria-pressed={isSelected}
                type="button"
                className={`option-btn ${stateClass}`}
                onClick={() => onSelectOption(currentStep.step, opt.id)}
              >
                <span className="mono-label">{opt.key}</span>
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="console-col console-col--right">
        {answeredCount > 0 && <div className="detail-meta" aria-live="polite">
          Совпало с моим выбором · {correctCount} из {answeredCount}
        </div>}
        {chosenOption ? (
          <div className={`callout ${chosenOption.isRecommended ? 'callout--ok' : 'callout--warn'}`}>
            {chosenOption.feedback}
          </div>
        ) : (
          <p className="lead-note">Выберите вариант, чтобы сравнить его с моим решением и узнать, как он повлияет на сроки.</p>
        )}

        {allAnswered && (
          <div className="callout callout--ok">
            <strong>Мой план на три недели.</strong> Запустить бота на сайте и в Telegram,
            подключить ответы на частые вопросы и сбор заявок в CRM. Пока цену подтверждает менеджер.
            Калькулятор добавим на втором этапе.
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
          {allAnswered && stepIndex === totalSteps - 1 && (
            <button type="button" className="btn" onClick={onClear} disabled={isCleared}>
              {isCleared ? 'Бриф разобран' : 'Завершить разбор'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
