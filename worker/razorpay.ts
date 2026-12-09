import {
  cleanEnvValue,
  hmacSha256Hex,
  timingSafeEqualStr,
  utf8ToBase64,
} from './crypto';
import type { Env, RazorpayCredentials } from './types';

const RAZORPAY_TIMEOUT_MS = 10_000;

const RAZORPAY_KEY_ID_REGEX = /^rzp_(test|live)_[A-Za-z0-9]+$/;

export function getRazorpayCredentials(env: Env): RazorpayCredentials {
  const rawKeyId = cleanEnvValue(env.RAZORPAY_KEY_ID);
  const rawKeySecret = cleanEnvValue(env.RAZORPAY_KEY_SECRET);
  const hasKeyId = Boolean(rawKeyId);
  const hasKeySecret = Boolean(rawKeySecret);

  if (
    rawKeyId &&
    rawKeySecret &&
    !RAZORPAY_KEY_ID_REGEX.test(rawKeyId) &&
    RAZORPAY_KEY_ID_REGEX.test(rawKeySecret)
  ) {
    return {
      keyId: rawKeySecret,
      keySecret: rawKeyId,
      hasKeyId,
      hasKeySecret,
      configured: true,
      keyIdValid: true,
      swapped: true,
    };
  }

  if (!RAZORPAY_KEY_ID_REGEX.test(rawKeyId)) {
    return {
      keyId: '',
      keySecret: '',
      hasKeyId,
      hasKeySecret,
      configured: false,
      keyIdValid: false,
      swapped: false,
    };
  }

  return {
    keyId: rawKeyId,
    keySecret: rawKeySecret,
    hasKeyId,
    hasKeySecret,
    configured: Boolean(rawKeyId && rawKeySecret),
    keyIdValid: true,
    swapped: false,
  };
}

export function buildRazorpayAuthHeader(keyId: string, keySecret: string): string {
  return 'Basic ' + utf8ToBase64(`${keyId}:${keySecret}`);
}

export async function verifyRazorpaySignature(
  keySecret: string,
  orderId: string,
  paymentId: string,
  providedSignature: string
): Promise<boolean> {
  const cleanSig = providedSignature.trim().toLowerCase();
  if (!cleanSig || !orderId || !paymentId) return false;
  const expectedSig = (
    await hmacSha256Hex(keySecret, `${orderId}|${paymentId}`)
  ).toLowerCase();
  return timingSafeEqualStr(cleanSig, expectedSig);
}

function isTimeoutError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = String((err as { name?: unknown }).name || '');
  return name === 'TimeoutError' || name === 'AbortError';
}

export interface RazorpayOrderCreateResult {
  ok: boolean;
  status: number;
  order?: {
    id: string;
    amount: number;
    currency: string;
  };
  errorDescription?: string;
  timedOut?: boolean;
}

export async function createRazorpayOrder(params: {
  creds: RazorpayCredentials;
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<RazorpayOrderCreateResult> {
  const { creds, amountPaise, receipt, notes } = params;
  const authHeader = buildRazorpayAuthHeader(creds.keyId, creds.keySecret);

  try {
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        notes,
      }),
      signal: AbortSignal.timeout(RAZORPAY_TIMEOUT_MS),
    });

    if (!rzpRes.ok) {
      const errBody = await rzpRes.text().catch(() => '');
      let rzpDesc = '';
      try {
        const parsed = JSON.parse(errBody) as { error?: { description?: string } };
        if (typeof parsed?.error?.description === 'string') {
          rzpDesc = parsed.error.description;
        }
      } catch {
        // ignore non-JSON gateway response
      }
      return {
        ok: false,
        status: rzpRes.status,
        errorDescription: rzpDesc,
      };
    }

    const order = (await rzpRes.json()) as {
      id: string;
      amount: number;
      currency: string;
    };
    return { ok: true, status: rzpRes.status, order };
  } catch (err) {
    return {
      ok: false,
      status: isTimeoutError(err) ? 504 : 502,
      timedOut: isTimeoutError(err),
      errorDescription: isTimeoutError(err)
        ? 'Razorpay API request timed out.'
        : 'Unable to reach Razorpay API.',
    };
  }
}

export interface RazorpayPaymentEntity {
  id?: string;
  order_id?: string;
  status?: string;
  amount?: number;
  currency?: string;
  notes?: { studentId?: string };
}

export interface RazorpayPaymentLookupResult {
  ok: boolean;
  status: number;
  payment?: RazorpayPaymentEntity;
  networkError?: boolean;
  timedOut?: boolean;
}

