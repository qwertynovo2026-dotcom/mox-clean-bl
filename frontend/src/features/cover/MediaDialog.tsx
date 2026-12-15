import { Maximize2, X, ZoomIn } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';

interface MediaDialogProps {
  title: string;
  onClose: () => void;
  className: string;
  children: ReactNode;
  controls?: ReactNode;
}

export function MediaDialog({ title, onClose, className, children, controls }: MediaDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      className={`media-dialog ${className}`}
      ref={ref}
      aria-label={title}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <header>
        <strong>{title}</strong>
        {controls}
        <button type="button" className="media-close" onClick={onClose} aria-label="Закрыть">
          <X size={22} aria-hidden="true" />
        </button>
      </header>
      {children}
    </dialog>
  );
}

export interface Screenshot {
  name: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  demo?: boolean;
}

interface ScreenshotDialogProps {
  view: Screenshot;
  project: string;
  onClose: () => void;
}

export function ScreenshotDialog({ view, project, onClose }: ScreenshotDialogProps) {
  const [original, setOriginal] = useState(false);
  const [canZoom, setCanZoom] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const action = original ? 'Уменьшить снимок' : 'Показать снимок в исходном размере';
  const fitWidth = view.height > view.width ? '96vw' : `calc((94dvh - 52px) * ${view.width / view.height})`;

  useLayoutEffect(() => {
    const area = viewport.current!;
    const measure = () => setCanZoom(area.clientWidth < view.width);
    const resize = new ResizeObserver(measure);
    resize.observe(area);
    measure();
    return () => resize.disconnect();
  }, [view.width]);

  function toggleSize(event?: MouseEvent<HTMLButtonElement>) {
    const area = viewport.current!;
    const box = area.getBoundingClientRect();
    const x = event?.detail ? event.clientX - box.left : box.width / 2;
    const y = event?.detail ? event.clientY - box.top : box.height / 2;
    // Keep the detail under the pointer in view while changing scale.
    const u = (area.scrollLeft + x) / area.scrollWidth;
    const v = (area.scrollTop + y) / area.scrollHeight;
    setOriginal(!original);
    requestAnimationFrame(() => area.scrollTo(u * area.scrollWidth - x, v * area.scrollHeight - y));
  }

  return (
    <MediaDialog
      title={`${project} · ${view.name}`}
      className="shot-dialog"
      onClose={onClose}
      controls={canZoom &&
        <button type="button" title={action} aria-label={action} onClick={() => toggleSize()}>
          {original ? <Maximize2 size={18} /> : <ZoomIn size={19} />}
          {original ? 'Вписать' : '1:1'}
        </button>
      }
    >
      <div className="shot-scroll" ref={viewport} style={{ width: `min(96vw, ${view.width}px, ${fitWidth})` }}>
        <button
          type="button"
          className="shot-scale"
          aria-label={canZoom ? `${action} · ${view.alt}` : view.alt}
          disabled={!canZoom}
          onClick={toggleSize}
          style={{ width: original ? view.width : `min(100%, ${view.width}px)` }}
        >
          <img src={view.src} alt={view.alt} width={view.width} height={view.height} />
        </button>
      </div>
    </MediaDialog>
  );
}
