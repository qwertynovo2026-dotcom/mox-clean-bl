import type {
  BudgetSnapshot,
  CustomInspectResponse,
  StatsResponse,
  TelemetryEventPayload,
} from '../types/inspection';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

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
  const storageKey = 'mox_clean_bl_session_id';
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

export async function fetchBudget(): Promise<BudgetSnapshot> {
  return requestJson<BudgetSnapshot>('/api/budget');
}

export async function inspectCustomObjection(question: string): Promise<CustomInspectResponse> {
  return requestJson<CustomInspectResponse>('/api/inspect/custom', {
    method: 'POST',
    body: JSON.stringify({ question }),
  });
}

export async function postTelemetryEvent(payload: TelemetryEventPayload): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/telemetry/event', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchStats(): Promise<StatsResponse> {
  return requestJson<StatsResponse>('/api/stats');
}
