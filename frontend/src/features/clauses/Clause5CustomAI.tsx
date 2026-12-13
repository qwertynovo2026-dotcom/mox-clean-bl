import { StampBadge } from '../../components/StampBadge';
import { FACT_TITLES } from '../../data/billOfLading';
import type { CustomInspectResponse, StampKind } from '../../types/inspection';

interface Clause5CustomAIProps {
  questionInput: string;
  onQuestionInputChange: (next: string) => void;
  loading: boolean;
  errorMsg: string | null;
  onSubmitCustom: (question: string) => Promise<void>;
  lastResult: CustomInspectResponse | null;
}

const PRESET_QUESTIONS = [
  'Какой реальный стек и опыт с FastAPI, Docker и VPS в продакшн-проекте?',
  'Почему переходите из логистики и не будете ли командовать командой?',
  'Какой пиковый RPS выдерживает ваш проект на FastAPI и Docker?',
];

const MODE_LABELS: Record<string, string> = {
  llm: 'Внешний LLM API (проверено по базе фактов)',
  facts_guard_fallback: 'Локальная база фактов (расход $0)',
  llm_error_fallback: 'Резервный режим при сбое API (без домыслов)',
  budget_guard: 'Предохранитель Budget Guard',
  rate_limit_guard: 'Защита Rate Limit',
};

export function Clause5CustomAI({
  questionInput,
  onQuestionInputChange,
  loading,
  errorMsg,
  onSubmitCustom,
  lastResult,
}: Clause5CustomAIProps) {
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    await onSubmitCustom(questionInput);
  };

  const resolveStampKind = (status: CustomInspectResponse['status']): StampKind => {
    if (status === 'cleared') return 'freight_prepaid';
    if (status === 'needs_call') return 'subject_to_call';
    return 'demurrage';
  };

  const formatMatchedSources = (factIds: string[]) => {
    if (factIds.length === 0) {
      return 'нет подтверждающего блока — вынесено на созвон';
    }
    return factIds
      .map((id) => (FACT_TITLES[id] ? `${FACT_TITLES[id]} [${id}]` : id))
      .join('; ');
  };

  return (
    <div className="console-split">
      <div className="console-col console-col--left">
        <div className="chips-row" aria-label="Быстрые примеры вопросов">
          {PRESET_QUESTIONS.map((preset) => (
            <button
              key={preset}
              type="button"
              className="chip-btn"
              disabled={loading}
              onClick={() => onQuestionInputChange(preset)}
            >
              {preset}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label htmlFor="custom-objection-input" className="mono-label">
            Свой вопрос инспектора (5–500 символов · FastAPI + Budget Guard + порог 95%)
          </label>
          <textarea
            id="custom-objection-input"
            className="custom-textarea"
            value={questionInput}
            onChange={(e) => onQuestionInputChange(e.target.value)}
            maxLength={500}
            disabled={loading}
            placeholder="Например: Как контролируется расход токенов и что происходит при падении LLM API?"
          />

          {errorMsg && (
            <div className="callout callout--danger" role="alert">
              {errorMsg}
            </div>
          )}

          <div className="btn-row">
            <button type="submit" className="btn" disabled={loading}>
              {loading ? 'Сканирование через Budget Guard...' : 'Отправить запрос AI →'}
            </button>
            <span className="mono-label">{questionInput.trim().length} / 500</span>
          </div>
        </form>
      </div>

      <div className="console-col console-col--right" aria-live="polite">
        {lastResult ? (
          <div className="detail-panel console-panel">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <StampBadge
                kind={resolveStampKind(lastResult.status)}
                customMain={lastResult.stamp}
                subtitle={lastResult.stamp_sub}
              />
              <span className="mono-label">
                Уверенность: {Math.round(lastResult.confidence * 100)}%
              </span>
            </div>

            <p className="lead-note" style={{ marginTop: 2 }}>
              {lastResult.answer}
            </p>

            <div className="callout" style={{ fontSize: '12px' }}>
              <div>
                <strong>Режим:</strong>{' '}
                {lastResult.mode === 'llm' && lastResult.model
                  ? `LLM (${lastResult.model})`
                  : MODE_LABELS[lastResult.mode] ?? lastResult.mode}
              </div>
              <div style={{ marginTop: 3 }}>
                <strong>Источник (facts_kb):</strong> {formatMatchedSources(lastResult.matched_facts)}
              </div>
              <div style={{ marginTop: 3 }}>
                <strong>Расход:</strong> {lastResult.tokens_used} токенов ·{' '}
                {lastResult.mode === 'facts_guard_fallback'
                  ? '$0.00000'
                  : `$${lastResult.cost_usd.toFixed(5)}`}
              </div>
            </div>
          </div>
        ) : (
          <div className="detail-panel console-panel">
            <div className="detail-meta">ГОТОВНОСТЬ КАНАЛА · /API/INSPECT/CUSTOM</div>
            <p className="lead-note">
              Выберите один из быстрых примеров слева или задайте свой вопрос. Если ответ есть в
              проверенной базе фактов (`≥ 95%`), отсек 05 сфокусируется и получит штамп{' '}
              <strong>ФРАХТ ОПЛАЧЕН</strong>. Если спросите про зарплату или неподтверждённый RPS —
              модель честно перенесёт пункт на созвон.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
