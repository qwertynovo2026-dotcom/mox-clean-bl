import { ArrowRight, ArrowUpRight, Box, MailOpen, Play, RotateCcw, X, ZoomIn } from 'lucide-react';
import { lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Inspection } from '../framecad/frameScene';
import { MediaDialog, ScreenshotDialog, type Screenshot } from './MediaDialog';
import { useReturnView } from './useReturnView';
import { Clause1Production } from '../clauses/Clause1Production';
import { DominoMove } from './DominoMove';
import { PORTFOLIO_CASES } from '../../data/portfolio';
import type { ClauseId } from '../../types/inspection';
import './projects.css';

type Project = (typeof PORTFOLIO_CASES)[number];
type Inspect = (bay?: ClauseId) => void;
const FrameViewer = lazy(() => import('../framecad/FrameViewer').catch(() => ({
  default: ({ onClose }: { onClose: () => void }) => (
    <button type="button" className="project-action" onClick={onClose}>Модель не загрузилась. Вернуться к снимкам</button>
  ),
})));

function RatesDemo({ onClose }: { onClose: () => void }) {
  return (
    <MediaDialog title="NewLog AI · Деморежим" className="rates-demo" onClose={onClose}>
      <video controls playsInline autoPlay muted src="/portfolio/newlog-demo.mp4" aria-describedby="rates-description" />
      <p id="rates-description">В NewLog AI сравниваю базовый тариф и цену со сборами за полгода на маршруте Шанхай → Новороссийск.</p>
      <p className="rates-touch-tip">Чтобы рассмотреть график, разверните видео на весь экран и поверните телефон.</p>
    </MediaDialog>
  );
}

function ShipmentExample({ onClose, onVideo }: { onClose: () => void; onVideo: () => void }) {
  const [hasReply, setHasReply] = useState(false);

  return (
    <figure className="shipment-example">
      <figcaption className="project-index">
        <MailOpen size={17} aria-hidden="true" />
        Учебная заявка
        <button type="button" onClick={onClose} aria-label="Вернуться к снимкам"><X size={19} /></button>
      </figcaption>
      <blockquote>
        «Добрый день! Сколько будет стоить отправить мебель из Шанхая в Новороссийск?
        Нужен один 40-футовый контейнер».
      </blockquote>
      <div aria-live="polite">
        {hasReply && <p className="shipment-reply">«Уточнили на фабрике, груз будет готов 18 мая».</p>}
        <dl>
          <div>
            <dt>Маршрут</dt>
            <dd>Шанхай → Новороссийск</dd>
          </div>
          <div>
            <dt>Груз</dt>
            <dd>Мебель</dd>
          </div>
          <div>
            <dt>Контейнер</dt>
            <dd>1 × 40′</dd>
          </div>
          <div>
            <dt>Готовность груза</dt>
            <dd className={hasReply ? '' : 'shipment-missing'}>{hasReply ? '18 мая' : 'Нужно уточнить'}</dd>
          </div>
        </dl>
        <p className="shipment-status">
          {hasReply
            ? 'Теперь сравним ставки с учётом сборов на этом маршруте.'
            : 'Чтобы подобрать ставку, нужно узнать дату готовности груза.'}
        </p>
      </div>
      <div className="project-actions">
        <button type="button" className="project-action" aria-haspopup={hasReply ? 'dialog' : undefined}
          onClick={hasReply ? onVideo : () => setHasReply(true)}>
          {hasReply ? <><Play size={16} aria-hidden="true" /> Сравнить ставки · 0:16</>
            : <>Добавить ответ клиента <ArrowRight size={17} aria-hidden="true" /></>}
        </button>
        {hasReply && <button type="button" className="project-action" onClick={() => setHasReply(false)}>
          <RotateCcw size={16} aria-hidden="true" /> К письму
        </button>}
      </div>
    </figure>
  );
}

const frameViews: Screenshot[] = [
  { name: 'Каркас', src: '/portfolio/framecad-frame.png', alt: 'Каркас AS-2342 с балками чердачного перекрытия в FrameCAD AI', width: 1280, height: 720 },
  { name: '2D-план', src: '/portfolio/framecad-plan.png', alt: 'План того же дома с размерами, опорами и перегородками', width: 1280, height: 720 },
];

