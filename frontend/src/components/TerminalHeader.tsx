import { Anchor, BookOpen, FileCheck2, HelpCircle, PackageCheck, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { ActiveTab, BudgetSnapshot } from '../types/inspection';

interface TerminalHeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  clearedCount: number;
  needsCallCount: number;
  budget: BudgetSnapshot | null;
  budgetError: string | null;
  onOpenIntro: () => void;
}

export function TerminalHeader({
  activeTab,
  onSelectTab,
  clearedCount,
  needsCallCount,
  budget,
  budgetError,
  onOpenIntro,
}: TerminalHeaderProps) {
  const blStatusText =
    clearedCount === 5 && needsCallCount === 0
      ? 'Чистый коносамент'
      : needsCallCount > 0
        ? `С оговорками (${needsCallCount})`
        : 'На досмотре';

  const statusPillClass =
    clearedCount === 5 && needsCallCount === 0
      ? 'pill pill--clean'
      : needsCallCount > 0
        ? 'pill pill--warn'
        : 'pill';

  const demurrage = budget?.demurrage_active ?? false;

  return (
    <header className="terminal-bar">
      <div className="terminal-inner">
        <div className="terminal-top-row">
          <div className="terminal-status-group">
            <span className="pill">
              <Anchor size={14} aria-hidden="true" />
              <strong>MOXU 202612 0</strong>
            </span>
            <span className="pill">Оговорок снято: {clearedCount} / 5</span>
            <span className={statusPillClass}>{blStatusText}</span>
            <button
              type="button"
              className="pill pill--action"
              onClick={onOpenIntro}
              title="Показать стартовую памятку инспектора"
            >
              <HelpCircle size={13} aria-hidden="true" />
              <span>Куда я попал?</span>
            </button>
          </div>

          <div className="budget-strip" aria-label="Статус Budget Guard">
            {budget ? (
              <>
                <span className={demurrage ? 'pill pill--danger' : 'pill'}>
                  {demurrage ? (
                    <ShieldAlert size={13} aria-hidden="true" />
                  ) : (
                    <ShieldCheck size={13} aria-hidden="true" />
                  )}
                  Budget Guard: ${budget.cost_today_usd.toFixed(4)} / ${budget.daily_budget_usd.toFixed(2)}
                </span>
                <span className="pill">
                  Запросы: {budget.calls_today} / {budget.daily_max_calls}
                </span>
                <span className={budget.kill_switch || demurrage ? 'pill pill--danger' : 'pill'}>
                  Kill Switch: {budget.kill_switch ? 'ON (ДЕМЕРЕДЖ)' : 'OFF'}
                </span>
              </>
            ) : (
              <span className="pill">
                {budgetError ? `API оффлайн (${budgetError})` : 'Budget Guard: проверка...'}
              </span>
            )}
          </div>
        </div>

        <nav className="terminal-nav" aria-label="Разделы документа">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'inspect' ? 'nav-tab--active' : ''}`}
            onClick={() => onSelectTab('inspect')}
          >
            <PackageCheck size={15} aria-hidden="true" />
            <span>Досмотр (5)</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'worklog' ? 'nav-tab--active' : ''}`}
            onClick={() => onSelectTab('worklog')}
          >
            <BookOpen size={15} aria-hidden="true" />
            <span>Судовой журнал</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'manifest' ? 'nav-tab--active' : ''}`}
            onClick={() => onSelectTab('manifest')}
          >
            <Anchor size={15} aria-hidden="true" />
            <span>Манифест стека</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'certificate' ? 'nav-tab--active' : ''}`}
            onClick={() => onSelectTab('certificate')}
          >
            <FileCheck2 size={15} aria-hidden="true" />
            <span>Коносамент 1/3–3/3</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
