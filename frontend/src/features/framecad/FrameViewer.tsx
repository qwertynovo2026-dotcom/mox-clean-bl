import { ArrowLeft, ArrowRight, Boxes, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createFrameScene, type Inspection } from './frameScene';
import './viewer.css';

const stages = ['Сваи', 'Пол', 'Стены', 'Чердак', 'Крыша'];
const turn = Math.PI / 8;
const scale = 1.2;
const commands = [
  { title: 'Повернуть влево', Icon: ArrowLeft, dx: -turn, zoom: 1 },
  { title: 'Повернуть вправо', Icon: ArrowRight, dx: turn, zoom: 1 },
  { title: 'Отдалить', Icon: Minus, dx: 0, zoom: 1 / scale },
  { title: 'Приблизить', Icon: Plus, dx: 0, zoom: scale },
];

interface FrameViewerProps {
  onClose: () => void;
  inspection: Inspection;
  setInspection: (mode: Inspection) => void;
}

export default function FrameViewer({ onClose, inspection, setInspection }: FrameViewerProps) {
  const [unavailable, setUnavailable] = useState(false);
  const [tilted, setTilted] = useState(false);
  const [stage, setStage] = useState(stages.length - 1);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createFrameScene> | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; axis?: 'x' | 'y' } | null>(null);

  useEffect(() => {
    const element = canvas.current;
    if (!element || unavailable) return;
    const fallback = () => setUnavailable(true);
    try {
      const context = element.getContext('webgl2', { alpha: true, antialias: true });
      if (!context) return fallback();
      scene.current = createFrameScene(element, context, setTilted);
    } catch {
      return fallback();
    }
    element.addEventListener('webglcontextlost', fallback);
    return () => {
      element.removeEventListener('webglcontextlost', fallback);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [unavailable]);

  useEffect(() => {
    scene.current?.show(stage, inspection);
  }, [stage, inspection]);

  function onKey(event: KeyboardEvent<HTMLCanvasElement>) {
    const view = scene.current;
    if (!view || event.ctrlKey || event.altKey || event.metaKey) return;
    switch (event.key) {
      case 'ArrowLeft': view.move(-turn, 0); break;
      case 'ArrowRight': view.move(turn, 0); break;
      case 'ArrowUp': view.move(0, .15); break;
      case 'ArrowDown': view.move(0, -.15); break;
      case '+': case '=': view.move(0, 0, scale); break;
      case '-': view.move(0, 0, 1 / scale); break;
      case 'Home': case '0': view.reset(); break;
      default: return;
    }
    event.preventDefault();
  }

  function rotate(event: PointerEvent<HTMLCanvasElement>) {
    const last = drag.current;
    if (last?.id !== event.pointerId) return;
    const dx = last.x - event.clientX, dy = event.clientY - last.y;
    if (!last.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) return;
      // Only a deliberate change of view can leave the level orbit.
      last.axis = tilted && event.pointerType !== 'touch' && Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
    }
    if (last.axis === 'x') scene.current?.move(dx * .01, 0);
    else scene.current?.move(0, dy * .006);
    last.x = event.clientX;
    last.y = event.clientY;
  }

  if (unavailable) {
    return (
      <div className="cad-view cad-fallback" role="status">
        <p>Не удалось открыть 3D-модель. Для неё нужен WebGL 2. Каркас и план можно посмотреть на снимках.</p>
        <button type="button" onClick={onClose}>Вернуться к снимкам</button>
      </div>
    );
  }

  return (
    <div className="cad-view" role="group" aria-label="Просмотр каркаса дома">
      <div className="cad-head">
        <span>AS-2342</span>
        <strong aria-live="polite">
          {inspection ? 'Опирание балок' : `0${stage + 1} / ${stages[stage]}`}
        </strong>
        <button type="button" title="Вернуться к снимкам" aria-label="Вернуться к снимкам" onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="3D-модель каркаса AS-2342"
        aria-description="Влево и вправо — поворот. Кнопка «Наклон» или стрелки вверх и вниз меняют угол обзора. Плюс и минус меняют масштаб. Ноль возвращает исходный ракурс."
        onKeyDown={onKey}
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }}
        onLostPointerCapture={() => { drag.current = null; }}
        onPointerMove={rotate}
      />
      <div className="cad-camera" role="group" aria-label="Камера">
        <span>Вращайте модель</span>
        <button type="button" onClick={() => scene.current?.front()}>Фасад</button>
        <button type="button" className="cad-tilt" aria-pressed={tilted}
          title={tilted ? 'Вернуть горизонтальный обзор' : 'Посмотреть на каркас сверху под углом'}
          onClick={() => scene.current?.toggleTilt()}>
          Наклон
        </button>
        {commands.map(({ title, Icon, dx, zoom }) => (
          <button type="button" key={title} aria-label={title} title={title} onClick={() => scene.current?.move(dx, 0, zoom)}>
            <Icon size={17} />
          </button>
        ))}
        <button type="button" aria-label="Сбросить ракурс" title="Сбросить ракурс" onClick={() => scene.current?.reset()}>
          <RotateCcw size={16} />
        </button>
      </div>
      {inspection ? (
        <>
          <div className="cad-stages" role="group" aria-label="Состояние узла">
            <button type="button" aria-pressed={inspection === 'before'} onClick={() => setInspection('before')}>Без прогона</button>
            <button type="button" aria-pressed={inspection === 'after'} onClick={() => setInspection('after')}>С прогоном</button>
          </div>
          <p className="cad-explanation" aria-live="polite">
            {inspection === 'before'
              ? <><b>14 концов балок</b> остались без опоры над спальней.</>
              : <><b>14 концов балок</b> опираются на <strong>прогон из трёх досок</strong>.</>}
            {' '}Показана геометрия. Прочность ещё предстоит проверить.
          </p>
        </>
      ) : (
        <div className="cad-stages" role="group" aria-label="Этап сборки">
          {stages.map((label, index) => (
            <button key={label} type="button" aria-pressed={index === stage} onClick={() => setStage(index)}>
              {label}
            </button>
          ))}
        </div>
      )}
      <button type="button" className="cad-inspect" onClick={() => setInspection(inspection ? null : 'before')}>
        <Boxes size={18} aria-hidden="true" />
        {inspection ? 'Вернуться к сборке' : 'Показать 14 концов балок'}
      </button>
    </div>
  );
}