const newLogViews: Screenshot[] = [
  { name: 'Сделки', src: '/portfolio/newlog-deals.png', alt: 'Воронка сделок по этапам', width: 1920, height: 798 },
  { name: 'Заявка', src: '/portfolio/newlog-request.png', alt: 'Запрос на перевозку мебели в контейнере 40 HC', width: 1440, height: 840, demo: true },
  { name: 'Ставки', src: '/portfolio/newlog-rates.png', alt: 'Сравнение ставок на перевозку из Шанхая в Новороссийск', width: 1152, height: 610, demo: true },
  { name: 'Сводка', src: '/portfolio/newlog-dashboard.png', alt: 'План дня, движение судов и заявки в работе', width: 1896, height: 2733 },
];

function FeaturedProject({ item, onInspect }: { item: Project; onInspect: Inspect }) {
  const isNewLog = item.id === 'newlog';
  const views = isNewLog ? newLogViews : frameViews;
  const [selected, setSelected] = useState(views[0]);
  const [inspection, setInspection] = useState<Inspection>(null);
  const preview = useRef<HTMLDivElement>(null);
  const demo = useReturnView();
  const video = useReturnView();
  const snapshot = useReturnView();
  const view = demo.visible ? null : selected;
  const isTall = view && view.height > view.width;

  function reveal() {
    const panel = preview.current;
    if (!panel) return;
    panel.focus({ preventScroll: true });
    const box = panel.getBoundingClientRect();
    if (box.top < 0 || box.bottom > window.innerHeight) {
      panel.scrollIntoView({ block: box.height > window.innerHeight ? 'start' : 'center', behavior: 'instant' });
    }
  }

  useLayoutEffect(() => {
    if (demo.visible) reveal();
  }, [demo.visible]);

  function showDemo(mode: Inspection) {
    setInspection(mode);
    if (demo.visible) reveal();
    else demo.open();
  }

  const mainAction = (
    <div className="project-actions project-demo-actions">
      <button type="button" className="folio-button" aria-controls={`preview-${item.id}`}
        onClick={() => showDemo(isNewLog ? null : 'before')}>
        {isNewLog ? <><MailOpen size={18} /> Разобрать письмо клиента</>
          : <><Box size={18} /> Показать балки без опоры в 3D</>}
      </button>
      {isNewLog && <button type="button" className="project-action" aria-haspopup="dialog"
        aria-label="Сравнение ставок · 0:16" onClick={video.open}>
        <Play size={16} aria-hidden="true" /> Ставки · 0:16
      </button>}
    </div>
  );
  return (
    <>
      <ProjectText item={item} mainAction={mainAction} />
      <div className="frame-preview" id={`preview-${item.id}`} tabIndex={-1} ref={preview}
        role="group" aria-label={isNewLog ? 'Демонстрация NewLog AI' : 'Модель FrameCAD AI'}>
        <div className="frame-options" role="group" aria-label={isNewLog ? 'Экраны NewLog AI' : 'Вид модели AS-2342'}>
          {views.map((item) => (
            <button type="button" key={item.src} aria-pressed={item === view} onClick={event => {
              setSelected(item);
              if (demo.visible) demo.switchTo(event.currentTarget);
            }}>
              {item.name}
            </button>
          ))}
          <button type="button" className="frame-interactive" aria-pressed={!view}
            onClick={() => showDemo(null)}>
            {isNewLog ? 'Пример' : <><Box size={16} aria-hidden="true" /> Вращать 3D</>}
          </button>
          {view && !isNewLog && (
            <button type="button" className="frame-expand" aria-label="Увеличить снимок" aria-haspopup="dialog" onClick={snapshot.open}>
              <ZoomIn size={21} aria-hidden="true" />
            </button>
          )}
        </div>
        {view ? (
          <figure>
            <button type="button" className={isTall ? 'frame-image frame-image--tall' : 'frame-image'}
              aria-label={`Увеличить · ${view.alt}`} aria-haspopup="dialog" onClick={snapshot.open}>
              <img key={view.src} src={view.src} alt={view.alt} loading="lazy" width={view.width} height={view.height} />
              <ZoomIn className="frame-zoom" size={24} aria-hidden="true" />
            </button>
            <figcaption aria-live="polite">
              {isNewLog ? (
                <>
                  <span>{view.alt} · {view.demo ? 'Деморежим' : 'Вымышленные клиенты'}</span>
                  <button type="button" className="project-action" aria-haspopup="dialog" onClick={snapshot.open}>
                    {isTall ? 'Вся сводка' : 'Увеличить'} <ZoomIn size={19} aria-hidden="true" />
                  </button>
                </>
              ) : 'AS-2342 · Предварительная модель для инженерной проверки'}
            </figcaption>
          </figure>
        ) : isNewLog ? <ShipmentExample onClose={demo.close} onVideo={video.open} /> : (
          <Suspense fallback={<p className="frame-loading" role="status">Загружаю модель AS-2342…</p>}>
            <FrameViewer onClose={demo.close} inspection={inspection} setInspection={setInspection} />
          </Suspense>
        )}
      </div>
      <ProjectDetails item={item} onInspect={onInspect} />
      {snapshot.visible && <ScreenshotDialog project={item.title} view={selected} onClose={snapshot.close} />}
      {video.visible && <RatesDemo onClose={video.close} />}
    </>
  );
}

