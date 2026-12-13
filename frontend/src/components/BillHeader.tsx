import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { BL_REQUISITES } from '../data/billOfLading';
import type { StampKind } from '../types/inspection';
import { StampBadge } from './StampBadge';

interface EarnedStampItem {
  kind: StampKind;
  subtitle?: string;
  stampedAt?: string;
}

interface BillHeaderProps {
  companyName: string;
  clearedCount: number;
  earnedStamps: EarnedStampItem[];
  onOpenCompanyModal: () => void;
}

function ContainerBarcode() {
  // Deterministic decorative Code-128-inspired barcode bars for GENU 202601 6
  const widths = [2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 1, 2, 1, 2];
  let x = 2;
  return (
    <svg className="bl-barcode-svg" viewBox="0 0 116 32" aria-hidden="true">
      {widths.map((w, i) => {
        const rectX = x;
        x += w + (i % 2 === 0 ? 1.5 : 2.1);
        return i % 2 === 0 ? (
          <rect key={i} x={rectX} y="2" width={w} height="22" fill="currentColor" />
        ) : null;
      })}
      <text
        x="58"
        y="31"
        textAnchor="middle"
        fontSize="6.5"
        fontFamily="var(--font-mono)"
        fill="currentColor"
        letterSpacing="1.2"
      >
        GENU 202601 6
      </text>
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
            stroke="#122436"
            strokeWidth="1"
            opacity="0.38"
          />
          <path
            d="M0 6 Q 10 11, 20 6 T 40 6"
            fill="none"
            stroke="#8B7E6A"
            strokeWidth="0.9"
            opacity="0.45"
          />
        </pattern>
      </defs>
      <rect width="800" height="12" fill="url(#guillocheWave)" />
    </svg>
  );
}

export function BillHeader({
  companyName,
  clearedCount,
  earnedStamps,
  onOpenCompanyModal,
}: BillHeaderProps) {
  const [requisitesOpen, setRequisitesOpen] = useState(false);

  return (
    <section className="hero-header" aria-label="Реквизиты коносамента">
      <div className="bl-title-row">
        <div className="bl-title-main">
          <div className="bl-kicker">
            CLEAN BILL OF LADING · № {BL_REQUISITES.blNumber} · ИДК X-RAY ДОСМОТР
          </div>
          <h1 className="bl-main-title">ЧИСТЫЙ КОНОСАМЕНТ · ИДК-ДОСМОТР</h1>
          <p className="bl-subtitle">
            <strong>Геннадий Шендеровский</strong> · AI-first Developer ·{' '}
            <span>{clearedCount} из 5 отсеков подтверждены</span>
            {companyName ? (
              <>
                {' '}
                · Получатель:{' '}
                <button
                  type="button"
                  className="inline-company-link"
                  onClick={onOpenCompanyModal}
                >
                  {companyName}
                </button>
              </>
            ) : null}
          </p>
        </div>

        <div className="bl-right-meta">
          <ContainerBarcode />
          <button
            type="button"
            className="requisites-toggle-btn"
            onClick={() => setRequisitesOpen((prev) => !prev)}
            aria-expanded={requisitesOpen}
          >
            {requisitesOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            <span>Реквизиты B/L</span>
          </button>
        </div>
      </div>

      {requisitesOpen && (
        <div className="bl-grid bl-grid--drawer">
          <div className="bl-cell bl-cell--wide">
            <div className="bl-cell-label">{BL_REQUISITES.shipperEn}</div>
            <div className="bl-cell-value">{BL_REQUISITES.shipperValue}</div>
          </div>

          <div className="bl-cell bl-cell--wide">
            <div className="bl-cell-label">{BL_REQUISITES.consigneeEn}</div>
            <div className="bl-cell-value">
              {companyName ? `${companyName} · Инспекция профиля AI-first Developer` : BL_REQUISITES.consigneeDefault}
            </div>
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
            <div className="bl-cell-label">{BL_REQUISITES.freightPayableEn}</div>
            <div className="bl-cell-value">{BL_REQUISITES.freightPayableValue}</div>
          </div>

          <div className="bl-cell">
            <div className="bl-cell-label">{BL_REQUISITES.originalsEn}</div>
            <div className="bl-cell-value">{BL_REQUISITES.originalsValue}</div>
          </div>

          <div className="bl-cell bl-cell--full">
            <div className="bl-cell-label">MARKS &amp; NUMBERS · ISO 6346 CHECK DIGIT</div>
            <div className="iso-note" style={{ marginTop: 2 }}>
              <strong>{BL_REQUISITES.containerNo}</strong> — {BL_REQUISITES.isoBreakdown}
            </div>
          </div>
        </div>
      )}

      {earnedStamps.length > 0 && (
        <div className="stamp-rail">
          <span className="stamp-rail-label">Поставленные штампы ({earnedStamps.length}):</span>
          {earnedStamps.map((item, idx) => (
            <StampBadge
              key={`${item.kind}-${idx}`}
              kind={item.kind}
              subtitle={item.subtitle}
              stampedAt={item.stampedAt}
            />
          ))}
        </div>
      )}
    </section>
  );
}
