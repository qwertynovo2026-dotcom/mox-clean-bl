import { ArrowRight, Building2, CheckCircle2, FileCheck2, Lock, ScanLine } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BL_REQUISITES, CLAUSE_TITLES } from '../../data/billOfLading';
import type { ActiveTab, BudgetSnapshot, ClauseId, ClauseStatus } from '../../types/inspection';

interface CoverScreenProps {
  initialCompany: string;
  clauseStatuses: Record<ClauseId, ClauseStatus>;
  clearedCount: number;
  allClean: boolean;
  budget: BudgetSnapshot | null;
  onEnterScanner: (companyName: string, skipped: boolean) => void;
  onJumpTab: (tab: Exclude<ActiveTab, 'inspect'>, companyName: string) => void;
}

const CLAUSE_ORDER: ClauseId[] = ['clause-1', 'clause-2', 'clause-3', 'clause-4', 'clause-5'];

function CoverBarcode() {
  const widths = [2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1];
  let x = 2;
  return (
    <svg className="cover-barcode-svg" viewBox="0 0 104 28" aria-hidden="true">
      {widths.map((w, i) => {
        const rectX = x;
        x += w + (i % 2 === 0 ? 1.5 : 2);
        return i % 2 === 0 ? (
          <rect key={i} x={rectX} y="1" width={w} height="19" fill="currentColor" />
        ) : null;
      })}
      <text
        x="52"
        y="27"
        textAnchor="middle"
        fontSize="6"
        fontFamily="var(--font-mono)"
        fill="currentColor"
        letterSpacing="1"
      >
        GENU 202601 6
      </text>
    </svg>
  );
}

