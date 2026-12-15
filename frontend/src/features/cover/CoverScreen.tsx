import { ArrowDown, ArrowUp, ArrowUpRight, Menu, ScanLine, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { ActiveTab, ClauseId } from '../../types/inspection';
import { PortfolioProjects } from './PortfolioProjects';
import { ShipDiagram } from './ShipDiagram';
import { ProjectScanner } from '../scanner/ProjectScanner';

interface CoverScreenProps {
  initialCompany: string;
  hasProgress: boolean;
  clearedCount: number;
  allClean: boolean;
  onEnterScanner: (companyName: string, skipped: boolean, bay?: ClauseId) => void;
  onJumpTab: (tab: Exclude<ActiveTab, 'inspect'>, companyName: string) => void;
}

const TELEGRAM = 'https://t.me/NewVoshod';
const GITHUB = 'https://github.com/qwertynovo2026-dotcom';

function Masthead({ onTechnologies }: { onTechnologies: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);

  function closeMenu() {
    setExpanded(false);
    menu.current?.focus({ preventScroll: true });
  }

  return (
    <header className="folio-width folio-masthead"
      onKeyDown={event => {
        if (expanded && event.key === 'Escape') closeMenu();
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
      }}
    >
      <a className="folio-mark" onClick={() => setExpanded(false)} href="#portfolio" aria-label="Чистый коносамент, в начало">
        <svg width="41" height="36" viewBox="0 0 41 36" aria-hidden="true">
          <path fill="currentColor" d="M1 4h16v13H1zM20 4h17l-5 6.5 5 6.5H20zM1 20h36l-7 9H8z"/>
          <path fill="var(--folio-red)" d="M1 32h36v2H1z"/>
          <path fill="var(--folio-paper)" d="m1 4 16 13V4z"/>
        </svg>
        <span>Чистый коносамент</span>
      </a>
      <button ref={menu} className="folio-menu" type="button" aria-controls="folio-links"
        aria-label={expanded ? 'Закрыть меню' : 'Открыть меню'} aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}>
        {expanded ? <X size={23} /> : <Menu size={23} />}
      </button>
      <nav id="folio-links" className="folio-links" aria-label="Разделы портфолио"
        onClick={() => setExpanded(false)}>
        <a href="#inspection">Что внутри</a>
        <a href="#projects">Проекты</a>
        <a href="#process">Как я работаю</a>
        <button type="button" onClick={() => {
          if (expanded) closeMenu();
          onTechnologies();
        }}>Технологии</button>
        <a href="#about">Обо мне и контакты</a>
      </nav>
      <div className="folio-social">
        <a href={GITHUB} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={16} /></a>
        <a href={TELEGRAM} target="_blank" rel="noreferrer">Telegram <ArrowUpRight size={16} /></a>
      </div>
    </header>
  );
}

