import { ArrowRight, FileCheck2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  BayScanState,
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
  // Two-screen flow: Screen 1 = 'cover' (Bill of Lading over live monitor), Screen 2 = 'workspace' (Inside IDC monitor)
  const [screen, setScreen] = useState<'cover' | 'workspace'>('cover');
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

  const handleEnterScanner = useCallback(
    (enteredCompany: string, skipped: boolean) => {
      persistCompanyAndVisit(enteredCompany, skipped);
      setActiveTab('inspect');
      setScreen('workspace');
    },
    [persistCompanyAndVisit],
  );

  const handleJumpTabFromCover = useCallback(
    (tab: Exclude<ActiveTab, 'inspect'>, enteredCompany: string) => {
      persistCompanyAndVisit(enteredCompany, !enteredCompany.trim());
      setActiveTab(tab);
      setScreen('workspace');
    },
    [persistCompanyAndVisit],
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
    setScreen('cover');
  }, []);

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

  const bayStates: BayScanState[] = useMemo(() => {
    const answeredBriefCount = Object.keys(briefAnswers).length;
    const answeredDefectsCount = Object.keys(defectAnswers).length;
    const aiClarity =
      clauseStatuses['clause-5'] === 'cleared'
        ? 100
        : customLoading
          ? 65
          : customResult
            ? Math.min(88, Math.max(45, Math.round(customResult.confidence * 100)))
            : customInput.trim().length >= 5
              ? 28
              : 10;

    return [
      {
        id: 'clause-1',
        bayCode: 'BAY 01',
        shortTitle: 'Инфраструктура',
        status: clauseStatuses['clause-1'],
        clarity:
          clauseStatuses['clause-1'] === 'cleared'
            ? 100
            : Math.round((prodVisitedNodes.length / PROD_SYSTEM_NODES.length) * 85),
        remainingItems: Math.max(0, PROD_SYSTEM_NODES.length - prodVisitedNodes.length),
        totalItems: PROD_SYSTEM_NODES.length,
        telemetryNote:
          clauseStatuses['clause-1'] === 'cleared'
            ? 'Узлы VPS подтверждены · ОК'
            : `Узлов: ${prodVisitedNodes.length}/${PROD_SYSTEM_NODES.length}`,
      },
      {
        id: 'clause-2',
        bayCode: 'BAY 02',
        shortTitle: 'Экономика',
        status: clauseStatuses['clause-2'],
        clarity:
          clauseStatuses['clause-2'] === 'cleared'
            ? 100
            : Math.round((answeredBriefCount / BRIEF_STEPS.length) * 85),
        remainingItems: Math.max(0, BRIEF_STEPS.length - answeredBriefCount),
        totalItems: BRIEF_STEPS.length,
        telemetryNote:
          clauseStatuses['clause-2'] === 'cleared'
            ? 'Экономика сбалансирована · ОК'
            : `Шагов брифа: ${answeredBriefCount}/${BRIEF_STEPS.length}`,
      },
      {
        id: 'clause-3',
        bayCode: 'BAY 03',
        shortTitle: 'AI-код',
        status: clauseStatuses['clause-3'],
        clarity:
          clauseStatuses['clause-3'] === 'cleared'
            ? 100
            : defectGameStarted
              ? Math.max(18, Math.round((answeredDefectsCount / DEFECT_ROUNDS.length) * 95))
              : 12,
        remainingItems: Math.max(0, DEFECT_ROUNDS.length - answeredDefectsCount),
        totalItems: DEFECT_ROUNDS.length,
        telemetryNote:
          clauseStatuses['clause-3'] === 'cleared'
            ? `Аудит пройден (${defectScore ?? 0}/${DEFECT_ROUNDS.length}) · ОК`
            : defectGameStarted
              ? `Аномалий: ${answeredDefectsCount}/${DEFECT_ROUNDS.length}`
              : '6 аномалий AI-кода',
      },
      {
        id: 'clause-4',
        bayCode: 'BAY 04',
        shortTitle: 'Стек',
        status: clauseStatuses['clause-4'],
        clarity:
          clauseStatuses['clause-4'] === 'cleared'
            ? 100
            : Math.round((protocolVisitedSteps.length / API_PROTOCOL_STEPS.length) * 85),
        remainingItems: Math.max(0, API_PROTOCOL_STEPS.length - protocolVisitedSteps.length),
        totalItems: API_PROTOCOL_STEPS.length,
        telemetryNote:
          clauseStatuses['clause-4'] === 'cleared'
            ? 'Протокол входа проверен · ОК'
            : `Шагов: ${protocolVisitedSteps.length}/${API_PROTOCOL_STEPS.length}`,
      },
      {
        id: 'clause-5',
        bayCode: 'BAY 05',
        shortTitle: 'Live AI',
        status: clauseStatuses['clause-5'],
        clarity: aiClarity,
        remainingItems: clauseStatuses['clause-5'] === 'cleared' ? 0 : 1,
        totalItems: 1,
        scanning: customLoading,
        telemetryNote: customLoading
          ? 'Запрос к FastAPI + Budget Guard...'
          : clauseStatuses['clause-5'] === 'cleared'
            ? `Уверенность ${Math.round((customResult?.confidence ?? 0.96) * 100)}% · ОК`
            : clauseStatuses['clause-5'] === 'needs_call'
              ? 'Уверенность < 95% · на созвон'
              : 'Проверка порога 95%',
      },
    ];
  }, [
    briefAnswers,
    clauseStatuses,
    customInput,
    customLoading,
    customResult,
    defectAnswers,
    defectGameStarted,
    defectScore,
    prodVisitedNodes.length,
    protocolVisitedSteps.length,
  ]);

  const activeBayIdx = CLAUSE_ORDER.indexOf(activeBay);
  const nextBayId =
    activeBayIdx >= 0 && activeBayIdx < CLAUSE_ORDER.length - 1
      ? CLAUSE_ORDER[activeBayIdx + 1]
      : null;
  const activeBayMeta = CLAUSE_TITLES[activeBay];
  const activeBayStatus = clauseStatuses[activeBay];

  const statusTagLabel = (st: ClauseStatus) => {
    if (st === 'cleared') return 'СООТВЕТСТВУЕТ';
    if (st === 'needs_call') return 'НА СОЗВОН';
    return 'НА ДОСМОТРЕ';
  };

  // SCREEN 1: Paper Bill of Lading held in front of live X-Ray Monitor
  if (screen === 'cover') {
    return (
      <CoverScreen
        initialCompany={companyName}
        clauseStatuses={clauseStatuses}
        clearedCount={clearedCount}
        allClean={allClean}
        budget={budget}
        onEnterScanner={handleEnterScanner}
        onJumpTab={handleJumpTabFromCover}
      />
    );
  }

  // SCREEN 2: Inside the IDC X-Ray Monitor (Maximum Space for Scanner + Interactive Questions)
  return (
    <div className="workstation-root">
      {/* Only show TerminalHeader on secondary tabs; on 'inspect' the single 38px monitor bar handles everything! */}
      {activeTab !== 'inspect' && (
        <TerminalHeader
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          clearedCount={clearedCount}
          needsCallCount={needsCallCount}
          budget={budget}
          budgetError={budgetError}
          companyName={companyName}
          onOpenIntro={() => setScreen('cover')}
        />
      )}

      <main className="workstation-body">
        {activeTab === 'inspect' && (
          <div className="workstation-inspect">
            <XRayScannerMonitor
              bays={bayStates}
              activeBayId={activeBay}
              onSelectBay={handleSelectBay}
              mode={scannerMode}
              onToggleMode={setScannerMode}
              containerNo={BL_REQUISITES.containerNo}
              clearedCount={clearedCount}
              allClean={allClean}
              budget={budget}
              companyName={companyName}
              onBackToCover={() => setScreen('cover')}
              onOpenCertificate={() => handleSelectTab('certificate')}
              nodesVisited={prodVisitedNodes.length}
              briefProgress={Object.keys(briefAnswers).length}
              defectResults={defectResults}
              protocolVisited={protocolVisitedSteps.length}
              aiConfidence={customResult ? customResult.confidence * 100 : null}
              aiScanning={customLoading}
            />

            {/* SPACIOUS LOWER DECK (~550px+ height on laptops!) */}
            <section
              id={activeBay}
              className={`operator-deck operator-deck--${activeBayStatus}`}
              aria-label="Рабочая зона активного отсека"
            >
              <div className="operator-deck-bar">
                <div className="operator-deck-title-group">
                  <span className="clause-index">{activeBayMeta.code}</span>
                  <h1 className="operator-deck-title">{activeBayMeta.full}</h1>
                  <span className={`clause-status-tag clause-status-tag--${activeBayStatus}`}>
                    {statusTagLabel(activeBayStatus)}
                  </span>
                </div>

                <div className="operator-deck-actions">
                  {nextBayId ? (
                    <button
                      type="button"
                      className="btn btn--secondary btn--compact"
                      onClick={() => handleSelectBay(nextBayId)}
                    >
                      <span>К {CLAUSE_TITLES[nextBayId].code}</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn--compact"
                      onClick={() => handleSelectTab('certificate')}
                    >
                      <FileCheck2 size={14} aria-hidden="true" />
                      <span>Выпустить Акт B/L ({clearedCount}/5)</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="operator-deck-content">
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
                    onChangeStep={setBriefStepIndex}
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
                    onChangeRound={setDefectRoundIndex}
                    onGoToNext={() => handleSelectBay('clause-4')}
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
            </section>
          </div>
        )}

        {activeTab !== 'inspect' && (
          <div className="workstation-scroll-view">
            <div className="workstation-doc-container">
              {activeTab === 'worklog' && <ShipLogView />}
              {activeTab === 'manifest' && <CargoManifestView />}
              {activeTab === 'certificate' && (
                <CertificateView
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

              <footer className="footer-note no-print">
                <span>
                  ИДК-Портал · Геннадий Шендеровский · Контейнер {BL_REQUISITES.containerNo} (ISO 6346)
                </span>
                <span className="footer-links">
                  <a href="https://t.me/NewVoshod" target="_blank" rel="noreferrer">
                    Telegram: @NewVoshod
                  </a>
                  <a href="mailto:gennadiynovo@gmail.com">gennadiynovo@gmail.com</a>
                  <a
                    href="https://github.com/qwertynovo2026-dotcom/mox-clean-bl"
                    target="_blank"
                    rel="noreferrer"
                  >
                    GitHub / AI_WORKLOG.md
                  </a>
                </span>
              </footer>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
