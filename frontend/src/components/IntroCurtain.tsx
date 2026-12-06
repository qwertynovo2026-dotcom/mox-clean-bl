import { useEffect } from 'react';
import { Anchor, ArrowRight, ShieldCheck } from 'lucide-react';

interface IntroCurtainProps {
  open: boolean;
  onDismiss: () => void;
}

export function IntroCurtain({ open, onDismiss }: IntroCurtainProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onDismiss]);

  if (!open) return null;

  return (
    <div
      className="intro-curtain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-curtain-title"
      onClick={onDismiss}
    >
      <div className="intro-card">
        <div className="intro-kicker">
          <Anchor size={15} aria-hidden="true" />
          <span>CLEAN BILL OF LADING · MOXU 202612 0</span>
        </div>

        <h2 id="intro-curtain-title" className="intro-title">
          Памятка инспектору: что это за сайт
        </h2>

        <p className="intro-lead">
          Вместо обычного резюме — интерактивный морской коносамент кандидата{' '}
          <strong>Геннадия Шендеровского</strong> на позицию <strong>AI-first Developer</strong> в MOX.
          Вы проверяете груз и за 2–3 минуты выносите решение.
        </p>

        <ol className="intro-steps">
          <li>
            <strong>5 оговорок (№1–№5):</strong> прод-архитектура на VPS, разбор брифа клиента, игра «найди
            реальный баг в AI-коде», протокол освоения стека студии и свободный вопрос.
          </li>
          <li>
            <strong>Живой LLM с тормозами:</strong> в Оговорке №5 работает реальная модель с учётом расходов{' '}
            <strong>Budget Guard</strong> и порогом уверенности <strong>95%</strong> (без выдумок).
          </li>
          <li>
            <strong>Итоговый акт 1/3–3/3:</strong> в конце фиксируется статус («Чистый коносамент» или «На
            созвон») и готовая повестка встречи.
          </li>
        </ol>

        <div className="intro-footer">
          <button type="button" className="btn intro-cta" onClick={onDismiss}>
            <span>Открыть коносамент и начать досмотр</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <span className="intro-hint">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Убирается кликом или тапом в любое место экрана</span>
          </span>
        </div>
      </div>
    </div>
  );
}
