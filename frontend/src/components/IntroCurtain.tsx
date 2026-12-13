import { useEffect, useState } from 'react';
import { ArrowRight, Building2, ScanLine, ShieldCheck } from 'lucide-react';

interface IntroCurtainProps {
  open: boolean;
  initialCompany: string;
  onStart: (companyName: string, skipped: boolean) => void;
}

export function IntroCurtain({ open, initialCompany, onStart }: IntroCurtainProps) {
  const [companyInput, setCompanyInput] = useState(initialCompany);

  useEffect(() => {
    setCompanyInput(initialCompany);
  }, [initialCompany, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onStart(companyInput.trim(), !companyInput.trim());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, companyInput, onStart]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = companyInput.trim();
    onStart(cleaned, !cleaned);
  };

  return (
    <div
      className="intro-curtain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-curtain-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onStart(companyInput.trim(), !companyInput.trim());
        }
      }}
    >
      <div className="intro-card">
        <div className="intro-kicker">
          <ScanLine size={15} aria-hidden="true" />
          <span>ИДК-ПОРТАЛ · GENU 202601 6 · ЛИЧНОЕ ПОРТФОЛИО</span>
        </div>

        <h2 id="intro-curtain-title" className="intro-title">
          Куда вы попали: X-Ray досмотр инженера
        </h2>

        <p className="intro-lead">
          Вместо обычного PDF-резюме перед вами — таможенный рентген-портал на контейнер{' '}
          <strong>Геннадия Шендеровского</strong> (AI-first Developer). Прогоните 5 отсеков через
          сканер: по мере проверки мутный рентген проясняется и получает штамп соответствия.
        </p>

        <ol className="intro-steps">
          <li>
            <strong>Отсеки 01–04:</strong> прод-архитектура на VPS, разбор клиентского брифа,
            поиск 6 реальных багов AI-кода и 4-шаговый протокол входа в незнакомый стек.
          </li>
          <li>
            <strong>Отсек 05 (Live AI):</strong> живая LLM со счётчиком <strong>Budget Guard</strong>{' '}
            и порогом уверенности <strong>95%</strong> — без фактов в базе модель честно выносит
            вопрос на созвон.
          </li>
          <li>
            <strong>На выходе:</strong> интерактивный «Чистый коносамент» (PDF / текст) и повестка
            созвона за 2–3 минуты.
          </li>
        </ol>

        <form className="intro-company-form" onSubmit={handleSubmit}>
          <label htmlFor="intro-company-input" className="intro-company-label">
            <Building2 size={14} aria-hidden="true" />
            <span>Компания или команда (необязательно, без личных данных)</span>
          </label>
          <input
            id="intro-company-input"
            type="text"
            className="intro-company-input"
            maxLength={80}
            value={companyInput}
            onChange={(e) => setCompanyInput(e.target.value)}
            placeholder="Например: Avito, T-Bank, Product Studio — или оставьте пустым"
          />
          <div className="intro-company-hint">
            Если указать название, оно красиво подставится в графу «Получатель» на бланке коносамента
            и отметится в журнале визитов. Можно пропустить в один клик.
          </div>

          <div className="intro-footer">
            <button type="submit" className="btn intro-cta">
              <span>Запустить X-Ray досмотр</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn--secondary intro-skip-btn"
              onClick={() => onStart('', true)}
            >
              Пропустить анонимно
            </button>
          </div>
        </form>

        <div className="intro-privacy-note">
          <ShieldCheck size={13} aria-hidden="true" />
          <span>Личные данные не собираются · Esc или клик по фону закроет это окно</span>
        </div>
      </div>
    </div>
  );
}
