import { BudgetMenu } from '../../components/BudgetMenu';
import { ArrowLeft, Check, CodeXml, MessagesSquare, Network, Plug, ClipboardList, FileCheck2, ScanLine } from 'lucide-react';
import type { ComponentProps } from 'react';
import { CLAUSE_TITLES } from '../../data/billOfLading';
import type { BudgetSnapshot, ClauseId, ClauseStatus, ScannerMode } from '../../types/inspection';
import { BayXRayArt } from './BayXRayArt';

interface MonitorProps extends Omit<ComponentProps<typeof BayXRayArt>, 'bayId' | 'status'> {
  bays: ClauseId[];
  statuses: Record<ClauseId, ClauseStatus>;
  activeBayId: ClauseId;
  onSelectBay: (id: ClauseId) => void;
  mode: ScannerMode;
  onToggleMode: (mode: ScannerMode) => void;
  containerNo: string;
  clearedCount: number;
  budget: BudgetSnapshot | null;
  budgetError: string | null;
  onBackToCover: () => void;
  onOpenCertificate: () => void;
}

const symbols = {
  'clause-1': Network, 'clause-2': ClipboardList, 'clause-3': CodeXml, 'clause-4': Plug, 'clause-5': MessagesSquare,
};

const compactTitles: Record<ClauseId, string> = {
  'clause-1': 'NewLog', 'clause-2': 'Бриф', 'clause-3': 'Код', 'clause-4': 'API', 'clause-5': 'Вопрос',
};

export function XRayScannerMonitor({
  bays, statuses, activeBayId, onSelectBay, mode, onToggleMode, containerNo,
  clearedCount, budget, budgetError, onBackToCover, onOpenCertificate, ...art
}: MonitorProps) {
  const xray = mode === 'xray';
  return (
    <header className="scan-header">
      <div className="folio-width scan-tools">
        <button type="button" onClick={onBackToCover}><ArrowLeft size={18} /> Портфолио</button>
        <BudgetMenu budget={budget} budgetError={budgetError} />
        <button type="button" onClick={onOpenCertificate}>
          <FileCheck2 size={17} /> Акт · {clearedCount}/{bays.length}
        </button>
      </div>
      <div className={xray ? 'scan-strip' : 'scan-strip xray-stage--blueprint'}>
        <div className="folio-width">
          <div className="scan-caption">
            <span>Досмотр <small>· {containerNo}</small></span>
            <button type="button" aria-label={xray ? 'Показать чертёж' : 'Показать рентген'}
              onClick={() => onToggleMode(xray ? 'blueprint' : 'xray')}>
              <ScanLine size={17} /> {xray ? 'Чертёж' : 'Рентген'}
            </button>
          </div>
          <nav className="scan-track" aria-label="Задания досмотра">
            {bays.map(id => {
              const SymbolIcon = symbols[id];
              return (
                <button type="button" key={id} onClick={() => onSelectBay(id)}
                  aria-current={activeBayId === id ? 'step' : undefined}
                  aria-label={CLAUSE_TITLES[id].short + (statuses[id] === 'cleared' ? ', выполнено' : statuses[id] === 'needs_call' ? ', обсудить лично' : '')}>
                  <SymbolIcon className="scan-icon" size={24} aria-hidden="true" />
                  <BayXRayArt bayId={id} status={statuses[id]} {...art} />
                  <span className="scan-number">
                    {statuses[id] === 'cleared' ? <Check size={17} /> : statuses[id] === 'needs_call' ? '?' : CLAUSE_TITLES[id].bay}
                  </span>
                  <span className="scan-name">{CLAUSE_TITLES[id].short}</span>
                  <span className="scan-short">{compactTitles[id]}</span>
                </button>
              );
            })}
            <div className="scan-gantry" aria-hidden="true"
              style={{ transform: `translateX(${bays.indexOf(activeBayId) * 100}%)` }}>
              <span key={activeBayId} />
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}
