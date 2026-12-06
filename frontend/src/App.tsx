import { ChevronDown, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BillHeader, GuillocheBar } from './components/BillHeader';
import { IntroCurtain } from './components/IntroCurtain';
import { TerminalHeader } from './components/TerminalHeader';
import { CLAUSE_TITLES } from './data/billOfLading';
import { DEFECT_ROUNDS } from './data/defects';
import { CertificateView, type IssuedActSnapshot } from './features/certificate/CertificateView';
import { Clause1Production } from './features/clauses/Clause1Production';
import { Clause2BriefSim } from './features/clauses/Clause2BriefSim';
import { Clause3Defects, isDefectLineMatch } from './features/clauses/Clause3Defects';
import { Clause4Protocol } from './features/clauses/Clause4Protocol';
import { Clause5CustomAI } from './features/clauses/Clause5CustomAI';
import { CargoManifestView } from './features/manifest/CargoManifestView';
import { ShipLogView } from './features/worklog/ShipLogView';
import {
  fetchBudget,
  fetchStats,
  getOrCreateSessionId,
  inspectCustomObjection,
  postTelemetryEvent,
  resetSessionId,
} from './lib/api';
import { formatMaritimeUtc } from './lib/maritimeTime';
import type {
  ActiveTab,
  BudgetSnapshot,
  ClauseId,
  ClauseStatus,
  CustomInspectResponse,
  StampKind,
  StatsResponse,
} from './types/inspection';

const INITIAL_STATUSES: Record<ClauseId, ClauseStatus> = {
  'clause-1': 'pending',
  'clause-2': 'pending',
  'clause-3': 'pending',
  'clause-4': 'pending',
  'clause-5': 'pending',
};

const INTRO_SEEN_KEY = 'mox_clean_bl_intro_seen_v1';

function loadIntroOpen(): boolean {
  try {
    return sessionStorage.getItem(INTRO_SEEN_KEY) !== '1';
  } catch {
    return true;
  }
}

