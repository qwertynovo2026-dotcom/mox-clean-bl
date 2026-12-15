import { ShieldCheck } from 'lucide-react';
import type { BudgetSnapshot } from '../types/inspection';

interface BudgetMenuProps {
  budget: BudgetSnapshot | null;
  budgetError: string | null;
}

export function BudgetMenu({ budget, budgetError }: BudgetMenuProps) {
  return (
    <details className="scan-budget"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onKeyDown={event => {
        if (event.key === 'Escape') event.currentTarget.open = false;
      }}
    >
      <summary><ShieldCheck size={17} /> Лимит AI{budgetError || budget?.allowed === false ? ' !' : ''}</summary>
      <div tabIndex={-1}>
        <strong>Budget Guard · сегодня</strong>
        {budgetError && <p>{budgetError}</p>}
        {budget ? (
          <>
            <p>Запросы · {budget.calls_today} из {budget.daily_max_calls}</p>
            <p>Токены · {budget.tokens_today}</p>
            <p>Расход · ${budget.cost_today_usd.toFixed(4)} из ${budget.daily_budget_usd}</p>
            <p>Kill switch · {budget.kill_switch ? 'включён' : 'выключен'}</p>
            {!budget.allowed && <p>{budget.reason}</p>}
          </>
        ) : !budgetError && <p>Загружаю…</p>}
      </div>
    </details>
  );
}
