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
          Итак, куда вы попали
        </h2>

        <p className="intro-lead">
          Вы на портовом досмотре для MOX. Вместо очередного PDF-резюме «уверенный пользователь всего» перед
          вами — морской коносамент на один (1) экземпляр AI-first разработчика{' '}
          <strong>Геннадия Шендеровского</strong>.
        </p>

        <ol className="intro-steps">
          <li>
            <strong>5 оговорок к грузу (№1–№5):</strong> разбираем прод на VPS, разруливаем хитрый клиентский
            бриф и ловим реальные баги AI-кода (включая баг этого же сайта, который тихо падал при всех
            зелёных тестах).
          </li>
          <li>
            <strong>Допрос нейросети (№5):</strong> внутри отвечает живая LLM с жёстким счётчиком{' '}
            <strong>Budget Guard</strong> и порогом <strong>95%</strong> — если ответа в фактах нет, модель
            честно сдаётся на созвон, а не фантазирует.
          </li>
          <li>
            <strong>Акт досмотра 1/3–3/3:</strong> через 2–3 минуты на выходе получаете вердикт и готовую
            повестку созвона.
          </li>
        </ol>

        <div className="intro-footer">
          <button type="button" className="btn intro-cta" onClick={onDismiss}>
            <span>Приступить к досмотру</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <span className="intro-hint">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Тап или клик в любое место закроет это окно</span>
          </span>
        </div>
      </div>
    </div>
  );
}