function NewLogArchitecture() {
  const view = useReturnView();
  return (
    <>
      <button type="button" className="project-action" onClick={view.open} aria-haspopup="dialog">
        Архитектура NewLog <ArrowRight size={17} aria-hidden="true" />
      </button>
      {view.visible && (
        <MediaDialog title="Как устроен NewLog AI" className="architecture-dialog" onClose={view.close}>
          <Clause1Production />
        </MediaDialog>
      )}
    </>
  );
}

function ProjectText({ item, mainAction }: { item: Project; mainAction?: ReactNode }) {
  return (
    <div className="project-text">
      <div className="project-index"><span>{item.code}</span> {item.role}</div>
      <h3 id={`title-${item.id}`}>{item.title}</h3>
      <p>{item.summary}</p>
      <p>{item.impact}</p>
      {mainAction}
    </div>
  );
}

const detailTitles = {
  newlog: 'Что нужно для 14-дневного пилота',
  framecad: 'Как я проверяю расчёты и опоры',
  domino: 'Сыграть дубль или закрыть четвёрку?',
  'clean-bl': 'Как я проверяю ответы AI',
};

function ProjectDetails({ item, onInspect }: { item: Project; onInspect: Inspect }) {
  return (
    <div className="project-text project-details">
      <details>
        <summary>{detailTitles[item.id]}</summary>
        {item.id === 'framecad' && (
          <p>Для балки на нескольких опорах ядро рассчитывает реакцию каждой опоры.
            Затем проверяет равновесие по силам и моментам. Отдельная проверка по координатам
            показывает, есть ли контакт между деталями.</p>
        )}
        <p>{item.story}</p>
        {item.id === 'domino' && <DominoMove />}
        <p className="project-tools">{item.stack.join(' · ')}</p>
      </details>
      <div className="project-actions">
        {item.id === 'clean-bl' && (
          <button type="button" className="project-action" onClick={() => onInspect('clause-3')}>
            Игра «Найди ошибку» <ArrowRight size={17} aria-hidden="true" />
          </button>
        )}
        {item.linkUrl && (
          <a className="project-action" href={item.linkUrl} target="_blank" rel="noreferrer">
            {item.linkLabel ?? 'GitHub'} <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        )}
        {item.id === 'newlog' && <NewLogArchitecture />}
      </div>
      {item.id === 'domino' && <p className="project-wait">Первый запуск игры может занять больше 30 секунд.</p>}
    </div>
  );
}

export function PortfolioProjects({ onInspect }: { onInspect: Inspect }) {
  return (
    <section id="projects" className="folio-projects" aria-labelledby="projects-heading">
      <h2 id="projects-heading">Избранные проекты</h2>
      <div className="project-register">
        {PORTFOLIO_CASES.map((item) => (
          <article key={item.id} id={item.id} aria-labelledby={`title-${item.id}`}>
            {item.id === 'newlog' || item.id === 'framecad'
              ? <FeaturedProject item={item} onInspect={onInspect} />
              : (
                <>
                  <ProjectText item={item} />
                  <ProjectDetails item={item} onInspect={onInspect} />
                </>
              )}
          </article>
        ))}
      </div>
    </section>
  );
}