function snapshotStorageKey(sessionId: string): string {
  return `mox_clean_bl_issued_${sessionId}`;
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
  const [activeTab, setActiveTab] = useState<ActiveTab>('inspect');
  const [openClause, setOpenClause] = useState<ClauseId | null>('clause-1');
  const [clauseStatuses, setClauseStatuses] = useState<Record<ClauseId, ClauseStatus>>(INITIAL_STATUSES);

  const [sealBroken, setSealBroken] = useState(false);
  const [sealBrokenAt, setSealBrokenAt] = useState<string | null>(null);
  const [stampTimes, setStampTimes] = useState<Partial<Record<StampKind, string>>>({});

  const [briefStepIndex, setBriefStepIndex] = useState(0);
  const [briefAnswers, setBriefAnswers] = useState<Record<number, string>>({});

  const [defectGameStarted, setDefectGameStarted] = useState(false);
  const [defectRoundIndex, setDefectRoundIndex] = useState(0);
  const [defectAnswers, setDefectAnswers] = useState<Record<string, number>>({});
  const [defectScore, setDefectScore] = useState<number | null>(null);

  const [customInput, setCustomInput] = useState<string>('');
  const [customLoading, setCustomLoading] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);
  const [customResult, setCustomResult] = useState<CustomInspectResponse | null>(null);
  const [customQuestion, setCustomQuestion] = useState<string>('');
  const customReqSeqRef = useRef(0);

  const [budget, setBudget] = useState<BudgetSnapshot | null>(null);
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const [blIssuing, setBlIssuing] = useState(false);
  const [blIssueError, setBlIssueError] = useState<string | null>(null);
  const [issuedSnapshot, setIssuedSnapshot] = useState<IssuedActSnapshot | null>(() =>
    loadIssuedSnapshot(sessionId),
  );
  const [introOpen, setIntroOpen] = useState<boolean>(() => loadIntroOpen());

  const handleDismissIntro = useCallback(() => {
    setIntroOpen(false);
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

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

  useEffect(() => {
    void loadBudget();
    void loadStats();
  }, [loadBudget, loadStats]);

  const sendTelemetry = useCallback(
    (payload: Parameters<typeof postTelemetryEvent>[0]) => {
      void postTelemetryEvent(payload).catch(() => {
        // Non-blocking UI telemetry
      });
    },
    [],
  );

  const handleBreakSeal = useCallback(() => {
    setSealBroken(true);
    setSealBrokenAt((prev) => prev ?? formatMaritimeUtc());
    setOpenClause((prev) => prev ?? 'clause-1');
  }, []);

  const handleSelectTab = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleQuickJumpToClause = useCallback((clauseId: ClauseId) => {
    setActiveTab('inspect');
    setOpenClause(clauseId);
    setTimeout(() => {
      document.getElementById(clauseId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, []);

  const stampNow = useCallback((kind: StampKind) => {
    const ts = formatMaritimeUtc();
    setStampTimes((prev) => ({ ...prev, [kind]: ts }));
  }, []);

  const markClauseCleared = (clauseId: ClauseId) => {
    if (!sealBroken) handleBreakSeal();
    setClauseStatuses((prev) => ({ ...prev, [clauseId]: 'cleared' }));
    if (clauseId === 'clause-1') {
      stampNow('opened_matches');
    }
    sendTelemetry({ session_id: sessionId, event_type: 'clause_inspected', clause_id: clauseId });
  };

  const handleCompleteDefects = (score: number, maxScore: number) => {
    setDefectScore(score);
    stampNow('human_verified');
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
    if (!sealBroken) handleBreakSeal();
    setDefectGameStarted(true);
    stampNow('open_on_receipt');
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
        stampNow('freight_prepaid');
        setClauseStatuses((prev) => ({ ...prev, 'clause-5': 'cleared' }));
      } else if (res.status === 'needs_call') {
        stampNow('subject_to_call');
        setClauseStatuses((prev) => ({ ...prev, 'clause-5': 'needs_call' }));
      } else {
        stampNow('demurrage');
        setClauseStatuses((prev) => ({ ...prev, 'clause-5': 'pending' }));
      }

      sendTelemetry({
        session_id: sessionId,
        event_type: 'clause_inspected',
        clause_id: 'clause-5',
      });
    } catch (err) {
      if (reqId !== customReqSeqRef.current) return;
      // Preserve the previous verified result and clause status on transient network failure.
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
            `АКТ ДОСМОТРА · КОНОСАМЕНТ · MOX`,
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
    setSealBroken(false);
    setSealBrokenAt(null);
    setStampTimes({});
    setBriefStepIndex(0);
    setBriefAnswers({});
    setDefectGameStarted(false);
    setDefectRoundIndex(0);
    setDefectAnswers({});
    setDefectScore(null);
    setCustomInput('');
    setCustomError(null);
    setCustomResult(null);
    setCustomQuestion('');
    setIssuedSnapshot(null);
    setBlIssueError(null);
    setActiveTab('inspect');
    setOpenClause('clause-1');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const clearedCount = useMemo(
    () => Object.values(clauseStatuses).filter((s) => s === 'cleared').length,
    [clauseStatuses],
  );
  const needsCallCount = useMemo(
    () => Object.values(clauseStatuses).filter((s) => s === 'needs_call').length,
    [clauseStatuses],
  );

  // Build up to 6 dynamic stamps earned in this session
  const earnedStamps = useMemo(() => {
    const list: { kind: StampKind; subtitle?: string; stampedAt?: string }[] = [];
    if (clauseStatuses['clause-1'] === 'cleared') {
      list.push({ kind: 'opened_matches', stampedAt: stampTimes.opened_matches });
    }
    if (defectGameStarted) {
      list.push({ kind: 'open_on_receipt', stampedAt: stampTimes.open_on_receipt });
    }
    if (defectScore !== null) {
      list.push({
        kind: 'human_verified',
        subtitle: `Human-in-the-Loop · дефектов найдено: ${defectScore} из ${DEFECT_ROUNDS.length}`,
        stampedAt: stampTimes.human_verified,
      });
    }
    if (customResult?.status === 'cleared') {
      list.push({
        kind: 'freight_prepaid',
        subtitle: customResult.stamp_sub,
        stampedAt: stampTimes.freight_prepaid,
      });
    }
    if (customResult?.status === 'needs_call') {
      list.push({
        kind: 'subject_to_call',
        subtitle: customResult.stamp_sub,
        stampedAt: stampTimes.subject_to_call,
      });
    }
    if (budget?.demurrage_active || customResult?.status === 'demurrage' || customResult?.status === 'rate_limited') {
      list.push({
        kind: 'demurrage',
        subtitle: budget?.reason,
        stampedAt: stampTimes.demurrage,
      });
    }
    return list;
  }, [budget, clauseStatuses, customResult, defectGameStarted, defectScore, stampTimes]);

  const statusTagLabel = (st: ClauseStatus) => {
    if (st === 'cleared') return 'СНЯТА';
    if (st === 'needs_call') return 'НА СОЗВОН';
    return 'НА ДОСМОТРЕ';
  };

  const clauseOrder: ClauseId[] = ['clause-1', 'clause-2', 'clause-3', 'clause-4', 'clause-5'];

  return (
    <>
      <IntroCurtain open={introOpen} onDismiss={handleDismissIntro} />

      <TerminalHeader
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        clearedCount={clearedCount}
        needsCallCount={needsCallCount}
        budget={budget}
        budgetError={budgetError}
        onOpenIntro={() => setIntroOpen(true)}
      />

      <main className="page-shell">
        <div className="guilloche-frame">
          <div className="paper-fibers" aria-hidden="true" />
          <div className="bl-watermark" aria-hidden="true">
            {clearedCount === 5 && needsCallCount === 0 ? 'CLEAN ORIGINAL' : 'ORIGINAL'}
          </div>

          {activeTab === 'inspect' ? (
            <BillHeader
              activeTab={activeTab}
              onSelectTab={handleSelectTab}
              earnedStamps={earnedStamps}
              sealBroken={sealBroken}
              sealBrokenAt={sealBrokenAt}
              onBreakSeal={handleBreakSeal}
              onQuickJumpToClause={handleQuickJumpToClause}
            />
          ) : (
            <div className="compact-doc-bar">
              <div>
                <div className="mono-label">CLEAN BILL OF LADING · № MOX-BL-2026-1204</div>
                <div style={{ fontSize: '13px', fontWeight: 600 }}>
                  Контейнер MOXU 202612 0 · Геннадий Шендеровский → MOX Creative Studio
                </div>
              </div>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => handleSelectTab('inspect')}
              >
                ← Вернуться к досмотру ({clearedCount}/5)
              </button>
            </div>
          )}

          {activeTab === 'inspect' && (
            <section aria-label="Досмотр пяти оговорок">
              <div className="section-header">
                <div>
                  <div className="mono-label">CARGO INSPECTION · CLAUSES 01–05</div>
                  <h2 className="section-title">Досмотр 5 оговорок к профилю кандидата</h2>
                </div>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => handleSelectTab('certificate')}
                >
                  Перейти к финальному коносаменту ({clearedCount}/5)
                </button>
              </div>

              <div className="clauses-stack">
                {clauseOrder.map((id) => {
                  const meta = CLAUSE_TITLES[id];
                  const st = clauseStatuses[id];
                  const isOpen = openClause === id;

                  return (
                    <article key={id} id={id} className={`clause-card clause-card--${st}`}>
                      <button
                        type="button"
                        className="clause-head"
                        aria-expanded={isOpen}
                        onClick={() => setOpenClause(isOpen ? null : id)}
                      >
                        <span className="clause-head-left">
                          <span className="clause-index">{meta.code}</span>
                          <span className={`clause-title ${st === 'cleared' ? 'clause-title--struck' : ''}`}>
                            {meta.full}
                          </span>
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <span className={`clause-status-tag clause-status-tag--${st}`}>
                            {statusTagLabel(st)}
                          </span>
                          {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                        </span>
                      </button>

                      {isOpen && (
                        <>
                          {id === 'clause-1' && (
                            <Clause1Production
                              isCleared={st === 'cleared'}
                              onClear={() => markClauseCleared('clause-1')}
                            />
                          )}
                          {id === 'clause-2' && (
                            <Clause2BriefSim
                              stepIndex={briefStepIndex}
                              answers={briefAnswers}
                              isCleared={st === 'cleared'}
                              onSelectOption={handleSelectBriefOption}
                              onChangeStep={setBriefStepIndex}
                              onClear={() => markClauseCleared('clause-2')}
                            />
                          )}
                          {id === 'clause-3' && (
                            <Clause3Defects
                              started={defectGameStarted}
                              roundIndex={defectRoundIndex}
                              answers={defectAnswers}
                              onStartGame={handleStartDefectGame}
                              onSelectLine={handleSelectDefectLine}
                              onChangeRound={setDefectRoundIndex}
                              onGoToNext={() => handleQuickJumpToClause('clause-4')}
                            />
                          )}
                          {id === 'clause-4' && (
                            <Clause4Protocol
                              isCleared={st === 'cleared'}
                              onClear={() => markClauseCleared('clause-4')}
                            />
                          )}
                          {id === 'clause-5' && (
                            <Clause5CustomAI
                              questionInput={customInput}
                              onQuestionInputChange={setCustomInput}
                              loading={customLoading}
                              errorMsg={customError}
                              onSubmitCustom={handleSubmitCustom}
                              lastResult={customResult}
                            />
                          )}
                        </>
                      )}
                    </article>
                  );
                })}
              </div>

              <div className="inspect-next-cta">
                <div>
                  <div className="mono-label">THREE (3) ORIGINALS · ИТОГОВЫЙ КОНОСАМЕНТ</div>
                  <div style={{ fontSize: '14px', fontWeight: 600 }}>
                    3 причины работать со мной и выпуск акта досмотра
                  </div>
                </div>
                <button
                  type="button"
                  className="btn"
                  onClick={() => handleSelectTab('certificate')}
                >
                  Открыть Коносамент 1/3–3/3 ({clearedCount}/5) →
                </button>
              </div>
            </section>
          )}

          {activeTab === 'worklog' && <ShipLogView />}

          {activeTab === 'manifest' && <CargoManifestView />}

          {activeTab === 'certificate' && (
            <CertificateView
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

          <footer className="footer-note">
            <span>MOX · «Чистый коносамент» · Контейнер MOXU 202612 0 (ISO 6346)</span>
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

          <GuillocheBar bottom />
        </div>
      </main>
    </>
  );
}

export default App;
