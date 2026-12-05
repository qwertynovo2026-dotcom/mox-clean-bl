import { StampBadge } from '../../components/StampBadge';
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
  'Есть ли опыт программирования драйверов ядра Linux на Rust?',
];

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

  return (
    <div className="clause-body">
      <p className="lead-note">
        <strong>Живой серверный AI + порог 95%:</strong> задайте любое собственное возражение или
        вопрос к кандидату. Запрос пойдёт на FastAPI <code>/api/inspect/custom</code>, пройдёт
        проверку <strong>Budget Guard</strong> и ответит строго по базе фактов{' '}
        <code>facts_kb.py</code>. Если уверенность ниже 95% — модель не выдумывает ответ, а ставит
        штамп на созвон.
      </p>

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

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <label htmlFor="custom-objection-input" className="mono-label">
          Возражение или вопрос инспектора (5–500 символов)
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
            {loading ? 'Проверка Budget Guard и базы фактов...' : 'Отправить запрос инспектора'}
          </button>
          <span className="mono-label">{questionInput.trim().length} / 500</span>
        </div>
      </form>

      {lastResult && (
        <div className="detail-panel" aria-live="polite">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <StampBadge
              kind={resolveStampKind(lastResult.status)}
              customMain={lastResult.stamp}
              subtitle={lastResult.stamp_sub}
            />
            <span className="mono-label">
              Уверенность: {Math.round(lastResult.confidence * 100)}% · режим: {lastResult.mode}
            </span>
          </div>

          <p className="lead-note" style={{ marginTop: 4 }}>
            {lastResult.answer}
          </p>

          <div className="detail-meta">
            Токены: {lastResult.tokens_used} · Стоимость: ${lastResult.cost_usd.toFixed(5)} · Факты:{' '}
            {lastResult.matched_facts.length > 0 ? lastResult.matched_facts.join(', ') : 'нет прямого совпадения'}
          </div>
        </div>
      )}
    </div>
  );
}
