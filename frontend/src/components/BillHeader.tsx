import { Lock, Unlock } from 'lucide-react';
import { useRef, useState } from 'react';
import { BL_REQUISITES } from '../data/billOfLading';
import type { ActiveTab, ClauseId, StampKind } from '../types/inspection';
import { StampBadge } from './StampBadge';

interface EarnedStampItem {
  kind: StampKind;
  subtitle?: string;
  stampedAt?: string;
}

interface BillHeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  earnedStamps: EarnedStampItem[];
  sealBroken: boolean;
  sealBrokenAt: string | null;
  onBreakSeal: () => void;
  onQuickJumpToClause: (clauseId: ClauseId) => void;
}

function SignalFlagM() {
  return (
    <svg width="28" height="20" viewBox="0 0 28 20" aria-hidden="true">
      <rect width="28" height="20" fill="#1D4E89" stroke="#102A43" strokeWidth="1" />
      <line x1="0" y1="0" x2="28" y2="20" stroke="#FAF6EC" strokeWidth="4" />
      <line x1="28" y1="0" x2="0" y2="20" stroke="#FAF6EC" strokeWidth="4" />
    </svg>
  );
}

function SignalFlagO() {
  return (
    <svg width="28" height="20" viewBox="0 0 28 20" aria-hidden="true">
      <polygon points="0,0 28,0 28,20" fill="#C92A2A" />
      <polygon points="0,0 0,20 28,20" fill="#EAB308" />
      <rect width="28" height="20" fill="none" stroke="#102A43" strokeWidth="1" />
    </svg>
  );
}

function SignalFlagX() {
  return (
    <svg width="28" height="20" viewBox="0 0 28 20" aria-hidden="true">
      <rect width="28" height="20" fill="#FAF6EC" stroke="#102A43" strokeWidth="1" />
      <rect x="11" y="0" width="6" height="20" fill="#1D4E89" />
      <rect x="0" y="7" width="28" height="6" fill="#1D4E89" />
    </svg>
  );
}

export function GuillocheBar({ bottom = false }: { bottom?: boolean }) {
  return (
    <svg
      className={`guilloche-pattern-bar ${bottom ? 'guilloche-pattern-bar--bottom' : ''}`}
      viewBox="0 0 800 12"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id="guillocheWave" width="40" height="12" patternUnits="userSpaceOnUse">
          <path
            d="M0 6 Q 10 1, 20 6 T 40 6"
            fill="none"
            stroke="#102A43"
            strokeWidth="1"
            opacity="0.45"
          />
          <path
            d="M0 6 Q 10 11, 20 6 T 40 6"
            fill="none"
            stroke="#8B7E6A"
            strokeWidth="0.9"
            opacity="0.55"
          />
        </pattern>
      </defs>
      <rect width="800" height="12" fill="url(#guillocheWave)" />
    </svg>
  );
}

