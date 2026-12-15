import { ArrowRight, FileCheck2 } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TerminalHeader } from './components/TerminalHeader';
import { API_PROTOCOL_STEPS, BL_REQUISITES, BRIEF_STEPS, CLAUSE_TITLES, PROD_SYSTEM_NODES } from './data/billOfLading';
import { DEFECT_ROUNDS } from './data/defects';
import { CertificateView, type IssuedActSnapshot } from './features/certificate/CertificateView';
import { Clause1Production } from './features/clauses/Clause1Production';
import { Clause2BriefSim } from './features/clauses/Clause2BriefSim';
import { Clause3Defects, isDefectLineMatch } from './features/clauses/Clause3Defects';
import { Clause4Protocol } from './features/clauses/Clause4Protocol';
import { Clause5CustomAI } from './features/clauses/Clause5CustomAI';
import { CoverScreen } from './features/cover/CoverScreen';
import { useReturnView } from './features/cover/useReturnView';
import { CargoManifestView } from './features/manifest/CargoManifestView';
import { XRayScannerMonitor } from './features/scanner/XRayScannerMonitor';
import { ShipLogView } from './features/worklog/ShipLogView';
import {
  fetchBudget,
  fetchStats,
  getCompanyFromUrl,
  getOrCreateSessionId,
  getReferrerDomain,
  inspectCustomObjection,
  postTelemetryEvent,
  postVisit,
  resetSessionId,
} from './lib/api';
import { formatMaritimeUtc } from './lib/maritimeTime';
import type {
  ActiveTab,
  BudgetSnapshot,
  ClauseId,
  ClauseStatus,
  CustomInspectResponse,
  ScannerMode,
  StatsResponse,
} from './types/inspection';

const INITIAL_STATUSES: Record<ClauseId, ClauseStatus> = {
  'clause-1': 'pending',
  'clause-2': 'pending',
  'clause-3': 'pending',
  'clause-4': 'pending',
  'clause-5': 'pending',
};

const CLAUSE_ORDER: ClauseId[] = ['clause-1', 'clause-2', 'clause-3', 'clause-4', 'clause-5'];
const COMPANY_KEY = 'clean_bl_company_v2';

function loadInitialCompany(): string {
  const fromUrl = getCompanyFromUrl();
  if (fromUrl) return fromUrl;
  try {
    return sessionStorage.getItem(COMPANY_KEY) ?? '';
  } catch {
    return '';
  }
}

function snapshotStorageKey(sessionId: string): string {
  return `clean_bl_issued_${sessionId}`;
}

