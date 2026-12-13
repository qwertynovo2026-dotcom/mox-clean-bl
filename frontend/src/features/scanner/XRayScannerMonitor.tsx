import { ArrowLeft, ChevronLeft, ChevronRight, FileCheck2, ScanLine, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { BayScanState, BudgetSnapshot, ClauseId, ScannerMode } from '../../types/inspection';
import { BayXRayArt } from './BayXRayArt';

interface XRayScannerMonitorProps {
  bays: BayScanState[];
  activeBayId: ClauseId;
  onSelectBay: (bayId: ClauseId) => void;
  mode: ScannerMode;
  onToggleMode: (mode: ScannerMode) => void;
  containerNo: string;
  clearedCount: number;
  allClean: boolean;
  budget: BudgetSnapshot | null;
  companyName: string;
  onBackToCover: () => void;
  onOpenCertificate: () => void;
  nodesVisited: number;
  briefProgress: number;
  defectResults: (boolean | undefined)[];
  protocolVisited: number;
  aiConfidence: number | null;
  aiScanning: boolean;
}

export function XRayScannerMonitor({
  bays,
  activeBayId,
  onSelectBay,
  mode,
  onToggleMode,
  containerNo,
  clearedCount,
  allClean,
  budget,
  companyName,
  onBackToCover,
  onOpenCertificate,
  nodesVisited,
  briefProgress,
  defectResults,
  protocolVisited,
  aiConfidence,
  aiScanning,
}: XRayScannerMonitorProps) {
  const activeIdx = Math.max(
    0,
    bays.findIndex((b) => b.id === activeBayId),
  );
  const activeBay = bays[activeIdx] ?? bays[0];

  const prevStatusRef = useRef<Record<string, string>>({});
  const [flashingBay, setFlashingBay] = useState<ClauseId | null>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);

  useEffect(() => {
    for (const bay of bays) {
      const prev = prevStatusRef.current[bay.id];
      if (prev && prev !== 'cleared' && bay.status === 'cleared') {
        setFlashingBay(bay.id);
        const timer = window.setTimeout(() => setFlashingBay(null), 950);
        prevStatusRef.current[bay.id] = bay.status;
        return () => window.clearTimeout(timer);
      }
      prevStatusRef.current[bay.id] = bay.status;
    }
  }, [bays]);

  const handleStep = (delta: -1 | 1) => {
    const nextIdx = Math.min(bays.length - 1, Math.max(0, activeIdx + delta));
    if (bays[nextIdx]) {
      onSelectBay(bays[nextIdx].id);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    setHoverX(pct);
  };

  const metersPosition = (activeIdx * 2.4 + 1.2).toFixed(1);
  const demurrage = budget?.demurrage_active ?? false;

  return (
    <section
      className={`xray-stage xray-stage--${mode}`}
      aria-label="Экран портального X-Ray сканирования 40-футового контейнера"
    >
      {/* SINGLE ULTRA-SLIM UNIFIED MONITOR BAR (38px) */}
      <div className="xray-unified-bar">
        <div className="xray-bar-left">
          <button
            type="button"
            className="idk-back-btn"
            onClick={onBackToCover}
            title="Вернуться к титульному бланку коносамента"
          >
            <ArrowLeft size={13} aria-hidden="true" />
            <span>Бланк</span>
          </button>
          <span className="idk-led" aria-hidden="true" />
          <span className="xray-bar-iso">{containerNo}</span>
          {companyName && <span className="xray-bar-company">{companyName}</span>}
        </div>

        <div className="xray-bar-center">
          <button
            type="button"
            className="idk-arrow-btn"
            onClick={() => handleStep(-1)}
            disabled={activeIdx === 0}
            aria-label="Предыдущий отсек"
          >
            <ChevronLeft size={14} aria-hidden="true" />
          </button>

          <div className="idk-bay-pills" role="tablist" aria-label="Секции контейнера 01–05">
            {bays.map((bay) => {
              const isActive = bay.id === activeBayId;
              return (
                <button
                  key={bay.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={[
                    'idk-bay-pill',
                    isActive ? 'idk-bay-pill--active' : '',
                    bay.status === 'cleared' ? 'idk-bay-pill--ok' : '',
                    bay.status === 'needs_call' ? 'idk-bay-pill--call' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => onSelectBay(bay.id)}
                >
                  <span className="idk-bay-pill-dot" aria-hidden="true" />
                  <span className="idk-bay-pill-code">{bay.bayCode.replace('BAY ', '')}</span>
                  <span className="idk-bay-pill-title">{bay.shortTitle}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="idk-arrow-btn"
            onClick={() => handleStep(1)}
            disabled={activeIdx === bays.length - 1}
            aria-label="Следующий отсек"
          >
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="xray-bar-right">
          {budget && (
            <span
              className={`idk-telemetry-pill ${demurrage ? 'idk-telemetry-pill--danger' : ''}`}
              title={`Budget Guard: ${budget.calls_today}/${budget.daily_max_calls} запросов`}
            >
              {demurrage ? <ShieldAlert size={11} /> : <ShieldCheck size={11} />}
              <span>${budget.cost_today_usd.toFixed(3)}</span>
            </span>
          )}

          <div className="idk-mode-switch" role="group" aria-label="Режим спектра">
            <button
              type="button"
              className={`idk-mode-btn ${mode === 'xray' ? 'idk-mode-btn--active' : ''}`}
              onClick={() => onToggleMode('xray')}
            >
              X-RAY
            </button>
            <button
              type="button"
              className={`idk-mode-btn ${mode === 'blueprint' ? 'idk-mode-btn--active' : ''}`}
              onClick={() => onToggleMode('blueprint')}
            >
              СХЕМА
            </button>
          </div>

          <button
            type="button"
            className={`idk-act-btn ${allClean ? 'idk-act-btn--clean' : ''}`}
            onClick={onOpenCertificate}
          >
            <FileCheck2 size={13} aria-hidden="true" />
            <span>Акт ({clearedCount}/5)</span>
          </button>
        </div>
      </div>

      {/* PORTAL GANTRY X-RAY VIEWPORT: Whole 40ft ISO Container on Inspection Pad + Moving Arch */}
      <div
        className={`xray-viewport ${aiScanning ? 'xray-viewport--scanning' : ''} ${allClean ? 'xray-viewport--all-clean' : ''}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverX(null)}
      >
        <div className="idk-grid-overlay" aria-hidden="true" />
        <div className="idk-scanlines" aria-hidden="true" />

        <div className="xray-corner-hud xray-corner-hud--left" aria-hidden="true">
          <span>GANTRY 120 kV · {metersPosition}m / 12.0m</span>
          <span className="xray-corner-note">{activeBay.telemetryNote}</span>
        </div>
        <div className="xray-corner-hud xray-corner-hud--right" aria-hidden="true">
          <span>РЕЗКОСТЬ: {activeBay.status === 'cleared' ? 100 : Math.round(activeBay.clarity)}%</span>
          <span>СООТВЕТСТВУЕТ: {clearedCount}/{bays.length}</span>
        </div>

        {hoverX !== null && (
          <div className="idk-hover-beam" style={{ left: `${hoverX}%` }} aria-hidden="true" />
        )}

        {/* Whole 40ft High-Cube ISO Container resting on Customs Inspection Pad */}
        <div className="gantry-bay-stage">
          <div
            className="iso-container-whole"
            style={{ '--active-idx': activeIdx } as React.CSSProperties}
          >
            {/* Top Continuous Steel Header Rail + 2 Upper ISO Corner Castings */}
            <div className="iso-rail iso-rail--top" aria-hidden="true">
              <span className="iso-casting iso-casting--left" />
              <span className="iso-rail-mark">
                40FT HIGH CUBE ISO 6346 · {containerNo} · 45G1
              </span>
              <span className="iso-rail-mark iso-rail-mark--right">
                TARE 3,800 KG · MAX GROSS 30,480 KG
              </span>
              <span className="iso-casting iso-casting--right" />
            </div>

            <div className="iso-container-middle">
              {/* Left Welded Steel Corner Post (flush with top & bottom ISO castings) */}
              <div className="iso-corner-post iso-corner-post--left" aria-hidden="true">
                <span className="iso-vert-number">GENU2026016</span>
              </div>

              {/* 5 Welded Seamless Internal Sections + Moving Gantry Arch gliding directly over them */}
              <div className="iso-sections-strip">
                {/* MOVING X-RAY GANTRY PORTAL ARCH (slides cleanly from section 0 to 4!) */}
                <div className="gantry-arch-mover" aria-hidden="true">
                  <div className="gantry-arch-head">
                    <ScanLine size={10} />
                    <span>
                      {aiScanning
                        ? 'SCAN...'
                        : activeBay.status === 'cleared'
                          ? `${activeBay.bayCode} · OK`
                          : `ИДК · ${activeBay.bayCode}`}
                    </span>
                  </div>
                  <div className="gantry-arch-beam">
                    <span className="idk-gate-corner idk-gate-corner--tl" />
                    <span className="idk-gate-corner idk-gate-corner--tr" />
                    <span className="idk-gate-corner idk-gate-corner--bl" />
                    <span className="idk-gate-corner idk-gate-corner--br" />
                    <div className="idk-laser-sweep" />
                  </div>
                  <div className="gantry-arch-foot" />
                </div>

                {bays.map((bay, idx) => {
                  const isActive = idx === activeIdx;
                  const isCleared = bay.status === 'cleared';
                  const isNeedsCall = bay.status === 'needs_call';
                  const isFlashing = flashingBay === bay.id;
                  const effectiveClarity = isCleared ? 100 : bay.clarity;
                  const blurPx = isCleared
                    ? 0
                    : Number(((1 - effectiveClarity / 100) * 5.8).toFixed(2));
                  const noiseOpacity = isCleared
                    ? 0
                    : Number(Math.max(0.08, (1 - effectiveClarity / 100) * 0.58).toFixed(2));

                  // Both the currently-scanned bay AND any already-cleared bay stay X-rayed & visible!
                  const showInterior = isActive || isCleared;

                  return (
                    <button
                      key={bay.id}
                      type="button"
                      className={[
                        'iso-section',
                        showInterior ? 'iso-section--scanned' : 'iso-section--exterior',
                        isActive ? 'iso-section--active' : '',
                        isCleared ? 'iso-section--cleared' : '',
                        isNeedsCall ? 'iso-section--call' : '',
                        isFlashing ? 'iso-section--flash' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => onSelectBay(bay.id)}
                      aria-current={isActive ? 'step' : undefined}
                      aria-label={`${bay.bayCode}: ${bay.shortTitle} (${Math.round(effectiveClarity)}%)`}
                    >
                      {/* Corrugated Steel Wall on unvisited sections outside the X-Ray arch */}
                      <div className="iso-steel-wall" aria-hidden="true">
                        <div className="iso-steel-stencil">
                          <span className="iso-stencil-code">{bay.bayCode}</span>
                          <span className="iso-stencil-name">{bay.shortTitle}</span>
                          {isNeedsCall && <span className="iso-stencil-call">! НА СОЗВОН</span>}
                        </div>
                      </div>

                      {/* Phosphor Green X-Ray Interior (active under arch OR cleared & sharp!) */}
                      <div className="iso-xray-interior">
                        <div className="iso-sec-hud">
                          <span className="idk-bay-code">{bay.bayCode.replace('BAY ', '')}</span>
                          <span className="idk-bay-name">{bay.shortTitle}</span>
                          <span className="idk-bay-pct">{Math.round(effectiveClarity)}%</span>
                        </div>

                        <div
                          className="idk-bay-art-wrap"
                          style={{
                            filter: `blur(${blurPx}px)`,
                            opacity: isCleared ? 1 : 0.44 + (effectiveClarity / 100) * 0.54,
                          }}
                        >
                          <BayXRayArt
                            bayId={bay.id}
                            clarity={effectiveClarity}
                            status={bay.status}
                            nodesVisited={nodesVisited}
                            briefProgress={briefProgress}
                            defectResults={defectResults}
                            protocolVisited={protocolVisited}
                            aiConfidence={aiConfidence}
                            aiScanning={aiScanning && bay.id === 'clause-5'}
                          />
                        </div>

                        {noiseOpacity > 0 && (
                          <div
                            className="idk-bay-noise"
                            style={{ opacity: noiseOpacity }}
                            aria-hidden="true"
                          />
                        )}

                        {isFlashing && <div className="idk-verify-flash" aria-hidden="true" />}

                        {isCleared && (
                          <div className="idk-bay-stamp idk-bay-stamp--ok" aria-hidden="true">
                            СООТВЕТСТВУЕТ
                          </div>
                        )}
                        {isNeedsCall && isActive && (
                          <div className="idk-bay-stamp idk-bay-stamp--call" aria-hidden="true">
                            НА СОЗВОН
                          </div>
                        )}
                        {isActive && !isCleared && !isNeedsCall && effectiveClarity < 25 && (
                          <div className="idk-bay-unverified" aria-hidden="true">
                            МУТНЫЙ СКАН
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Welded Steel Corner Post (flush with top & bottom ISO castings) */}
              <div className="iso-corner-post iso-corner-post--right" aria-hidden="true" />
            </div>

            {/* Bottom Steel Sill with 2 Forklift Pockets & 2 Lower ISO Corner Castings (NO train wheels!) */}
            <div className="iso-rail iso-rail--bottom" aria-hidden="true">
              <span className="iso-casting iso-casting--left" />
              <span className="forklift-pockets">
                <span className="forklift-pocket" />
                <span className="forklift-pocket" />
              </span>
              <span className="iso-casting iso-casting--right" />
            </div>
          </div>

          {/* Concrete Customs Inspection Pad with Port Safety Marking */}
          <div className="inspection-pad" aria-hidden="true">
            <span className="pad-hazard pad-hazard--left" />
            <span className="pad-label">ЗОНА СТАЦИОНАРНОГО ИДК-ДОСМОТРА · PORT GANTRY PAD</span>
            <span className="pad-hazard pad-hazard--right" />
          </div>
        </div>
      </div>
    </section>
  );
}
