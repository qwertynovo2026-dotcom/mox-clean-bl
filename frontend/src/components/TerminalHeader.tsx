import { ArrowLeft, ScanLine } from 'lucide-react';
import type { ActiveTab, BudgetSnapshot } from '../types/inspection';
import { BudgetMenu } from './BudgetMenu';

const sections = [
  ['worklog', 'Журнал'],
  ['manifest', 'Технологии'],
  ['certificate', 'Акт'],
] as const;

interface TerminalHeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  clearedCount: number;
  budget: BudgetSnapshot | null;
  budgetError: string | null;
  onOpenIntro: () => void;
}

export function TerminalHeader({
  activeTab, onSelectTab, clearedCount, budget, budgetError, onOpenIntro,
}: TerminalHeaderProps) {
  return (
    <header className="scan-header doc-header no-print">
      <div className="folio-width scan-tools">
        <button type="button" onClick={onOpenIntro}><ArrowLeft size={18} /> Портфолио</button>
        <nav aria-label="Материалы портфолио">
          {sections.map(([key, label]) => (
            <button type="button" key={key} aria-current={activeTab === key ? 'page' : undefined}
              onClick={() => onSelectTab(key)}>{label}</button>
          ))}
        </nav>
        <BudgetMenu budget={budget} budgetError={budgetError} />
        <button type="button" onClick={() => onSelectTab('inspect')}>
          <ScanLine size={17} /> Досмотр · {clearedCount}/5
        </button>
      </div>
    </header>
  );
}
