import { useRef } from 'react';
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
  'Расскажите о проекте NewLog и его сервере',
  'Какие расчёты есть в FrameCAD?',
  'Как бот играет в домино «Пятёрочка»?',
  'Какой пиковый RPS выдерживает проект?',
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
  const inputRef = useRef<HTMLTextAreaElement>(null);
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
      .map((id) => (FACT_TITLES[id] ? FACT_TITLES[id] : id))
      .join('; ');
  };

  return (
    <div className="console-split">
      <div className="console-col console-col--left">
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label htmlFor="custom-objection-input" className="mono-label">
            Вопрос о моей работе (5–500 символов)
          </label>
          <textarea
            ref={inputRef}
            id="custom-objection-input"
            className="custom-textarea"
            value={questionInput}
            onChange={(e) => onQuestionInputChange(e.target.value)}
            maxLength={500}
            disabled={loading}
            placeholder="Какой у вас опыт работы с Python и Docker?"
          />

          {errorMsg && (
            <div className="callout callout--danger" role="alert">
              {errorMsg}
            </div>
          )}

          <div className="btn-row">
            <button type="submit" className="btn" disabled={loading}>
              {loading ? 'Ищу ответ…' : 'Задать вопрос →'}
            </button>
            <span className="mono-label">{questionInput.trim().length} / 500</span>
          </div>
        </form>
        <div className="detail-meta">Примеры вопросов</div>
        <div className="chips-row" aria-label="Быстрые примеры вопросов">
          {PRESET_QUESTIONS.map((preset) => (
            <button
              key={preset}
              type="button"
              className="chip-btn"
              disabled={loading}
              onClick={() => {
                onQuestionInputChange(preset);
                inputRef.current?.focus();
              }}
            >
              {preset}
            </button>
          ))}
        </div>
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

            <div className="callout" >
              <div>
                <strong>Режим:</strong>{' '}
                {lastResult.mode === 'llm' && lastResult.model
                  ? `LLM (${lastResult.model})`
                  : MODE_LABELS[lastResult.mode] ?? lastResult.mode}
              </div>
              <div style={{ marginTop: 3 }}>
                <strong>Источник:</strong> {formatMatchedSources(lastResult.matched_facts)}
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
            <div className="detail-meta">Как работает ассистент</div>
            <p className="lead-note">
              Выберите пример или задайте свой вопрос. Ассистент опирается на сведения о моих проектах
              и опыте. Если данных не хватает или оценка уверенности ниже 95%, вопрос попадёт
              в список для личного разговора.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
