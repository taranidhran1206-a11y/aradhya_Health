/**
 * Client for the Aradhya Health backend. Only ever send text that went through
 * src/lib/deid.ts first.
 *
 * The backend address comes from EXPO_PUBLIC_API_URL (see .env.example). The default works
 * for the web preview and the iOS simulator; an Android emulator needs http://10.0.2.2:8000
 * and a real phone needs your computer's LAN address.
 */

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000').replace(
  /\/+$/,
  '',
);

export type ResultStatus = 'low' | 'normal' | 'high' | 'unknown';

export type LabResult = {
  name: string;
  reported_name: string;
  value: number;
  unit: string | null;
  range_low: number | null;
  range_high: number | null;
  status: ResultStatus;
  explanation: string;
};

export type ExplainResponse = {
  engine: string;
  results: LabResult[];
  summary: string;
  questions_for_doctor: string[];
  disclaimer: string;
};

export class ApiError extends Error {
  /** Kinds of personal detail the server still found, when it refused the text. */
  kinds: string[];

  constructor(message: string, kinds: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.kinds = kinds;
  }
}

async function request<T>(path: string, init?: RequestInit, timeoutMs = 15_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal });
  } catch {
    throw new ApiError(`Can't reach Aradhya at ${API_URL}. Is the backend running?`);
  } finally {
    clearTimeout(timer);
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = body?.detail;
    if (detail && typeof detail === 'object' && 'message' in detail) {
      throw new ApiError(detail.message, detail.kinds ?? []);
    }
    throw new ApiError(`Aradhya couldn't do that (error ${response.status}).`);
  }
  return body as T;
}

export function getHealth() {
  return request<{ status: string; version: string }>('/health', undefined, 5_000);
}

export function explainReport(deidentifiedText: string) {
  return request<ExplainResponse>('/v1/reports/explain', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: deidentifiedText }),
  });
}