export function BillHeader({
  activeTab,
  onSelectTab,
  earnedStamps,
  sealBroken,
  sealBrokenAt,
  onBreakSeal,
  onQuickJumpToClause,
}: BillHeaderProps) {
  const dragStartX = useRef<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (sealBroken) return;
    dragStartX.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (sealBroken || dragStartX.current === null) return;
    const delta = Math.max(0, Math.min(72, e.clientX - dragStartX.current));
    setDragOffset(delta);
    if (delta >= 44) {
      dragStartX.current = null;
      setDragOffset(0);
      onBreakSeal();
    }
  };

  const handlePointerUp = () => {
    dragStartX.current = null;
    setDragOffset(0);
  };

  return (
    <section aria-label="Реквизиты коносамента">
      <GuillocheBar />

      <div className="bl-title-row">
        <div>
          <div className="bl-kicker">
            CLEAN BILL OF LADING · № {BL_REQUISITES.blNumber} · ПОРТОВЫЙ ДОСМОТР КАНДИДАТА
          </div>
          <h1 className="bl-main-title">ЧИСТЫЙ КОНОСАМЕНТ</h1>
          <p className="bl-subtitle">
            Интерактивная проверка 5 реальных оговорок к профилю Геннадия Шендеровского на позицию{' '}
            <strong>AI-first Developer</strong>. Вместо саморекламы — факты, поиск дефектов AI-кода и
            живой серверный запрос с Budget Guard.
          </p>
        </div>

        <div className="ics-flags-box" aria-label="Навигация по сигнальным флагам M-O-X">
          <div className="ics-flags-row">
            <button
              type="button"
              className={`ics-flag-btn ${activeTab === 'inspect' ? 'ics-flag-btn--active' : ''}`}
              onClick={() => onSelectTab('inspect')}
              title="Флаг M (Mike) → Досмотр оговорок"
              aria-label="M: Досмотр оговорок"
            >
              <SignalFlagM />
              <span>M</span>
            </button>
            <button
              type="button"
              className={`ics-flag-btn ${activeTab === 'worklog' ? 'ics-flag-btn--active' : ''}`}
              onClick={() => onSelectTab('worklog')}
              title="Флаг O (Oscar) → Судовой журнал"
              aria-label="O: Судовой журнал"
            >
              <SignalFlagO />
              <span>O</span>
            </button>
            <button
              type="button"
              className={`ics-flag-btn ${activeTab === 'manifest' ? 'ics-flag-btn--active' : ''}`}
              onClick={() => onSelectTab('manifest')}
              title="Флаг X (X-ray) → Манифест стека"
              aria-label="X: Манифест стека"
            >
              <SignalFlagX />
              <span>X</span>
            </button>
          </div>
          <span className="ics-caption">M: Досмотр · O: Журнал · X: Стек</span>
        </div>
      </div>

      <div className="bl-grid">
        <div className="bl-cell bl-cell--wide">
          <div className="bl-cell-label">{BL_REQUISITES.shipperEn}</div>
          <div className="bl-cell-value">{BL_REQUISITES.shipperValue}</div>
        </div>

        <div className="bl-cell bl-cell--wide">
          <div className="bl-cell-label">{BL_REQUISITES.consigneeEn}</div>
          <div className="bl-cell-value">{BL_REQUISITES.consigneeValue}</div>
        </div>

        <div className="bl-cell">
          <div className="bl-cell-label">{BL_REQUISITES.notifyEn}</div>
          <div className="bl-cell-value">{BL_REQUISITES.notifyValue}</div>
        </div>

        <div className="bl-cell">
          <div className="bl-cell-label">{BL_REQUISITES.vesselEn}</div>
          <div className="bl-cell-value">{BL_REQUISITES.vesselValue}</div>
        </div>

        <div className="bl-cell">
          <div className="bl-cell-label">{BL_REQUISITES.portLoadingEn}</div>
          <div className="bl-cell-value">{BL_REQUISITES.portLoadingValue}</div>
        </div>

        <div className="bl-cell">
          <div className="bl-cell-label">{BL_REQUISITES.portDischargeEn}</div>
          <div className="bl-cell-value">{BL_REQUISITES.portDischargeValue}</div>
        </div>

        <div className="bl-cell">
          <div className="bl-cell-label">{BL_REQUISITES.grossWeightEn}</div>
          <div className="bl-cell-value">{BL_REQUISITES.grossWeightValue}</div>
        </div>

        <div className="bl-cell">
          <div className="bl-cell-label">{BL_REQUISITES.freightPayableEn}</div>
          <div className="bl-cell-value">{BL_REQUISITES.freightPayableValue}</div>
        </div>

        <div className="bl-cell bl-cell--wide">
          <div className="bl-cell-label">{BL_REQUISITES.descriptionEn}</div>
          <div className="bl-cell-value">{BL_REQUISITES.descriptionValue}</div>
        </div>

        <div className="bl-cell bl-cell--wide">
          <div className="bl-cell-label">{BL_REQUISITES.originalsEn}</div>
          <div className="bl-cell-value">{BL_REQUISITES.originalsValue}</div>
        </div>

        <div className="bl-cell bl-cell--full">
          <div className="bl-cell-label">MARKS &amp; NUMBERS · КОНТЕЙНЕР (ISO 6346) И ПЛОМБА</div>
          <div className="bl-cell-value">
            <div className="container-seal-row">
              <span className="iso-pill">{BL_REQUISITES.containerNo}</span>

              <button
                type="button"
                className={`seal-btn ${sealBroken ? 'seal-btn--broken' : ''}`}
                onClick={() => !sealBroken && onBreakSeal()}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={dragOffset > 0 ? { transform: `translateX(${dragOffset}px)` } : undefined}
                aria-pressed={sealBroken}
              >
                {sealBroken ? <Unlock size={14} aria-hidden="true" /> : <Lock size={14} aria-hidden="true" />}
                <span>
                  {sealBroken
                    ? `${BL_REQUISITES.sealNumber} · СОРВАНА (${sealBrokenAt ?? 'ДОСМОТР ОТКРЫТ'})`
                    : `${BL_REQUISITES.sealNumber} · Сорвать пломбу и выбрать, что проверить первым (клик или свайп →)`}
                </span>
              </button>
            </div>
            {sealBroken && (
              <div className="quick-actions-bar" role="group" aria-label="Быстрый переход к оговоркам 1–5">
                <span className="mono-label">Выберите, что проверить первым (все 5 оговорок №1–№5):</span>
                <div className="quick-actions-grid">
                  <button
                    type="button"
                    className="btn btn--secondary quick-action-btn"
                    onClick={() => onQuickJumpToClause('clause-1')}
                  >
                    №1 · Архитектура прода
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary quick-action-btn"
                    onClick={() => onQuickJumpToClause('clause-2')}
                  >
                    №2 · Разбор брифа
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary quick-action-btn"
                    onClick={() => onQuickJumpToClause('clause-3')}
                  >
                    №3 · Найти дефект (ядро)
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary quick-action-btn"
                    onClick={() => onQuickJumpToClause('clause-4')}
                  >
                    №4 · Стек и CMS
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary quick-action-btn"
                    onClick={() => onQuickJumpToClause('clause-5')}
                  >
                    №5 · Спрос AI (Live)
                  </button>
                </div>
              </div>
            )}
            <div className="iso-note">{BL_REQUISITES.isoBreakdown}</div>
          </div>
        </div>
      </div>

      <div className="stamp-rail">
        <span className="stamp-rail-label">Поставленные штампы ({earnedStamps.length}):</span>
        {earnedStamps.length === 0 ? (
          <span className="iso-note" style={{ marginTop: 0 }}>
            Пока нет штампов — сорвите пломбу или раскройте любую оговорку ниже.
          </span>
        ) : (
          earnedStamps.map((item, idx) => (
            <StampBadge
              key={`${item.kind}-${idx}`}
              kind={item.kind}
              subtitle={item.subtitle}
              stampedAt={item.stampedAt}
            />
          ))
        )}
      </div>
    </section>
  );
}