export function CoverScreen({
  initialCompany,
  hasProgress,
  clearedCount,
  allClean,
  onEnterScanner,
  onJumpTab,
}: CoverScreenProps) {
  const company = initialCompany.trim();
  const inspect = (bay?: ClauseId) => onEnterScanner(company, !company, bay);
  const scannerLabel = hasProgress && !allClean ? 'Продолжить досмотр' : 'Открыть досмотр';

  return (
    <div className="folio" id="portfolio">
      <Masthead onTechnologies={() => onJumpTab('manifest', company)} />
      <main>
        <section className="folio-width folio-hero" aria-labelledby="folio-name">
          <div className="folio-intro">
            <div className="folio-eyebrow">
              <span className="folio-rule" /> Новороссийск · Удалённая работа
            </div>
            {initialCompany && <p className="folio-for">Для {initialCompany}</p>}
            <h1 id="folio-name">Геннадий<br />Шендеровский</h1>
            <p className="folio-role">Разработчик на Python и TypeScript</p>
            <p className="folio-summary">
              В портовой логистике я сравнивал ставки перевозчиков вручную. Чтобы собрать их в одном месте, я создал
              {' '}<a href="#newlog">NewLog AI</a>. Ещё я разрабатываю САПР для каркасных домов и пишу браузерные игры.
            </p>
            <div className="folio-actions">
              <a className="folio-button" href="#projects">
                Посмотреть проекты <ArrowDown size={18} />
              </a>
              <button type="button" className="folio-secondary" onClick={() => inspect()}>
                <ScanLine size={19} /> {hasProgress ? scannerLabel : 'Досмотр · 5 заданий'}
              </button>
            </div>
          </div>
          <ShipDiagram />
        </section>

        <section id="inspection" className="folio-inspection" aria-labelledby="cargo-heading">
          <ProjectScanner />
          <div className="folio-width folio-inspection-entry">
            <div>
              <h3>Интерактивный досмотр</h3>
              <p>Выберите любое из пяти заданий. Можно разобрать бриф клиента, найти ошибку в коде или спросить AI о моих проектах.</p>
            </div>
            <div className="folio-actions">
              <button type="button" className="folio-button" onClick={() => inspect()}>
                <ScanLine size={19} /> {scannerLabel}
              </button>
              {hasProgress && (
                <button type="button" className="folio-text" onClick={() => onJumpTab('certificate', company)}>
                  Акт досмотра · {clearedCount}/5
                </button>
              )}
            </div>
          </div>
        </section>

        <PortfolioProjects onInspect={inspect} />

        <section id="process" className="folio-width folio-split folio-story" aria-labelledby="process-heading">
          <div>
            <div className="folio-eyebrow">Из судового журнала</div>
            <h2 id="process-heading">Как я работаю</h2>
          </div>
          <div>
            <h3>Что пропустили семь тестов</h3>
            <p>Я использую AI для написания кода. Когда проверял ассистента для этого сайта,
              запустил тесты без ключа API. Все семь прошли, а с ключом запрос даже не доходил до модели.</p>
            <p>При ревью нашли ошибку в шаблоне запроса. Я исправил подстановку данных и добавил
              тест с имитацией ответа модели. Теперь эта ошибка есть в шестом раунде игры.</p>
            <div className="folio-actions">
              <button type="button" className="folio-button" onClick={() => inspect('clause-3')}>Найти ошибку в коде</button>
              <div className="folio-reading">
                <button type="button" className="folio-text" onClick={() => onJumpTab('worklog', company)}>Судовой журнал</button>
                <button type="button" className="folio-text" onClick={() => onJumpTab('manifest', company)}>Технологии</button>
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="folio-width folio-split folio-story folio-about" aria-labelledby="about-heading">
          <header>
            <div className="folio-eyebrow">Новороссийск · МСК</div>
            <h2 id="about-heading">Обо мне</h2>
          </header>
          <img
            className="folio-portrait"
            src="/portfolio/gennady-shenderovsky.jpg"
            alt="На рисунке Геннадий Шендеровский стоит у перил набережной. Вдали видны корабли и горы."
            width={710}
            height={1272}
            loading="lazy"
            decoding="async"
          />
          <div>
            <p>В Новороссийске я работал с морскими и мультимодальными перевозками.
              Подбирал маршруты, договаривался с перевозчиками и считал стоимость доставки.
              Так я узнал, сколько времени уходит на разбор писем и сверку прайсов.</p>
            <p>Опыт разработки я получил на собственных проектах. Сейчас ищу удалённую работу
              на полный день. Хочу и дальше работать над автоматизацией заявок, документов и расчётов.</p>
            <div className="folio-actions">
              <a className="folio-button" href={TELEGRAM} target="_blank" rel="noreferrer">
                Написать в Telegram <ArrowUpRight size={17} />
              </a>
              <a className="folio-text" href="mailto:gennadiynovo@gmail.com">gennadiynovo@gmail.com</a>
              <button type="button" className="folio-text" onClick={() => inspect('clause-5')}>Спросить AI обо мне</button>
            </div>
          </div>
        </section>
      </main>
      <footer className="folio-width folio-footer">
        <a href={TELEGRAM} target="_blank" rel="noreferrer">@NewVoshod <ArrowUpRight size={16} /></a>
        <a href={GITHUB} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={16} /></a>
        <a href="#portfolio">Наверх <ArrowUp size={16} /></a>
      </footer>
    </div>
  );
}