export async function fetchRazorpayPayment(
  creds: RazorpayCredentials,
  paymentId: string
): Promise<RazorpayPaymentLookupResult> {
  const authHeader = buildRazorpayAuthHeader(creds.keyId, creds.keySecret);
  try {
    const res = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
      {
        method: 'GET',
        headers: { Authorization: authHeader },
        signal: AbortSignal.timeout(RAZORPAY_TIMEOUT_MS),
      }
    );
    if (!res.ok) {
      return { ok: false, status: res.status };
    }
    const payment = (await res.json()) as RazorpayPaymentEntity;
    return { ok: true, status: res.status, payment };
  } catch (err) {
    return {
      ok: false,
      status: isTimeoutError(err) ? 504 : 502,
      networkError: true,
      timedOut: isTimeoutError(err),
    };
  }
}

export interface RazorpayOrderEntity {
  id?: string;
  status?: string;
  amount?: number;
  currency?: string;
  notes?: { studentId?: string };
}

export async function fetchRazorpayOrder(
  creds: RazorpayCredentials,
  orderId: string
): Promise<{
  ok: boolean;
  status: number;
  order?: RazorpayOrderEntity;
  networkError?: boolean;
  timedOut?: boolean;
}> {
  const authHeader = buildRazorpayAuthHeader(creds.keyId, creds.keySecret);
  try {
    const res = await fetch(
      `https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`,
      {
        method: 'GET',
        headers: { Authorization: authHeader },
        signal: AbortSignal.timeout(RAZORPAY_TIMEOUT_MS),
      }
    );
    if (!res.ok) {
      return { ok: false, status: res.status };
    }
    const order = (await res.json()) as RazorpayOrderEntity;
    return { ok: true, status: res.status, order };
  } catch (err) {
    return {
      ok: false,
      status: isTimeoutError(err) ? 504 : 502,
      networkError: true,
      timedOut: isTimeoutError(err),
    };
  }
}

export interface RazorpayCaptureResult {
  ok: boolean;
  captured: boolean;
  status: number;
  networkError?: boolean;
  timedOut?: boolean;
}

export async function captureRazorpayPayment(
  creds: RazorpayCredentials,
  paymentId: string,
  amountPaise: number
): Promise<RazorpayCaptureResult> {
  const authHeader = buildRazorpayAuthHeader(creds.keyId, creds.keySecret);
  try {
    const res = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/capture`,
      {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
        }),
        signal: AbortSignal.timeout(RAZORPAY_TIMEOUT_MS),
      }
    );
    if (!res.ok) {
      return { ok: false, captured: false, status: res.status };
    }
    const data = (await res.json().catch(() => ({}))) as { status?: string };
    const captured = data.status === 'captured';
    return { ok: captured, captured, status: res.status };
  } catch (err) {
    return {
      ok: false,
      captured: false,
      status: isTimeoutError(err) ? 504 : 502,
      networkError: true,
      timedOut: isTimeoutError(err),
    };
  }
}

export async function fetchRazorpayOrderPayments(
  creds: RazorpayCredentials,
  orderId: string
): Promise<{
  ok: boolean;
  items: RazorpayPaymentEntity[];
  networkError?: boolean;
}> {
  const authHeader = buildRazorpayAuthHeader(creds.keyId, creds.keySecret);
  try {
    const res = await fetch(
      `https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}/payments`,
      {
        method: 'GET',
        headers: { Authorization: authHeader },
        signal: AbortSignal.timeout(RAZORPAY_TIMEOUT_MS),
      }
    );
    if (!res.ok) return { ok: false, items: [] };
    const json = (await res.json()) as { items?: RazorpayPaymentEntity[] };
    return {
      ok: true,
      items: Array.isArray(json.items) ? json.items : [],
    };
  } catch {
    return { ok: false, items: [], networkError: true };
  }
}

export async function listRecentRazorpayOrders(
  creds: RazorpayCredentials,
  count = 20
): Promise<Array<{ id?: string; notes?: { studentId?: string } }>> {
  const authHeader = buildRazorpayAuthHeader(creds.keyId, creds.keySecret);
  try {
    const res = await fetch(
      `https://api.razorpay.com/v1/orders?count=${encodeURIComponent(String(count))}`,
      {
        method: 'GET',
        headers: { Authorization: authHeader },
        signal: AbortSignal.timeout(RAZORPAY_TIMEOUT_MS),
      }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      items?: Array<{ id?: string; notes?: { studentId?: string } }>;
    };
    return Array.isArray(json.items) ? json.items : [];
  } catch {
    return [];
  }
}
