import type { PortalTab } from '../types';

export interface PortalDraftEntry {
  submittedLink: string;
  liveUrl: string;
  notes: string;
  updatedAt: number;
}

export interface PortalUiState {
  tab?: PortalTab;
  activeTaskIndex?: number;
  drafts?: Record<string, PortalDraftEntry>;
  dismissedUnlockCertId?: string;
  pendingOrderId?: string;
  pendingOrderCreatedAt?: number;
  updatedAt: number;
}

export type PortalSyncEventType = 'LOGIN' | 'LOGOUT' | 'SESSION_SYNC';

export interface PortalSyncEvent {
  type: PortalSyncEventType;
  studentId?: string;
  tabId: string;
  ts: number;
}

const CHANNEL_NAME = 'codex_student_portal_sync_v1';
const STORAGE_EVT_KEY = 'codex_portal_sync_evt_v1';
const UI_STATE_PREFIX = 'codex_portal_ui_v1_';

const VALID_PORTAL_TABS: readonly PortalTab[] = [
  'dashboard',
  'tasks',
  'offer',
  'lor',
  'rewards',
  'workshops',
  'certificates',
  'placement',
  'support',
  'profile',
  'refer',
];

export function isValidPortalTab(value: unknown): value is PortalTab {
  return typeof value === 'string' && (VALID_PORTAL_TABS as readonly string[]).includes(value);
}

