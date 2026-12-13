export type ActiveTab = 'inspect' | 'worklog' | 'manifest' | 'certificate';

export type ScannerMode = 'xray' | 'blueprint';

export type ClauseId = 'clause-1' | 'clause-2' | 'clause-3' | 'clause-4' | 'clause-5';

export type ClauseStatus = 'pending' | 'cleared' | 'needs_call';

export type StampKind =
  | 'opened_matches'      // 1. ВСКРЫТО. СОДЕРЖИМОЕ СООТВЕТСТВЕТ
  | 'open_on_receipt'     // 2. ВСКРЫВАТЬ ПРИ ПОЛУЧЕНИИ
  | 'human_verified'      // 3. ПРОВЕРЕНО ЧЕЛОВЕКОМ
  | 'freight_prepaid'     // 4. ФРАХТ ОПЛАЧЕН
  | 'demurrage'           // 5. ДЕМЕРЕДЖ
  | 'subject_to_call'     // 6. ПОДЛЕЖИТ ОБСУЖДЕНИЮ НА СОЗВОНЕ
  | 'clean_on_board'      // Финальный: CLEAN ON BOARD · ЧИСТЫЙ
  | 'with_reservations';  // Финальный: ПРИНЯТ С ОГОВОРКАМИ

export interface BudgetSnapshot {
  allowed: boolean;
  kill_switch: boolean;
  demurrage_active: boolean;
  reason: string;
  calls_today: number;
  daily_max_calls: number;
  tokens_today: number;
  cost_today_usd: number;
  daily_budget_usd: number;
}

export interface CustomInspectResponse {
  status: 'cleared' | 'needs_call' | 'demurrage' | 'rate_limited';
  stamp: string;
  stamp_sub: string;
  answer: string;
  confidence: number;
  matched_facts: string[];
  tokens_used: number;
  cost_usd: number;
  mode: string;
  model?: string;
  budget: BudgetSnapshot;
}

export interface RecentRunItem {
  created_at: string;
  verdict: 'clean' | 'with_reservations' | string;
  bays_cleared: number;
}

export interface StatsResponse {
  total_visits?: number;
  total_inspections: number;
  top_clause: string | null;
  clause_counts: Record<string, number>;
  defects_games_completed: number;
  defects_avg_score: number;
  custom_queries_total: number;
  custom_escalated_to_call: number;
  verdicts: Record<string, number>;
  recent_runs?: RecentRunItem[];
}

export interface TelemetryEventPayload {
  session_id: string;
  event_type: 'bay_viewed' | 'clause_inspected' | 'defects_completed' | 'bl_issued';
  clause_id?: ClauseId;
  score?: number;
  max_score?: number;
  verdict?: 'clean' | 'with_reservations';
}

export interface VisitPayload {
  session_id: string;
  company_name: string | null;
  source: 'intro_form' | 'url_param' | 'skipped' | 'direct';
  referrer_domain: string | null;
}

export interface VisitResponse {
  ok: boolean;
  company_name: string | null;
  source: string;
  recorded_at: string;
}

export interface BayScanState {
  id: ClauseId;
  bayCode: string;
  shortTitle: string;
  status: ClauseStatus;
  /** 0..100 progressive clarity inside the X-Ray monitor */
  clarity: number;
  /** Number of remaining anomalies / unchecked items */
  remainingItems: number;
  totalItems: number;
  /** Optional active scan highlight (e.g. during live LLM query) */
  scanning?: boolean;
  /** Optional custom anomaly status detail */
  telemetryNote: string;
}

export interface PortfolioCase {
  id: string;
  code: string;
  title: string;
  role: string;
  stack: string[];
  summary: string;
  impact: string;
  linkLabel?: string;
  linkUrl?: string;
}

export interface SystemNode {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  stack: string;
  purpose: string;
  incident: string;
  safeguard: string;
}

export interface BriefOption {
  id: string;
  key: 'A' | 'B' | 'C';
  label: string;
  isRecommended: boolean;
  feedback: string;
}

export interface BriefStep {
  step: number;
  title: string;
  options: BriefOption[];
}

export interface DefectCodeLine {
  num: number;
  code: string;
}

export interface DefectRound {
  id: string;
  index: number;
  sourceTag: string;
  title: string;
  context: string;
  codeLines: DefectCodeLine[];
  defectLine: number;
  altDefectLines?: number[];
  aiTrapReason: string;
  controlFix: string;
  demurrageLink?: boolean;
}

export interface ApiProtocolStep {
  step: number;
  code: string;
  title: string;
  summary: string;
  deliverable: string;
  snippet?: string;
}

export interface OriginalSheet {
  number: '1/3' | '2/3' | '3/3';
  engTitle: string;
  ruTitle: string;
  thesis: string;
  proofs: string[];
  linkedClause: ClauseId;
}