export function CoverScreen({
  initialCompany,
  clauseStatuses,
  clearedCount,
  allClean,
  budget,
  onEnterScanner,
  onJumpTab,
}: CoverScreenProps) {
  const [companyInput, setCompanyInput] = useState(initialCompany);

  useEffect(() => {
    setCompanyInput(initialCompany);
  }, [initialCompany]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = companyInput.trim();
    onEnterScanner(cleaned, !cleaned);
  };

  return (
    <div className="cover-stage">
      {/* LIVE BACKGROUND LAYER: Glowing X-Ray Monitor & 40ft Container Silhouette behind the paper */}
      <div className="cover-backdrop" aria-hidden="true">
        <div className="cover-backdrop-grid" />
        <div className="cover-backdrop-hud">
          <span>ИДК-ПОРТАЛ // 120 kV X-RAY STANDBY</span>
          <span>
            {BL_REQUISITES.containerNo} ·{' '}
            {budget ? `BUDGET $${budget.cost_today_usd.toFixed(3)} / $${budget.daily_budget_usd.toFixed(2)}` : 'READY'}
          </span>
        </div>

        {/* Stylized distant 40ft container inside glowing monitor */}
        <div className="cover-bg-monitor-frame">
          <div className="cover-bg-arch">
            <div className="cover-bg-sweep" />
          </div>
          <div className="cover-bg-container">
            <div className="cover-bg-rail" />
            <div className="cover-bg-bays">
              <span>BAY 01</span>
              <span>BAY 02</span>
              <span>BAY 03</span>
              <span>BAY 04</span>
              <span>BAY 05</span>
            </div>
            <div className="cover-bg-rail" />
            <div className="cover-bg-wheels">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
          <div className="cover-bg-track" />
        </div>
      </div>

      {/* FOREGROUND LAYER: Tactile Paper Bill of Lading held in front of the X-Ray Monitor */}
      <main className="cover-sheet-wrap">
        <article className="cover-paper-sheet">
          <div className="cover-guilloche" aria-hidden="true" />

          <header className="cover-sheet-head">
            <div className="cover-head-left">
              <div className="cover-kicker">
                CLEAN BILL OF LADING · № {BL_REQUISITES.blNumber} · ПОРТОВЫЙ ДОСМОТР
              </div>
              <h1 className="cover-title">ЧИСТЫЙ КОНОСАМЕНТ</h1>
              <p className="cover-lead">
                Интерактивное портфолио <strong>Геннадия Шендеровского</strong> (AI-first
                Developer). Данные груза закрыты до прохождения рентген-досмотра на мониторе ИДК.
              </p>
            </div>

            <div className="cover-head-right">
              <CoverBarcode />
              <div
                className={`cover-status-stamp ${allClean ? 'cover-status-stamp--clean' : ''}`}
                role="status"
              >
                {allClean ? 'CLEAN ON BOARD · 5/5' : 'ТРЕБУЕТСЯ ИДК-ДОСМОТР'}
              </div>
            </div>
          </header>

          {/* Compact Requisites + Direct Optional Company Line */}
          <form className="cover-form" onSubmit={handleSubmit}>
            <div className="cover-meta-grid">
              <div className="cover-meta-cell">
                <span className="cover-cell-label">SHIPPER / ОТПРАВИТЕЛЬ</span>
                <span className="cover-cell-val">
                  Геннадий Шендеровский · B2B / логистика / AI-разработка (Remote, МСК)
                </span>
              </div>

              <div className="cover-meta-cell cover-meta-cell--input">
                <label htmlFor="cover-company-input" className="cover-cell-label">
                  <Building2 size={12} aria-hidden="true" />
                  <span>CONSIGNEE / ПОЛУЧАТЕЛЬ (КОМПАНИЯ — ПО ЖЕЛАНИЮ)</span>
                </label>
                <input
                  id="cover-company-input"
                  type="text"
                  className="cover-company-input"
                  maxLength={80}
                  value={companyInput}
                  onChange={(e) => setCompanyInput(e.target.value)}
                  placeholder="Впишите компанию (например, Avito) или оставьте пустым"
                />
              </div>
            </div>

            {/* Redacted / Verified Cargo Manifest Preview */}
            <div className="cover-manifest-box">
              <div className="cover-manifest-head">
                <span className="cover-cell-label">
                  CARGO DECLARATION · 5 ОТСЕКОВ КОНТЕЙНЕРА {BL_REQUISITES.containerNo}
                </span>
                <span className="cover-manifest-count">
                  Подтверждено: <strong>{clearedCount} / 5</strong>
                </span>
              </div>

              <div className="cover-redacted-list">
                {CLAUSE_ORDER.map((id) => {
                  const meta = CLAUSE_TITLES[id];
                  const st = clauseStatuses[id];
                  const isCleared = st === 'cleared';
                  const isCall = st === 'needs_call';
                  return (
                    <div
                      key={id}
                      className={`cover-redacted-row ${isCleared ? 'cover-redacted-row--ok' : ''}`}
                    >
                      <span className="cover-row-code">{meta.code}</span>
                      <span className="cover-row-title">{meta.short}</span>
                      {isCleared ? (
                        <span className="cover-row-status cover-row-status--ok">
                          <CheckCircle2 size={13} aria-hidden="true" />
                          <span>СООТВЕТСТВУЕТ</span>
                        </span>
                      ) : isCall ? (
                        <span className="cover-row-status cover-row-status--call">
                          <span>НА СОЗВОН</span>
                        </span>
                      ) : (
                        <span className="cover-row-redacted" aria-label="Данные скрыты до досмотра">
                          <Lock size={11} aria-hidden="true" />
                          <span className="redacted-bar" />
                          <span>НЕ ПОДТВЕРЖДЕНО</span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Main CTA directly entering Screen 2 (Inside X-Ray Monitor) */}
            <div className="cover-actions">
              <button type="submit" className="cover-primary-cta">
                <ScanLine size={17} aria-hidden="true" />
                <span>
                  {clearedCount > 0 ? `Продолжить ИДК-досмотр (${clearedCount}/5)` : 'Перейти к ИДК-досмотру'}
                </span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>

              <div className="cover-secondary-links">
                <button
                  type="button"
                  className="cover-text-btn"
                  onClick={() => onJumpTab('manifest', companyInput.trim())}
                >
                  Проекты и стек
                </button>
                <span className="cover-dot" aria-hidden="true">·</span>
                <button
                  type="button"
                  className="cover-text-btn"
                  onClick={() => onJumpTab('worklog', companyInput.trim())}
                >
                  Судовой журнал
                </button>
                <span className="cover-dot" aria-hidden="true">·</span>
                <button
                  type="button"
                  className="cover-text-btn"
                  onClick={() => onJumpTab('certificate', companyInput.trim())}
                >
                  <FileCheck2 size={13} aria-hidden="true" />
                  <span>Акт B/L</span>
                </button>
              </div>
            </div>
          </form>

          <footer className="cover-sheet-foot">
            <span>Личные данные не собираются · поле компании необязательное</span>
            <span>
              <a href="https://t.me/NewVoshod" target="_blank" rel="noreferrer">
                @NewVoshod
              </a>
              {' · '}
              <a
                href="https://github.com/qwertynovo2026-dotcom/mox-clean-bl"
                target="_blank"
                rel="noreferrer"
              >
                GitHub
              </a>
            </span>
          </footer>

          <div className="cover-guilloche cover-guilloche--bottom" aria-hidden="true" />
        </article>
      </main>
    </div>
  );
}