const CURRENT_TAB_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tab_${Math.random().toString(36).slice(2)}_${Date.now()}`;

function uiStateKey(studentId: string): string {
  const safeId = studentId.replace(/[^a-zA-Z0-9_-]/g, '');
  return `${UI_STATE_PREFIX}${safeId}`;
}

export function loadPortalUiState(studentId: string): PortalUiState | null {
  if (typeof window === 'undefined' || !studentId) return null;
  try {
    const raw = window.localStorage.getItem(uiStateKey(studentId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PortalUiState;
    if (!parsed || typeof parsed !== 'object') return null;

    // Expire stale local UI drafts after 30 days
    if (
      typeof parsed.updatedAt === 'number' &&
      Date.now() - parsed.updatedAt > 30 * 24 * 60 * 60 * 1000
    ) {
      window.localStorage.removeItem(uiStateKey(studentId));
      return null;
    }

    const out: PortalUiState = {
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
    if (isValidPortalTab(parsed.tab)) {
      out.tab = parsed.tab;
    }
    if (
      typeof parsed.activeTaskIndex === 'number' &&
      Number.isInteger(parsed.activeTaskIndex) &&
      parsed.activeTaskIndex >= 0 &&
      parsed.activeTaskIndex <= 9
    ) {
      out.activeTaskIndex = parsed.activeTaskIndex;
    }
    if (parsed.drafts && typeof parsed.drafts === 'object') {
      const cleanDrafts: Record<string, PortalDraftEntry> = {};
      for (const [subId, entry] of Object.entries(parsed.drafts)) {
        if (
          /^[a-zA-Z0-9_-]{4,160}$/.test(subId) &&
          entry &&
          typeof entry === 'object'
        ) {
          cleanDrafts[subId] = {
            submittedLink:
              typeof entry.submittedLink === 'string'
                ? entry.submittedLink.slice(0, 500)
                : '',
            liveUrl:
              typeof entry.liveUrl === 'string' ? entry.liveUrl.slice(0, 500) : '',
            notes: typeof entry.notes === 'string' ? entry.notes.slice(0, 500) : '',
            updatedAt:
              typeof entry.updatedAt === 'number' ? entry.updatedAt : Date.now(),
          };
        }
      }
      out.drafts = cleanDrafts;
    }
    if (
      typeof parsed.dismissedUnlockCertId === 'string' &&
      parsed.dismissedUnlockCertId.trim().length > 0 &&
      parsed.dismissedUnlockCertId.trim().length <= 80
    ) {
      out.dismissedUnlockCertId = parsed.dismissedUnlockCertId.trim();
    }
    if (
      typeof parsed.pendingOrderId === 'string' &&
      /^[a-zA-Z0-9_-]{4,100}$/.test(parsed.pendingOrderId.trim())
    ) {
      const createdAt =
        typeof parsed.pendingOrderCreatedAt === 'number' &&
        Number.isFinite(parsed.pendingOrderCreatedAt)
          ? parsed.pendingOrderCreatedAt
          : 0;
      // Keep pending order IDs valid for 48 hours to cover delayed UPI settlements
      if (!createdAt || Date.now() - createdAt <= 48 * 60 * 60 * 1000) {
        out.pendingOrderId = parsed.pendingOrderId.trim();
        if (createdAt) {
          out.pendingOrderCreatedAt = createdAt;
        }
      }
    }
    return out;
  } catch {
    return null;
  }
}

export function savePortalUiState(
  studentId: string,
  patch: Partial<PortalUiState>
): void {
  if (typeof window === 'undefined' || !studentId) return;
  try {
    const existing = loadPortalUiState(studentId) || { updatedAt: Date.now() };
    const next: PortalUiState = {
      ...existing,
      ...patch,
      drafts: patch.drafts
        ? { ...(existing.drafts || {}), ...patch.drafts }
        : existing.drafts,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(uiStateKey(studentId), JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode restriction
  }
}

export function clearPortalUiState(studentId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (studentId) {
      window.localStorage.removeItem(uiStateKey(studentId));
      return;
    }
    const toDelete: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(UI_STATE_PREFIX)) {
        toDelete.push(k);
      }
    }
    for (const k of toDelete) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage restriction
  }
}

export function broadcastAuthSync(
  type: PortalSyncEventType,
  studentId?: string
): void {
  if (typeof window === 'undefined') return;
  const payload: PortalSyncEvent = {
    type,
    studentId,
    tabId: CURRENT_TAB_ID,
    ts: Date.now(),
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(CHANNEL_NAME);
      bc.postMessage(payload);
      bc.close();
    }
  } catch {
    // BroadcastChannel may be unavailable in older browsers
  }

  try {
    window.localStorage.setItem(STORAGE_EVT_KEY, JSON.stringify(payload));
  } catch {
    // Ignore restricted localStorage
  }
}

export function subscribeAuthSync(
  handler: (evt: PortalSyncEvent) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  let bc: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(CHANNEL_NAME);
      bc.onmessage = (event: MessageEvent<PortalSyncEvent>) => {
        const data = event.data;
        if (!data || data.tabId === CURRENT_TAB_ID) return;
        handler(data);
      };
    }
  } catch {
    bc = null;
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_EVT_KEY || !event.newValue) return;
    try {
      const data = JSON.parse(event.newValue) as PortalSyncEvent;
      if (!data || data.tabId === CURRENT_TAB_ID) return;
      handler(data);
    } catch {
      // ignore invalid JSON
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener('storage', onStorage);
    try {
      bc?.close();
    } catch {
      // ignore
    }
  };
}

export type StudentAuthView =
  | 'student-portal'
  | 'student-register'
  | 'student-login';

export function parseStudentAuthRoute(pathname: string): StudentAuthView | null {
  const clean =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname || '/';
  if (clean === '/student-portal' || clean.startsWith('/student-portal/')) {
    return 'student-portal';
  }
  if (clean === '/student-register' || clean === '/student-register/' || clean === '/register') {
    return 'student-register';
  }
  if (clean === '/student-login' || clean === '/student-login/' || clean === '/login') {
    return 'student-login';
  }
  return null;
}

export function isPortalPathname(pathname: string): boolean {
  const clean =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname || '/';
  return (
    clean === '/student-dashboard' ||
    clean.startsWith('/student-dashboard/') ||
    clean === '/portal' ||
    clean.startsWith('/portal/') ||
    clean === '/dashboard' ||
    clean.startsWith('/dashboard/')
  );
}

export function parsePortalUrlIntent(
  pathname: string,
  search: string
): { isPortal: boolean; tab?: PortalTab; taskOrder?: number } {
  const clean =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname || '/';
  if (!isPortalPathname(clean)) {
    return { isPortal: false };
  }

  const params = new URLSearchParams(search);
  const queryTab = (params.get('tab') || '').trim().toLowerCase();
  const taskRaw = Number(params.get('task'));
  const taskOrder =
    Number.isInteger(taskRaw) && taskRaw >= 1 && taskRaw <= 10
      ? taskRaw
      : undefined;

  if (isValidPortalTab(queryTab)) {
    return { isPortal: true, tab: queryTab, taskOrder };
  }

  const segments = clean.split('/').filter(Boolean);
  const sub = (segments[1] || '').toLowerCase();
  if (isValidPortalTab(sub)) {
    return { isPortal: true, tab: sub, taskOrder };
  }

  return { isPortal: true, taskOrder };
}

export function buildPortalUrl(tab?: PortalTab, taskOrder?: number): string {
  const params = new URLSearchParams();
  if (tab && tab !== 'dashboard') {
    params.set('tab', tab);
  }
  if (
    tab === 'tasks' &&
    typeof taskOrder === 'number' &&
    Number.isInteger(taskOrder) &&
    taskOrder >= 1
  ) {
    params.set('task', String(taskOrder));
  }
  const qs = params.toString();
  return qs ? `/student-dashboard?${qs}` : '/student-dashboard';
}
