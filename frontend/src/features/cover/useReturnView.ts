import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';

// Each temporary view gets one Back step. Keep the case URL and any underlying
// view (e.g. the 3D model) intact. A reload starts a fresh document.
export function useReturnView() {
  const key = `folio:${performance.timeOrigin}:${useId()}`;
  const [visible, setVisible] = useState(false);
  const origin = useRef<{ url: string; y: number; trigger: HTMLElement | null; top?: number } | null>(null);

  const open = useCallback(() => {
    if (history.state?.[key]) return;
    const trigger = document.activeElement instanceof HTMLElement && document.activeElement !== document.body
      ? document.activeElement : null;
    origin.current = { url: location.href, y: window.scrollY, trigger, top: trigger?.getBoundingClientRect().top };
    history.pushState({ ...history.state, [key]: true, folioTop: key }, '');
    setVisible(true);
  }, [key]);

  const close = useCallback(() => {
    if (history.state?.folioTop === key) {
      history.back();
      return;
    }
    // Two inline demos can be open at once. Going back here would close the other one.
    if (history.state?.[key]) {
      history.pushState({ ...history.state, [key]: false, folioTop: null }, '');
    }
    setVisible(false);
  }, [key]);

  const switchTo = useCallback((tab: HTMLElement) => {
    // Selecting a screenshot should keep its tab in view, even on a narrow screen.
    origin.current = { url: location.href, y: window.scrollY, trigger: tab, top: tab.getBoundingClientRect().top };
    close();
  }, [close]);

  useLayoutEffect(() => {
    const sync = () => setVisible(Boolean(history.state?.[key]));
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [key]);

  useLayoutEffect(() => {
    if (visible || origin.current?.url !== location.href) return;
    const { y, trigger, top } = origin.current;
    const restore = () => {
      // The recipient or inspection progress may have changed the layout above the case.
      const offset = trigger?.getClientRects().length && top !== undefined
        ? window.scrollY + trigger.getBoundingClientRect().top - top : y;
      window.scrollTo(0, offset);
    };
    restore();
    // Let native dialog teardown and the browser's own history restoration finish first.
    const frame = requestAnimationFrame(() => {
      trigger?.focus({ preventScroll: true });
      restore();
    });
    return () => cancelAnimationFrame(frame);
  }, [visible]);

  return { visible, open, close, switchTo };
}