function loadIssuedSnapshot(sessionId: string): IssuedActSnapshot | null {
  try {
    const raw = sessionStorage.getItem(snapshotStorageKey(sessionId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as IssuedActSnapshot;
    if (parsed && typeof parsed.issuedAt === 'string' && typeof parsed.actText === 'string') {
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function saveIssuedSnapshot(sessionId: string, snapshot: IssuedActSnapshot): void {
  try {
    sessionStorage.setItem(snapshotStorageKey(sessionId), JSON.stringify(snapshot));
  } catch {
    // Ignore quota/storage errors
  }
}

export function App() {
  const [sessionId, setSessionId] = useState<string>(() => getOrCreateSessionId());
  const [companyName, setCompanyName] = useState<string>(() => loadInitialCompany());
  const { visible: inWorkspace, open: openWorkspace, close: returnToPortfolio } = useReturnView();
  const [activeTab, setActiveTab] = useState<ActiveTab>('inspect');
  const [activeBay, setActiveBay] = useState<ClauseId>('clause-1');
  const [scannerMode, setScannerMode] = useState<ScannerMode>('xray');
  const [clauseStatuses, setClauseStatuses] = useState<Record<ClauseId, ClauseStatus>>(INITIAL_STATUSES);

  const [prodVisitedNodes, setProdVisitedNodes] = useState<string[]>([PROD_SYSTEM_NODES[0].id]);
  const [briefStepIndex, setBriefStepIndex] = useState(0);
  const [briefAnswers, setBriefAnswers] = useState<Record<number, string>>({});
  const [defectGameStarted, setDefectGameStarted] = useState(false);
  const [defectRoundIndex, setDefectRoundIndex] = useState(0);
  const [defectAnswers, setDefectAnswers] = useState<Record<string, number>>({});
  const [defectScore, setDefectScore] = useState<number | null>(null);
  const [protocolVisitedSteps, setProtocolVisitedSteps] = useState<number[]>([1]);

  const [customInput, setCustomInput] = useState<string>('');
  const [customLoading, setCustomLoading] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);
  const [customResult, setCustomResult] = useState<CustomInspectResponse | null>(null);
  const [customQuestion, setCustomQuestion] = useState<string>('');
  const customReqSeqRef = useRef(0);
  const viewedBaysRef = useRef<Set<ClauseId>>(new Set());
  const urlVisitRecordedRef = useRef(false);

  const [budget, setBudget] = useState<BudgetSnapshot | null>(null);
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const [blIssuing, setBlIssuing] = useState(false);
  const [blIssueError, setBlIssueError] = useState<string | null>(null);
  const [issuedSnapshot, setIssuedSnapshot] = useState<IssuedActSnapshot | null>(() =>
    loadIssuedSnapshot(sessionId),
  );

  const loadBudget = useCallback(async () => {
    try {
      const snap = await fetchBudget();
      setBudget(snap);
      setBudgetError(null);
    } catch (err) {
      setBudgetError(err instanceof Error ? err.message : 'offline');
    }
  }, []);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await fetchStats();
      setStats(data);
    } catch {
      // Backend might be offline in isolated preview
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const sendTelemetry = useCallback(
    (payload: Parameters<typeof postTelemetryEvent>[0]) => {
      void postTelemetryEvent(payload).catch(() => {
        // Non-blocking UI telemetry
      });
    },
    [],
  );

  useEffect(() => {
    void loadBudget();
    void loadStats();
  }, [loadBudget, loadStats]);

  useEffect(() => {
    if (urlVisitRecordedRef.current) return;
    const fromUrl = getCompanyFromUrl();
    if (fromUrl) {
      urlVisitRecordedRef.current = true;
      try {
        sessionStorage.setItem(COMPANY_KEY, fromUrl);
      } catch {
        // Ignore storage errors
      }
      void postVisit({
        session_id: sessionId,
        company_name: fromUrl,
        source: 'url_param',
        referrer_domain: getReferrerDomain(),
      }).catch(() => {
        // Non-blocking visit logging
      });
    }
  }, [sessionId]);

  const persistCompanyAndVisit = useCallback(
    (enteredCompany: string, skipped: boolean) => {
      const cleaned = enteredCompany.trim().slice(0, 80);
      setCompanyName(cleaned);
      try {
        if (cleaned) {
          sessionStorage.setItem(COMPANY_KEY, cleaned);
        } else {
          sessionStorage.removeItem(COMPANY_KEY);
        }
      } catch {
        // Ignore storage errors
      }
      void postVisit({
        session_id: sessionId,
        company_name: cleaned || null,
        source: skipped ? 'skipped' : 'intro_form',
        referrer_domain: getReferrerDomain(),
      }).catch(() => {
        // Non-blocking visit logging
      });
    },
    [sessionId],
  );

  useLayoutEffect(() => {
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

  useLayoutEffect(() => {
    if (!inWorkspace) return;
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>('.operator-deck-title, .doc-body h1')?.focus({ preventScroll: true });
  }, [inWorkspace, activeTab, activeBay]);

  useLayoutEffect(() => {
    if (window.matchMedia('(max-width: 760px)').matches) {
      document.querySelector('.console-split--code [role="status"]')?.scrollIntoView({ block: 'nearest' });
    }
  }, [defectAnswers]);

  useLayoutEffect(() => {
    if (window.matchMedia('(max-width: 760px)').matches) {
      document.querySelector('#clause-2 .console-col--right .callout')?.scrollIntoView({ block: 'nearest' });
    }
  }, [briefAnswers]);

  useLayoutEffect(() => {
    if (customResult && window.matchMedia('(max-width: 760px)').matches) {
      document.querySelector('#clause-5 .console-panel')?.scrollIntoView({ block: 'start' });
    }
  }, [customResult]);

  const handleJumpTabFromCover = useCallback(
    (tab: Exclude<ActiveTab, 'inspect'>, enteredCompany: string) => {
      persistCompanyAndVisit(enteredCompany, !enteredCompany.trim());
      setActiveTab(tab);
      openWorkspace();
    },
    [persistCompanyAndVisit, openWorkspace],
  );

  const handleSelectTab = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
  }, []);

  const handleSelectBay = useCallback(
    (bayId: ClauseId) => {
      setActiveBay(bayId);
      if (!viewedBaysRef.current.has(bayId)) {
        viewedBaysRef.current.add(bayId);
        sendTelemetry({ session_id: sessionId, event_type: 'bay_viewed', clause_id: bayId });
      }
    },
    [sendTelemetry, sessionId],
  );

  const handleEnterScanner = (enteredCompany: string, skipped: boolean, bay?: ClauseId) => {
    persistCompanyAndVisit(enteredCompany, skipped);
    handleSelectBay(bay ?? activeBay);
    setActiveTab('inspect');
    openWorkspace();
  };

  const markClauseCleared = (clauseId: ClauseId) => {
    setClauseStatuses((prev) => ({ ...prev, [clauseId]: 'cleared' }));
    sendTelemetry({ session_id: sessionId, event_type: 'clause_inspected', clause_id: clauseId });
  };

  const handleVisitProdNode = (nodeId: string) => {
    setProdVisitedNodes((prev) => (prev.includes(nodeId) ? prev : [...prev, nodeId]));
  };

  const handleVisitProtocolStep = (step: number) => {
    setProtocolVisitedSteps((prev) => (prev.includes(step) ? prev : [...prev, step]));
  };

  const handleCompleteDefects = (score: number, maxScore: number) => {
    setDefectScore(score);
    setClauseStatuses((prev) => ({ ...prev, 'clause-3': 'cleared' }));
    sendTelemetry({
      session_id: sessionId,
      event_type: 'defects_completed',
      score,
      max_score: maxScore,
    });
    sendTelemetry({
      session_id: sessionId,
      event_type: 'clause_inspected',
      clause_id: 'clause-3',
    });
  };

  const handleStartDefectGame = () => {
    setDefectGameStarted(true);
    setDefectRoundIndex(0);
    setDefectAnswers({});
    setDefectScore(null);
    setClauseStatuses((prev) => ({ ...prev, 'clause-3': 'pending' }));
  };

  const handleSelectBriefOption = (step: number, optionId: string) => {
    setBriefAnswers((prev) => ({ ...prev, [step]: optionId }));
  };

  const handleSelectDefectLine = (roundId: string, lineNum: number) => {
    const nextAnswers = { ...defectAnswers, [roundId]: lineNum };
    setDefectAnswers(nextAnswers);

    if (Object.keys(nextAnswers).length === DEFECT_ROUNDS.length) {
      const finalScore = DEFECT_ROUNDS.reduce(
        (sum, round) => sum + (isDefectLineMatch(round, nextAnswers[round.id]) ? 1 : 0),
        0,
      );
      handleCompleteDefects(finalScore, DEFECT_ROUNDS.length);
    }
  };

  const handleSubmitCustom = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (trimmed.length < 5) {
      setCustomError('Введите вопрос длиной не менее 5 символов.');
      return;
    }

    const reqId = customReqSeqRef.current + 1;
    customReqSeqRef.current = reqId;
    setCustomLoading(true);
    setCustomError(null);

    try {
      const res = await inspectCustomObjection(trimmed);
      if (reqId !== customReqSeqRef.current) return;

      setBudget(res.budget);
      setBudgetError(null);
      setCustomResult(res);
      setCustomQuestion(trimmed);

      if (res.status === 'cleared') {
        setClauseStatuses((prev) => ({ ...prev, 'clause-5': 'cleared' }));
      } else if (res.status === 'needs_call') {
        setClauseStatuses((prev) => ({ ...prev, 'clause-5': 'needs_call' }));
      } else {
        setClauseStatuses((prev) => ({ ...prev, 'clause-5': 'pending' }));
      }

      sendTelemetry({
        session_id: sessionId,
        event_type: 'clause_inspected',
        clause_id: 'clause-5',
      });
    } catch (err) {
      if (reqId !== customReqSeqRef.current) return;
      setCustomError(err instanceof Error ? err.message : 'Ошибка запроса к /api/inspect/custom');
    } finally {
      if (reqId === customReqSeqRef.current) {
        setCustomLoading(false);
      }
    }
  };

  const handleIssueBL = async (
    verdict: 'clean' | 'with_reservations',
    buildActText: (issuedAt: string, canonicalVerdict: 'clean' | 'with_reservations') => string,
  ) => {
    if (blIssuing || issuedSnapshot) return;
    setBlIssuing(true);
    setBlIssueError(null);
    try {
      const resp = await postTelemetryEvent({
        session_id: sessionId,
        event_type: 'bl_issued',
        verdict,
      });
      const canonicalVerdict = resp.verdict ?? verdict;
      const issuedAt = resp.created_at
        ? formatMaritimeUtc(new Date(resp.created_at))
        : formatMaritimeUtc();

      let nextSnapshot: IssuedActSnapshot;
      if (resp.already_issued) {
        const stored = loadIssuedSnapshot(sessionId);
        if (stored) {
          nextSnapshot = stored;
        } else {
          const serverText = [
            `АКТ ИДК-ДОСМОТРА · ЧИСТЫЙ КОНОСАМЕНТ · ${BL_REQUISITES.containerNo}`,
            `Время фиксации на сервере: ${issuedAt}`,
            `Канонический вердикт сервера: ${canonicalVerdict === 'clean' ? 'CLEAN ON BOARD · ЧИСТЫЙ' : 'ПРИНЯТ С ОГОВОРКАМИ'}`,
            'Локальный снимок сессии был очищен; отображены только данные, подтверждённые сервером.',
          ].join('\n');
          nextSnapshot = {
            issuedAt,
            verdict: canonicalVerdict,
            clauseStatuses: { ...INITIAL_STATUSES },
            defectScore: null,
            customQuestion: '',
            customAnswer: null,
            actText: serverText,
            alreadyIssuedNotice:
              'Для этой сессии акт уже был выпущен ранее, а локальный снимок очищен. Показаны только данные, подтверждённые сервером.',
            serverOnly: true,
          };
        }
      } else {
        nextSnapshot = {
          issuedAt,
          companyName,
          verdict: canonicalVerdict,
          clauseStatuses: { ...clauseStatuses },
          defectScore,
          customQuestion,
          customAnswer: customResult?.answer ?? null,
          actText: buildActText(issuedAt, canonicalVerdict),
          alreadyIssuedNotice: null,
        };
        saveIssuedSnapshot(sessionId, nextSnapshot);
      }

      setIssuedSnapshot(nextSnapshot);
      await loadStats();
    } catch (err) {
      setBlIssueError(err instanceof Error ? err.message : 'Ошибка записи в базу');
    } finally {
      setBlIssuing(false);
    }
  };

  const handleResetInspection = useCallback(() => {
    const nextSessionId = resetSessionId();
    setSessionId(nextSessionId);
    setClauseStatuses(INITIAL_STATUSES);
    setProdVisitedNodes([PROD_SYSTEM_NODES[0].id]);
    setBriefStepIndex(0);
    setBriefAnswers({});
    setDefectGameStarted(false);
    setDefectRoundIndex(0);
    setDefectAnswers({});
    setDefectScore(null);
    setProtocolVisitedSteps([1]);
    setCustomInput('');
    setCustomError(null);
    setCustomResult(null);
    setCustomQuestion('');
    setIssuedSnapshot(null);
    setBlIssueError(null);
    viewedBaysRef.current.clear();
    setActiveTab('inspect');
    setActiveBay('clause-1');
    returnToPortfolio();
  }, [returnToPortfolio]);

  const clearedCount = useMemo(
    () => Object.values(clauseStatuses).filter((s) => s === 'cleared').length,
    [clauseStatuses],
  );
  const needsCallCount = useMemo(
    () => Object.values(clauseStatuses).filter((s) => s === 'needs_call').length,
    [clauseStatuses],
  );
  const allClean = clearedCount === 5 && needsCallCount === 0;

  const defectResults = useMemo(
    () =>
      DEFECT_ROUNDS.map((round) => {
        const ans = defectAnswers[round.id];
        if (ans === undefined) return undefined;
        return isDefectLineMatch(round, ans);
      }),
    [defectAnswers],
  );

  const briefCount = Object.keys(briefAnswers).length;
  const hasProgress = !!issuedSnapshot || clearedCount + needsCallCount > 0 || prodVisitedNodes.length > 1 ||
    briefCount > 0 || defectGameStarted || protocolVisitedSteps.length > 1 || !!customInput.trim();
  const progress = {
    'clause-1': `Просмотрено узлов · ${prodVisitedNodes.length}/${PROD_SYSTEM_NODES.length}`,
    'clause-2': `Ответов · ${briefCount}/${BRIEF_STEPS.length}`,
    'clause-3': `Раундов пройдено · ${Object.keys(defectAnswers).length}/${DEFECT_ROUNDS.length}`,
    'clause-4': `Просмотрено шагов · ${protocolVisitedSteps.length}/${API_PROTOCOL_STEPS.length}`,
    'clause-5': customLoading ? 'Ищу ответ…' : 'AI-ассистент',
  };

  const activeBayIdx = CLAUSE_ORDER.indexOf(activeBay);
  const nextBayId =
    activeBayIdx >= 0 && activeBayIdx < CLAUSE_ORDER.length - 1
      ? CLAUSE_ORDER[activeBayIdx + 1]
      : null;
  const activeBayMeta = CLAUSE_TITLES[activeBay];
  const activeBayStatus = clauseStatuses[activeBay];

  const workspace = inWorkspace && (
    <div className={activeTab === 'inspect' ? 'workstation-root inspection-root' : 'workstation-root inspection-root doc-root'}>
      {activeTab !== 'inspect' && (
        <TerminalHeader
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          clearedCount={clearedCount}
          budget={budget}
          budgetError={budgetError}
          onOpenIntro={returnToPortfolio}
        />
      )}

      <main className="workstation-body">
        {activeTab === 'inspect' && (
          <div className="workstation-inspect">
            <XRayScannerMonitor
              bays={CLAUSE_ORDER}
              statuses={clauseStatuses}
              activeBayId={activeBay}
              onSelectBay={handleSelectBay}
              mode={scannerMode}
              onToggleMode={setScannerMode}
              containerNo={BL_REQUISITES.containerNo}
              clearedCount={clearedCount}
              budget={budget}
              budgetError={budgetError}
              onBackToCover={returnToPortfolio}
              onOpenCertificate={() => handleSelectTab('certificate')}
              nodesVisited={prodVisitedNodes}
              briefProgress={briefCount}
              defectResults={defectResults}
              protocolVisited={protocolVisitedSteps}
              aiConfidence={customResult ? customResult.confidence * 100 : null}
              aiScanning={customLoading}
            />

            <section id={activeBay} className="operator-deck folio-width" aria-labelledby="task-heading">
              <div className="task-meta">
                <strong>Задание {activeBayIdx + 1} из {CLAUSE_ORDER.length}</strong>
                <span>{progress[activeBay]}</span>
                {activeBayStatus !== 'pending' && (
                  <strong role="status">{activeBayStatus === 'cleared' ? '✓ Выполнено' : 'Обсудить лично'}</strong>
                )}
              </div>
              <h1 id="task-heading" tabIndex={-1} className="operator-deck-title">{activeBayMeta.full}</h1>
              <div key={activeBay} className="operator-deck-content">
                {activeBay === 'clause-1' && (
                  <Clause1Production
                    isCleared={activeBayStatus === 'cleared'}
                    visitedIds={prodVisitedNodes}
                    onVisitNode={handleVisitProdNode}
                    onClear={() => markClauseCleared('clause-1')}
                  />
                )}
                {activeBay === 'clause-2' && (
                  <Clause2BriefSim
                    stepIndex={briefStepIndex}
                    answers={briefAnswers}
                    isCleared={activeBayStatus === 'cleared'}
                    onSelectOption={handleSelectBriefOption}
                    onChangeStep={index => {
                      setBriefStepIndex(index);
                      document.getElementById('task-heading')?.scrollIntoView();
                    }}
                    onClear={() => markClauseCleared('clause-2')}
                  />
                )}
                {activeBay === 'clause-3' && (
                  <Clause3Defects
                    started={defectGameStarted}
                    roundIndex={defectRoundIndex}
                    answers={defectAnswers}
                    onStartGame={handleStartDefectGame}
                    onSelectLine={handleSelectDefectLine}
                    onChangeRound={index => {
                      setDefectRoundIndex(index);
                      document.getElementById('task-heading')?.scrollIntoView();
                    }}
                  />
                )}
                {activeBay === 'clause-4' && (
                  <Clause4Protocol
                    isCleared={activeBayStatus === 'cleared'}
                    visitedSteps={protocolVisitedSteps}
                    onVisitStep={handleVisitProtocolStep}
                    onClear={() => markClauseCleared('clause-4')}
                  />
                )}
                {activeBay === 'clause-5' && (
                  <Clause5CustomAI
                    questionInput={customInput}
                    onQuestionInputChange={setCustomInput}
                    loading={customLoading}
                    errorMsg={customError}
                    onSubmitCustom={handleSubmitCustom}
                    lastResult={customResult}
                  />
                )}
              </div>
              <div className="operator-deck-actions">
                {nextBayId ? (
                  <button type="button" className="btn btn--secondary" onClick={() => handleSelectBay(nextBayId)}>
                    Далее · {CLAUSE_TITLES[nextBayId].short} <ArrowRight size={18} aria-hidden="true" />
                  </button>
                ) : (
                  <button type="button" className="btn btn--secondary" onClick={() => handleSelectTab('certificate')}>
                    <FileCheck2 size={18} aria-hidden="true" /> Посмотреть акт · {clearedCount}/5
                  </button>
                )}
              </div>
            </section>
          </div>
        )}

        {activeTab !== 'inspect' && (
          <div key={activeTab} className="doc-body folio-width">
            {activeTab === 'worklog' && <ShipLogView />}
            {activeTab === 'manifest' && <CargoManifestView />}
            {activeTab === 'certificate' && (
              <CertificateView
                onSaveRecipient={persistCompanyAndVisit}
                onReview={id => {
                  handleSelectBay(id);
                  setActiveTab('inspect');
                }}
                companyName={companyName}
                clauseStatuses={clauseStatuses}
                defectScore={defectScore}
                defectMaxScore={DEFECT_ROUNDS.length}
                customQuestion={customQuestion}
                customAnswer={customResult?.answer ?? null}
                stats={stats}
                statsLoading={statsLoading}
                onRefreshStats={() => void loadStats()}
                onIssueBL={handleIssueBL}
                blIssuing={blIssuing}
                blIssueError={blIssueError}
                issuedSnapshot={issuedSnapshot}
                onResetInspection={handleResetInspection}
              />
            )}

            <footer className="doc-footer no-print">
              <strong>Геннадий Шендеровский</strong>
              <a href="https://t.me/NewVoshod" target="_blank" rel="noreferrer">@NewVoshod</a>
              <a href="mailto:gennadiynovo@gmail.com">gennadiynovo@gmail.com</a>
              <a href="https://github.com/qwertynovo2026-dotcom/mox-clean-bl" target="_blank" rel="noreferrer">GitHub</a>
              <a href="https://github.com/qwertynovo2026-dotcom/mox-clean-bl/blob/main/AI_WORKLOG.md" target="_blank" rel="noreferrer">AI_WORKLOG.md</a>
              <button type="button" onClick={returnToPortfolio}>В портфолио</button>
            </footer>
          </div>
        )}
      </main>
    </div>
  );

  // Keep the selected screenshots, expanded details and camera angle on return.
  return (
    <>
      <div hidden={inWorkspace}>
        <CoverScreen
          initialCompany={companyName}
          hasProgress={hasProgress}
          clearedCount={clearedCount}
          allClean={allClean}
          onEnterScanner={handleEnterScanner}
          onJumpTab={handleJumpTabFromCover}
        />
      </div>
      {workspace}
    </>
  );
}

export default App;
