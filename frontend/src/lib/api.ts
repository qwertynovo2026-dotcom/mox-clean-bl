import type {
  BudgetSnapshot,
  CustomInspectResponse,
  StatsResponse,
  TelemetryEventPayload,
  VisitPayload,
  VisitResponse,
} from '../types/inspection';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';
const REQUEST_TIMEOUT_MS = 20_000;

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const signal =
    init?.signal ??
    (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      : undefined);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      ...init,
      signal,
    });
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw new Error('Сервер не ответил вовремя (таймаут 20 с). Попробуйте снова.');
    }
    throw new Error('Не удалось связаться с сервером API.');
  }

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as { detail?: unknown };
      if (typeof errBody.detail === 'string') {
        detail = errBody.detail;
      } else if (Array.isArray(errBody.detail) && errBody.detail.length > 0) {
        const first = errBody.detail[0] as { msg?: string };
        if (first?.msg) {
          detail = first.msg;
        }
      }
    } catch {
      // Ignore JSON parse errors on error responses
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export function getOrCreateSessionId(): string {
  const storageKey = 'clean_bl_session_id';
  try {
    const existing = sessionStorage.getItem(storageKey);
    if (existing && existing.length >= 8) {
      return existing;
    }
    const generated = `insp-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
    sessionStorage.setItem(storageKey, generated);
    return generated;
  } catch {
    return `insp-${Date.now().toString(36)}`;
  }
}

export function resetSessionId(): string {
  const storageKey = 'clean_bl_session_id';
  const generated = `insp-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
  try {
    sessionStorage.setItem(storageKey, generated);
  } catch {
    // Ignore storage errors
  }
  return generated;
}

export function getCompanyFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('to') ?? params.get('company') ?? '';
    return raw.trim().slice(0, 80);
  } catch {
    return '';
  }
}

export function getReferrerDomain(): string | null {
  try {
    if (!document.referrer) return null;
    const host = new URL(document.referrer).hostname.trim().toLowerCase();
    return host ? host.slice(0, 120) : null;
  } catch {
    return null;
  }
}

function assertValidBudget(data: BudgetSnapshot): BudgetSnapshot {
  if (
    !data ||
    typeof data.cost_today_usd !== 'number' ||
    typeof data.daily_budget_usd !== 'number' ||
    typeof data.calls_today !== 'number'
  ) {
    throw new Error('Некорректный формат ответа /api/budget');
  }
  return data;
}

export async function fetchBudget(): Promise<BudgetSnapshot> {
  const data = await requestJson<BudgetSnapshot>('/api/budget');
  return assertValidBudget(data);
}

export async function inspectCustomObjection(question: string): Promise<CustomInspectResponse> {
  const data = await requestJson<CustomInspectResponse>('/api/inspect/custom', {
    method: 'POST',
    body: JSON.stringify({ question }),
  });
  if (
    !data ||
    typeof data.status !== 'string' ||
    typeof data.answer !== 'string' ||
    typeof data.cost_usd !== 'number' ||
    !data.budget
  ) {
    throw new Error('Некорректный формат ответа /api/inspect/custom');
  }
  assertValidBudget(data.budget);
  return data;
}

export interface TelemetryResponse {
  ok: boolean;
  already_issued?: boolean;
  verdict?: 'clean' | 'with_reservations' | null;
  created_at?: string | null;
}

export async function postTelemetryEvent(payload: TelemetryEventPayload): Promise<TelemetryResponse> {
  return requestJson<TelemetryResponse>('/api/telemetry/event', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function postVisit(payload: VisitPayload): Promise<VisitResponse> {
  return requestJson<VisitResponse>('/api/visits', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchStats(): Promise<StatsResponse> {
  return requestJson<StatsResponse>('/api/stats');
}
