import { Building2, HelpCircle, ScanLine, ShieldAlert, ShieldCheck } from 'lucide-react';
import { BL_REQUISITES } from '../data/billOfLading';
import type { ActiveTab, BudgetSnapshot } from '../types/inspection';

interface TerminalHeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  clearedCount: number;
  needsCallCount: number;
  budget: BudgetSnapshot | null;
  budgetError: string | null;
  companyName: string;
  onOpenIntro: () => void;
}

export function TerminalHeader({
  activeTab,
  onSelectTab,
  clearedCount,
  needsCallCount,
  budget,
  budgetError,
  companyName,
  onOpenIntro,
}: TerminalHeaderProps) {
  const demurrage = budget?.demurrage_active ?? false;
  const spendPct = budget
    ? Math.min(100, Math.round((budget.cost_today_usd / Math.max(0.0001, budget.daily_budget_usd)) * 100))
    : 0;

  return (
    <header className="ws-topbar no-print">
      <div className="ws-topbar-left">
        <button
          type="button"
          className="ws-brand-btn"
          onClick={() => onSelectTab('inspect')}
          title="На главный экран ИДК-сканера"
        >
          <ScanLine size={15} aria-hidden="true" />
          <span className="ws-brand-code">ИДК // {BL_REQUISITES.containerNo}</span>
          <span className="ws-brand-author">Геннадий Шендеровский</span>
        </button>

        <button
          type="button"
          className="ws-company-btn"
          onClick={onOpenIntro}
          title="Указать или изменить компанию-получателя"
        >
          <Building2 size={13} aria-hidden="true" />
          <span>{companyName ? companyName : '+ Компания'}</span>
        </button>
      </div>

      <div className="ws-budget" aria-label="Статус Budget Guard">
        {budget ? (
          <>
            <span className="ws-budget-label">
              {demurrage ? (
                <ShieldAlert size={12} aria-hidden="true" />
              ) : (
                <ShieldCheck size={12} aria-hidden="true" />
              )}
              <span>BUDGET</span>
            </span>
            <div className="ws-budget-track" aria-hidden="true">
              <div
                className={`ws-budget-fill ${demurrage ? 'ws-budget-fill--danger' : ''}`}
                style={{ width: `${Math.max(5, spendPct)}%` }}
              />
            </div>
            <span className="ws-budget-val">
              ${budget.cost_today_usd.toFixed(3)} / ${budget.daily_budget_usd.toFixed(2)}
            </span>
          </>
        ) : (
          <span className="ws-budget-val">{budgetError ? 'API OFFLINE' : 'SYNC...'}</span>
        )}
      </div>

      <nav className="ws-nav" aria-label="Разделы монитора ИДК">
        <button
          type="button"
          className={`ws-tab ${activeTab === 'inspect' ? 'ws-tab--active' : ''}`}
          onClick={() => onSelectTab('inspect')}
        >
          <span>СКАНЕР ({clearedCount}/5)</span>
        </button>
        <button
          type="button"
          className={`ws-tab ${activeTab === 'manifest' ? 'ws-tab--active' : ''}`}
          onClick={() => onSelectTab('manifest')}
        >
          <span>ПРОЕКТЫ</span>
        </button>
        <button
          type="button"
          className={`ws-tab ${activeTab === 'worklog' ? 'ws-tab--active' : ''}`}
          onClick={() => onSelectTab('worklog')}
        >
          <span>ЖУРНАЛ</span>
        </button>
        <button
          type="button"
          className={`ws-tab ${activeTab === 'certificate' ? 'ws-tab--active' : ''} ${clearedCount === 5 && needsCallCount === 0 ? 'ws-tab--clean' : ''}`}
          onClick={() => onSelectTab('certificate')}
        >
          <span>АКТ B/L</span>
        </button>
        <button
          type="button"
          className="ws-help-btn"
          onClick={onOpenIntro}
          title="О проекте / указать компанию"
          aria-label="Справка и настройка компании"
        >
          <HelpCircle size={15} aria-hidden="true" />
        </button>
      </nav>
    </header>
  );
}
